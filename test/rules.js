// Checks rules fixed after the Core Rules audit (rule numbers from the official Core Rules, 2026-10-09). Usage: node test/rules.js
'use strict';
const RT = require('../src/engine.js');
RT.loadCards(require('../src/cards.json'));
const card = n => { const c = RT.cards().find(x => x.name === n); if (!c) throw new Error('no card ' + n); return c; };
let fails = 0, iid = 600000;
const pass = async req => req.type === 'confirm' ? false : req.type === 'choice' ? (req.optional ? null : 0) : (req.auto != null ? req.auto : req.cands[0]);
function unit(G, pi, name, loc, ready = true) { const u = { G, uid: ++iid, iid: ++iid, c: card(name), owner: pi, ctrl: pi, loc, ex: !ready, damage: 0, buff: 0, temp: 0, tempAssault: 0, stun: 0, equips: [] }; G.units.push(u); return u; }
function check(name, ok, G) { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) { fails++; if (G) console.log('   log: ' + G.log.slice(-12).map(l => l.t).join(' | ')); } }
async function fresh(opts) {
  const G = await RT.newGame(RT.DECKS[0], RT.DECKS[1], Object.assign({ human: 0, ask: pass }, opts || {}));
  G.active = 0; G.units.length = 0; G.log.length = 0;
  for (const p of G.players) { p.hand = []; p.hidden = []; p.runes = []; for (let i = 0; i < 8; i++) p.runes.push({ d: i % 2 ? 'Chaos' : 'Order', ex: false }); }
  return G;
}
(async () => {
  let G, u, p;
  // 424.1.a.2: a stun ends at the end of the turn it was applied
  G = await fresh(); u = unit(G, 1, 'Scuttle Crab', 'base'); u.stun = 1; await RT.endTurn(G);
  check('Stun ends at the end of the turn (424.1.a.2)', !u.stun, G);
  // 811.1.b / 356.1.b.1: playing from face down ignores the base Energy and Power cost
  const sw = card('Switcheroo'); G = await fresh();
  const hc = RT.cardCost(sw, false, G, 0, 'hidden');
  check('Hidden card from face down costs no energy and no power (811.1.b)', hc.energy === 0 && hc.power === 0, G);
  // 719.5 / 459.1: Equipment detaches and is recalled to base when its unit dies
  G = await fresh(); p = G.players[0]; u = unit(G, 0, 'Scuttle Crab', 'base');
  const eq = { iid: ++iid, c: card('Long Sword') }; u.equips.push(eq); u.damage = 9;
  const before = p.gear.length; await RT.killUnitForTest(G, u);
  check('Equipment returns to base when its unit dies (719.5)', p.gear.length === before + 1 && p.trash.indexOf(eq) < 0, G);
  // 432.3: with deck and trash both empty, burn out repeats (1 point each time) until the opponent wins
  G = await fresh(); p = G.players[0]; p.deck = []; p.trash = []; RT.drawForTest(G, 0);
  check('Burn Out with an empty trash repeats until the opponent wins (432.3)', G.winner === 1, G);
  // 345: the attacker acts first in a showdown
  G = await fresh(); const order = [];
  G.ask = async (req, pi) => { if (req.type === 'choice' && /Showdown/.test(req.title)) order.push(pi); return pass(req); };
  G.human = 0; G.players[0].hand = [{ iid: ++iid, c: card('Discipline') }];
  G.players[1].hidden = []; G.players[1].hand = [{ iid: ++iid, c: card('Discipline') }];
  unit(G, 0, 'Stellacorn Herder', 'base'); unit(G, 1, 'Scuttle Crab', 0); G.bfs[0].ctrl = 1;
  await RT.moveUnits(G, 0, [G.units[0].uid], 0);
  check('Attacker gets the first showdown action (345)', order[0] === 0, G);
  // 316.8.b.1 / 348.2: moving onto an empty battlefield opens a showdown the opponent can answer
  G = await fresh(); let asked = false;
  G.human = 1; G.ask = async (req, pi) => { if (pi === 1 && req.type === 'choice' && /Showdown/.test(req.title)) asked = true; return pass(req); };
  G.players[1].hand = [{ iid: ++iid, c: card('Gust') }]; u = unit(G, 0, 'Stellacorn Herder', 'base');
  await RT.moveUnits(G, 0, [u.uid], 0);
  check('Opponent may respond before an empty battlefield is conquered (348.2)', asked && G.bfs[0].ctrl === 0, G);
  // 812.1.b.1: Legion counts only your own cards
  G = await fresh(); G.playedBy = [0, 1];
  check("Legion ignores the opponent's cards (812.1.b.1)", RT.cardCost(card('Noxus Hopeful'), false, G, 0, 'hand').energy === (card('Noxus Hopeful').energy || 0), G);
  // Star Spring: only the first non-token unit a player plays there each turn may send another unit home
  const spring = async (pre) => {
    const G = await fresh(); let asks = 0;
    G.ask = async (req) => { if (/Star Spring/.test(req.title || '')) asks++; return pass(req); };
    G.bfs[0].c = card('Star Spring'); G.bfs[0].ctrl = 0;
    if (pre) unit(G, 0, 'Scuttle Crab', 0);
    for (const n of ['Lonely Poro', 'Scuttle Crab']) { const h = { iid: ++iid, c: card(n) }; G.players[0].hand.push(h); await RT.playCard(G, 0, h.iid, { loc: 0 }); }
    return { G, asks };
  };
  let sp = await spring(false);
  check('Star Spring: a second unit played the same turn does not trigger it', sp.asks === 0 && RT.unitsAt(sp.G, 0, 0).length === 2, sp.G);
  sp = await spring(true);
  check('Star Spring: the first unit played next to another unit offers the move once', sp.asks === 1, sp.G);
  // LeBlanc's legend: the player chooses which card to discard
  G = await fresh(); let lbAsked = null;
  G.ask = async (req) => { if (req.type === 'choice' && /discard/i.test(req.text || '')) { lbAsked = req.options.slice(); return req.options.indexOf('Ruined Rex'); } return req.type === 'confirm' ? true : pass(req); };
  G.players[0].legend.c = card('LeBlanc - Deceiver'); G.players[0].legend.exhausted = false;
  G.players[0].hand = [{ iid: ++iid, c: card('Soaring Scout') }, { iid: ++iid, c: card('Ruined Rex') }];
  unit(G, 0, 'Scuttle Crab', 0); G.bfs[0].ctrl = 0;
  await RT.leblancForTest(G, 0, { loc: 0 });
  check("LeBlanc legend asks which card to discard", lbAsked && lbAsked.length === 2 && G.players[0].trash.some(x => x.c.name === 'Ruined Rex') && G.players[0].hand.some(x => x.c.name === 'Soaring Scout'), G);
  // Mordekaiser's legend: the player picks the banished card; the power pays a unit's power cost (saving a rune)
  // and can't be spent on anything else, even right after the UI checked which cards are playable
  G = await fresh(); let mAsked = null; p = G.players[0];
  G.ask = async (req) => { if (req.type === 'choice' && /banish/i.test(req.text || '')) { mAsked = req.options.slice(); return req.options.indexOf('Vanguard Captain'); } return pass(req); };
  p.legend.c = card('Mordekaiser - Iron Revenant'); p.legend.exhausted = false;
  p.trash = [{ iid: ++iid, c: card('Carrion Dredger') }, { iid: ++iid, c: card('Vanguard Captain') }];
  p.runes = [0, 1, 2, 3, 4].map(() => ({ d: 'Order', ex: false }));
  const sm = { iid: ++iid, c: card('Spectral Matron') }; p.hand = [sm, { iid: ++iid, c: card('Hidden Blade') }];
  await RT.useLegend(G, 0, 0, []);
  RT.canPlay(G, 0, sm.iid, false);   // a UI check on a unit must not leave the unit/gear-only power spendable elsewhere
  G.bfs[0].ctrl = 0; RT.hideCard(G, 0, p.hand[1].iid, 0);
  const keptPool = p.poolPowerUG === 1, runesBefore = p.runes.length;
  await RT.playCard(G, 0, sm.iid, {});
  check("Mordekaiser legend: you pick the banish, its power is for units/gear only and pays Spectral Matron",
    mAsked && mAsked.length === 2 && !p.trash.some(x => x.c.name === 'Vanguard Captain') && keptPool && p.poolPowerUG === 0 && runesBefore - p.runes.length === 1, G);

  // Equipment abilities (text restored from riftbound.gg): Guardian Angel saves the unit, Brutalizer's fresh bonus
  G = await fresh(); u = unit(G, 0, 'Lonely Poro', 'base'); const ga = { iid: ++iid, c: card('Guardian Angel'), owner: 0, ex: false }; u.equips.push(ga);
  unit(G, 1, 'Mega-Mech', 0); G.bfs[0].ctrl = 1;
  await RT.moveUnits(G, 0, [u.uid], 0);
  check('Guardian Angel: the unit survives, healed, exhausted and recalled; the Angel is killed', !u.dead && u.loc === 'base' && u.ex && !u.damage && !u.equips.length && G.players[0].trash.some(x => x.c.name === 'Guardian Angel'), G);
  G = await fresh(); u = unit(G, 0, 'Lonely Poro', 'base'); const br = { iid: ++iid, c: card('Brutalizer'), owner: 0, ex: false, attachTurn: G.turnNo }; u.equips.push(br);
  const fresh3 = RT.might(u); br.attachTurn = G.turnNo - 1;
  check('Brutalizer: +2 more Might on the turn it was attached', fresh3 - RT.might(u) === 2, G);
  // Temporal Breach: the banished unit is played again at the same location, unless that is Rockfall Path (units can't be played there)
  for (const [bf, back] of [['Rockfall Path', false], ['Seat of Power', true]]) {
    G = await fresh(); p = G.players[0]; G.bfs[0].c = card(bf); G.players[1].hand = [];
    const foe = unit(G, 1, 'Stellacorn Herder', 0); G.bfs[0].ctrl = 1;
    const tb = { iid: ++iid, c: card('Temporal Breach') }; p.hand = [tb]; p.runes.forEach(r => { r.d = 'Mind'; });
    await RT.playCard(G, 0, tb.iid, { targets: [foe.uid] });
    const again = G.units.some(x => x.ctrl === 1 && x.c.name === 'Stellacorn Herder' && x.loc === 0), cast = G.log.some(l => /banishes Stellacorn Herder/.test(l.t));
    check(`Temporal Breach at ${bf}: the unit ${back ? 'is played again there' : 'stays banished'}`, cast && again === back, G);
  }
  // Baron Nashor: adds the Baron Pit battlefield, enters there and conquers it; units can move to the Pit from anywhere
  G = await fresh(); p = G.players[0]; G.players[1].hand = [];
  p.runes = []; for (let i = 0; i < 14; i++) p.runes.push({ d: i % 2 ? 'Chaos' : 'Calm', ex: false });
  const bn = { iid: ++iid, c: card('Baron Nashor') }; p.hand = [bn]; const pts0 = p.points;
  await RT.playCard(G, 0, bn.iid, {});
  const pit = G.bfs.findIndex(b => b.c.name === 'Baron Pit'), baron = G.units.find(x => x.c.name === 'Baron Nashor');
  check('Baron Nashor adds the Baron Pit and enters there', pit === 2 && baron && baron.loc === pit, G);
  check('Baron Nashor conquers the Baron Pit (1 point)', G.bfs[pit] && G.bfs[pit].ctrl === 0 && p.points === pts0 + 1, G);
  const runner = unit(G, 0, 'Scuttle Crab', 0); runner.ex = false;
  check('Units can move to the Baron Pit from another battlefield', RT.canMove(G, runner, pit), G);
  // Baron Nashor played from the trash by The Harrowing still adds the Pit and enters there
  G = await fresh(); p = G.players[0]; G.players[1].hand = [];
  p.runes = []; for (let i = 0; i < 16; i++) p.runes.push({ d: 'Chaos', ex: false });
  p.trash = [{ iid: ++iid, c: card('Baron Nashor') }];
  const hw = { iid: ++iid, c: card('The Harrowing') }; p.hand = [hw];
  await RT.playCard(G, 0, hw.iid, {});
  const pit2 = G.bfs.findIndex(b => b.c.name === 'Baron Pit'), baron2 = G.units.find(x => x.c.name === 'Baron Nashor');
  check('Baron Nashor from The Harrowing adds the Baron Pit and enters there', pit2 === 2 && baron2 && baron2.loc === pit2, G);
  // Sprite Fountain: when it dies (Temporary), the Sprite its Deathknell makes survives the same cleanup
  G = await fresh(); p = G.players[0]; G.players[1].hand = [];
  p.runes = []; for (let i = 0; i < 6; i++) p.runes.push({ d: 'Mind', ex: false });
  const sf = { iid: ++iid, c: card('Sprite Fountain') }; p.hand = [sf];
  await RT.playCard(G, 0, sf.iid, {});
  await RT.endTurn(G); G.active = 1; await RT.endTurn(G);
  const sprites = G.units.filter(x => x.ctrl === 0 && x.c.name === 'Sprite' && !x.dead);
  check('Sprite Fountain dying leaves a new Sprite (Deathknell token survives the Temporary cleanup)', p.gear.every(g => g.c.name !== 'Sprite Fountain') && sprites.length === 1, G);
  // Sprite Fountain makes exactly one Sprite when played (the parsed play effect must not be doubled by a script)
  G = await fresh(); p = G.players[0]; G.players[1].hand = [];
  p.runes = []; for (let i = 0; i < 6; i++) p.runes.push({ d: 'Mind', ex: false });
  const sf2 = { iid: ++iid, c: card('Sprite Fountain') }; p.hand = [sf2];
  await RT.playCard(G, 0, sf2.iid, {});
  check('Sprite Fountain makes one Sprite when played', G.units.filter(x => x.ctrl === 0 && x.c.name === 'Sprite' && !x.dead).length === 1, G);
  // ... and its Deathknell also fires when an opponent's removal kills it
  G.active = 1; const o1 = G.players[1]; o1.runes = []; for (let i = 0; i < 6; i++) o1.runes.push({ d: card('Salvage').domain[0], ex: false });
  const sv = { iid: ++iid, c: card('Salvage') }; o1.hand = [sv];
  await RT.playCard(G, 1, sv.iid, {});
  check('Sprite Fountain killed by Salvage leaves a Sprite (Deathknell)', p.gear.length === 0 && G.units.filter(x => x.ctrl === 0 && x.c.name === 'Sprite' && !x.dead).length === 2, G);
  // The Ruination: kill all units (both sides)
  G = await fresh(); p = G.players[0]; G.players[1].hand = [];
  p.runes = []; for (let i = 0; i < 12; i++) p.runes.push({ d: i % 2 ? 'Mind' : 'Order', ex: false });
  unit(G, 0, 'Scuttle Crab', 'base'); unit(G, 1, 'Scuttle Crab', 'base');
  const ru = { iid: ++iid, c: card('The Ruination') }; p.hand = [ru];
  await RT.playCard(G, 0, ru.iid, {});
  check('The Ruination kills all units', G.units.filter(x => !x.dead).length === 0, G);
  // Jinx, Rebel: when you discard, she readies and gets +1 Might this turn
  G = await fresh(); p = G.players[0];
  p.runes = []; for (let i = 0; i < 4; i++) p.runes.push({ d: 'Fury', ex: false });
  const jx = unit(G, 0, 'Jinx - Rebel', 'base', false); const m0 = RT.might(jx);
  p.hand = [{ iid: ++iid, c: card('Scuttle Crab') }];
  const gx = { iid: ++iid, c: card('Get Excited!') }; p.hand.push(gx);
  await RT.playCard(G, 0, gx.iid, {});
  check('Jinx, Rebel readies and gets +1 Might when you discard', !jx.ex && RT.might(jx) === m0 + 1, G);
  // Yasuo, Windrider: the third move in a turn scores 1 point (base -> bf -> bf (Ganking) -> base)
  G = await fresh(); p = G.players[0]; G.units = G.units.filter(x => x.ctrl !== 1);
  const yw = unit(G, 0, 'Yasuo - Windrider', 'base');
  const wind = () => G.log.filter(l => /moved a third time/.test(l.t)).length;
  G.bfs.forEach(b => { b.c = card('Seat of Power'); });   // plain battlefields, so no battlefield rule blocks a move
  const mv = [];
  mv.push((await RT.moveUnits(G, 0, [yw.uid], 0)).ok); yw.ex = false;
  mv.push((await RT.moveUnits(G, 0, [yw.uid], 1)).ok); yw.ex = false;
  const w2 = wind();
  mv.push((await RT.moveUnits(G, 0, [yw.uid], 'base')).ok);
  check('Yasuo, Windrider scores 1 point on his third move in a turn (not before)', mv.every(Boolean) && w2 === 0 && wind() === 1, G);
  // Tideturner's swap is a move for Windrider (third move scores)
  G = await fresh(); p = G.players[0]; G.units = G.units.filter(x => x.ctrl !== 1);
  G.bfs.forEach(b => { b.c = card('Seat of Power'); });
  const yt = unit(G, 0, 'Yasuo - Windrider', 'base');
  await RT.moveUnits(G, 0, [yt.uid], 0); yt.ex = false; await RT.moveUnits(G, 0, [yt.uid], 1);
  p.runes = []; for (let i = 0; i < 4; i++) p.runes.push({ d: 'Calm', ex: false });
  const tt = { iid: ++iid, c: card('Tideturner') }; p.hand = [tt];
  await RT.playCard(G, 0, tt.iid, { targets: [yt.uid] });
  check("Tideturner's swap counts as Windrider's third move", yt.loc === 'base' && G.log.some(l => /moved a third/.test(l.t)), G);
  // The AI finds a three-move turn: Windrider ready at base + Ride the Wind + energy
  G = await fresh(); p = G.players[0]; G.units = G.units.filter(x => x.ctrl !== 1); G.players[1].hand = [];
  G.bfs.forEach(b => { b.c = card('Seat of Power'); });
  const ya = unit(G, 0, 'Yasuo - Windrider', 'base');
  p.runes = []; for (let i = 0; i < 4; i++) p.runes.push({ d: i % 2 ? 'Calm' : 'Chaos', ex: false });
  p.hand = [{ iid: ++iid, c: card('Ride The Wind') }];
  await RT.aiTurn(G, 0);
  check('AI uses Ride the Wind to give Windrider three moves and score', G.log.some(l => /moved a third/.test(l.t)), G);
  // Pakaa Protector: a non-unit on top is trashed and it gets +2 Might; a unit on top is drawn
  G = await fresh(); p = G.players[0]; G.units = G.units.filter(x => x.ctrl !== 1);
  G.bfs.forEach(b => { b.c = card('Seat of Power'); });
  const pk = unit(G, 0, 'Pakaa Protector', 'base'); const pm = RT.might(pk);
  p.deck.unshift({ iid: ++iid, c: card('Defy') }); const hand0 = p.hand.length;
  await RT.moveUnits(G, 0, [pk.uid], 0);
  const ok1 = RT.might(pk) === pm + 2 && p.trash.some(x => x.c.name === 'Defy');
  pk.ex = false; p.deck.unshift({ iid: ++iid, c: card('Scuttle Crab') });
  await RT.moveUnits(G, 0, [pk.uid], 'base');
  check('Pakaa Protector: trashes a non-unit for +2 Might, draws a unit', ok1 && p.hand.some(x => x.c.name === 'Scuttle Crab'), G);
  // Fae Porter brings another unit along (pay 1 Chaos power), and it counts as that unit's move
  G = await fresh({ ask: async r => r.type === 'choice' ? (r.auto != null ? r.auto : 0) : (r.auto != null ? r.auto : (r.cands ? r.cands[0] : true)) }); p = G.players[0]; G.units = G.units.filter(x => x.ctrl !== 1);
  G.bfs.forEach(b => { b.c = card('Seat of Power'); });
  p.runes = [{ d: 'Chaos', ex: false }];
  const fp = unit(G, 0, 'Fae Porter', 'base'); const yb = unit(G, 0, 'Yasuo - Windrider', 'base', false);
  yb.moveTurn = G.turnNo; yb.moveN = 2;
  await RT.moveUnits(G, 0, [fp.uid], 0);
  check('Fae Porter brings Windrider along (his third move scores)', yb.loc === 0 && G.log.some(l => /moved a third/.test(l.t)), G);
  // The Syren moves a unit at a battlefield to base; Kayn takes no damage after moving twice
  G = await fresh(); p = G.players[0]; G.units = G.units.filter(x => x.ctrl !== 1);
  G.bfs.forEach(b => { b.c = card('Seat of Power'); });
  p.runes = [{ d: 'Chaos', ex: false }];
  const sy = { iid: ++iid, c: card('The Syren'), ex: false, loc: 'base' }; p.gear.push(sy);
  const ys = unit(G, 0, 'Yasuo - Windrider', 0); ys.moveTurn = G.turnNo; ys.moveN = 2;
  await RT.useGear(G, 0, sy.iid, 0);
  check('The Syren moves Windrider to base (third move scores)', ys.loc === 'base' && G.log.some(l => /moved a third/.test(l.t)), G);
  const ky = unit(G, 0, 'Kayn - Unleashed', 0); ky.moveTurn = G.turnNo; ky.moveN = 2; ky.damage = 9;
  const kz = unit(G, 0, 'Kayn - Unleashed', 1); kz.moveTurn = G.turnNo; kz.moveN = 1; kz.damage = 9;
  await RT.checkDeaths(G);
  check('Kayn, Unleashed takes no damage after moving twice (dies after one move)', !ky.dead && ky.damage === 0 && kz.dead, G);
  // Moonfall on your own turn: pull an enemy unit (even from its base) to your battlefield, -2 Might, then they fight
  G = await fresh({ ask: async r => r.type === 'choice' ? (r.auto != null ? r.auto : 0) : (r.auto != null ? r.auto : (r.cands ? r.cands[0] : true)) }); p = G.players[0];
  G.bfs.forEach(b => { b.c = card('Seat of Power'); });
  p.runes = []; for (let i = 0; i < 6; i++) p.runes.push({ d: i % 2 ? 'Mind' : 'Chaos', ex: false });
  unit(G, 0, 'Vex - Apathetic', 0); const mfE = unit(G, 1, 'Scuttle Crab', 'base');
  const mfc = { iid: ++iid, c: card('Moonfall') }; p.hand = [mfc];
  await RT.playCard(G, 0, mfc.iid, {});
  check('Moonfall pulls an enemy from its base on your turn and they fight', mfE.dead && G.log.some(l => /Moonfall moves Scuttle Crab/.test(l.t)), G);
  // Sea Monkey: pay 1 more as you play it to buff it
  G = await fresh({ ask: async r => r.type === 'confirm' ? true : pass(r) }); p = G.players[0];
  p.runes = []; for (let i = 0; i < 3; i++) p.runes.push({ d: 'Body', ex: false });
  const smk = { iid: ++iid, c: card('Sea Monkey') }; p.hand = [smk];
  await RT.playCard(G, 0, smk.iid, {});
  const smu = G.units.find(x => x.c.name === 'Sea Monkey');
  check('Sea Monkey: paying 1 more energy buffs it', smu && smu.buff === 1 && p.runes.every(r => r.ex), G);
  // Manila decks: Jhin, Meticulous Killer costs 1 power after a 4+ energy spell; Viktor, Leader makes Recruits; Lingering Animus
  G = await fresh(); p = G.players[0];
  const jmk = card('Jhin - Meticulous Killer');
  const c0 = RT.cardCost(jmk, false, G, 0); p.bigSpellTurn = G.turnNo; const c1 = RT.cardCost(jmk, false, G, 0);
  check('Jhin, Meticulous Killer costs 0 energy + 1 power after a 4+ energy spell', c0.energy > 0 && c1.energy === 0 && c1.power === 1, G);
  G = await fresh(); p = G.players[0]; G.units = [];
  unit(G, 0, 'Viktor - Leader', 'base'); const vv = unit(G, 0, 'Noxus Hopeful', 0);
  await RT.killUnitForTest(G, vv);
  check('Viktor, Leader: a friendly unit dies -> a Recruit enters your base', G.units.some(u => u.c.name === 'Recruit' && u.ctrl === 0 && u.loc === 'base'), G);
  // Jhin legend: four 4+ energy spells banished -> trash them, channel 4, draw 1
  G = await fresh(); p = G.players[0]; p.legend.c = card('Jhin - Virtuoso');
  const spells = []; for (let i = 0; i < 4; i++) { const x = { iid: ++iid, c: card('Rocket Barrage') }; p.trash.push(x); spells.push(x); }
  const r0 = p.runes.length, h0 = p.hand.length;
  for (const x of spells) { p.lastSpellEnergy = 4; await p.legend.c.P.script.on.playSpell(G, 0, { spellCard: x.c }); }
  check('Jhin, Virtuoso: four big spells -> back to trash, channel 4, draw 1', p.trash.length >= 4 && !(p.jhinBanished || []).length && p.runes.length > r0 && p.hand.length === h0 + 1, G);
  // Mel: empowering Applied Researchers empowers the legend; the legend's act gives -2 Might
  G = await fresh(); p = G.players[0]; p.legend.c = card("Mel - Soul's Reflection"); p.legend.exhausted = false; p.legend.used = {};
  p.runes = []; for (let i = 0; i < 3; i++) p.runes.push({ d: 'Mind', ex: false });
  const ar = unit(G, 0, 'Applied Researchers', 'base'); G.active = 0;
  await RT.useUnit(G, 0, ar.uid);
  check('Mel: empowering Applied Researchers empowers the legend', ar.empowered && p.legend.empowered, G);
  // Vi legend: conquer with 3+ excess damage readies a unit
  G = await fresh({ ask: async r => r.type === 'confirm' ? true : pass(r) }); p = G.players[0]; p.legend.c = card('Vi - Piltover Enforcer'); p.legend.exhausted = false;
  const vx = unit(G, 0, 'Noxus Hopeful', 'base', false); G.excess = { turn: G.turnNo, pi: 0, bi: 0, n: 4 };
  await p.legend.c.P.script.on.conquer(G, 0, { loc: 0 });
  check('Vi, Piltover Enforcer: 3+ excess damage on conquer readies a unit', !vx.ex && p.legend.exhausted, G);
  // ---- Dec 2026 audit ----
  // 438.5 / 467.2.c.5: Prevent reduces combat damage (Ki Barrier-style protection works in combat)
  G = await fresh(); u = unit(G, 0, 'Stellacorn Herder', 'base'); u.buff = 1; let dv = unit(G, 1, 'Stellacorn Herder', 0); G.bfs[0].ctrl = 1;
  dv.prevent = { turn: G.turnNo, n: 7 }; await RT.moveUnits(G, 0, [u.uid], 0);
  check('Prevent stops lethal combat damage (438.5)', !dv.dead && G.units.indexOf(dv) >= 0, G);
  // 468.5.d / 473.2.c: re-establishing control of a battlefield already scored this turn is not a conquer
  G = await fresh(); p = G.players[0]; p.scored[0] = true; u = unit(G, 0, 'Stellacorn Herder', 'base'); const ptsS = p.points;
  await RT.moveUnits(G, 0, [u.uid], 0);
  check('No second conquer on a battlefield scored this turn (473.2.c)', G.bfs[0].ctrl === 0 && p.points === ptsS && G.log.some(l => /already scored/.test(l.t)), G);
  // 140-141 / 474: reaching 8 while tied doesn't win
  G = await fresh(); G.players[0].points = 7; G.players[1].points = 8; G.players[1].deck = []; G.players[1].trash = [{ iid: ++iid, c: card('Scuttle Crab') }];
  RT.drawForTest(G, 1);
  check('Tied at 8 points: no winner yet (140-141)', G.players[0].points === 8 && G.winner == null, G);
  // 151.3: [C] on a colorless card is paid with any rune
  G = await fresh(); G.players[0].hand = [{ iid: ++iid, c: card('Neeko - Blending In') }];
  check('Colorless power cost payable with any domain (151.3)', RT.canPlay(G, 0, iid).ok, G);
  // 801.3.a.2: Jayce's modes are a choice, not static keywords; 809.1.b.3: Deflect keeps its value
  check("Jayce, Hammer in Hand has no static Assault/Deflect/Ganking (801.3.a.2)", !card('Jayce, Hammer in Hand').P.kw.assault && !card('Jayce, Hammer in Hand').P.kw.ganking, null);
  check('Deflect 2 is parsed as 2 (809.1.b.3)', card('Ornn - Forge God').P.kw.deflect === 2, null);
  // 812.1.c: Undying Legion needs another card played this turn before it can come back from the trash
  G = await fresh(); G.players[0].trash = [{ iid: ++iid, c: card('Undying Legion') }]; G.players[0].runes.forEach((r, i) => { if (i < 4) r.d = 'Fury'; });
  const ul0 = RT.canPlay(G, 0, iid).ok; G.playedBy[0] = 1; const ul1 = RT.canPlay(G, 0, iid).ok;
  check('Legion: Undying Legion only after another card this turn (812.1.c)', !ul0 && ul1, G);
  console.log(fails ? fails + ' FAILED' : 'all rules checks OK');
  process.exit(fails ? 1 : 0);
})();
