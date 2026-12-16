// Deck builder from scratch (exploratory; not part of the pre-registered tests).
// Cross-entropy search over the whole legal, fully simulated card pool of a legend: no tournament list is used.
// Each generation samples P whole decks (champion, 40 main-deck cards, rune split, 3 battlefields) from a probability
// model, plays each against the field (weighted by --weights, same opponents and seeds for every deck of a generation),
// keeps the top E, and moves the model towards the cards, champions, rune splits and battlefields those elites used.
// Unlike single-card hill climbing it can find synergies that need many cards at once (e.g. tribal tags).
// At the end the most likely deck and the best elites are re-scored on fresh seeds; the best is written out in the
// optimise.js result format so `optimise.js --from <file>` can polish it with paired single-card swaps.
//
// Usage: node quant/cem_build.js --legend "Ivern - Green Father" --id ivern --weights quant/data/fields/<field>.json
//        [--boost <regex> --boostw 3] start cards whose tags or text match <regex> at boostw times the uniform weight
//        [--gens 12] [--pop 96] [--elite 14] [--games 32] [--alpha 0.5] [--final 160] [--workers W] [--seed 7] [--out file]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seedFor(base, k) { let h = (base ^ 0x9E3779B9) >>> 0; h = Math.imul(h ^ (k + 0x7F4A7C15), 0x85EBCA6B) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35) >>> 0; h ^= h >>> 16; return h >>> 0; }
function loadRT() { const RT = require(path.join(ROOT, 'src/engine.js')); RT.loadCards(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/cards.json'), 'utf8'))); return RT; }

function worker() {
  const RT = loadRT();
  process.on('message', async ({ id, specs, jobs }) => {
    const decks = specs.map(s => RT.makeDeck(s)), out = [];
    for (const j of jobs) {
      const me = decks[j.s], op = RT.DECKS.find(d => d.id === j.opp);
      const A = j.seat === 0 ? me : op, B = j.seat === 0 ? op : me;
      let r = 0.5;
      try {
        const G = await RT.newGame(A, B, { maxTurns: 200, rnd: mulberry32(j.seed) });
        while (G.winner == null) { await RT.aiTurn(G, G.active); await RT.endTurn(G); }
        r = G.winner === j.seat ? 1 : G.winner === 0 || G.winner === 1 ? 0 : 0.5;
      } catch (e) { r = 0; process.stderr.write('game error: ' + String(e.stack).split('\n').slice(0, 4).join(' | ') + '\n'); }
      out.push(r);
    }
    process.send({ id, out });
  });
}

async function main() {
  const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const W = +arg('--workers', String(os.cpus().length)), GENS = +arg('--gens', '12'), POP = +arg('--pop', '96'), ELITE = +arg('--elite', '14');
  const NG = +arg('--games', '32'), ALPHA = +arg('--alpha', '0.5'), NF = +arg('--final', '160'), rng = mulberry32(+arg('--seed', '7'));
  const RT = loadRT(), leg = RT.cards().find(c => c.name === arg('--legend') && c.type === 'Legend'), id = arg('--id', 'custom');
  if (!leg) throw new Error('legend not found');
  const W0 = JSON.parse(fs.readFileSync(arg('--weights'), 'utf8')), field = RT.DECKS.filter(d => W0[d.id] > 0), tw = field.reduce((s, d) => s + W0[d.id], 0);
  const wt = {}; field.forEach(d => { wt[d.id] = W0[d.id] / tw; });
  const uniq = a => a.filter((c, i) => a.findIndex(x => x.name === c.name) === i);
  const pool = uniq(RT.deckPool(leg).filter(c => RT.cardSimulated(c) && !c.banned && c.type !== 'Legend' && c.type !== 'Battlefield'))
    .filter(c => RT.validateDeck({ legend: leg.name, champion: null, runes: {}, bfs: [], list: [[1, c.name]] }).errors.every(e => !/outside|Signature card of another/.test(e)));
  const champs = pool.filter(c => c.supertype === 'Champion' && (c.tags || []).some(t => (leg.tags || []).includes(t)));
  const bfPool = uniq(RT.battlefieldPool(leg).filter(c => RT.cardSimulated(c) && !c.banned));
  const doms = leg.domain.filter(x => RT.DOMAIN_LIST.includes(x));
  console.log(`${leg.name}: ${pool.length} cards, champions ${champs.map(c => c.name).join(' / ')}, ${bfPool.length} battlefields; field ${field.length} decks`);

  // model: expected copies per card (0..3), champion probabilities, rune split (count of the first domain 0..12), battlefield weights
  const m = { card: {}, champ: champs.map(() => 1 / champs.length), rune: Array.from({ length: 13 }, (_, k) => (k >= 3 && k <= 9 ? 1 : 0.1)), bf: {} };
  const BR = arg('--boost') ? new RegExp(arg('--boost'), 'i') : null, BW = +arg('--boostw', '3');
  const boosted = BR ? pool.filter(c => BR.test((c.tags || []).join(' ') + ' ' + (c.plain || ''))) : [];
  const base0 = 40 / (pool.length + (BW - 1) * boosted.length);
  pool.forEach(c => { m.card[c.name] = base0 * (boosted.includes(c) ? BW : 1); });
  if (BR) console.log(`boosted ${boosted.length} cards x${BW}: ${boosted.map(c => c.name).join(', ')}`);
  bfPool.forEach(b => { m.bf[b.name] = 1; });
  const pickW = (items, w) => { const t = items.reduce((s, x) => s + w(x), 0); let r = rng() * t; for (const x of items) if ((r -= w(x)) <= 0) return x; return items[items.length - 1]; };
  function sample() {
    for (let tries = 0; tries < 200; tries++) {
      const ch = champs[champs.indexOf(pickW(champs, c => m.champ[champs.indexOf(c)]))];
      const have = {}; have[ch.name] = 1; let n = 1, sig = ch.supertype === 'Signature' ? 1 : 0;
      for (let g = 0; n < 40 && g < 4000; g++) {
        const c = pickW(pool, c => Math.max(0.02, m.card[c.name]) * ((have[c.name] || 0) < 3 ? 1 : 0) * (c.supertype === 'Signature' && sig >= 3 ? 0 : 1) + 1e-9);
        if ((have[c.name] || 0) >= 3 || (c.supertype === 'Signature' && sig >= 3)) continue;
        have[c.name] = (have[c.name] || 0) + 1; n++; if (c.supertype === 'Signature') sig++;
      }
      const k = pickW(m.rune.map((_, i) => i), i => m.rune[i]), runes = {}; runes[doms[0]] = k; if (doms[1]) runes[doms[1]] = 12 - k;
      const bfs = []; while (bfs.length < 3) { const b = pickW(bfPool, b => (bfs.includes(b.name) ? 0 : m.bf[b.name]) + 1e-9).name; if (!bfs.includes(b)) bfs.push(b); }
      const s = { id, name: id, legend: leg.name, champion: ch.name, runes, bfs, list: Object.keys(have).map(nm => [have[nm], nm]) };
      if (RT.validateDeck(s).ok) return s;
    }
    throw new Error('could not sample a legal deck');
  }
  function modeDeck() {   // most likely deck under the model
    const ch = champs[m.champ.indexOf(Math.max(...m.champ))];
    const have = {}; have[ch.name] = 1; let n = 1;
    const order = pool.slice().sort((a, b) => m.card[b.name] - m.card[a.name]);
    for (let pass = 0; pass < 3 && n < 40; pass++) for (const c of order) {
      if (n >= 40) break; const want = Math.round(m.card[c.name] + (c.name === ch.name ? 0 : 0)) - pass; if ((have[c.name] || 0) >= 3 || want <= (have[c.name] || 0) - 0) continue;
      have[c.name] = (have[c.name] || 0) + 1; n++;
    }
    for (const c of order) { while (n < 40 && (have[c.name] || 0) < 3) { have[c.name] = (have[c.name] || 0) + 1; n++; } }
    const k = m.rune.indexOf(Math.max(...m.rune)), runes = {}; runes[doms[0]] = k; if (doms[1]) runes[doms[1]] = 12 - k;
    const bfs = Object.keys(m.bf).sort((a, b) => m.bf[b] - m.bf[a]).slice(0, 3);
    const s = { id, name: id, legend: leg.name, champion: ch.name, runes, bfs, list: Object.keys(have).map(nm => [have[nm], nm]) };
    return RT.validateDeck(s).ok ? s : null;
  }

  const ws = Array.from({ length: W }, () => cp.fork(__filename, ['--worker']));
  let nextId = 0, games = 0; const pending = new Map();
  ws.forEach(w => w.on('message', msg => { const p = pending.get(msg.id); pending.delete(msg.id); p(msg.out); }));
  const runJobs = (specs, jobs) => {
    const chunks = Array.from({ length: W }, () => []); jobs.forEach((j, i) => { j.ix = i; chunks[i % W].push(j); });
    return Promise.all(chunks.map((ch, wi) => ch.length ? new Promise(res => { const qid = nextId++; pending.set(qid, res); ws[wi].send({ id: qid, specs, jobs: ch }); }) : []))
      .then(parts => { const r = new Array(jobs.length); chunks.forEach((ch, wi) => ch.forEach((j, k) => { r[j.ix] = parts[wi][k]; })); return r; });
  };
  // n games per deck against opponents drawn by systematic sampling of the field weights (same draws for every deck)
  async function score(specs, n, base) {
    const opps = [], ids = field.map(d => d.id); let acc = rng();
    for (let k = 0; k < n; k++) { let x = ((acc + k) / n) % 1, o = ids[ids.length - 1]; for (const d of ids) { if ((x -= wt[d]) < 0) { o = d; break; } } opps.push(o); }
    const jobs = []; specs.forEach((s, si) => opps.forEach((o, k) => jobs.push({ s: si, opp: o, seat: k % 2, seed: seedFor(base, k) })));
    const res = await runJobs(specs, jobs); games += jobs.length;
    return specs.map((_, si) => { let t = 0; jobs.forEach((j, i) => { if (j.s === si) t += res[i]; }); return t / n; });
  }

  const t0 = Date.now(), hist = [], seen = [];
  let base = 5000;
  for (let g = 0; g < GENS; g++) {
    const decks = Array.from({ length: POP }, sample), sc = await score(decks, NG, base++);
    const ord = sc.map((v, i) => i).sort((a, b) => sc[b] - sc[a]), el = ord.slice(0, ELITE).map(i => decks[i]);
    decks.forEach((d, i) => seen.push({ d, v: sc[i], g }));
    // update towards the elites
    const cnt = {}; pool.forEach(c => { cnt[c.name] = 0; }); el.forEach(d => d.list.forEach(e => { cnt[e[1]] += e[0] / ELITE; }));
    pool.forEach(c => { m.card[c.name] = (1 - ALPHA) * m.card[c.name] + ALPHA * cnt[c.name]; });
    champs.forEach((c, i) => { m.champ[i] = (1 - ALPHA) * m.champ[i] + ALPHA * el.filter(d => d.champion === c.name).length / ELITE; });
    m.rune = m.rune.map((p, k) => (1 - ALPHA) * p + ALPHA * el.filter(d => d.runes[doms[0]] === k).length / ELITE + 0.002);
    const bc = {}; el.forEach(d => d.bfs.forEach(b => { bc[b] = (bc[b] || 0) + 1 / ELITE; }));
    bfPool.forEach(b => { m.bf[b.name] = (1 - ALPHA) * m.bf[b.name] + ALPHA * (bc[b.name] || 0) * 3 / 3 + 0.01; });
    const mean = sc.reduce((s, x) => s + x, 0) / POP;
    const top = pool.slice().sort((a, b) => m.card[b.name] - m.card[a.name]).slice(0, 14).map(c => `${c.name} ${m.card[c.name].toFixed(1)}`);
    hist.push({ gen: g, mean, best: sc[ord[0]], eliteMean: ord.slice(0, ELITE).reduce((s, i) => s + sc[i], 0) / ELITE });
    console.log(`gen ${g}: mean ${(100 * mean).toFixed(1)}%, elite ${(100 * hist[g].eliteMean).toFixed(1)}%, best ${(100 * sc[ord[0]]).toFixed(1)}%  [${((Date.now() - t0) / 1000).toFixed(0)}s, ${games} games]`);
    console.log(`   champ ${champs.map((c, i) => c.name.split(' - ')[1] + ' ' + m.champ[i].toFixed(2)).join(', ')}; runes ${doms[0]} ${m.rune.indexOf(Math.max(...m.rune))}; bfs ${Object.keys(m.bf).sort((a, b) => m.bf[b] - m.bf[a]).slice(0, 4).join(', ')}`);
    console.log(`   top: ${top.join('; ')}`);
  }
  // final: model's mode deck + the best decks seen in the last generations, re-scored on fresh seeds
  const cands = [], md = modeDeck(); if (md) cands.push(md);
  seen.filter(x => x.g >= GENS - 3).sort((a, b) => b.v - a.v).slice(0, 7).forEach(x => cands.push(x.d));
  const fsc = await score(cands, NF, 777777);
  const bi = fsc.indexOf(Math.max(...fsc)), best = cands[bi];
  cands.forEach((c, i) => console.log(`final ${i === 0 && md ? 'mode ' : 'elite'} ${(100 * fsc[i]).toFixed(1)}%`));
  console.log(`best ${(100 * fsc[bi]).toFixed(1)}% (${NF} games)\n` + RT.deckToText(best));
  const out = arg('--out', path.join(__dirname, 'data/sim', `cem_${id}.json`));
  fs.writeFileSync(out, JSON.stringify({ legend: leg.name, field: wt, params: { GENS, POP, ELITE, NG, ALPHA, NF }, games, seconds: (Date.now() - t0) / 1000, history: hist,
    model: { card: m.card, champ: Object.fromEntries(champs.map((c, i) => [c.name, m.champ[i]])), rune: m.rune, bf: m.bf },
    finalists: cands.map((c, i) => ({ score: fsc[i], deck: c })),
    results: [{ id, best, log: [`cross-entropy build (${GENS} generations of ${POP} decks): ${(100 * fsc[bi]).toFixed(1)}% over ${NF} games`] }] }, null, 1) + '\n');
  console.log(`done: ${games} games in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${path.relative(ROOT, out)}`);
  ws.forEach(w => w.kill());
}
if (process.argv.includes('--worker')) worker(); else main();
