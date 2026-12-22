/* The newer kinds of block, and everything built into the bench: posts, paint pots, buttons and bars, one-way squares, ropes, darkness and mist.
   Marks are moulded, wrapped or cut into the block itself, in the same light as the rest. */
const workshopFittings = (() => {
  const D = workshopDraw, {mix, round, canvas, baked, memo, PAINT, FONT} = D, K = D.kit, TAU = Math.PI*2;
  const RAIN = ['#e8474d','#f76d0c','#fbb414','#22a955','#0f63d8','#94339a'], BRASS = '#d9a441', WOODEN = '#e3b06e';
  const grad = (q, x0, y0, x1, y1, stops) => { const v = q.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => v.addColorStop(t, c)); return v; };
  const disc = (q, x, y, r, fill) => { q.fillStyle = fill; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); };
  const base = (q, cells, color, s, bare) => { const b = D.block(cells, color, s, bare); q.drawImage(b.c, -b.M, -b.M); };
  // Lays a texture over the lit face of a block without touching its shape.
  function dressed(q, cells, color, s, bare, paint) { const b = D.block(cells, color, s, bare), c = canvas(b.c.width, b.c.height), k = c.getContext('2d'); k.drawImage(b.c, 0, 0); k.globalCompositeOperation = 'source-atop'; k.translate(b.M, b.M); paint(k, b); q.drawImage(c, -b.M, -b.M); }
  function metalRing(q, x, y, r, inner, dark = '#5a3a10') { q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = r*.25; q.shadowOffsetY = r*.1; disc(q, x, y, r, dark); q.restore(); disc(q, x, y, r*.97, grad(q, x-r, y-r, x+r, y+r, [[0,'#ffefbe'],[.4,'#d9a445'],[1,'#77490f']])); disc(q, x, y, inner*1.06, grad(q, x-r, y-r, x+r, y+r, [[0,'#7a4c12'],[1,'#f3cd7c']])); }

  // ----- blocks -----
  const MARKS = {
    // paper in the block's own colour, folded at the edges, a satin ribbon and a rosette that counts down
    wrap(q, p, cells, s, st) {
      const color = PAINT[p.color] ?? RAIN[1], has = (x, y) => cells.some(c => c[0] === x && c[1] === y), [cx, cy] = D.centreOf(cells);
      dressed(q, cells, p.color === 'rainbow' ? '#e9e4f4' : mix(color, '#ffffff', .1), s, [[-1,-1,12,12]], k => {
        if (p.color === 'rainbow') rainbow(k, cells, s, .75);
        k.fillStyle = 'rgba(255,255,255,.3)'; for (const [x, y] of cells) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i+j)%2 === 0) star(k, (x+i/4+.125)*s, (y+j/4+.125)*s, s*.052, 5);
        for (const [x, y] of cells) for (const [a, b, rot] of [[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]]) if (!has(x+a, y+b)) { k.save(); k.translate((x+.5)*s, (y+.5)*s); k.rotate(rot*Math.PI/2); k.fillStyle = rot === 2 || rot === 1 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.2)'; k.beginPath(); k.moveTo(-s*.5, -s*.5); k.lineTo(s*.5, -s*.5); k.lineTo(s*.34, -s*.3); k.lineTo(-s*.34, -s*.3); k.fill(); k.strokeStyle = 'rgba(0,0,0,.16)'; k.lineWidth = 1.5; k.stroke(); k.restore(); }
        const ribbon = (x0, y0, w, h, up) => { k.fillStyle = 'rgba(0,0,0,.22)'; k.fillRect(x0+(up ? 2 : 0), y0+(up ? 0 : 3), w, h); k.fillStyle = up ? grad(k, x0, 0, x0+w, 0, [[0,'#d98c1a'],[.18,'#ffd977'],[.5,'#fff3c4'],[.82,'#ffd977'],[1,'#c97a10']]) : grad(k, 0, y0, 0, y0+h, [[0,'#ffe9a4'],[.3,'#fff6d2'],[.75,'#ffd56a'],[1,'#c97a10']]); k.fillRect(x0, y0, w, h); };
        const band = s*.2, col = Math.floor(cx), row = Math.floor(cy); for (const [x, y] of cells) { if (x === col || (cx%1 === 0 && x === cx-1)) if (y === y) ribbon((cx-.5*band/s)*s, y*s, band, s, true); } for (const [x, y] of cells) if (y === row || (cy%1 === 0 && y === cy-1)) ribbon(x*s, cy*s-band/2, s, band, false);
      });
      rosette(q, cx*s, cy*s, s, st.wrap);
    },
    // a parade number, cast in brass when it is this block's turn
    order(q, p, cells, s, st) {
      const color = PAINT[p.color], [cx, cy] = D.centreOf(cells), X = cx*s, Y = cy*s, next = st.next; base(q, cells, p.color, s, [K.plate(cells)]);
      if (next) { metalRing(q, X, Y, s*.41, s*.34); disc(q, X, Y, s*.33, grad(q, X, Y-s*.33, X, Y+s*.33, [[0,'#fff0b8'],[1,'#e0a637']])); K.carved(q, s, '#4a2a05', 'rgba(255,250,220,.95)', K.lettering(q, String(p.order), X, Y, s*.56)); }
      else { disc(q, X, Y+2, s*.4, 'rgba(255,255,255,.34)'); disc(q, X, Y, s*.4, mix(color, '#000000', .5)); disc(q, X, Y+1.5, s*.385, mix(color, '#000000', .2)); for (let i = 0; i < 12; i++) disc(q, X+Math.cos(i*TAU/12)*s*.335, Y+Math.sin(i*TAU/12)*s*.335, s*.026, mix(color, '#ffffff', .45)); K.raised(q, color, s, Y-s*.26, Y+s*.26, K.lettering(q, String(p.order), X, Y, s*.5)); }
    },
    // bare turned wood, with its grain running through the studs
    raw(q, p, cells, s) { dressed(q, cells, WOODEN, s, [], (k, b) => grain(k, b, cells, s)); },
    // a steel pin with two moulded arrows running round it
    turns(q, p, cells, s) {
      const color = PAINT[p.color], [cx, cy] = pivot(p, cells), X = cx*s, Y = cy*s, h = K.HALF; base(q, cells, p.color, s, [[cx-h, cy-h, cx+h, cy+h]]); disc(q, X, Y+2, s*.41, 'rgba(255,255,255,.34)'); disc(q, X, Y, s*.41, mix(color, '#000000', .5)); disc(q, X, Y+1.8, s*.395, grad(q, X, Y-s*.4, X, Y+s*.4, [[0,mix(color, '#000000', .36)],[1,mix(color, '#000000', .16)]]));
      K.raised(q, color, s, Y-s*.34, Y+s*.34, (dx, dy) => { for (const a of [0, Math.PI]) { q.save(); q.translate(X+dx, Y+dy); q.rotate(a); q.lineCap = 'butt'; q.lineWidth = s*.105; q.strokeStyle = q.fillStyle; q.beginPath(); q.arc(0, 0, s*.255, -2.75, -.75); q.stroke(); q.translate(Math.cos(-.62)*s*.255, Math.sin(-.62)*s*.255); q.rotate(-.62+Math.PI/2+.12); q.beginPath(); q.moveTo(s*.155, 0); q.lineTo(-s*.03, -s*.145); q.lineTo(-s*.03, s*.145); q.closePath(); q.fill(); q.restore(); } });
      disc(q, X+1, Y+3, s*.12, 'rgba(0,0,0,.45)'); disc(q, X, Y, s*.115, grad(q, X-s*.1, Y-s*.1, X+s*.1, Y+s*.1, [[0,'#ffffff'],[.45,'#b3bfc4'],[1,'#566268']])); disc(q, X, Y, s*.045, '#33434a');
    },
    // an alarm clock moulded into the lid: two bells, feet and the drags that are left
    alarm(q, p, cells, s, st) {
      const color = PAINT[p.color], hot = st.alarm <= 3, [cx, cy] = D.centreOf(cells), X = cx*s, Y = cy*s+s*.03, r = s*.3; base(q, cells, p.color, s, [K.plate(cells, .44)]);
      const body = (dx, dy) => { for (const d of [-1, 1]) { q.save(); q.translate(X+dx+d*r*.72, Y+dy-r*.83); q.rotate(d*.7); q.beginPath(); q.arc(0, 0, r*.43, Math.PI, 0); q.closePath(); q.fill(); q.restore(); q.save(); q.translate(X+dx+d*r*.66, Y+dy+r*.86); q.rotate(-d*.6); round(q, -r*.11, -r*.1, r*.22, r*.42, r*.1); q.fill(); q.restore(); } round(q, X+dx-r*.09, Y+dy-r*1.36, r*.18, r*.42, r*.06); q.fill(); q.beginPath(); q.arc(X+dx, Y+dy, r, 0, 7); q.fill(); };
      K.raised(q, hot ? '#ffcf4a' : mix(color, '#ffffff', .1), s, Y-r*1.3, Y+r*1.2, body);
      disc(q, X, Y, r*.8, hot ? '#7a0f0a' : mix(color, '#000000', .55)); disc(q, X, Y+1.5, r*.76, hot ? grad(q, X, Y-r, X, Y+r, [[0,'#c91f14'],[1,'#ff5a46']]) : grad(q, X, Y-r, X, Y+r, [[0,'#e9e2cf'],[1,'#fffaf0']])); for (let i = 0; i < 12; i++) disc(q, X+Math.sin(i*TAU/12)*r*.65, Y-Math.cos(i*TAU/12)*r*.65, i%3 ? r*.03 : r*.055, hot ? 'rgba(255,255,255,.7)' : 'rgba(60,34,10,.55)');
      q.font = `800 ${r*(st.alarm > 9 ? .86 : 1.05)}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = hot ? '#fff6e0' : '#3b2208'; q.fillText(String(st.alarm), X, Y+r*.07);
    },
    // a little time to win: a clock ring with the seconds it gives
    bonus(q, p, cells, s) {
      const color = PAINT[p.color], [cx, cy] = D.centreOf(cells), X = cx*s, Y = cy*s, r = s*.4; base(q, cells, p.color, s, [K.plate(cells, .43)]); metalRing(q, X, Y, r, r*.86); disc(q, X, Y, r*.84, grad(q, X, Y-r, X, Y+r, [[0,'#efe6cd'],[1,'#fffaf0']])); for (let i = 0; i < 12; i++) { q.save(); q.translate(X, Y); q.rotate(i*TAU/12); q.fillStyle = 'rgba(70,40,10,.6)'; q.fillRect(-r*.025, -r*.8, r*.05, i%3 ? r*.09 : r*.16); q.restore(); }
      q.font = `800 ${r*.92}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = 'rgba(255,255,255,.9)'; q.fillText('+'+p.bonus, X, Y+r*.1+1.5); q.fillStyle = mix(color, '#000000', .25); q.fillText('+'+p.bonus, X, Y+r*.1);
    },
    // gold leaf round the edge and a star set in the middle
    gold(q, p, cells, s) {
      const [cx, cy] = D.centreOf(cells), X = cx*s, Y = cy*s; base(q, cells, p.color, s, [K.plate(cells)]); const [w, h] = D.size(cells), W = w*s+44, H = h*s+56, gilt = K.layer(W, H, cells, s, s*.055, s*.13, 22, 22, k => grad(k, 0, 0, W, H, [[0,'#fff2b0'],[.3,'#e2a52b'],[.55,'#fff0a6'],[1,'#b87410']])), k = gilt.getContext('2d'); k.globalCompositeOperation = 'destination-out'; k.drawImage(K.layer(W, H, cells, s, s*.105, s*.1, 22, 22, () => '#000'), 0, 0); q.drawImage(gilt, -22, -22);
      q.save(); q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 6; q.shadowOffsetY = 3; q.fillStyle = '#8a5510'; star(q, X, Y+1.5, s*.37, 5, .52); q.restore(); q.fillStyle = grad(q, X-s*.3, Y-s*.3, X+s*.3, Y+s*.3, [[0,'#fff8d0'],[.45,'#ffcf45'],[1,'#d08a14']]); star(q, X, Y, s*.34, 5, .52); q.fillStyle = 'rgba(255,255,255,.65)'; star(q, X-s*.02, Y-s*.03, s*.17, 5, .5);
    },
    // a doll in a doll in a doll: three colours, one inside the other
    core(q, p, cells, s) {
      const [w, h] = D.size(cells), W = w*s+44, H = h*s+56; base(q, cells, p.color, s, [[-1,-1,12,12]]); let outer = PAINT[p.color];
      for (const [inset, name] of [[.13, p.inner], [.265, p.core]]) { const c = PAINT[name], at = (i, fill, dy = 0) => q.drawImage(K.layer(W, H, cells, s, i*s, s*.11, 22, 22, fill), -22, -22+dy); at(inset, () => 'rgba(255,255,255,.45)', 2.3); at(inset, () => mix(outer, '#000000', .6)); at(inset+.026, k => grad(k, 0, 0, W*.4, H, [[0,mix(c, '#000000', .12)],[1,c]]), 1.8); outer = c; }
      for (const [x, y] of cells) K.stud(q, (x+.5)*s, (y+.5)*s, s*.1, outer);
    },
    rainbow(q, p, cells, s) { dressed(q, cells, '#f4f0ff', s, [], k => rainbow(k, cells, s, .8)); }
  };
  function rainbow(k, cells, s, a) { const [w, h] = D.size(cells), L = (w+h)*s, v = k.createLinearGradient(0, 0, L*.62, L*.62*h/w); RAIN.forEach((c, i) => { v.addColorStop(i/RAIN.length+.012, c); v.addColorStop((i+1)/RAIN.length-.012, c); }); k.globalCompositeOperation = 'source-atop'; k.globalAlpha = a; k.fillStyle = v; k.save(); k.globalCompositeOperation = 'multiply'; const m = canvas(k.canvas.width, k.canvas.height), q = m.getContext('2d'); q.drawImage(k.canvas, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = v; q.translate(16, 16); q.fillRect(-16, -16, m.width, m.height); k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = a; k.drawImage(m, 0, 0); k.restore(); k.globalAlpha = 1; }
  // Planed pine: long dark growth lines that part around a knot or two, over a warm board. The studs keep their own light and shadow.
  function grain(k, b, cells, s) {
    const [w, h] = D.size(cells), W = w*s, Hh = h*s, up = h > w, L = up ? Hh : W, A = up ? W : Hh; let seed = cells.reduce((v, [x, y]) => v*31+x*7+y*13+5 & 65535, 17); const rnd = () => (seed = seed*75+74 & 65535)/65536;
    const knots = Array.from({length:Math.max(1, Math.round(cells.length/2.4))}, () => { const [x, y] = cells[Math.floor(rnd()*cells.length)], cx = (x+.5+.24*(rnd()-.5))*s, cy = (y+.48+.2*(rnd()-.5))*s; return up ? [cy, cx, s*(.10+.05*rnd())] : [cx, cy, s*(.10+.05*rnd())]; });
    k.save(); k.globalCompositeOperation = 'multiply'; if (up) { k.translate(W, 0); k.rotate(Math.PI/2); } const flip = v => up ? A-v : v; k.lineCap = 'round';
    for (let i = 0; i < 5; i++) { k.fillStyle = `rgba(176,112,52,${.10+.12*rnd()})`; k.fillRect(0, rnd()*A, L, s*(.08+.16*rnd())); }
    for (let y = s*.03; y < A; y += s*(.045+.05*rnd())) { const wave = rnd()*7, tall = s*(.012+.02*rnd()); k.strokeStyle = `rgba(${120+40*rnd()|0},${66+24*rnd()|0},${26+16*rnd()|0},${.30+.42*rnd()})`; k.lineWidth = s*(.010+.022*rnd()); k.beginPath();
      for (let x = -4; x <= L+6; x += s*.08) { let v = y+tall*Math.sin(x/(s*.55)+wave); for (const [kx, ky, r] of knots) { const dy = v-flip(ky); v += (dy < 0 ? -1 : 1)*r*1.25*Math.exp(-(((x-kx)/(r*2.3))**2))*Math.exp(-Math.abs(dy)/(r*1.7)); } k.lineTo(x, v); } k.stroke(); }
    for (const [kx, ky, r] of knots) { const y = flip(ky); for (const [q, c] of [[1.05,'rgba(150,88,38,.35)'],[.74,'rgba(120,64,24,.5)'],[.42,'rgba(74,36,12,.72)']]) { k.fillStyle = c; k.beginPath(); k.ellipse(kx, y, r*q*1.35, r*q*.86, 0, 0, 7); k.fill(); } }
    k.restore(); k.save(); k.globalCompositeOperation = 'destination-in'; k.drawImage(b.c, -b.M, -b.M); k.restore();
  }
  function star(q, x, y, r, n = 5, dip = .46) { q.beginPath(); for (let i = 0; i < n*2; i++) { const a = i*Math.PI/n-Math.PI/2, d = i%2 ? r*dip : r; q.lineTo(x+Math.cos(a)*d, y+Math.sin(a)*d); } q.closePath(); q.fill(); }
  function rosette(q, x, y, s, n) {
    q.save(); q.shadowColor = 'rgba(0,0,0,.45)'; q.shadowBlur = 7; q.shadowOffsetY = 4; for (let i = 0; i < 10; i++) { q.save(); q.translate(x, y); q.rotate(i*TAU/10); q.fillStyle = grad(q, 0, -s*.42, 0, -s*.2, [[0,i%2 ? '#ffe08a' : '#fff0ba'],[1,'#d08a18']]); q.beginPath(); q.ellipse(0, -s*.29, s*.115, s*.135, 0, 0, 7); q.fill(); q.restore(); q.shadowColor = 'transparent'; } q.restore();
    disc(q, x, y+1.5, s*.27, '#a86410'); disc(q, x, y, s*.262, grad(q, x, y-s*.26, x, y+s*.26, [[0,'#fffaf0'],[1,'#f2dcae']])); q.font = `800 ${s*(n > 9 ? .34 : .4)}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#5a2c04'; q.fillText(String(n), x, y+s*.025);
  }
  // A bar turns about its middle, a corner about its elbow's square.
  const PIN = {h2:[.5,.5], v2:[.5,.5], h3:[1.5,.5], v3:[.5,1.5], a:[1,1], b:[1,1], c:[1,1], d:[1,1]};
  const pivot = (p, cells) => PIN[p.shape] ?? D.centreOf(cells);
  // Draws the block if it is one of these; false leaves it to the ordinary ones.
  function piece(g, p, cells, s, x, y, st) {
    const kind = st.wrap > 0 ? 'wrap' : p.raw ? 'raw' : st.alarm != null ? 'alarm' : p.order ? 'order' : p.core ? 'core' : p.turns ? 'turns' : p.bonus ? 'bonus' : p.gold ? 'gold' : p.color === 'rainbow' && !p.keyId && !p.lockId && !p.movement ? 'rainbow' : null; if (!kind) return false;
    const key = [kind, p.color, p.inner, p.core, p.shape, kind === 'wrap' ? st.wrap : kind === 'alarm' ? st.alarm : kind === 'order' ? p.order+(st.next ? 'n' : '') : p.bonus].join(); K.onBlock(g, key, cells, s, x, y, q => MARKS[kind](q, p, cells, s, st)); return true;
  }

  // ----- built into the bench: (x, y) is the corner of the square, s its size -----
  // A post stays where it is: a turned walnut block with a brass cap, bolted down.
  const post = (g, s, x, y) => baked(g, 'post'+s, [-14, -14, s+28, s+34], q => {
    q.save(); q.shadowColor = 'rgba(0,0,0,.65)'; q.shadowBlur = s*.14; q.shadowOffsetY = s*.1; q.fillStyle = '#1c0f08'; round(q, 2, 2, s-4, s-4, s*.14); q.fill(); q.restore(); q.save(); round(q, 2.5, 2.5, s-5, s-5, s*.14); q.clip(); q.drawImage(D.images.wood, 40, 30, 150, 150, 0, 0, s, s); q.fillStyle = 'rgba(30,12,2,.34)'; q.fillRect(0, 0, s, s); q.lineWidth = 4; q.strokeStyle = 'rgba(255,214,160,.45)'; round(q, 4, 4, s-8, s-8, s*.12); q.stroke(); q.fillStyle = 'rgba(0,0,0,.32)'; q.fillRect(0, s*.86, s, s*.14); q.restore();
    for (const a of [.17, .83]) for (const b of [.17, .83]) { disc(q, a*s, b*s+1, s*.055, '#3a210a'); disc(q, a*s, b*s, s*.045, '#f0c46c'); }
    metalRing(q, s/2, s/2, s*.32, s*.25); disc(q, s/2, s/2, s*.255, (() => { const v = q.createRadialGradient(s*.42, s*.38, s*.02, s/2, s/2, s*.27); v.addColorStop(0, '#fffbe0'); v.addColorStop(.35, '#f2c45c'); v.addColorStop(1, '#a86c1a'); return v; })());
  }, x, y);
  // A pot of paint set into the bench. `t`: 0-1 while a block is being dipped.
  function pot(g, s, x, y, color, now, dip = 1) {
    const c = PAINT[color]; baked(g, 'pot'+color+s, [-8, -8, s+16, s+16], q => { metalRing(q, s/2, s/2, s*.45, s*.38, '#26363b'); disc(q, s/2, s/2, s*.39, mix(c, '#000000', .55)); disc(q, s/2, s/2+s*.02, s*.365, grad(q, s*.2, s*.15, s*.7, s*.9, [[0,mix(c, '#000000', .18)],[.6,c],[1,mix(c, '#ffffff', .22)]])); q.fillStyle = mix(c, '#000000', .15); q.beginPath(); q.ellipse(s*.93, s*.7, s*.05, s*.09, .4, 0, 7); q.fill(); }, x, y);
    g.save(); g.beginPath(); g.arc(x+s/2, y+s/2, s*.35, 0, 7); g.clip(); const w = now/900; g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x+s*(.38+.02*Math.sin(w)), y+s*.34, s*.13, s*.055, -.6, 0, 7); g.fill(); g.strokeStyle = mix(c, '#ffffff', .35); g.lineWidth = s*.03; const rings = dip < 1 ? [dip] : [(now/2600)%1]; for (const r of rings) { g.globalAlpha = (1-r)*(dip < 1 ? .9 : .35); g.beginPath(); g.arc(x+s/2, y+s/2, s*.36*r, 0, 7); g.stroke(); } g.restore();
  }
  // Drops of paint thrown up where a block was dipped.
  function splash(g, s, x, y, color, t) { const c = PAINT[color]; g.save(); g.globalAlpha = Math.min(1, 2*(1-t)); for (let i = 0; i < 14; i++) { const a = i*2.4, d = s*(.3+t*(.5+i%4*.16)); disc(g, x+s/2+Math.cos(a)*d, y+s/2+Math.sin(a)*d*.8-s*.5*t*(1-t)*2.2, s*(.075-.045*t)*(1+i%3*.3), i%3 ? c : mix(c, '#ffffff', .3)); } g.restore(); }
  // The big red button; it stays down once a block has pushed it.
  function button(g, s, x, y, down) {
    baked(g, 'button'+s, [-8, -8, s+16, s+16], q => { q.fillStyle = 'rgba(0,0,0,.45)'; round(q, 3, 3, s-6, s-6, s*.16); q.fill(); q.save(); round(q, 4, 4, s-8, s-8, s*.15); q.clip(); q.fillStyle = '#f3b91d'; q.fillRect(0, 0, s, s); q.fillStyle = '#23180c'; for (let i = -2; i < 6; i++) { q.beginPath(); q.moveTo(i*s*.28, s); q.lineTo(i*s*.28+s*.14, s); q.lineTo(i*s*.28+s*1.14, 0); q.lineTo(i*s*.28+s, 0); q.fill(); } q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(0, 0, s, s); q.restore(); disc(q, s/2, s/2, s*.38, '#12100c'); metalRing(q, s/2, s/2, s*.365, s*.31, '#26363b'); }, x, y);
    const h = s*.1*(1-down), cx = x+s/2, cy = y+s/2, r = s*.28; disc(g, cx, cy+s*.02, r, '#5a0c08'); if (h > .5) { g.fillStyle = '#8f1710'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI); g.arc(cx, cy-h, r, Math.PI, 0); g.fill(); } const v = g.createRadialGradient(cx-r*.35, cy-h-r*.45, r*.08, cx, cy-h, r); v.addColorStop(0, down > .5 ? '#c8ffb0' : '#ffb3a0'); v.addColorStop(.35, down > .5 ? '#3fb64a' : '#ea3d2c'); v.addColorStop(1, down > .5 ? '#1a7029' : '#b01a10'); disc(g, cx, cy-h, r, v);
  }
  // The bar that waits for the button: a striped rail on two pegs that sinks into its slot. `down` 0-1.
  function barrier(g, s, x, y, down, along) {
    baked(g, 'slot'+s, [-4, -4, s+8, s+8], q => { q.fillStyle = 'rgba(0,0,0,.6)'; round(q, s*.08, s*.08, s*.84, s*.84, s*.12); q.fill(); q.strokeStyle = 'rgba(243,185,29,.7)'; q.lineWidth = 2.5; q.setLineDash([s*.1, s*.07]); round(q, s*.08, s*.08, s*.84, s*.84, s*.12); q.stroke(); }, x, y);
    if (down >= 1) return; g.save(); g.beginPath(); g.rect(x-6, y-14, s+12, s+16); g.clip(); g.globalAlpha = Math.min(1, 2*(1-down)); const k = 1-.16*down;
    g.translate(x+s/2, y+s/2+s*.12*down); g.scale(k, k); g.translate(-s/2, -s/2); baked(g, 'rail'+s+along, [-12, -14, s+24, s+34], q => { q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = s*.1; q.shadowOffsetY = s*.09; q.fillStyle = '#5c0f0a'; round(q, s*.05, s*.05, s*.9, s*.9, s*.13); q.fill(); q.restore(); q.save(); round(q, s*.05, s*.03, s*.9, s*.88, s*.13); q.clip(); q.fillStyle = '#fbf3e2'; q.fillRect(0, 0, s, s); q.fillStyle = '#d9281b'; for (let i = -2; i < 5; i++) { q.beginPath(); q.moveTo(i*s*.4, s); q.lineTo(i*s*.4+s*.2, s); q.lineTo(i*s*.4+s*1.2, 0); q.lineTo(i*s*.4+s, 0); q.fill(); } q.fillStyle = grad(q, 0, 0, 0, s, [[0,'rgba(255,255,255,.45)'],[.18,'rgba(255,255,255,0)'],[.75,'rgba(0,0,0,.05)'],[1,'rgba(0,0,0,.42)']]); q.fillRect(0, 0, s, s); q.restore(); for (const a of [.24, .76]) { disc(q, a*s, s*.5+2, s*.085, 'rgba(0,0,0,.4)'); disc(q, a*s, s*.48, s*.08, grad(q, a*s-s*.08, s*.4, a*s+s*.08, s*.56, [[0,'#ffffff'],[.5,'#aeb9bd'],[1,'#59666b']])); } }, 0, 0); g.restore();
  }
  // A one-way square: brass chevrons let into the bench, with a little light running along them.
  const TURN = {right:0, down:1, left:2, up:3};
  function ratchet(g, s, x, y, way, now) {
    baked(g, 'way'+way+s, [-2, -2, s+4, s+4], q => { q.fillStyle = 'rgba(0,0,0,.4)'; round(q, s*.06, s*.06, s*.88, s*.88, s*.12); q.fill(); q.strokeStyle = 'rgba(217,164,65,.75)'; q.lineWidth = 2.5; round(q, s*.06, s*.06, s*.88, s*.88, s*.12); q.stroke(); q.translate(s/2, s/2); q.rotate(TURN[way]*Math.PI/2); for (const i of [-1, 0, 1]) chevron(q, i*s*.24, s, '#3b2408', 3); for (const i of [-1, 0, 1]) chevron(q, i*s*.24, s, BRASS, 0); }, x, y);
    const k = Math.floor(now/260)%5; if (k < 3) { g.save(); g.translate(x+s/2, y+s/2); g.rotate(TURN[way]*Math.PI/2); chevron(g, (k-1)*s*.24, s, 'rgba(255,240,180,.85)', 0); g.restore(); }
  }
  function chevron(q, x, s, color, dy) { q.fillStyle = color; q.beginPath(); [[-.1,-.27],[.02,-.27],[.15,0],[.02,.27],[-.1,.27],[.03,0]].forEach(([a, b]) => q.lineTo(x+a*s, b*s+dy)); q.closePath(); q.fill(); }
  // The rope round two blocks. a and b are the middles of the squares it is knotted on.
  function rope(g, s, a, b, loose = 0) {
    const [x0, y0] = a, [x1, y1] = b, d = Math.hypot(x1-x0, y1-y0), n = Math.max(4, Math.round(d/(s*.13))), sag = s*.05+loose*s*.5, at = t => [x0+(x1-x0)*t, y0+(y1-y0)*t+sag*4*t*(1-t)]; g.save(); g.globalAlpha = 1-loose; g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (w, c, dy = 0) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 12; i++) { const [x, y] = at(i/12); g.lineTo(x, y+dy); } g.stroke(); }; line(s*.2, 'rgba(0,0,0,.4)', s*.05); line(s*.17, '#6b4416'); line(s*.125, '#d8a65c');
    g.strokeStyle = 'rgba(107,68,22,.75)'; g.lineWidth = s*.026; for (let i = 0; i < n; i++) { const [x, y] = at((i+.5)/n), [u, v] = at(Math.min(1, (i+.6)/n)), r = Math.atan2(v-y, u-x)+.85; g.beginPath(); g.moveTo(x-Math.cos(r)*s*.07, y-Math.sin(r)*s*.07); g.lineTo(x+Math.cos(r)*s*.07, y+Math.sin(r)*s*.07); g.stroke(); }
    for (const [x, y] of [a, b]) baked(g, 'knot'+s, [-s*.36, -s*.36, s*.72, s*.76], q => { q.save(); q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 6; q.shadowOffsetY = 3; disc(q, 0, 0, s*.25, '#6b4416'); q.restore(); disc(q, 0, -1, s*.225, '#d8a65c'); q.lineCap = 'round'; for (let i = 0; i < 9; i++) { const r = i*TAU/9; q.strokeStyle = 'rgba(107,68,22,.7)'; q.lineWidth = s*.026; q.beginPath(); q.moveTo(Math.cos(r)*s*.09, Math.sin(r)*s*.09); q.quadraticCurveTo(Math.cos(r+.5)*s*.17, Math.sin(r+.5)*s*.17, Math.cos(r+.75)*s*.215, Math.sin(r+.75)*s*.215); q.stroke(); } disc(q, 0, 0, s*.085, '#8b5a20'); disc(q, -s*.012, -s*.02, s*.06, '#f0c988'); }, x, y);
    g.restore();
  }
  // ----- exits -----
  // A padlocked exit: an iron bar across the chute with the lock hanging on it. `open` 0-1 while it falls away.
  function padlock(g, gt, board, open = 0) {
    if (open >= 1) return; g.save(); const len = K.gateFrame(g, gt, board); g.globalAlpha = 1-open; g.translate(-18, len/2); g.fillStyle = 'rgba(0,0,0,.5)'; round(g, -9, -len/2+4, 20, len-8, 7); g.fill(); g.fillStyle = grad(g, -10, 0, 8, 0, [[0,'#8d9aa0'],[.4,'#e6edf0'],[1,'#4b575c']]); round(g, -10, -len/2+3, 17, len-8, 7); g.fill();
    g.rotate(-K.spin(gt)*Math.PI/2); g.translate(0, open*60); g.rotate(open*.8); const im = D.images.lock, h = Math.min(74, board.s*.86), w = h*im.width/im.height; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.drawImage(im, -w/2, -h/2, w, h); g.restore();
  }
  // An exit with two colours carries a turning disc that shows what comes next. `left` runs 1-0 to the change.
  function turner(g, gt, board, color, next, left, now) {
    g.save(); const len = K.gateFrame(g, gt, board); g.translate(-45, len/2); g.rotate(-K.spin(gt)*Math.PI/2); const r = 19, hurry = left < .2 ? .5+.5*Math.sin(now/70) : 0; disc(g, 0, 2.5, r+3, 'rgba(0,0,0,.5)'); disc(g, 0, 0, r+2.5, '#fff6dc'); disc(g, 0, 0, r, mix(PAINT[color], '#000000', .15)); g.fillStyle = hurry ? mix(PAINT[next], '#ffffff', .55*hurry) : PAINT[next]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI/2, -Math.PI/2+TAU*(1-left)); g.closePath(); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.lineCap = 'round'; for (const a of [0, Math.PI]) { g.save(); g.rotate(a+(1-left)*TAU); g.beginPath(); g.arc(0, 0, r*.52, -2.5, -.7); g.stroke(); g.translate(Math.cos(-.62)*r*.52, Math.sin(-.62)*r*.52); g.rotate(-.62+Math.PI/2); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r*.34, 0); g.lineTo(-r*.12, -r*.27); g.lineTo(-r*.12, r*.27); g.fill(); g.restore(); } g.restore();
  }
  // ----- the light goes out -----
  // A lantern hangs over the last place she touched; every exit keeps a small glow of its own colour.
  function dark(g, b, at, gates, now, colorOf) {
    const k = .5, pad = 74, W = Math.ceil((b.w+2*pad)*k), H = Math.ceil((b.h+2*pad)*k), c = memo('night'+W+'x'+H, () => canvas(W, H)), q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.fillStyle = 'rgba(2,8,20,.9)'; round(q, 26*k, 26*k, W-52*k, H-52*k, 40*k); q.fill(); q.globalCompositeOperation = 'destination-out'; q.setTransform(k, 0, 0, k, -(b.x-pad)*k, -(b.y-pad)*k);
    const hole = (x, y, r, a) => { const v = q.createRadialGradient(x, y, r*.12, x, y, r); v.addColorStop(0, `rgba(0,0,0,${a})`); v.addColorStop(.55, `rgba(0,0,0,${a*.8})`); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }, sway = 1+.018*Math.sin(now/210)+.012*Math.sin(now/77);
    hole(at[0], at[1], b.s*3.1*sway, 1); for (const gt of gates) { const [x, y] = mouth(gt, b); hole(x, y, b.s*(.75+.35*gt.span), .72); } g.drawImage(c, b.x-pad, b.y-pad, b.w+2*pad, b.h+2*pad);
    g.save(); g.globalCompositeOperation = 'lighter'; const v = g.createRadialGradient(at[0], at[1], 0, at[0], at[1], b.s*2.7); v.addColorStop(0, 'rgba(255,190,90,.24)'); v.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = v; g.fillRect(b.x-pad, b.y-pad, b.w+2*pad, b.h+2*pad); for (const gt of gates) { const [x, y] = mouth(gt, b), col = PAINT[colorOf(gt)], z = g.createRadialGradient(x, y, 0, x, y, b.s*(.6+.3*gt.span)); z.addColorStop(0, col+'66'); z.addColorStop(1, col+'00'); g.fillStyle = z; g.fillRect(x-b.s*2, y-b.s*2, b.s*4, b.s*4); } g.restore();
  }
  const mouth = (gt, b) => { const m = (gt.start+gt.span/2)*b.s; return {left:[b.x-10, b.y+m], right:[b.x+b.w+10, b.y+m], top:[b.x+m, b.y-10], bottom:[b.x+m, b.y+b.h+10]}[gt.side]; };
  // Steam over the exits: it drifts back where nobody has wiped for a while. `seen` maps a gate to when it was last wiped.
  function mist(g, b, gates, now, seen) {
    for (const [i, gt] of gates.entries()) { const [x, y] = mouth(gt, b), t = (now-(seen.get(gt.id) ?? -1e9))/1000, a = Math.max(0, Math.min(1, (t-3.2)/1.6)); if (a <= 0) continue; const side = gt.side === 'left' || gt.side === 'right', L = gt.span*b.s;
      g.save(); g.globalAlpha = a*.97; for (let k = 0; k < 9+gt.span*4; k++) { const f = Math.sin(k*91.7+i*13)*43758.5, u = f-Math.floor(f), h = Math.sin(k*47.3+i*29)*24634.6, w = h-Math.floor(h), along = (u-.5)*(L+b.s*.5)+Math.sin(now/1500+k)*5, off = (w-.5)*66+Math.cos(now/1900+k*2)*4; g.drawImage(puff(), x+(side ? off : along)-46, y+(side ? along : off)-46, 92, 92); } g.restore(); }
  }
  const puff = () => memo('puff', () => { const c = canvas(92, 92), q = c.getContext('2d'), v = q.createRadialGradient(46, 46, 4, 46, 46, 45); v.addColorStop(0, 'rgba(226,236,240,.96)'); v.addColorStop(.55, 'rgba(206,222,228,.72)'); v.addColorStop(1, 'rgba(200,220,228,0)'); q.fillStyle = v; q.fillRect(0, 0, 92, 92); return c; });
  return {piece, pivot, post, pot, splash, button, barrier, ratchet, rope, padlock, turner, dark, mist, mouth, star};
})();
