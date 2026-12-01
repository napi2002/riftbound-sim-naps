// Calibrate the AI against real tournament results.
// Plays the current decks round robin (AI level 8) under one or more AI settings and scores each setting by how well
// the sim's per-deck win rates match real post-ban win rates (quant/data/postban_bud_mnl_2026-11.json):
// Spearman rank correlation and mean absolute error, on all decks and separately on two halves of the decks (fit on one
// half, check on the other, so a setting that just memorises the stats shows up).
// A setting is a set of environment overrides, e.g. RT_EVAL="boardValDiff=0.5,handDiff=2" or RT_PLAN="irelia:reserve=0".
// Usage: node quant/calibrate.js --pairs N --configs configs.json [--out results.json]
//   configs.json: [{ "name": "base", "env": {} }, { "name": "board0.5", "env": { "RT_EVAL": "boardValDiff=0.5" } }]
'use strict';
const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..');
function mb(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ranks(a) { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Array(a.length); o.forEach((x, k) => { r[x[1]] = k; }); return r; }
function pearson(a, b) { const n = a.length, ma = a.reduce((s, x) => s + x, 0) / n, mb2 = b.reduce((s, x) => s + x, 0) / n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb2); va += (a[i] - ma) ** 2; vb += (b[i] - mb2) ** 2; } return c / Math.sqrt(va * vb); }
const spearman = (a, b) => pearson(ranks(a), ranks(b));
if (process.argv[2] === '--worker') {
  const RT = require(path.join(ROOT, 'src/engine.js')); RT.loadCards(require(path.join(ROOT, 'src/cards.json')));
  process.on('message', async ({ jobs }) => {
    const out = [];
    for (const j of jobs) {
      const G = await RT.newGame(RT.DECKS.find(d => d.id === j.a), RT.DECKS.find(d => d.id === j.b), { maxTurns: 200, rnd: mb(j.seed), aiLevel: [8, 8] });
      while (G.winner == null) { await RT.aiTurn(G, G.active); await RT.endTurn(G); }
      out.push([j.a, j.b, G.winner]);
    }
    process.send(out, () => process.exit(0));
  });
} else {
  const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const N = +arg('--pairs', '4'), configs = JSON.parse(fs.readFileSync(arg('--configs'), 'utf8')), outF = arg('--out', null);
  const R = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'postban_bud_mnl_2026-11.json'), 'utf8')).legends;
  const real = {}; for (const k in R) { const xs = R[k].filter(Boolean); const n = xs.reduce((s, x) => s + x[1], 0); real[k] = { wr: xs.reduce((s, x) => s + x[0] * x[1], 0) / n, n }; }
  const RT = require(path.join(ROOT, 'src/engine.js')), ids = RT.DECKS.map(d => d.id);
  const withReal = ids.filter(id => real[id]).sort((a, b) => real[b].wr - real[a].wr);
  const halfA = withReal.filter((_, i) => i % 2 === 0), halfB = withReal.filter((_, i) => i % 2 === 1);   // interleaved by real WR
  const jobs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let k = 0; k < N; k++) { const seed = 9000 + k * 7919 + i * 31 + j; jobs.push({ a: ids[i], b: ids[j], seed }, { a: ids[j], b: ids[i], seed }); }
  const W = os.cpus().length, results = [];
  (async () => {
    for (const cfg of configs) {
      const t0 = Date.now(), ch = Array.from({ length: W }, () => []); jobs.forEach((j, i) => ch[i % W].push(j));
      const env = Object.assign({}, process.env, cfg.env || {});
      const parts = await Promise.all(ch.map(c => new Promise((res, rej) => { const w = cp.fork(__filename, ['--worker'], { env }); let g = null; w.on('message', m => { g = m; }); w.on('exit', e => e === 0 && g ? res(g) : rej(new Error('exit ' + e))); w.send({ jobs: c }); })));
      const wr = {}; ids.forEach(i => { wr[i] = { w: 0, n: 0 }; });
      [].concat(...parts).forEach(([a, b, w]) => { wr[a].n++; wr[b].n++; if (w === 0) wr[a].w++; else if (w === 1) wr[b].w++; else { wr[a].w += 0.5; wr[b].w += 0.5; } });
      const sim = {}; ids.forEach(i => { sim[i] = wr[i].w / wr[i].n; });
      const score = set => ({ rho: spearman(set.map(i => sim[i]), set.map(i => real[i].wr)), mae: set.reduce((s, i) => s + Math.abs(sim[i] - real[i].wr), 0) / set.length });
      const r = { name: cfg.name, env: cfg.env, games: jobs.length, seconds: (Date.now() - t0) / 1000, all: score(withReal), A: score(halfA), B: score(halfB), sim };
      results.push(r);
      console.log(`${cfg.name.padEnd(22)} rho all ${r.all.rho.toFixed(2)}  A ${r.A.rho.toFixed(2)}  B ${r.B.rho.toFixed(2)} | MAE all ${(100 * r.all.mae).toFixed(1)} | ${r.seconds.toFixed(0)}s`);
      if (outF) fs.writeFileSync(outF, JSON.stringify({ pairs: N, halfA, halfB, real, results }, null, 1) + '\n');
    }
  })();
}
