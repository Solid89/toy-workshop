/* How the later mechanics look: a board cut to shape, a resting exit's brass shutter, the platform that comes up out of its shaft, a bomb on a
   block, and the colours that run across a rainbow block. The rules for them are in geometry.js. */
const workshopMech = (() => {
  const D = workshopDraw, COLORS = ['#ff3b30', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'];
  const has = list => new Set((list ?? []).map(c => c.join()));
  // The outline of the squares a shaped board keeps, as closed loops of corners (in squares), the board on the right of the way round.
  function outline(b, level) {
    const gone = has(level.holes), on = (c, r) => c >= 0 && r >= 0 && c < b.columns && r < b.rows && !gone.has(c+','+r), next = new Map(), add = (x, y, X, Y) => { const k = x+','+y; if (!next.has(k)) next.set(k, []); next.get(k).push([X, Y]); };
    for (let c = 0; c < b.columns; c++) for (let r = 0; r < b.rows; r++) if (on(c, r)) {
      if (!on(c, r-1)) add(c, r, c+1, r); if (!on(c+1, r)) add(c+1, r, c+1, r+1); if (!on(c, r+1)) add(c+1, r+1, c, r+1); if (!on(c-1, r)) add(c, r+1, c, r);
    }
    const loops = [];
    while (next.size) {
      let [k] = next.keys(), at = k.split(',').map(Number); const loop = [];
      while (next.has(k)) { const list = next.get(k), to = list.pop(); if (!list.length) next.delete(k); loop.push(at); at = to; k = at.join(); }
      loops.push(loop.filter((p, i) => { const q = loop[(i+loop.length-1)%loop.length], n = loop[(i+1)%loop.length]; return (p[0]-q[0])*(n[1]-p[1]) !== (p[1]-q[1])*(n[0]-p[0]); }));
    }
    return loops;
  }
  // One path round the board, `d` out from the squares, with rounded corners.
  function path(g, b, loops, d) {
    g.beginPath();
    for (const loop of loops) {
      const n = loop.length, pts = loop.map((p, i) => { const q = loop[(i+n-1)%n], m = loop[(i+1)%n], inX = Math.sign(p[0]-q[0]), inY = Math.sign(p[1]-q[1]), outX = Math.sign(m[0]-p[0]), outY = Math.sign(m[1]-p[1]); return [b.x+p[0]*b.s+d*(inY+outY), b.y+p[1]*b.s-d*(inX+outX)]; });
      const mid = (p, q) => [(p[0]+q[0])/2, (p[1]+q[1])/2]; g.moveTo(...mid(pts[n-1], pts[0]));
      pts.forEach((p, i) => g.arcTo(...p, ...mid(p, pts[(i+1)%n]), Math.max(6, Math.min(30, d*.8)))); g.closePath();
    }
  }
  function shaped(g, b, level, ice, tile) {
    const loops = outline(b, level), fill = (d, style) => { path(g, b, loops, d); g.fillStyle = style; g.fill(); }, line = (d, width, style, dash = []) => { path(g, b, loops, d); g.lineWidth = width; g.strokeStyle = style; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
    const leather = g.createLinearGradient(b.x, b.y-40, b.x+b.w*.4, b.y+b.h+40); for (const [at, c] of ice ? [[0, '#1d6b80'], [1, '#0b3f52']] : [[0, '#145a58'], [1, '#0a3537']]) leather.addColorStop(at, c);
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 22; g.shadowOffsetY = 10; fill(34, '#05191b'); g.shadowColor = 'transparent';
    fill(31, leather); line(30, 2.5, 'rgba(170,230,215,.28)'); line(20, 3.5, '#e6d3a3', [11, 9]); line(8, 7, '#06292b'); line(10.5, 2, 'rgba(170,230,215,.22)'); fill(5, '#012624');
    for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.columns; c++) if (!level.holes.some(h => h[0] === c && h[1] === r)) g.drawImage(tile, b.x+c*b.s, b.y+r*b.s, b.s, b.s);
    g.restore();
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
    const u = (t/1300)%1; g.save(); g.globalAlpha = Math.sin(u*Math.PI)*.85; workshopStars.star(g, x+s*.3+u*s*.6, y+s*.3, s*.11); g.restore();
  }
  return {shaped, shutter, seam, shaft, bomb, rainbow};
})();
