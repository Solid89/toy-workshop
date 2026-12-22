/* How the twenty worlds compare: average blocks, moves in the stored solution, clock and board, and what each brings that is new.
   node tools/world-table.cjs   prints the table used in docs/REVIEW.md */
const fs = require('node:fs'), path = require('node:path'), geometry = require('../geometry.js'), shapes = require('./shapes.cjs'), {WORLDS} = require('../app/campaign.js');
const NEW = ['arrows, ice, closed exits, crates, screws', 'keys and locks, blocks in blocks', 'posts, clock blocks', 'wrapped blocks', 'parade blocks', 'bare wood and paint', 'turning blocks', 'button and bars', 'one-way squares', 'two-color exits', 'alarm blocks', 'lights out', 'rainbow blocks', 'tied blocks', 'padlocked exits', 'nesting dolls', 'big crates', 'golden blocks', 'steamed-up exits', 'all of it together'];
console.log('| World | Blocks | Moves | Seconds | Seconds a move | Board filled | New |\n|---|---|---|---|---|---|---|');
for (let w = 0; w < 20; w++) {
  let blocks = 0, moves = 0, secs = 0, full = 0; for (let n = w*50+1; n <= w*50+50; n++) { const {level:L, drags} = JSON.parse(fs.readFileSync(path.join(__dirname, '../content/campaign', String(n).padStart(3, '0') + '.json'))); blocks += L.pieces.length; moves += drags.length; secs += L.countdownSeconds; full += L.pieces.reduce((k, p) => k+geometry.occupiedCells(p, shapes).length, 0)/(L.columns*L.rows); }
  console.log(`| ${w+1} ${WORLDS[w]} | ${(blocks/50).toFixed(0)} | ${(moves/50).toFixed(0)} | ${(secs/50).toFixed(0)} | ${(secs/moves).toFixed(1)} | ${(100*full/50).toFixed(0)}% | ${NEW[w]} |`);
}
