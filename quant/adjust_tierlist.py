"""Tier list from a harness run, raw and adjusted to real tournament results.

The simulator's win rates are spread much wider than real ones (human games are noisier) and it overrates decks full of
big units. This fits a small, weighted ridge regression of the real post-ban win rate on the simulated win rate, the
deck's unit share and its average unit Might (quant/data/postban_bud_mnl_2026-11.json), and reports its leave-one-out
error, i.e. each deck predicted by a model fitted to the other decks. The adjusted win rate is that model's prediction.
Usage: python3 quant/adjust_tierlist.py harness.csv [--out quant/results/tierlist_latest.json]
"""
import csv, json, math, subprocess, sys, pathlib, datetime
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
UNPROVEN_CAP = 0.5299   # top of B (B is 48-53%)
FEATURES = ['units', 'might']   # chosen among 8 candidate models by leave-one-out error on 2026-12-01 (see progress.json)

def wilson(w, n, z=1.96):
    p = w / n; d = 1 + z * z / n; c = p + z * z / (2 * n); h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (c - h) / d, (c + h) / d

def spearman(a, b):
    ra = np.argsort(np.argsort(a)); rb = np.argsort(np.argsort(b)); return float(np.corrcoef(ra, rb)[0, 1])

def main():
    src = sys.argv[1]
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else str(ROOT / 'quant' / 'results' / 'tierlist_latest.json')
    W, N = {}, {}
    commit = None
    for r in csv.DictReader(open(src)):
        commit = r['commit']
        for d in (r['seat0'], r['seat1']):
            N[d] = N.get(d, 0) + 1
            W[d] = W.get(d, 0) + (1 if r['winner_deck'] == d else 0.5 if r['winner_deck'] == 'draw' else 0)
    ids = sorted(N)
    feat = json.loads(subprocess.check_output(['node', '-e', """
const RT=require('./src/engine.js');RT.loadCards(require('./src/cards.json'));const o={};
for(const d of RT.DECKS){const s=RT.specOf(d);let n=0,un=0,mi=0;for(const [k,nm] of s.list){const c=RT.findCard(nm);n+=k;if(c.type==='Unit'){un+=k;mi+=k*(c.might||0)}}
o[d.id]={name:d.name,label:d.label,units:un/n,might:mi/Math.max(1,un)}}console.log(JSON.stringify(o))"""], cwd=ROOT))
    R = json.loads((ROOT / 'quant' / 'data' / 'postban_bud_mnl_2026-11.json').read_text())['legends']
    real = {}
    for k, v in R.items():
        xs = [x for x in v if x]; n = sum(x[1] for x in xs); real[k] = (sum(x[0] * x[1] for x in xs) / n, n)
    sim = {d: W[d] / N[d] for d in ids}
    X = lambda ks: np.column_stack([np.ones(len(ks))] + [np.array([sim[k] for k in ks])] + [np.array([feat[k][f] for k in ks]) for f in FEATURES])
    fit_ids = [k for k in ids if k in real]
    y = np.array([real[k][0] for k in fit_ids]); w = np.array([real[k][1] for k in fit_ids], float)
    Xf = X(fit_ids); mu = Xf[:, 1:].mean(0); sd = Xf[:, 1:].std(0); sd[sd == 0] = 1
    Z = lambda M: np.column_stack([M[:, 0], (M[:, 1:] - mu) / sd])
    def fit(Zm, yy, ww, lam=1.0):
        Rg = lam * np.eye(Zm.shape[1]); Rg[0, 0] = 0
        return np.linalg.solve(Zm.T @ np.diag(ww) @ Zm + Rg * ww.mean(), Zm.T @ np.diag(ww) @ yy)
    Zf = Z(Xf); loo = np.zeros(len(fit_ids))
    for i in range(len(fit_ids)):
        m = np.ones(len(fit_ids), bool); m[i] = False
        loo[i] = Zf[i] @ fit(Zf[m], y[m], w[m])
    beta = fit(Zf, y, w); adj_all = Z(X(ids)) @ beta
    raw = np.array([sim[k] for k in fit_ids])
    rows = []
    for k, a in zip(ids, adj_all):
        lo, hi = wilson(W[k], N[k])
        rows.append({'id': k, 'name': feat[k]['name'], 'list': feat[k]['label'], 'sim': sim[k], 'sim_lo': lo, 'sim_hi': hi, 'games': N[k],
                     'adjusted': float(a), 'real': real[k][0] if k in real else None, 'real_n': real[k][1] if k in real else 0,
                     'units': feat[k]['units'], 'might': feat[k]['might']})
    # Legends with no post-ban results did not appear at Budapest or Manila (1000+ players; the source lists legends down to
    # 16 matches), so nobody was winning with them. The correction is only validated on played decks, and it rewards
    # low-unit decks because the AI underplays them; a deck the AI already plays well (Ahri, raw sim 53%) gets counted twice.
    # So sim-only decks are capped at the top of B: they can't reach A or S on simulator evidence alone.
    for r in rows:
        if r['real'] is None and r['adjusted'] > UNPROVEN_CAP:
            r['adjusted_model'] = r['adjusted']; r['adjusted'] = UNPROVEN_CAP; r['capped'] = True
    rows.sort(key=lambda r: -r['adjusted'])
    res = {'date': datetime.date.today().isoformat(), 'commit': commit, 'games': sum(N.values()) // 2, 'ai_level': 8, 'features': FEATURES,
           'real_source': 'post-ban: Budapest Showdown + Riftbound Showdown Manila, 28-29 Nov 2026 (riftbound.gg report)',
           'raw': {'rho': spearman(raw, y), 'mae': float(np.mean(np.abs(raw - y)))},
           'adjusted_loo': {'rho': spearman(loo, y), 'mae': float(np.mean(np.abs(loo - y)))},
           'coef_standardised': dict(zip(['intercept', 'sim'] + FEATURES, [round(float(b), 4) for b in beta])), 'rows': rows}
    pathlib.Path(out).write_text(json.dumps(res, indent=1) + '\n')
    # embed the tier list in the engine for the deck selection screen
    tier = lambda x: 'S' if x >= .58 else 'A' if x >= .53 else 'B' if x >= .48 else 'C' if x >= .43 else 'D'
    emb = {'date': res['date'], 'source': 'Budapest + Manila Showdowns, 28-29 Nov 2026', 'loo_mae': round(res['adjusted_loo']['mae'], 3),
           'decks': {r['id']: {'tier': tier(r['adjusted']), 'adj': round(r['adjusted'], 3), 'sim': round(r['sim'], 3),
                               'real': None if r['real'] is None else round(r['real'], 3), 'n': r['real_n'], 'rank': i + 1, 'capped': bool(r.get('capped'))} for i, r in enumerate(rows)}}
    if '--no-embed' not in sys.argv:
        import re
        eng = ROOT / 'src' / 'engine.js'; t = eng.read_text()
        t = re.sub(r'(// TIER_LIST_START\n).*?(\n  // TIER_LIST_END)', lambda m: m.group(1) + '  var TIER_LIST = ' + json.dumps(emb, separators=(',', ':')) + ';' + m.group(2), t, flags=re.S)
        eng.write_text(t)
    print(f"raw: rho {res['raw']['rho']:.2f}, MAE {100 * res['raw']['mae']:.1f} | adjusted (leave-one-out): rho {res['adjusted_loo']['rho']:.2f}, MAE {100 * res['adjusted_loo']['mae']:.1f}")
    for r in rows: print(f"  {r['id']:12s} sim {100 * r['sim']:5.1f}  adjusted {100 * r['adjusted']:5.1f}  real {'%4.0f%%' % (100 * r['real']) if r['real'] is not None else '   -'}" + (f"  (capped, model {100 * r['adjusted_model']:.1f})" if r.get('capped') else ''))

if __name__ == '__main__': main()
