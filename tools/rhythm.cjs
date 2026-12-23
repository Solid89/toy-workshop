/* Gives every section a rhythm: after each finale a breather, tension toward the seventh level, which is the hard one, another breather, and the
   finale. Boards only trade places inside their section, from level 61 on; levels that introduce something and the tenth ones stay where they are.
   node tools/rhythm.cjs [check]   then tools/clock.cjs sets the clocks. Running it again changes nothing. */
const fs = require('node:fs'), path = require('node:path'), DIR = path.join(__dirname, '../content/campaign'), file = n => path.join(DIR, String(n).padStart(3, '0') + '.json');
const {hard} = require('../app/campaign.js'), ORDER = [8, 1, 5, 2, 6, 3, 9, 4, 7];   // places in a section, from the easiest board to the hardest
// How much there is to think about: every drag, and more for every block that must first be moved aside; little luck counts less than a full board.
const weight = e => e.drags.length + 1.6*e.shift + .25*e.level.pieces.length + (e.level.dark ? 3 : 0) + (e.level.misty ? 1.5 : 0);
if (require.main === module) {
  let moved = 0; const check = process.argv[2] === 'check', gap = [];
  for (let s = 60; s < 1000; s += 10) {
    const all = Array.from({length:9}, (_, i) => JSON.parse(fs.readFileSync(file(s+i+1), 'utf8'))), free = all.map((e, i) => e.intro ? 0 : i+1).filter(Boolean), boards = free.map(i => all[i-1]).sort((a, b) => weight(a)-weight(b) || (JSON.stringify(a.level.pieces) < JSON.stringify(b.level.pieces) ? -1 : 1)), places = ORDER.filter(p => free.includes(p));
    places.forEach((p, k) => { const e = boards[k], n = s+p; if (e.level.number === n) return; moved++; if (check) return; const id = 'level-' + String(n).padStart(3, '0'); e.level.id = id; e.level.number = n; e.replay.levelId = id; fs.writeFileSync(file(n), JSON.stringify(e) + '\n'); });
    gap.push(weight(boards.at(-1))/weight(boards[0]));
  }
  console.log(moved + (check ? ' levels out of place' : ' levels moved') + '; the hard board outweighs the easiest by ' + Math.round(100*gap.reduce((a, b) => a+b, 0)/gap.length-100) + '% on average'); if (check && moved) process.exitCode = 1;
}
module.exports = {weight, hard};
