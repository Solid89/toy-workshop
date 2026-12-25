/* How the later mechanics look: a board cut to shape, a resting exit's brass shutter, the platform that comes up out of its shaft, a bomb on a
   block, and the colours that run across a rainbow block. The rules for them are in geometry.js. */
const workshopMech = (() => {
  const D = workshopDraw, COLORS = ['#ff3b30', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'];
  const has = list => new Set((list ?? []).map(c => c.join()));
  // Draws the bench with the cut-out squares left open, so the leather behind shows through them.
  function cut(to, b, level, draw) {
    const holes = level.holes; if (!holes?.length) return draw(to);
    const edge = (side, at) => level.gates.some(g => g.side === side && at >= g.start && at < g.start+g.span), OUT = 90;
    to.save(); to.beginPath(); to.rect(-2000, -2000, 6000, 7000);
    for (const [c, r] of holes) {
      const l = c === 0 && !edge('left', r) ? OUT : 0, rt = c === b.columns-1 && !edge('right', r) ? OUT : 0, t = r === 0 && !edge('top', c) ? OUT : 0, bt = r === b.rows-1 && !edge('bottom', c) ? OUT : 0;
      to.rect(b.x+c*b.s-l, b.y+r*b.s-t, b.s+l+rt, b.s+t+bt);
    }
    to.clip('evenodd'); draw(to); to.restore();
  }
  // The leather lip round each cut.
  function lips(g, b, level) {
    const gone = has(level.holes); if (!gone.size) return;
    g.save(); g.lineCap = 'round';
    for (const [w, style] of [[16, 'rgba(0,0,0,.45)'], [11, '#13686a'], [2.5, 'rgba(190,240,225,.5)']]) {
      g.lineWidth = w; g.strokeStyle = style; g.beginPath();
      for (let c = 0; c < b.columns; c++) for (let r = 0; r < b.rows; r++) {
        if (gone.has(c+','+r)) continue;
        const x = b.x+c*b.s, y = b.y+r*b.s;
        if (gone.has((c-1)+','+r)) { g.moveTo(x, y); g.lineTo(x, y+b.s); } if (gone.has((c+1)+','+r)) { g.moveTo(x+b.s, y); g.lineTo(x+b.s, y+b.s); }
        if (gone.has(c+','+(r-1))) { g.moveTo(x, y); g.lineTo(x+b.s, y); } if (gone.has(c+','+(r+1))) { g.moveTo(x, y+b.s); g.lineTo(x+b.s, y+b.s); }
      }
      g.stroke();
    }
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
  return {cut, lips, shutter, seam, shaft, bomb, rainbow};
})();
