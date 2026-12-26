/* The crowded boards: a bench full of single black and white squares with two ways out, quick to read and a race to clear.
   node tools/crowd.cjs   writes them over the stored levels ending in 6, and takes away any later additions to those. */
const fs = require('node:fs'), path = require('node:path'), G = require('../geometry.js'), {solveDrags} = require('./solver.cjs'), {verifyReplay} = require('./replay.cjs'), shapes = require('./shapes.cjs');
const root = path.resolve(__dirname, '..'), name = n => String(n).padStart(3, '0') + '.json';
// Never a level that is the first to explain something.
const crowded = n => n%10 === 6 && n !== 26 && (n < 200 || n%20 === 16) && !JSON.parse(fs.readFileSync(path.join(__dirname, '../content/campaign', name(n)), 'utf8')).intro;
function make(n) {
  let seed = 9000 + n*31; const rand = () => (seed = (seed*48271)%2147483647)/2147483647, int = (a, b) => a + Math.floor(rand()*(b-a+1));
  for (let i = 0; i < 5; i++) rand();
  const size = n < 30 ? 7 : n < 100 ? 8 : 9, open = Math.max(3, size - 4), half = n%20 === 6, pieces = [];
  const sides = rand() < .5 ? ['top', 'bottom'] : ['left', 'right'];
  const gates = ['white', 'black'].map((color, i) => ({id:'g-'+color, side:sides[i], start:int(1, size-2), span:1, color}));
  // the square before each way out starts empty, and a few more
  const door = g => { const x = g.side === 'left' ? 0 : g.side === 'right' ? size-1 : g.start, y = g.side === 'top' ? 0 : g.side === 'bottom' ? size-1 : g.start; return y*size+x; };
  const free = new Set(gates.map(door)); while (free.size < open+1) free.add(int(0, size*size-1));
  for (let k = 0; k < size*size; k++) {
    const x = k%size, y = Math.floor(k/size); if (free.has(k)) continue;
    // in mixed patches, or a half each with strays
    const white = half ? (y < size/2) !== (rand() < .22) : (Math.floor((x+int(0, 1))/2) + Math.floor(y/2))%2 === 0;
    pieces.push({id:'p'+(pieces.length+1), shape:'o', color:white ? 'white' : 'black', column:x, row:y});
  }
  const level = {schemaVersion:1, id:'level-' + String(n).padStart(3, '0'), world:'world-' + Math.ceil(n/50), number:n, columns:size, rows:size, pieces, gates};
  return level;
}
if (require.main === module) {
  for (let n = 16; n <= 1000; n++) {
    if (!crowded(n)) continue;
    const file = path.join(root, 'content/campaign', name(n)), old = JSON.parse(fs.readFileSync(file, 'utf8')), level = make(n); level.world = old.level.world;
    G.create(level, shapes); const found = solveDrags(level, shapes, {ms:8000}); if (!found) throw Error('no way through level ' + n);
    const replay = {schemaVersion:1, levelId:level.id, moves:found.drags.flat()}, checked = verifyReplay(level, shapes, replay); if (!checked.ok) throw Error(level.id + ' ' + JSON.stringify(checked));
    level.countdownSeconds = Math.ceil(5 + found.drags.length*(n < 30 ? 1.6 : n < 100 ? 1.45 : 1.3));
    fs.writeFileSync(file, JSON.stringify({level, replay, drags:found.drags.map(d => d.length), par:found.drags.length, proven:found.proven, shift:0, intro:null, crowd:true}));
    fs.rmSync(path.join(root, 'content/extras', name(n)), {force:true});
    if (n < 60 || n%100 === 16) console.log(n, level.columns, level.pieces.length, found.drags.length, level.countdownSeconds);
  }
}
module.exports = {make, crowded};
