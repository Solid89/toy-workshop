/* All 1000 levels as short texts, one line each, and the way back to a full level (tools/pack-levels.cjs writes the lines from content/campaign).
   A line: intro|par|columns rows|seconds|gates|blocks|board, where a capital letter starts each special property. */
const workshopLevels = (() => {
  const COLORS = {r:'red', b:'blue', g:'green', y:'yellow', p:'purple', w:'wood', n:'rainbow', m:'white', k:'black'}, SHAPES = ['o','h2','v2','h3','v3','a','b','c','d','q','t','i','z','s','x'], SIDES = {t:'top', b:'bottom', l:'left', r:'right'};
  const MOVES = {h:'horizontal', v:'vertical', u:'up', d:'down', l:'left', r:'right'}, KEYS = {b:'brass', 1:'k1', 2:'k2'};
  const color = v => COLORS[v], number = Number, yes = () => true, key = v => KEYS[v];
  const PIECE = {M:['movement', v => MOVES[v]], T:['thaw', number], C:['crate', () => 'box'], D:['driver', yes], S:['screwed', yes], K:['keyId', key], L:['lockId', key], I:['inner', color], X:['core', color], G:['gold', yes], B:['bonus', number], W:['wrap', number], O:['order', number], R:['raw', yes], U:['turns', yes], A:['alarm', number], E:['tied', v => 'r'+v], Y:['lifted', yes], F:['fuse', number]};
  const GATE = {O:['opens', number], S:['swap', color], L:['lockId', key], R:['rests', yes]};
  const props = (o, text, table) => { for (const [, k, v] of text.matchAll(/([A-Z])([^A-Z]*)/g)) o[table[k][0]] = table[k][1](v); return o; };
  const items = text => text ? text.split(' ') : [];
  function decode(line, n) {
    const [intro, par, size, seconds, gates, pieces, board] = line.split('|');
    const level = {schemaVersion:1, id:'level-' + String(n).padStart(3, '0'), world:'world-' + Math.ceil(n/50), number:n, columns:+size[0], rows:+size[1],
      pieces:items(pieces).map((t, i) => props({id:'p'+(i+1), shape:SHAPES[parseInt(t[1], 36)], color:COLORS[t[0]], column:+t[2], row:+t[3]}, t.slice(4), PIECE)),
      gates:items(gates).map(t => props({id:'g-'+COLORS[t[0]], side:SIDES[t[1]], start:+t[2], span:+t[3], color:COLORS[t[0]]}, t.slice(4), GATE)), countdownSeconds:+seconds};
    const list = (k, v) => (level[k] ??= []).push(v);
    for (const t of items(board)) { const [x, y] = [+t[1], +t[2]], at = {column:x, row:y};
      if (t[0] === 'C') list('crates', {id:'box', column:x, row:y, width:+t[3], height:+t[4], open:+t[5]}); else if (t[0] === 'P') list('posts', [x, y]); else if (t[0] === 'Q') list('pots', {...at, color:COLORS[t[3]]});
      else if (t[0] === 'N') level.button = at; else if (t[0] === 'F') list('barriers', [x, y]); else if (t[0] === 'V') list('ratchets', {...at, way:MOVES[t[3]]}); else if (t[0] === 'H') list('holes', [x, y]); else if (t[0] === 'U') level.lift = {...at, width:+t[3], height:+t[4]}; else if (t[0] === 'J') level.news = t.slice(1); else if (t[0] === 'Z') level.dark = true; else if (t[0] === 'Y') level.misty = true; }
    return {level, par:+par, intro:intro || null};
  }
  return {decode, COLORS, SHAPES, SIDES, MOVES, KEYS};
})();
if (typeof module !== 'undefined') module.exports = workshopLevels;
