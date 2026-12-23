/* The daily puzzles: boards made by tools/forge.cpp that are in no world of the campaign. Each solution is replayed in the real engine, the
   clock is set as for a level of its kind, and the boards are put in an order that mixes small and large, easy and hard.
   node tools/daily.cjs from-dir [from-dir …]   writes content/daily. `needs` is the level that introduces the latest kind of block on it. */
const fs = require('node:fs'), path = require('node:path'), {verifyReplay} = require('./replay.cjs'), shapes = require('./shapes.cjs'), clock = require('./clock.cjs'), {fair} = require('./rules.cjs'), {weight} = require('./rhythm.cjs'), {finger} = require('./finger.cjs');
const KIND = {movement:5, thaw:9, crate:20, screwed:26, driver:26, keyId:51, lockId:51, inner:61, bonus:126, wrap:151, order:201, raw:251, turns:301, alarm:501, tied:651, core:751, gold:851};
const awkward = e => { try { finger(e); return null; } catch (x) { return 'a finger cannot do it: ' + String(x.message).split('\n')[0]; } };
function needs(l) {
  const seen = [1]; for (const p of l.pieces) { for (const k in KIND) if (p[k]) seen.push(KIND[k]); if (p.color === 'rainbow') seen.push(601); } for (const g of l.gates) { if (g.opens) seen.push(14); if (g.swap) seen.push(451); if (g.lockId) seen.push(701); }
  if (l.posts) seen.push(101); if (l.pots) seen.push(251); if (l.button) seen.push(351); if (l.ratchets) seen.push(401); if (l.dark) seen.push(551); if (l.misty) seen.push(901); if (l.crates?.some(c => c.width*c.height > 4)) seen.push(801); return Math.max(...seen);
}
if (require.main === module) {
  const out = path.join(__dirname, '../content/daily'), old = new Set(fs.readdirSync(path.join(__dirname, '../content/campaign')).filter(f => f.endsWith('.json')).map(f => JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, '../content/campaign', f), 'utf8')).level.pieces))), good = [], bad = [];
  for (const dir of process.argv.slice(2)) for (const f of fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a)-parseInt(b))) {
    let e; try { e = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { bad.push(f + ' unreadable'); continue; } const r = verifyReplay(e.level, shapes, e.replay), why = !r.ok ? r.reason : fair(e) || (old.has(JSON.stringify(e.level.pieces)) ? 'already a level' : null) || awkward(e); if (why) { bad.push(dir + '/' + f + ' ' + why); continue; }
    const n = e.level.number; old.add(JSON.stringify(e.level.pieces)); e.level.countdownSeconds = clock.seconds(n%10 ? n : n+1, e.drags.length, e.shift, e.level); e.needs = needs(e.level); e.intro = null; good.push(e);
  }
  // seven to a week, from an easy Monday to a hard one at the end: each week takes one board from every seventh of the whole pile
  good.sort((a, b) => weight(a)-weight(b)); const part = Math.ceil(good.length/7), list = []; for (let i = 0; i < part; i++) for (let k = 0; k < 7; k++) { const e = good[k*part+(i*37+k*11)%part]; if (e) list.push(e); }
  fs.rmSync(out, {recursive:true, force:true}); fs.mkdirSync(out, {recursive:true}); list.forEach((e, i) => { const n = i+1, id = 'level-' + String(n).padStart(3, '0'); Object.assign(e.level, {id, number:n, world:'world-' + Math.ceil(n/50)}); e.replay.levelId = id; fs.writeFileSync(path.join(out, String(n).padStart(3, '0') + '.json'), JSON.stringify(e) + '\n'); });
  console.log(list.length + ' daily puzzles' + (bad.length ? ', ' + bad.length + ' refused: ' + bad.slice(0, 6).join('; ') : '')); if (list.length !== good.length) throw Error('some were lost in the order');
}
module.exports = {needs};
