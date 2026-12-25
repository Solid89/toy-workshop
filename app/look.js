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
        g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(cx+3, cy+4, rr, 0, 7); g.fill(); const u = g.createLinearGradient(cx-rr, cy-rr, cx+rr, cy+rr); u.addColorStop(0, `hsl(${hue},42%,${l+11}%)`); u.addColorStop(1, `hsl(${hue},55%,${l-3}%)`); g.fillStyle = u; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); }
    }
    g.fillStyle = g.createPattern(leather(), 'repeat'); g.fillRect(0, 0, c.width, c.height);
    made.set(key, c); return c;
  }
  // the floor, sunk below the walls
  function floor(g, b) {
    g.drawImage(floorArt(b.columns, b.rows, b.s), b.x, b.y);
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 46; g.shadowOffsetX = 14; g.shadowOffsetY = 18; g.lineWidth = 60; g.strokeStyle = '#000'; g.strokeRect(b.x-31, b.y-31, b.w+62, b.h+62); g.shadowOffsetX = -5; g.shadowOffsetY = -6; g.shadowBlur = 20; g.strokeRect(b.x-31, b.y-31, b.w+62, b.h+62); g.restore();
    roll(g, b);
  }
  // The inside of the wall is a rolled leather edge: dark at its foot, a soft glare along the crest, and round in the corners.
  // Light is from the upper left, so the far (lower right) side of the roll catches more of it.
  const ROLL = 24;
  function roll(g, b) {
    const r = b.s*.24, ring = d => g.roundRect(b.x-d, b.y-d, b.w+d*2, b.h+d*2, r+d), mixAt = (p, d) => { let i = 1; while (i < p.length-1 && p[i][0] < d) i++; const [a, u] = p[i-1], [z, v] = p[i]; return u+(v-u)*Math.max(0, Math.min(1, (d-a)/(z-a))); };
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); ring(0); g.fillStyle = '#0a3132'; g.fill('evenodd');
    // [distance from the floor, light]: below zero is shade, above is glare
    const near = [[0, -.72], [3, -.6], [8, -.3], [13, 0], [17, .2], [20, .12], [ROLL, 0]], far = [[0, -.55], [3, -.28], [8, .08], [14, .46], [18, .3], [21, .02], [ROLL, 0]];
    for (let d = 0; d <= ROLL; d += 1) for (const [p, corner] of [[near, 0], [far, 1]]) {
      const a = mixAt(p, d), v = g.createLinearGradient(b.x, b.y, b.x+b.w, b.y+b.h), col = a < 0 ? '0,8,8' : '175,232,215', on = `rgba(${col},${Math.abs(a)})`, off = `rgba(${col},0)`;
      v.addColorStop(0, corner ? off : on); v.addColorStop(.38, corner ? off : on); v.addColorStop(.62, corner ? on : off); v.addColorStop(1, corner ? on : off);
      g.strokeStyle = v; g.lineWidth = 1.35; g.beginPath(); ring(d); g.stroke();
    }
    g.restore();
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
  // a used finish for the item art: speckle, scratches and a darker edge, only where the picture is
  const old = new WeakMap();
  function worn(img) {
    let c = old.get(img); if (c) return c; c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const q = c.getContext('2d'), R = rnd(img.width*13+img.height+5), u = img.width/100;
    q.filter = 'saturate(.82) contrast(1.08)'; q.drawImage(img, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) { q.fillStyle = R() > .55 ? 'rgba(255,232,190,.22)' : 'rgba(50,25,5,.25)'; q.fillRect(R()*c.width, R()*c.height, u*(.4+R()), u*(.3+R()*.6)); }
    const v = q.createRadialGradient(c.width*.42, c.height*.38, c.width*.15, c.width/2, c.height/2, c.width*.62); v.addColorStop(0, 'rgba(60,30,0,0)'); v.addColorStop(1, 'rgba(40,18,0,.3)'); q.fillStyle = v; q.fillRect(0, 0, c.width, c.height);
    old.set(img, c); return c;
  }
  return {floor, under, worn, grime, cloth};
})();
