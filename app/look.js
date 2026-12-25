// The used-leather look: a weathered floor sunk inside deep walls, thick blocks that cast shadows, a worn finish on the items.
const workshopLook = (() => {
  const rnd = seed => () => (seed = (seed*48271)%2147483647)/2147483647;
  let made = new Map(), skin;
  function leather() {
    if (skin) return skin; const N = 512, R = rnd(90127), h = new Float32Array(N*N), m = new Float32Array(N*N);
    const lattice = cells => { const g = new Float32Array(cells*cells).map(() => R()), soft = t => t*t*t*(t*(t*6-15)+10); return (x, y) => { const fx = ((x%N+N)%N)*cells/N, fy = ((y%N+N)%N)*cells/N, i = fx|0, j = fy|0, u = soft(fx-i), v = soft(fy-j), i2 = (i+1)%cells, a = j*cells, b = ((j+1)%cells)*cells; return (g[a+i]*(1-u)+g[a+i2]*u)*(1-v)+(g[b+i]*(1-u)+g[b+i2]*u)*v; }; };
    // smooth noise, each layer pushed about by another so that nothing lines up in a grid
    const wx = lattice(7), wy = lattice(7), big = lattice(5), mid = lattice(11), small = lattice(23), fine = lattice(47), grit = lattice(160);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y*N+x, X = x+(wx(x, y)-.5)*70, Y = y+(wy(x, y)-.5)*70;
      h[i] = mid(X, Y)*1.1+small(X+91, Y+37)*.62+fine(X+13, Y+171)*.3+grit(x, y)*.09; m[i] = big(X, Y)*.62+mid(Y+200, X+50)*.38; }
    const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'), img = q.createImageData(N, N), d = img.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y*N+x, v = (h[i]-h[((y+3)%N)*N+(x+3)%N])*1.15+(m[i]-.5)*.75, p = i*4, up = v > 0;
      d[p] = up ? 190 : 0; d[p+1] = up ? 225 : 6; d[p+2] = up ? 212 : 6; d[p+3] = Math.min(105, Math.abs(v)*(up ? 100 : 210)); }
    q.putImageData(img, 0, 0); return skin = c;
  }
  function floorArt(cols, rows, s) {
    const key = cols+'x'+rows+':'+s; if (made.has(key)) return made.get(key);
    const c = document.createElement('canvas'); c.width = cols*s; c.height = rows*s; const g = c.getContext('2d'), R = rnd(cols*977+rows*131+7), taken = new Set();
    g.fillStyle = '#04191a'; g.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      if (taken.has(q+','+r)) continue; let w = 1, h = 1; const k = R(); if (k < .2 && q+1 < cols && !taken.has((q+1)+','+r)) w = 2; else if (k < .34 && r+1 < rows) h = 2;
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) taken.add((q+i)+','+(r+j));
      const x = q*s, y = r*s, W = w*s, H = h*s, l = 13+R()*9, hue = 172+R()*14, tilt = R()-.5;
      const v = g.createLinearGradient(x, y, x+W*(.4+tilt), y+H); v.addColorStop(0, `hsl(${hue},52%,${l+4}%)`); v.addColorStop(.55, `hsl(${hue},55%,${l}%)`); v.addColorStop(1, `hsl(${hue},58%,${l-4}%)`);
      g.fillStyle = v; g.beginPath(); g.roundRect(x+2, y+2, W-4, H-4, s*.1); g.fill();
      g.strokeStyle = 'rgba(190,240,225,.14)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x+6, y+H-8); g.lineTo(x+6, y+6); g.lineTo(x+W-8, y+6); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x+W-3, y+6); g.lineTo(x+W-3, y+H-3); g.lineTo(x+6, y+H-3); g.stroke();
      for (let i = 0; i < w*2; i++) for (let j = 0; j < h*2; j++) { const cx = x+s*(.27+i*.46+(i > 1 ? .08 : 0)), cy = y+s*(.27+j*.46+(j > 1 ? .08 : 0)), rr = s*.105;
        const sh = g.createRadialGradient(cx+3, cy+4, rr*.5, cx+3, cy+4, rr*1.5); sh.addColorStop(0, 'rgba(0,0,0,.4)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.beginPath(); g.arc(cx+3, cy+4, rr*1.5, 0, 7); g.fill();
        const u = g.createLinearGradient(cx-rr, cy-rr, cx+rr, cy+rr); u.addColorStop(0, `hsl(${hue},42%,${l+7}%)`); u.addColorStop(1, `hsl(${hue},55%,${l-2}%)`); g.fillStyle = u; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); }
      g.save(); g.beginPath(); g.roundRect(x+2, y+2, W-4, H-4, s*.1); g.clip(); g.translate(x+W/2, y+H/2); g.rotate((R()*4|0)*Math.PI/2); g.scale(R() < .5 ? -1 : 1, 1);
      // a window of the sheet that no other piece is likely to share, never wrapping round inside one piece
      const span = Math.ceil(Math.max(W, H)), room = Math.max(1, 512-span); g.drawImage(leather(), R()*room|0, R()*room|0, span, span, -span/2, -span/2, span, span); g.restore();
    }
    made.set(key, c); return c;
  }
  // the floor, sunk below the walls
  function floor(g, b) {
    g.drawImage(floorArt(b.columns, b.rows, b.s), b.x, b.y);
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 46; g.shadowOffsetX = 14; g.shadowOffsetY = 18; g.lineWidth = 60; g.strokeStyle = '#000'; g.strokeRect(b.x-31, b.y-31, b.w+62, b.h+62); g.shadowOffsetX = -5; g.shadowOffsetY = -6; g.shadowBlur = 20; g.strokeRect(b.x-31, b.y-31, b.w+62, b.h+62); g.restore();
  }
  // The bezel: one thick padded leather ring around the board with the exit openings cut out of it, so every edge, end and corner rolls over
  // the same way. It is worked out once for each board from the distance to the nearest edge, lit from the upper left, then stitched.
  const WIDE = 62, DEEP = 43, beds = new Map();
  function makeBezel(b, gates, cold) {
    const W = b.w+WIDE*2, H = b.h+WIDE*2, inR = b.s*.24, outR = inR+44;
    const box = (x0, y0, x1, y1, r) => { const cx = (x0+x1)/2, cy = (y0+y1)/2, hx = (x1-x0)/2-r, hy = (y1-y0)/2-r; return (x, y) => { const qx = Math.abs(x-cx)-hx, qy = Math.abs(y-cy)-hy; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0))+Math.min(Math.max(qx, qy), 0)-r; }; };
    const outer = box(0, 0, W, H, outR), inner = box(WIDE, WIDE, W-WIDE, H-WIDE, inR), L = WIDE, T = WIDE, R2 = W-WIDE, B = H-WIDE;
    const cuts = gates.map(gt => { const a0 = gt.start*b.s-1, a1 = (gt.start+gt.span)*b.s+1; return gt.side === 'left' ? box(L-DEEP, T+a0, L+30, T+a1, 9) : gt.side === 'right' ? box(R2-30, T+a0, R2+DEEP, T+a1, 9) : gt.side === 'top' ? box(L+a0, T-DEEP, L+a1, T+30, 9) : box(L+a0, B-30, L+a1, B+DEEP, 9); });
    const smin = (p, q, k) => { const h = Math.max(k-Math.abs(p-q), 0)/k; return Math.min(p, q)-h*h*k*.25; };
    const D = new Float32Array(W*H), Z = new Float32Array(W*H), EDGE = 22;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y*W+x, px = x+.5, py = y+.5; let d = smin(-outer(px, py)*1.35, inner(px, py), 12); for (const cut of cuts) d = smin(d, cut(px, py), 9); D[i] = d; const t = Math.max(0, Math.min(1, d/EDGE)); Z[i] = Math.sqrt(t*(2-t))*17; }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), img = q.createImageData(W, H), px = img.data, R = rnd(W*31+H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y*W+x, d = D[i], grain = R(); if (d <= -.5) continue;
      const dx = (Z[y*W+Math.min(W-1, x+1)]-Z[y*W+Math.max(0, x-1)])/2, dy = (Z[Math.min(H-1, y+1)*W+x]-Z[Math.max(0, y-1)*W+x])/2, n = Math.hypot(dx, dy, 1), nx = -dx/n, ny = -dy/n, nz = 1/n;
      const light = Math.max(0, nx*-.45+ny*-.6+nz*.66), spec = Math.pow(Math.max(0, nx*-.25+ny*-.33+nz*.91), 24)*(1-nz*.75), ao = .62+.38*Math.min(1, Math.max(0, d)/13);
      const tone = (.24+1.3*light)*ao*(1+(grain-.5)*.17), wear = d < 9 && grain > .8 ? (9-d)*1.6 : 0, p = i*4;
      px[p] = 13*tone+spec*185+wear; px[p+1] = 60*tone+spec*262+wear*1.6; px[p+2] = 61*tone+spec*250+wear*1.5; px[p+3] = 255*Math.min(1, d+.5);
    }
    q.putImageData(img, 0, 0);
    q.save(); q.globalCompositeOperation = 'source-atop'; q.fillStyle = q.createPattern(leather(), 'repeat'); q.globalAlpha = .9; q.fillRect(0, 0, W, H); q.globalAlpha = 1;
    // corner creases, where the leather is gathered round the bend
    q.lineCap = 'round'; for (const [cx, cy, a] of [[outR, outR, Math.PI*1.25], [W-outR, outR, Math.PI*1.75], [W-outR, H-outR, Math.PI*.25], [outR, H-outR, Math.PI*.75]]) for (let k = -2; k <= 2; k++) {
      const t = a+k*.17+(R()-.5)*.07, r0 = outR-8-R()*7, r1 = r0-12-R()*14, bend = (R()-.5)*.12;
      for (const [col, o, w] of [['rgba(0,10,10,.65)', 0, 2.8], ['rgba(175,232,216,.34)', 2, 1.5]]) { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.moveTo(cx+Math.cos(t)*r0+o, cy+Math.sin(t)*r0+o); q.quadraticCurveTo(cx+Math.cos(t+bend)*(r0+r1)/2+o, cy+Math.sin(t+bend)*(r0+r1)/2+o, cx+Math.cos(t)*r1+o, cy+Math.sin(t)*r1+o); q.stroke(); }
    }
    // saddle stitching in its groove
    const IN = 14, seam = () => { q.beginPath(); q.roundRect(IN, IN, W-IN*2, H-IN*2, outR-IN); };
    q.strokeStyle = 'rgba(0,8,8,.45)'; q.lineWidth = 9; seam(); q.stroke(); q.setLineDash([14, 8]);
    q.shadowColor = 'rgba(0,0,0,.75)'; q.shadowBlur = 3; q.shadowOffsetX = 1.5; q.shadowOffsetY = 2.5; q.strokeStyle = '#c9ab72'; q.lineWidth = 5.6; seam(); q.stroke();
    q.shadowColor = 'transparent'; q.strokeStyle = '#f4e2b4'; q.lineWidth = 3; q.translate(-.6, -.8); seam(); q.stroke(); q.restore();
    if (cold) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(70,160,215,.42)'; q.fillRect(0, 0, W, H); }
    // with the shadow it throws on the fabric
    const out = document.createElement('canvas'); out.width = W+80; out.height = H+80; const o = out.getContext('2d'); o.shadowColor = 'rgba(0,0,0,.8)'; o.shadowBlur = 24; o.shadowOffsetX = 9; o.shadowOffsetY = 14; o.drawImage(c, 40, 40);
    return out;
  }
  function bezel(g, b, gates, cold) {
    const key = [b.columns, b.rows, b.s, +!!cold, ...gates.map(gt => gt.side[0]+gt.start+'.'+gt.span)].join(); let c = beds.get(key);
    if (!c) { c = makeBezel(b, gates, cold); beds.set(key, c); if (beds.size > 2) beds.delete(beds.keys().next().value); }
    g.drawImage(c, b.x-WIDE-40, b.y-WIDE-40);
  }
  // the side of a block: its own shape, darkened
  const dark = new WeakMap();
  function side(art) { let c = dark.get(art); if (!c) { c = document.createElement('canvas'); c.width = art.width; c.height = art.height; const q = c.getContext('2d'); q.drawImage(art, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(30,10,0,.52)'; q.fillRect(0, 0, c.width, c.height); dark.set(art, c); } return c; }
  // Its shadow and thickness are drawn once for each block picture and kept: a live blur on every block on every frame is too much for a phone.
  const stacks = [new WeakMap(), new WeakMap()], PAD = 64;
  function under(g, q, cells, s, x, y, lift) {
    const b = workshopDraw.block(cells, q.color, s); let c = stacks[lift ? 1 : 0].get(b.c);
    if (!c) {
      const d = s*.13; c = document.createElement('canvas'); c.width = b.c.width+PAD*2; c.height = b.c.height+PAD*2; const to = c.getContext('2d');
      to.save(); to.shadowColor = 'rgba(0,0,0,.75)'; to.shadowBlur = lift ? 30 : 18; to.shadowOffsetX = lift ? 18 : 10; to.shadowOffsetY = lift ? 30 : 17; to.drawImage(side(b.c), PAD, PAD+d); to.restore();
      for (let k = d; k > 2; k -= 3) to.drawImage(side(b.c), PAD, PAD+k);
      stacks[lift ? 1 : 0].set(b.c, c);
    }
    g.drawImage(c, x-b.M-PAD, y-b.M-PAD);
  }
  // the same grain for anything else, only where something is already drawn
  function grime(g, w, h, seed, s, soft = 1) {
    const R = rnd(seed*7919+13), ox = R()*512|0, oy = R()*512|0; g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .6*soft; g.translate(-ox, -oy); g.fillStyle = g.createPattern(leather(), 'repeat'); g.fillRect(ox, oy, w, h); g.restore();
  }
  const cloth = () => leather();
  let calm;
  function haze() {
    if (calm) return calm; const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); let seed = 71; const R = () => (seed = seed*16807%2147483647)/2147483647;
    // soft patches only, each drawn again across the edges so that the repeat does not show
    for (let i = 0; i < 150; i++) { const x = R()*n, y = R()*n, r = 26+R()*58, ink = i%2 ? '120,190,180' : '0,8,10', a = (i%2 ? .05 : .13)*(.5+R());
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { if (x+dx+r < 0 || x+dx-r > n || y+dy+r < 0 || y+dy-r > n) continue; const v = q.createRadialGradient(x+dx, y+dy, 0, x+dx, y+dy, r); v.addColorStop(0, `rgba(${ink},${a})`); v.addColorStop(1, `rgba(${ink},0)`); q.fillStyle = v; q.fillRect(x+dx-r, y+dy-r, 2*r, 2*r); } }
    return calm = c;
  }
  // a used finish for the item art: speckle, scratches and a darker edge, only where the picture is
  const old = new WeakMap();
  function worn(img) {
    let c = old.get(img); if (c) return c; c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const q = c.getContext('2d'), R = rnd(img.width*13+img.height+5), u = img.width/100;
    q.filter = 'saturate(.82) contrast(1.08)'; q.drawImage(img, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) { q.fillStyle = R() > .55 ? 'rgba(255,232,190,.22)' : 'rgba(50,25,5,.25)'; q.fillRect(R()*c.width, R()*c.height, u*(.4+R()), u*(.3+R()*.6)); }
    const v = q.createRadialGradient(c.width*.42, c.height*.38, c.width*.15, c.width/2, c.height/2, c.width*.62); v.addColorStop(0, 'rgba(60,30,0,0)'); v.addColorStop(1, 'rgba(40,18,0,.3)'); q.fillStyle = v; q.fillRect(0, 0, c.width, c.height);
    old.set(img, c); return c;
  }
  return {floor, bezel, under, worn, grime, cloth, haze};
})();
