/* How the later mechanics look: a board cut to shape, a resting exit's brass shutter, the platform that comes up out of its shaft, a bomb on a
   block, and the colours that run across a rainbow block. The rules for them are in geometry.js. */
const workshopMech = (() => {
  const D = workshopDraw, COLORS = ['#ff3b30', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'];
  const has = list => new Set((list ?? []).map(c => c.join()));
  // Squares nothing can cross, set inside the ordinary board: a wooden block nailed down, or a hole in the floor. A level has one kind or the other.
  function barriers(g, b, level) {
    const list = level.holes; if (!list?.length) return; const wood = list.reduce((n, [c, r]) => n+c*3+r, 0)%2 === 0, s = b.s;
    // neighbouring holes are one longer hole
    const free = has(list), spots = [];
    for (const [c, r] of [...list].sort((p, q) => p[1]-q[1] || p[0]-q[0])) {
      if (!free.delete([c, r].join())) continue; let wide = 1, tall = 1;
      if (!wood) { while (free.delete([c+wide, r].join())) wide++; if (wide === 1) while (free.delete([c, r+tall].join())) tall++; }
      spots.push([c, r, wide, tall]);
    }
    for (const [c, r, wide, tall] of spots) {
      const x = b.x+c*s, y = b.y+r*s, W = wide*s, H = tall*s; g.save();
      if (wood) {
        g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 9; g.shadowOffsetY = 5; g.fillStyle = '#5a3418'; D.round(g, x+3, y+3, s-6, s-6, s*.13); g.fill(); g.shadowColor = 'transparent';
        const v = g.createLinearGradient(x, y, x+s*.3, y+s); v.addColorStop(0, '#c48a4e'); v.addColorStop(1, '#8a5529'); g.fillStyle = v; D.round(g, x+6, y+5, s-12, s-14, s*.1); g.fill();
        g.strokeStyle = 'rgba(60,30,10,.55)'; g.lineWidth = 2.5; for (const k of [.34, .64]) { g.beginPath(); g.moveTo(x+8, y+s*k); g.lineTo(x+s-8, y+s*k); g.stroke(); }
        g.strokeStyle = 'rgba(70,36,12,.3)'; g.lineWidth = 1.5; for (const k of [.2, .48, .78]) { g.beginPath(); g.moveTo(x+s*.14, y+s*k); g.bezierCurveTo(x+s*.4, y+s*(k-.06), x+s*.6, y+s*(k+.06), x+s*.86, y+s*k); g.stroke(); }
        for (const [i, j] of [[.18, .18], [.82, .18], [.18, .78], [.82, .78]]) { g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(x+s*i, y+s*j, s*.065, 0, 7); g.fill(); g.fillStyle = '#e3c27a'; g.beginPath(); g.arc(x+s*i-1, y+s*j-1.5, s*.042, 0, 7); g.fill(); }
      } else {
        g.fillStyle = '#012624'; g.fillRect(x, y, W, H); g.fillStyle = '#0f4a4a'; D.round(g, x+3, y+3, W-6, H-6, s*.26); g.fill();
        const v = g.createLinearGradient(x, y, x, y+H); v.addColorStop(0, '#000202'); v.addColorStop(.6, '#010d0e'); v.addColorStop(1, '#073133'); g.fillStyle = v; D.round(g, x+9, y+9, W-18, H-18, s*.2); g.fill();
        g.strokeStyle = 'rgba(170,230,215,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x+s*.24, y+H-5); g.lineTo(x+W-s*.24, y+H-5); g.stroke();
      }
      g.restore();
    }
  }
  // Where a shutter lies over an exit.
  function mouth(gate, b) {
    const side = gate.side, up = side === 'left' || side === 'right', len = gate.span*b.s;
    return up ? {up, x:side === 'left' ? b.x-52 : b.x+b.w+2, y:b.y+gate.start*b.s, w:50, h:len} : {up, x:b.x+gate.start*b.s, y:side === 'top' ? b.y-52 : b.y+b.h+2, w:len, h:50};
  }
  function shutter(g, gate, b, k) {
    if (k <= 0) return; const {up, x, y, w, h} = mouth(gate, b), color = D.PAINT[gate.color] ?? gate.color, off = (1-k)*(up ? h : w);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(up ? 0 : -off, up ? -off : 0);
    g.fillStyle = '#2a1c10'; D.round(g, x, y, w, h, 12); g.fill();
    for (let i = 4; i < (up ? h : w)-8; i += 21) { g.fillStyle = '#c99a45'; if (up) D.round(g, x+4, y+i, w-8, 15, 5); else D.round(g, x+i, y+4, 15, h-8, 5); g.fill(); g.fillStyle = 'rgba(255,240,190,.55)'; if (up) g.fillRect(x+8, y+i+3, w-16, 3); else g.fillRect(x+i+3, y+8, 3, h-16); }
    g.restore(); if (k < .9) return;
    const cx = x+w/2, cy = y+h/2; g.save(); g.fillStyle = '#123d42'; g.beginPath(); g.arc(cx, cy, 24, 0, 7); g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#ffd88a'; g.stroke();
    g.strokeStyle = color; g.lineWidth = 5.5; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, 12, .7, 5.6); g.stroke(); g.fillStyle = color; g.beginPath(); g.moveTo(cx+17, cy-12); g.lineTo(cx+17, cy+4); g.lineTo(cx+3, cy-3); g.fill(); g.restore();
  }
  const area = (b, l) => [b.x+l.column*b.s, b.y+l.row*b.s, l.width*b.s, l.height*b.s];
  // Before it moves, the platform shows as a brass seam in the floor.
  function seam(g, b, lift, t) {
    const [x, y, w, h] = area(b, lift); g.save(); g.setLineDash([14, 10]); g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.55)'; D.round(g, x+3, y+3, w-6, h-6, 14); g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#ffd88a'; g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffd88a'; for (const [ax, ay] of [[x+16, y+16], [x+w-16, y+16], [x+16, y+h-16], [x+w-16, y+h-16]]) { const bob = Math.sin(t/300)*2; g.beginPath(); g.moveTo(ax-9, ay+6+bob); g.lineTo(ax, ay-7+bob); g.lineTo(ax+9, ay+6+bob); g.fill(); }
    g.restore();
  }
  // Coming up: the floor opens on a dark shaft and the platform rises straight out of it, small and dim at the bottom, full size and lit at the top.
  function shaft(g, b, lift, u, draw) {
    const [x, y, w, h] = area(b, lift), e = u*u*(3-2*u), s = .55+.45*e, cx = x+w/2, cy = y+h/2;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#010b0c'; g.fillRect(x, y, w, h);
    // the four walls of the shaft, running down to the bottom
    const inner = [cx-w*.55/2, cy-h*.55/2, w*.55, h*.55], quad = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.fill(); }, [ix, iy, iw, ih] = inner;
    quad([[x, y], [x+w, y], [ix+iw, iy], [ix, iy]], '#06282a'); quad([[x, y], [ix, iy], [ix, iy+ih], [x, y+h]], '#0a3436'); quad([[x+w, y], [x+w, y+h], [ix+iw, iy+ih], [ix+iw, iy]], '#04201f'); quad([[x, y+h], [ix, iy+ih], [ix+iw, iy+ih], [x+w, y+h]], '#0d3d3f');
    g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); g.fillStyle = '#14585a'; D.round(g, x+3, y+3, w-6, h-6, 14); g.fill(); g.strokeStyle = '#ffd88a'; g.lineWidth = 3; g.stroke(); draw(); g.fillStyle = 'rgba(0,6,8,'+(.82*(1-e)).toFixed(3)+')'; g.fillRect(x, y, w, h);
    g.restore();
  }
  function bomb(g, x, y, s, left, t) {
    const hot = left <= 8, k = s/78*(hot ? 1+.07*Math.sin(t/70) : 1); g.save(); g.translate(x, y); g.scale(k, k);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(2, 11, 31, 0, 7); g.fill(); g.fillStyle = '#14161f'; g.beginPath(); g.arc(0, 6, 30, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(-11, -6, 8, 0, 7); g.fill();
    g.fillStyle = '#8a8f9c'; D.round(g, -10, -32, 20, 13, 4); g.fill(); g.strokeStyle = '#d9b777'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -32); g.quadraticCurveTo(10, -50, 22, -42); g.stroke();
    g.lineWidth = 3; for (let i = 0; i < 7; i++) { const a = i*.9+t/110; g.strokeStyle = i%2 ? '#ffd60a' : '#ff6a2a'; g.beginPath(); g.moveTo(22, -42); g.lineTo(22+Math.cos(a)*13, -42+Math.sin(a)*13); g.stroke(); }
    D.text(g, String(left), 0, 8, 29, hot ? '#ff8a70' : '#fff'); g.restore();
  }
  // Stripes of every colour slide across the block's own shape.
  let pad = null;
  function rainbow(g, cells, s, x, y, t) {
    const b = D.block(cells, 'rainbow', s); pad ??= document.createElement('canvas'); if (pad.width !== b.c.width || pad.height !== b.c.height) { pad.width = b.c.width; pad.height = b.c.height; }
    const q = pad.getContext('2d'), W = pad.width, H = pad.height, w = s*.6, run = (t/16)%(w*6);
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.drawImage(b.c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = .72; q.save(); q.translate(W/2, H/2); q.rotate(-.7);
    const n = Math.ceil((W+H)/w)+6; for (let i = -n; i < n; i++) { q.fillStyle = COLORS[((i%6)+6)%6]; q.fillRect(i*w+run, -W-H, w+1, (W+H)*2); } q.restore(); q.globalAlpha = 1;
    g.drawImage(pad, x-b.M, y-b.M);
    orbit(g, cells, s, x, y, t);
  }
  // A star goes round just inside the edge of a block, at one even pace, for as long as it is on screen.
  function orbit(g, cells, s, x, y, t) { const [sx, sy] = along(cells, t*1.6/1000); workshopStars.star(g, x+sx*s, y+sy*s, s*.14); }
  // The point `far` squares along a loop inside the outline of a block (in squares, clockwise, `IN` in from the edge).
  const IN = .2, loops = new Map();
  function loop(cells) {
    const key = cells.join(' '); if (loops.has(key)) return loops.get(key);
    const here = has(cells), next = new Map();
    for (const [c, r] of cells) for (const [dx, dy, a, b] of [[0, -1, [c, r], [c+1, r]], [1, 0, [c+1, r], [c+1, r+1]], [0, 1, [c+1, r+1], [c, r+1]], [-1, 0, [c, r+1], [c, r]]]) if (!here.has([c+dx, r+dy].join())) next.set(a.join(), b);
    let at = [...next.keys()][0]; const ring = []; do { ring.push(at.split(',').map(Number)); at = next.get(at).join(); } while (ring.length < next.size);
    const dir = (a, b) => [Math.sign(b[0]-a[0]), Math.sign(b[1]-a[1])], n = ring.length;
    const points = ring.flatMap((p, i) => { const d = dir(ring[(i+n-1)%n], p), e = dir(p, ring[(i+1)%n]); return d[0] === e[0] && d[1] === e[1] ? [] : [[p[0]+IN*(-d[1]-e[1]), p[1]+IN*(d[0]+e[0])]]; });
    const sides = points.map((p, i) => Math.hypot(points[(i+1)%points.length][0]-p[0], points[(i+1)%points.length][1]-p[1])), out = {points, sides, all:sides.reduce((a, b) => a+b, 0)}; loops.set(key, out); return out;
  }
  function along(cells, far) {
    const {points, sides, all} = loop(cells); let d = far%all, i = 0; while (d > sides[i]) d -= sides[i++];
    const a = points[i], b = points[(i+1)%points.length], k = d/sides[i]; return [a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k];
  }
  return {barriers, shutter, seam, shaft, bomb, rainbow, orbit, along};
})();
