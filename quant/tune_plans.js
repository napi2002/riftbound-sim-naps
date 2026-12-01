// Tune a deck's AI play style to maximise its own win rate against the whole field (not to fit real results).
// For each deck, tries every combination of attack style and reserved energy (and any extra overrides given), plays the
// deck against every other deck with the same seeds for each setting, and reports the win rates.
// Usage: node quant/tune_plans.js --decks irelia,akali --pairs N [--grid "attack=safe|normal|aggro;reserve=0|1|2"] [--out f.json]
'use strict';
const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..');
function mb(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
if (process.argv[2] === '--worker') {
  const RT = require(path.join(ROOT, 'src/engine.js')); RT.loadCards(require(path.join(ROOT, 'src/cards.json')));
  process.on('message', async ({ deck, N }) => {
    let w = 0, n = 0; const me = RT.DECKS.find(d => d.id === deck);
    for (const o of RT.DECKS) {
      if (o.id === deck) continue;
      for (let k = 0; k < N; k++) for (const seat of [0, 1]) {
        const G = await RT.newGame(seat ? o : me, seat ? me : o, { maxTurns: 200, rnd: mb((+process.env.TUNE_SEED || 12000) + k * 31) });
        while (G.winner == null) { await RT.aiTurn(G, G.active); await RT.endTurn(G); }
        n++; if (G.winner === seat) w++;
      }
    }
    process.send({ w, n }, () => process.exit(0));
  });
} else {
  const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const decks = arg('--decks').split(','), N = +arg('--pairs', '10'), outF = arg('--out', null);
  const grid = arg('--grid', 'attack=safe|normal|aggro;reserve=0|1|2').split(';').map(g => { const [k, v] = g.split('='); return v.split('|').map(x => k + '=' + x); });
  const combos = grid.reduce((acc, opts) => [].concat(...acc.map(a => opts.map(o => a.concat(o)))), [[]]);
  const runs = [];
  decks.forEach(d => { runs.push({ deck: d, cfg: 'current', env: {} }); combos.forEach(c => runs.push({ deck: d, cfg: c.join(','), env: { RT_PLAN: d + ':' + c.join(',') } })); });
  const W = os.cpus().length, out = []; let next = 0;
  const one = r => new Promise((res, rej) => { const w = cp.fork(__filename, ['--worker'], { env: Object.assign({}, process.env, r.env) }); let g = null; w.on('message', m => { g = m; }); w.on('exit', e => e === 0 && g ? res(Object.assign({}, r, { wr: g.w / g.n, n: g.n })) : rej(new Error('exit ' + e))); w.send({ deck: r.deck, N }); });
  (async () => {
    await Promise.all(Array.from({ length: W }, async () => { while (next < runs.length) { const r = runs[next++]; const x = await one(r); out.push(x); console.log(`${x.deck.padEnd(10)} ${x.cfg.padEnd(26)} ${(100 * x.wr).toFixed(1)}% (${x.n})`); } }));
    if (outF) fs.writeFileSync(outF, JSON.stringify({ pairs: N, runs: out }, null, 1) + '\n');
    decks.forEach(d => { const rs = out.filter(x => x.deck === d).sort((a, b) => b.wr - a.wr), cur = rs.find(x => x.cfg === 'current'); console.log(`BEST ${d}: ${rs[0].cfg} ${(100 * rs[0].wr).toFixed(1)}% vs current ${(100 * cur.wr).toFixed(1)}%`); });
  })();
}
