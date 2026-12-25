/* The solved way through a board, as the game carries it: one drag after another, each the block's number and its legs ("3d1l2"; t is a turn).
   The lightbulb shows the next drag for as long as the board stands somewhere along that way. */
const workshopRoute = (() => {
  const WAY = {u:[0, -1], d:[0, 1], l:[-1, 0], r:[1, 0]};
  function write({replay, drags}) {
    const moves = replay.moves, groups = []; if (drags) { let k = 0; for (const n of drags) groups.push(moves.slice(k, k += n)); } else for (const m of moves) groups.at(-1)?.[0].pieceId === m.pieceId ? groups.at(-1).push(m) : groups.push([m]);
    return groups.map(g => (+g[0].pieceId.slice(1)-1).toString(36) + g.map(m => m.action === 'turn' ? 't' : (m.dx < 0 ? 'l' : m.dx > 0 ? 'r' : m.dy < 0 ? 'u' : 'd') + Math.abs(m.dx || m.dy)).join('')).join(' ');
  }
  const read = text => text.split(' ').map(t => ({id:'p'+(parseInt(t[0], 36)+1), legs:t.slice(1).match(/[udlr]\d+|t/g).map(v => v === 't' ? 'turn' : WAY[v[0]].map(a => a*v.slice(1)))}));
  const stands = engine => engine.snapshot().map(p => [p.id, p.column, p.row, p.color, p.shape].join()).sort().join(';');
  // One drag on an engine: the leg that reaches a gate leaves by it.
  function drag(engine, {id, legs}) {
    for (const [i, leg] of legs.entries()) {
      if (leg === 'turn') { if (!engine.turn(id).ok) return false; continue; }
      const [dx, dy] = leg; let out = i === legs.length-1 && engine.exitPath(id, dx, dy);
      if (!out && i === legs.length-1 && !engine.inspect(id, dx, dy).ok) { engine.flip(); out = engine.exitPath(id, dx, dy); if (!out) engine.flip(); }   // a two-color exit comes round by itself
      const done = out && Math.abs(dx+dy) >= out.distance ? engine.exit(id, dx, dy) : engine.move(id, dx, dy); if (!done.ok) return false;
    }
    engine.countDrag(); return true;
  }
  // The next drag from where `now` stands, or null when it is off the way. `fresh` is an engine on the same board, untouched.
  function next(text, fresh, now) {
    const want = stands(now);
    for (const step of read(text)) { if (stands(fresh) === want) return step; if (!drag(fresh, step)) return null; }
    return null;
  }
  return {write, read, next, drag};
})();
if (typeof module !== 'undefined') module.exports = workshopRoute;
