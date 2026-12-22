/* Free dragging: a held block follows the finger in any direction, slides along whatever it touches,
   eases into gaps, and is drawn into its own exit. Arrow blocks keep to their arrows, a block on a rope brings the other along,
   and one-way squares only let blocks in along their arrow. The engine still validates every commit. */
const workshopGlide = (() => {
  const SLACK = .06, STEP = .1, CATCH = .45;                 // cells: collision forgiveness, sweep step, gap-finding reach
  const PULL_FROM = 1.1, TAKE_AT = .5, INTENT = .2, ALIGNED = .35;
  const TUG = .7;                                            // how far the finger must pull past a stuck partner before the rope gives
  const REACH = .85, DRAW = .22;                             // how far to the side an exit reaches for its block, and how much it shifts it per touch update
  const LANDED = .3;                                         // how close to a square counts as standing on it, for paint and buttons
  const DIRS = [[-1,0],[1,0],[0,-1],[0,1]], WAYS = {left:[-1,0], right:[1,0], up:[0,-1], down:[0,1]};
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v)), whole = v => Math.round(v) || 0;
  function create(engine, shapes, cellsFor) {
    let held = null;
    const find = id => engine.snapshot().find(p => p.id === id);
    // What moves: the block, anything tied to it, and how far each may go. `lim` is the block's own reach, `stay` that of the whole load.
    function load(h) {
      const piece = find(h.id), other = engine.partner?.(h.id), mate = other && find(other), own = cellsFor(piece, shapes), m = piece.movement;
      const reach = cells => { const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]); return {l:-Math.min(...xs), r:engine.columns-1-Math.max(...xs), t:-Math.min(...ys), b:engine.rows-1-Math.max(...ys)}; };
      const cells = mate ? [...own, ...cellsFor(mate, shapes)] : own, stay = reach(cells);
      if (m === 'horizontal' || m === 'left' || m === 'right') stay.t = stay.b = 0;
      if (m === 'vertical' || m === 'up' || m === 'down') stay.l = stay.r = 0;
      if (m === 'left') stay.r = 0; if (m === 'right') stay.l = 0; if (m === 'up') stay.b = 0; if (m === 'down') stay.t = 0;
      Object.assign(h, {piece, cells, stay, ids:mate ? [h.id, other] : [h.id], who:[{piece, lim:reach(own)}, ...mate ? [{piece:mate, lim:reach(cellsFor(mate, shapes))}] : []]});
    }
    function begin(id, x, y) {
      if (held || !find(id) || engine.isLocked(id) || engine.isFrozen(id) || engine.isScrewed(id) || ![x,y].every(Number.isFinite)) return false;
      held = {id, x, y, px:0, py:0, tx:0, ty:0, drawn:0, path:[]}; load(held); return true;
    }
    // The squares the load would cover here.
    function under(px, py) {
      const got = new Set();
      for (const [cx,cy] of held.cells) { const x0 = Math.floor(cx+px+SLACK), x1 = Math.floor(cx+px+1-SLACK), y0 = Math.floor(cy+py+SLACK), y1 = Math.floor(cy+py+1-SLACK); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) got.add(y*16+x); }
      return got;
    }
    function free(px, py) {
      const h = held; if (px < h.stay.l || px > h.stay.r || py < h.stay.t || py > h.stay.b) return false;
      let was = null;
      for (const k of under(px, py)) {
        const x = k%16, y = k >> 4, v = engine.at(x, y); if (v !== null && !h.ids.includes(v)) return false;
        if (engine.barred?.(x, y)) { was ??= under(h.px, h.py); if (!was.has(k)) return false; }
        const way = engine.ratchetAt?.(x, y); if (way) { was ??= under(h.px, h.py); if (!was.has(k)) { const [wx,wy] = WAYS[way], mx = px-h.px, my = py-h.py; if (mx*wx+my*wy <= 1e-9 || Math.abs(mx*wy)+Math.abs(my*wx) > 1e-9) return false; } }
      }
      return true;
    }
    function update(x, y) {
      if (!held || ![x,y].every(Number.isFinite)) return null;
      const h = held; h.tx = x - h.x; h.ty = y - h.y;        // raw finger travel, also used to read intent at the walls
      h.path = [];                                           // the way it went, corners and all, so the screen can show the trip
      let news = null;
      for (let n = 0; n < 4; n++) {
        let led = guide(); if (!led) { h.drawn = 0; sweep(null); led = guide(); }
        if (led) { h.drawn += DRAW; sweep(led); }
        const got = landed(); if (!got) break; news = {base:[got.base[0]+(news?.base[0] ?? 0), got.base[1]+(news?.base[1] ?? 0)], painted:got.painted ?? news?.painted, pressed:got.pressed ?? news?.pressed};
      }
      return {id:h.id, dx:h.px, dy:h.py, path:h.path, exit:nearExit(), ...news};
    }
    // Paint and buttons work the moment the block is over them, without letting go. The drag then goes on from there:
    // `base` is how far the block's home square moved, so the screen can keep it in place.
    function landed() {
      const h = held, ox = whole(h.px), oy = whole(h.py); if (Math.abs(h.px-ox) > LANDED || Math.abs(h.py-oy) > LANDED || !(engine.dips?.(h.id, ox, oy) || engine.pushes?.(h.id, ox, oy))) return null;
      const r = engine.glide(h.id, ox, oy); if (!r.ok || !(r.painted || r.pressed)) return null;
      h.x += ox; h.y += oy; h.px -= ox; h.py -= oy; h.tx -= ox; h.ty -= oy; h.path = h.path.map(([a, b]) => [a-ox, b-oy]); load(h);
      return {base:[ox, oy], painted:r.painted, pressed:r.pressed};
    }
    // Exits are only as wide as their blocks, so aim need not be perfect: when the finger pushes out at the wall
    // beside the block's own exit, the exit draws the block along the wall into line.
    function guide() {
      const h = held; let best = null;
      for (const {piece, lim} of h.who) for (const [sx,sy] of DIRS) {
        const edge = sx < 0 ? lim.l : sx > 0 ? lim.r : sy < 0 ? lim.t : lim.b, along = sx ? h.px : h.py, out = sx+sy;
        const push = out*((sx ? h.tx : h.ty) - edge), left = out*(edge-along); if (push < INTENT || left > PULL_FROM) continue;
        const aim = sx ? h.ty : h.tx, [a, b] = sx ? [h.stay.t, h.stay.b] : [h.stay.l, h.stay.r];
        for (const lane of [Math.floor(aim), Math.ceil(aim)]) {
          const off = Math.abs(lane-aim); if (off > REACH || lane < a || lane > b || (best && best.off <= off)) continue;
          const land = sx ? [whole(h.px), lane] : [lane, whole(h.py)];
          if (engine.exitPath(piece.id, sx, sy, {column:piece.column+land[0], row:piece.row+land[1]})) best = {off, lane, side:sx ? 'y' : 'x'};
        }
      }
      return best;
    }
    function sweep(led) {
      const h = held, toward = aim => aim + clamp(led.lane-aim, -h.drawn, h.drawn); // follows the finger, plus a growing pull
      const gx = led?.side === 'x' ? toward(h.tx) : clamp(h.tx, h.stay.l, h.stay.r), gy = led?.side === 'y' ? toward(h.ty) : clamp(h.ty, h.stay.t, h.stay.b);
      const limit = 40 + 3*Math.ceil(Math.max(Math.abs(gx-h.px), Math.abs(gy-h.py))/STEP), fits = !engine.dips && !engine.pushes ? () => false : () => { const ox = whole(h.px), oy = whole(h.py); return Math.abs(h.px-ox) < .06 && Math.abs(h.py-oy) < .06 && (engine.dips?.(h.id, ox, oy) || engine.pushes?.(h.id, ox, oy)); };
      for (let i = 0; i < limit; i++) {
        const ex = gx-h.px, ey = gy-h.py, far = Math.max(Math.abs(ex), Math.abs(ey)); if (far < .001) break;
        const n = Math.ceil(far/STEP), bx = h.px, by = h.py; let eased = false;
        for (const axis of Math.abs(ex) >= Math.abs(ey) ? ['x','y'] : ['y','x']) {
          if (eased) break;
          const d = (axis === 'x' ? ex : ey)/n, want = Math.abs(axis === 'x' ? ex : ey), other = Math.abs(axis === 'x' ? ey : ex); if (!d) continue;
          const go = k => axis === 'x' ? [h.px+d*k, h.py] : [h.px, h.py+d*k];
          let k = 1; while (k > .05 && !free(...go(k))) k /= 2;
          if (k > .05) { [h.px, h.py] = go(k); if (k === 1) continue; }
          // Blocked: if lining up with the grid would open the way, drift into line.
          const across = axis === 'x' ? h.py : h.px, off = whole(across)-across;
          if (want < .15 || want < other*.5 || Math.abs(off) < .001 || Math.abs(off) > CATCH) continue;
          const at = [h.px, h.py], lane = axis === 'x' ? [h.px, whole(h.py)] : [whole(h.px), h.py]; if (!free(...lane)) continue;
          [h.px, h.py] = lane; const lined = axis === 'x' ? [h.px+d, h.py] : [h.px, h.py+d], open = free(...lined); [h.px, h.py] = at; if (!open) continue;
          const shift = Math.sign(off)*Math.min(STEP, Math.abs(off)), to = axis === 'x' ? [h.px, h.py+shift] : [h.px+shift, h.py];
          if (free(...to)) { [h.px, h.py] = to; eased = true; }
        }
        if (Math.abs(h.px-bx) + Math.abs(h.py-by) < 1e-6) break;
        h.path.push([h.px, h.py]); if (fits()) break;        // it stops to be dipped or to push the button; the next touch carries it on
      }
    }
    // An open exit for the held block, or for the one tied to it, if it is lined up with it and not being pulled away.
    // A partner on the rope can be stuck while the way out is clear: then a good tug takes the block from where it stands, and the rope gives.
    function nearExit() {
      const h = held, land = [whole(h.px), whole(h.py)], step = .02; let best = null;
      for (const {piece, lim} of h.who) for (const [sx,sy] of DIRS) {
        const left = sx < 0 ? h.px-lim.l : sx > 0 ? lim.r-h.px : sy < 0 ? h.py-lim.t : lim.b-h.py, skew = sx ? Math.abs(h.py-land[1]) : Math.abs(h.px-land[0]);
        const asked = sx*h.tx + sy*h.ty, lead = sx*(h.tx-h.px) + sy*(h.ty-h.py), moved = land[0] !== 0 || land[1] !== 0, tug = h.who.length > 1 && left > TAKE_AT && lead > .1 && !free(h.px+sx*step, h.py+sy*step) ? lead/TUG : 0;
        if ((left > PULL_FROM && !tug) || skew > ALIGNED || (best && best.left <= left) || (asked < INTENT && !(moved && lead > -.15))) continue;
        const path = engine.exitPath(piece.id, sx, sy, {column:piece.column+land[0], row:piece.row+land[1]});
        if (path) best = {id:piece.id, gateId:path.gateId, dir:[sx,sy], left, distance:path.distance, land, pull:clamp(Math.max(tug, (PULL_FROM-left)/(PULL_FROM-TAKE_AT)), 0, 1), take:left <= TAKE_AT || tug >= 1};
      }
      return best;
    }
    // Commit: into the exit if one has hold of the block, otherwise onto the nearest squares.
    function finish(commit=true, exit=null) {
      if (!held) return null;
      const {id, px, py} = held; held = null;
      if (!commit) return {id, dx:0, dy:0, ok:true};
      const dx = whole(px), dy = whole(py);
      if (exit) {
        const [sx,sy] = exit.dir, ride = engine.glide(id, ...exit.land);
        if (ride.ok) return {id, gone:exit.id ?? id, dx:exit.land[0]+sx*exit.distance, dy:exit.land[1]+sy*exit.distance, dir:exit.dir, land:exit.land, ...ride.pressed && {pressed:true}, ...engine.exit(exit.id ?? id, sx*exit.distance, sy*exit.distance)};
      }
      const r = engine.glide(id, dx, dy); return {id, dx:r.ok ? dx : 0, dy:r.ok ? dy : 0, ok:r.ok, ...r.painted && {painted:r.painted}, ...r.pressed && {pressed:true}};
    }
    // A press that never really moved.
    const still = () => Boolean(held) && Math.hypot(held.tx, held.ty) < .22;
    return {begin, update, finish, still};
  }
  return {create};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = workshopGlide;
