// The used-leather look: a weathered floor sunk inside deep walls, thick blocks that cast shadows, a worn finish on the items.
const workshopLook = (() => {
  const rnd = seed => () => (seed = (seed*48271)%2147483647)/2147483647;
  let made = new Map();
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
    // wear: worn pale patches, darker stains, scratches and grain
    const blot = (n, col, a, lo, hi) => { for (let i = 0; i < n; i++) { const x = R()*c.width, y = R()*c.height, r = s*(lo+R()*(hi-lo)), v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${col},${a*(.5+R()*.5)})`); v.addColorStop(1, `rgba(${col},0)`); g.fillStyle = v; g.fillRect(x-r, y-r, r*2, r*2); } };
    blot(cols*rows/3, '150,190,160', .13, .3, 1.3); blot(cols*rows/3, '0,8,6', .34, .4, 1.6); blot(cols*2, '120,90,40', .1, .3, .9);
    g.lineCap = 'round'; for (let i = 0; i < cols*rows*1.4; i++) { const x = R()*c.width, y = R()*c.height, a = R()*3.1, len = 4+R()*22; g.strokeStyle = R() > .45 ? 'rgba(185,215,200,.11)' : 'rgba(0,0,0,.28)'; g.lineWidth = .8+R(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x+Math.cos(a)*len*.5+R()*5, y+Math.sin(a)*len*.5, x+Math.cos(a)*len, y+Math.sin(a)*len); g.stroke(); }
    for (let i = 0; i < c.width*c.height/55; i++) { g.fillStyle = R() > .5 ? 'rgba(200,230,215,.07)' : 'rgba(0,0,0,.2)'; g.fillRect(R()*c.width, R()*c.height, 1.6, 1.6); }
    made.set(key, c); return c;
  }
  // the floor, sunk below the walls
  function floor(g, b) {
    g.drawImage(floorArt(b.columns, b.rows, b.s), b.x, b.y);
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 46; g.shadowOffsetX = 14; g.shadowOffsetY = 18; g.lineWidth = 60; g.strokeStyle = '#000'; g.strokeRect(b.x-31, b.y-31, b.w+62, b.h+62); g.shadowOffsetX = -5; g.shadowOffsetY = -6; g.shadowBlur = 20; g.strokeRect(b.x-31, b.y-31, b.w+62, b.h+62); g.restore();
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
  // The wear the floor has, for anything else: pale rubbed patches, darker stains, scratches and grain, only where something is already drawn.
  function grime(g, w, h, seed, s, soft = 1) {
    const R = rnd(seed*7919+13), area = w*h/(s*s); g.save(); g.globalCompositeOperation = 'source-atop';
    const blot = (n, col, a, lo, hi) => { for (let i = 0; i < n; i++) { const x = R()*w, y = R()*h, r = s*(lo+R()*(hi-lo)), v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${col},${a*soft*(.5+R()*.5)})`); v.addColorStop(1, `rgba(${col},0)`); g.fillStyle = v; g.fillRect(x-r, y-r, r*2, r*2); } };
    blot(Math.ceil(area*.7), '255,240,215', .24, .15, .7); blot(Math.ceil(area*.9), '35,14,0', .34, .2, .8);
    g.lineCap = 'round'; for (let i = 0; i < area*5; i++) { const x = R()*w, y = R()*h, a = R()*3.1, len = 3+R()*s*.22; g.strokeStyle = R() > .5 ? `rgba(255,240,215,${.3*soft})` : `rgba(30,10,0,${.34*soft})`; g.lineWidth = .7+R(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x+Math.cos(a)*len*.5+R()*4, y+Math.sin(a)*len*.5, x+Math.cos(a)*len, y+Math.sin(a)*len); g.stroke(); }
    for (let i = 0; i < w*h/38; i++) { g.fillStyle = R() > .5 ? `rgba(255,240,215,${.16*soft})` : `rgba(20,8,0,${.24*soft})`; g.fillRect(R()*w, R()*h, 1.6, 1.6); }
    g.restore();
  }
  // a square of wear that repeats over the fabric around the board
  let weave;
  function cloth() {
    if (weave) return weave; const N = 512, one = document.createElement('canvas'); one.width = one.height = N; const q = one.getContext('2d'), R = rnd(4242);
    const wrap = f => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy); };
    for (let i = 0; i < 70; i++) { const x = R()*N, y = R()*N, r = 25+R()*90, col = R() > .5 ? '150,200,185' : '0,0,0', a = col === '0,0,0' ? .12+R()*.14 : .04+R()*.06; wrap((dx, dy) => { const v = q.createRadialGradient(x+dx, y+dy, 0, x+dx, y+dy, r); v.addColorStop(0, `rgba(${col},${a})`); v.addColorStop(1, `rgba(${col},0)`); q.fillStyle = v; q.fillRect(x+dx-r, y+dy-r, r*2, r*2); }); }
    q.lineCap = 'round'; for (let i = 0; i < 260; i++) { const x = R()*N, y = R()*N, a = R()*3.1, len = 5+R()*30, st = R() > .45 ? 'rgba(175,215,200,.12)' : 'rgba(0,0,0,.34)', lw = .8+R(); wrap((dx, dy) => { q.strokeStyle = st; q.lineWidth = lw; q.beginPath(); q.moveTo(x+dx, y+dy); q.lineTo(x+dx+Math.cos(a)*len, y+dy+Math.sin(a)*len); q.stroke(); }); }
    for (let i = 0; i < 5200; i++) { q.fillStyle = R() > .5 ? 'rgba(200,235,220,.09)' : 'rgba(0,0,0,.26)'; q.fillRect(R()*N, R()*N, 1.8, 1.8); }
    return weave = one;
  }
  // a used finish for the item art: speckle, scratches and a darker edge, only where the picture is
  const old = new WeakMap();
  function worn(img) {
    let c = old.get(img); if (c) return c; c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const q = c.getContext('2d'), R = rnd(img.width*13+img.height+5), u = img.width/100;
    q.filter = 'saturate(.82) contrast(1.08)'; q.drawImage(img, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) { q.fillStyle = R() > .55 ? 'rgba(255,232,190,.22)' : 'rgba(50,25,5,.25)'; q.fillRect(R()*c.width, R()*c.height, u*(.4+R()), u*(.3+R()*.6)); }
    q.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = R()*c.width, y = R()*c.height; q.strokeStyle = R() > .5 ? 'rgba(255,235,200,.28)' : 'rgba(40,20,0,.28)'; q.lineWidth = u*.5; q.beginPath(); q.moveTo(x, y); q.lineTo(x+(R()-.5)*u*14, y+(R()-.5)*u*9); q.stroke(); }
    const v = q.createRadialGradient(c.width*.42, c.height*.38, c.width*.15, c.width/2, c.height/2, c.width*.62); v.addColorStop(0, 'rgba(60,30,0,0)'); v.addColorStop(1, 'rgba(40,18,0,.3)'); q.fillStyle = v; q.fillRect(0, 0, c.width, c.height);
    old.set(img, c); return c;
  }
  return {floor, under, worn, grime, cloth};
})();
