/* Free dragging: a held block follows the finger in any direction, slides along whatever it touches,
   eases into gaps, and is drawn into its own exit. Arrow blocks keep to their arrows. The engine still validates every commit. */
const workshopGlide = (() => {
  const SLACK = .06, STEP = .1, CATCH = .45;                 // cells: collision forgiveness, sweep step, gap-finding reach
  const PULL_FROM = 1.1, TAKE_AT = .5, INTENT = .2, ALIGNED = .35;
  const REACH = .85, DRAW = .22;                             // how far to the side an exit reaches for its block, and how much it shifts it per touch update
  const DIRS = [[-1,0],[1,0],[0,-1],[0,1]];
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v)), whole = v => Math.round(v) || 0;
  function create(engine, shapes, cellsFor) {
    let held = null;
    function begin(id, x, y) {
      const piece = engine.snapshot().find(p => p.id === id);
      if (held || !piece || engine.isLocked(id) || engine.isFrozen(id) || engine.isScrewed(id) || ![x,y].every(Number.isFinite)) return false;
      const cells = cellsFor(piece, shapes), xs = cells.map(c => c[0]), ys = cells.map(c => c[1]), m = piece.movement;
      const lim = {l:-Math.min(...xs), r:engine.columns-1-Math.max(...xs), t:-Math.min(...ys), b:engine.rows-1-Math.max(...ys)};
      const stay = {l:lim.l, r:lim.r, t:lim.t, b:lim.b};     // room for the block itself
      if (m === 'horizontal' || m === 'left' || m === 'right') stay.t = stay.b = 0;
      if (m === 'vertical' || m === 'up' || m === 'down') stay.l = stay.r = 0;
      if (m === 'left') stay.r = 0; if (m === 'right') stay.l = 0; if (m === 'up') stay.b = 0; if (m === 'down') stay.t = 0;
      held = {id, x, y, cells, lim, stay, px:0, py:0, tx:0, ty:0, drawn:0, path:[]}; return true;
    }
    function free(px, py) {
      const h = held; if (px < h.stay.l || px > h.stay.r || py < h.stay.t || py > h.stay.b) return false;
      for (const [cx,cy] of h.cells) {
        const x0 = Math.floor(cx+px+SLACK), x1 = Math.floor(cx+px+1-SLACK), y0 = Math.floor(cy+py+SLACK), y1 = Math.floor(cy+py+1-SLACK);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = engine.at(x, y); if (v !== null && v !== h.id) return false; }
      }
      return true;
    }
    function update(x, y) {
      if (!held || ![x,y].every(Number.isFinite)) return null;
      const h = held; h.tx = x - h.x; h.ty = y - h.y;        // raw finger travel, also used to read intent at the walls
      h.path = [];                                           // the way it went, corners and all, so the screen can show the trip
      let led = guide(); if (!led) { h.drawn = 0; sweep(null); led = guide(); }
      if (led) { h.drawn += DRAW; sweep(led); }
      return {id:h.id, dx:h.px, dy:h.py, path:h.path, exit:nearExit()};
    }
    // Exits are only as wide as their blocks, so aim need not be perfect: when the finger pushes out at the wall
    // beside the block's own exit, the exit draws the block along the wall into line.
    function guide() {
      const h = held, piece = engine.snapshot().find(p => p.id === h.id); let best = null;
      for (const [sx,sy] of DIRS) {
        const edge = sx < 0 ? h.lim.l : sx > 0 ? h.lim.r : sy < 0 ? h.lim.t : h.lim.b, along = sx ? h.px : h.py, out = sx+sy;
        const push = out*((sx ? h.tx : h.ty) - edge), left = out*(edge-along); if (push < INTENT || left > PULL_FROM) continue;
        const aim = sx ? h.ty : h.tx, [a, b] = sx ? [h.stay.t, h.stay.b] : [h.stay.l, h.stay.r];
        for (const lane of [Math.floor(aim), Math.ceil(aim)]) {
          const off = Math.abs(lane-aim); if (off > REACH || lane < a || lane > b || (best && best.off <= off)) continue;
          const land = sx ? [whole(h.px), lane] : [lane, whole(h.py)];
          if (engine.exitPath(h.id, sx, sy, {column:piece.column+land[0], row:piece.row+land[1]})) best = {off, lane, side:sx ? 'y' : 'x'};
        }
      }
      return best;
    }
    function sweep(led) {
      const h = held, toward = aim => aim + clamp(led.lane-aim, -h.drawn, h.drawn); // follows the finger, plus a growing pull
      const gx = led?.side === 'x' ? toward(h.tx) : clamp(h.tx, h.stay.l, h.stay.r), gy = led?.side === 'y' ? toward(h.ty) : clamp(h.ty, h.stay.t, h.stay.b);
      const limit = 40 + 3*Math.ceil(Math.max(Math.abs(gx-h.px), Math.abs(gy-h.py))/STEP);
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
          const lined = axis === 'x' ? [h.px+d, whole(h.py)] : [whole(h.px), h.py+d]; if (!free(...lined)) continue;
          const shift = Math.sign(off)*Math.min(STEP, Math.abs(off)), to = axis === 'x' ? [h.px, h.py+shift] : [h.px+shift, h.py];
          if (free(...to)) { [h.px, h.py] = to; eased = true; }
        }
        if (Math.abs(h.px-bx) + Math.abs(h.py-by) < 1e-6) break;
        h.path.push([h.px, h.py]);
      }
    }
    // The held block's own open exit, if it is lined up with it and not being pulled away.
    function nearExit() {
      const h = held, land = [whole(h.px), whole(h.py)], piece = engine.snapshot().find(p => p.id === h.id); let best = null;
      for (const [sx,sy] of DIRS) {
        const left = sx < 0 ? h.px-h.lim.l : sx > 0 ? h.lim.r-h.px : sy < 0 ? h.py-h.lim.t : h.lim.b-h.py;
        const skew = sx ? Math.abs(h.py-land[1]) : Math.abs(h.px-land[0]);
        if (left > PULL_FROM || skew > ALIGNED || (best && best.left <= left)) continue;
        const asked = sx*h.tx + sy*h.ty, lead = sx*(h.tx-h.px) + sy*(h.ty-h.py), moved = land[0] !== 0 || land[1] !== 0;
        if (asked < INTENT && !(moved && lead > -.15)) continue;
        const path = engine.exitPath(h.id, sx, sy, {column:piece.column+land[0], row:piece.row+land[1]});
        if (path) best = {gateId:path.gateId, dir:[sx,sy], left, distance:path.distance, land, pull:clamp((PULL_FROM-left)/(PULL_FROM-TAKE_AT), 0, 1), take:left <= TAKE_AT};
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
        const [sx,sy] = exit.dir;
        if (engine.glide(id, ...exit.land).ok) return {id, dx:exit.land[0]+sx*exit.distance, dy:exit.land[1]+sy*exit.distance, dir:exit.dir, land:exit.land, ...engine.exit(id, sx*exit.distance, sy*exit.distance)};
      }
      const r = engine.glide(id, dx, dy); return {id, dx:r.ok ? dx : 0, dy:r.ok ? dy : 0, ok:r.ok};
    }
    return {begin, update, finish};
  }
  return {create};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = workshopGlide;
