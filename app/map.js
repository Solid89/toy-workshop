/* The world map: one railway climbing through all 100 levels. Scrolls by finger, wheel or keys; the robot rides it after a win. */
const workshopMap = (() => {
  const GAP = 208, CROSSING = 170, LAST = 100, EAR = 74, LEAD = 100, BOW = 140, TAU = Math.PI*2;
  // Heights grow upward: level 1 is 0. The two worlds are parted by a wider crossing with a bridge.
  const height = n => (n-1)*GAP + (n > 50 ? CROSSING : 0);
  const OFFSET = [-46, 58, -82, 40, -28, 84, -64, 22];          // the track's sway repeats every eight levels
  const across = n => 512 + OFFSET[((n-1)%8+8)%8];
  const bulge = n => n % 2 ? 1 : -1;                             // which side the track to the next level swings out on
  const DISTRICTS = [
    ['Button Bench','#254a35'], ['Spool Street','#4d3b1f'], ['Block Yard','#4c2826'], ['Cog Corner','#3b2c4a'], ["Toymaker's Row",'#1f423e'],
    ['Blueprint Loft','#17223a'], ['Clock Gallery','#2f2a27'], ['Key Cabinet','#0f363d'], ['Boiler Walk','#431f25'], ['Starlight Attic','#141a3c']].map(([name, color], i) => ({name, color, first:i*10+1, last:i*10+10, world:i < 5 ? 1 : 2}));
  const district = n => DISTRICTS[Math.max(0, Math.min(9, Math.floor((n-1)/10)))];
  const seam = d => (height(d*10) + height(d*10+1))/2;           // height of the edge above district number d (1-9)
  const levelAt = h => { let n = Math.round(h/GAP)+1; if (n > 50) n = Math.max(h < seam(5) ? 50 : 51, Math.round((h-CROSSING)/GAP)+1); return Math.max(1, Math.min(LAST, n)); };
  // Track from level n to n+1 in stage units, y running up: straight out from the medal, round a bow, and straight in to the next.
  // The straights are where the cart stops, STOP from the middle of a medal.
  const STOP = EAR+LEAD, T = .2;
  function rail(n) {
    const s = bulge(n), x0 = across(n)+s*EAR, x1 = across(n+1)+s*EAR, y1 = height(n+1)-height(n), a = x0+s*LEAD, b = x1+s*LEAD;
    return {s, from:[x0,0], c:[[a,0], [a+s*BOW,0], [b+s*BOW,y1], [b,y1]], to:[x1,y1]};
  }
  const cubic = (c, t) => { const u = 1-t, k = [u*u*u, 3*u*u*t, 3*u*t*t, t*t*t]; return [0,1].map(i => k.reduce((s, v, j) => s + v*c[j][i], 0)); };
  const mid = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t], unit = d => { const l = Math.hypot(...d) || 1; return d.map(v => v/l); };
  const at = (r, t) => t < T ? mid(r.from, r.c[0], t/T) : t > 1-T ? mid(r.c[3], r.to, (t-1+T)/T) : cubic(r.c, (t-T)/(1-2*T));
  const slope = (r, t) => { if (t <= T) return unit([r.c[0][0]-r.from[0], r.c[0][1]-r.from[1]]); if (t >= 1-T) return unit([r.to[0]-r.c[3][0], r.to[1]-r.c[3][1]]);
    const c = r.c, v = (t-T)/(1-2*T), u = 1-v, k = [u*u, 2*u*v, v*v]; return unit([0,1].map(i => k.reduce((s, w, j) => s + 3*w*(c[j+1][i]-c[j][i]), 0))); };
  // Evenly spaced points along a cubic, so sleepers and the cart keep an even pace.
  function walk(c, step) {
    const N = 240, pts = [[0,0]]; let len = 0, p = at(c, 0);
    for (let i = 1; i <= N; i++) { const q = at(c, i/N); len += Math.hypot(q[0]-p[0], q[1]-p[1]); pts.push([len, i/N]); p = q; }
    const find = d => { const i = Math.max(1, pts.findIndex(q => q[0] >= d)), a = pts[i-1], b = pts[i]; return a[1] + (b[1]-a[1])*(b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (d-a[0])/(b[0]-a[0])))); };
    const n = Math.round(len/step); return {len, find, ts:Array.from({length:n}, (_, i) => find((i+.5)*len/n))};
  }
  const roll = n => { const x = Math.sin(n*127.1+31.7)*43758.5453; return x - Math.floor(x); };
  const ease = t => t < .5 ? 4*t*t*t : 1 - (-2*t+2)**3/2;

  // What stands beside the track in each district, in turn.
  const SCENERY = [
    ['button:red','blocks','button:yellow','bell','button:blue','cog'],
    ['spools','button:orange','yarn:red','spools','yarn:blue','bell'],
    ['bricks:0','blocks','bricks:1','bricks:2','cog','bricks:3'],
    ['gears:0','cog','gears:1','bell','gears:2','gears:0'],
    ['blocks','spools','gears:1','bricks:1','spools','blocks'],
    ['blueprint','pocket','dome','cabinet','gears:1','dome'],
    ['clock','gears:0','clock','dome','gears:2','cabinet'],
    ['keys:0','cabinet','keys:1','dome','keys:0','gears:1'],
    ['gears:2','cabinet','gears:0','pocket','gears:1','clock'],
    ['stars:0','dome','stars:1','blueprint','stars:0','clock']];
  const WALL = {blueprint:-1, pocket:1, cabinet:1};              // pieces cropped by one screen edge in the source art
  function scenery(n) {                                          // the piece on the open side of the track between n and n+1
    if (n % 10 === 0 || n < 1 || n >= LAST) return null;         // name plates stand at the seams
    const list = SCENERY[Math.floor((n-1)/10)], side = -bulge(n); let item = list[(n-1)%10%list.length];
    if (WALL[item] && WALL[item] !== side) item = list.find((v, i) => i >= n%6 && !WALL[v]) ?? list.find(v => !WALL[v]);
    return {item, side, h:height(n)+GAP*(.5 + .16*(roll(n)-.5)), seed:n};
  }

  function create(env) {
    const {g, D, now, calm} = env, img = D.images;
    let cam = 0, speed = 0, glide = null, finger = null, movedAt = -1e9, ride = null, burst = null, settled = 0, turned = 0, last = 0, gears = null, view = null, stars = {};
    const hud = () => { const extra = env.H() - 1536; return {top:extra*.2, play:extra*.88, extra}; };
    // Where the camera's own height sits on screen: low, so the climb ahead is what you see.
    const base = () => { const s = hud(), y0 = s.top+150, y1 = 1262+s.play; return y0 + (y1-y0)*.66; };
    const limit = h => Math.max(0, Math.min(height(LAST)+GAP*.7, h));
    const screenY = h => base() + cam - h;
    function look(h, dur = 0, from) { speed = 0; if (from !== undefined) cam = limit(from); h = limit(h); if (!dur || calm()) { cam = h; glide = null; } else glide = {from:cam, to:h, t0:now(), dur}; }

    // ----- cloth -----
    const wave = (d, x) => 15*Math.sin(x/1024*TAU*1.15 + d*1.7) + 7*Math.sin(x/1024*TAU*2.3 + d);
    function cloth(y, h, dist, clip) {                           // y,h in stage units; the weave stays fixed to the ground
      g.save(); if (clip) { clip(); g.clip(); } g.fillStyle = dist.color; g.fillRect(0, y, 1024, h);
      const pat = view.pat[dist.world], off = ((base()+cam) % 384 + 384) % 384; g.translate(0, off); g.fillStyle = pat; g.fillRect(0, y-off, 1024, h); g.restore();
    }
    function edge(d) {
      const y = screenY(seam(d)), up = DISTRICTS[d]; if (y < -60 || y > env.H()+60) return;
      const line = dy => { g.beginPath(); for (let x = -20; x <= 1044; x += 28) g.lineTo(x, y + dy + wave(d, x)); };
      g.save(); g.lineJoin = 'round';
      for (const [w, a, o] of [[46,.10,16],[30,.14,12],[16,.22,8]]) { line(o); g.lineWidth = w; g.strokeStyle = `rgba(0,0,0,${a})`; g.stroke(); }
      cloth(y-60, 120, up, () => { line(0); g.lineTo(1044, y-60); g.lineTo(-20, y-60); g.closePath(); });
      line(0); g.lineWidth = 13; g.strokeStyle = D.mix(up.color, '#000000', .45); g.stroke();
      line(-2); g.lineWidth = 7; g.strokeStyle = D.mix(up.color, '#ffffff', .16); g.stroke();
      g.lineCap = 'round'; g.setLineDash([17, 13]);
      line(-21); g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke(); line(-23); g.lineWidth = 5.5; g.strokeStyle = '#d9b478'; g.stroke(); line(-24.2); g.lineWidth = 2; g.strokeStyle = '#fbe6b8'; g.stroke();
      g.restore();
    }

    // ----- track -----
    const Z = 1.25;
    const START = {from:[across(1)-EAR-190,0], c:[[across(1)-EAR-150,0],[across(1)-EAR-110,0],[across(1)-EAR-70,0],[across(1)-EAR-35,0]], to:[across(1)-EAR,0]};   // where the line begins
    function trackArt(n, lit) {
      const key = n === 0 ? 'start' : n === 50 ? 'x' : (n-1)%8;
      return D.memo('rail'+key+lit, () => {
        const c = n ? rail(n) : START, top = c.to[1], M = 50, xs = Array.from({length:61}, (_, i) => at(c, i/60)[0]), x0 = Math.min(...xs)-M, w = Math.max(...xs)-x0+M, h = top+2*M, can = D.canvas(w*Z, h*Z), q = can.getContext('2d');
        q.scale(Z, Z); q.translate(-x0, top+M); q.scale(1, 1);
        const pt = (t, off = 0) => { const [x, y] = at(c, t), [dx, dy] = slope(c, t); return [x - dy*off, -(y + dx*off)]; };
        const run = off => { q.beginPath(); for (let i = 0; i <= 60; i++) q.lineTo(...pt(i/60, off)); };
        q.lineCap = 'butt'; q.lineJoin = 'round';
        q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 14*Z; q.shadowOffsetY = 9*Z;
        const wood = lit ? ['#5d3318','#9a5f34','#c08650'] : ['#2c221b','#51443a','#6a5b4d'];
        for (const t of walk(c, 33).ts) { const [x, y] = pt(t), [dx, dy] = slope(c, t); q.save(); q.translate(x, y); q.rotate(Math.atan2(-dy, dx));
          q.fillStyle = wood[0]; D.round(q, -9, -32, 18, 66, 3); q.fill(); q.restore(); }
        q.restore();
        for (const t of walk(c, 33).ts) { const [x, y] = pt(t), [dx, dy] = slope(c, t), v = roll(t*97+n); q.save(); q.translate(x, y); q.rotate(Math.atan2(-dy, dx));
          q.fillStyle = D.mix(wood[1], '#000000', v*.22); D.round(q, -8, -31, 15, 61, 2.5); q.fill(); q.strokeStyle = wood[2]; q.globalAlpha = .75; q.lineWidth = 1.6; q.beginPath(); q.moveTo(-6.5, -28); q.lineTo(-6.5, 27); q.stroke();
          q.globalAlpha = .25; q.strokeStyle = '#000'; q.lineWidth = 1; q.beginPath(); q.moveTo(1+v*3, -26); q.lineTo(v*4, 25); q.stroke(); q.restore(); }
        const metal = lit ? ['#3b2107','#b77a2b','#ffdf97'] : ['#1a1815','#6b6357','#a79d8b'];
        for (const off of [-17, 17]) {
          q.save(); q.translate(1.5, 5); run(off); q.lineWidth = 11; q.strokeStyle = 'rgba(0,0,0,.4)'; q.stroke(); q.restore();
          run(off); q.lineWidth = 11; q.strokeStyle = metal[0]; q.stroke(); run(off); q.lineWidth = 8; q.strokeStyle = metal[1]; q.stroke();
          q.save(); q.translate(-.8, -1.6); run(off); q.lineWidth = 2.4; q.strokeStyle = metal[2]; q.stroke(); q.restore();
        }
        if (!n) { const x = c.from[0]; q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 12*Z; q.shadowOffsetY = 7*Z; q.fillStyle = '#7d1f19'; D.round(q, x-14, -40, 24, 80, 6); q.fill(); q.restore(); q.fillStyle = '#c23a30'; D.round(q, x-12, -40, 18, 74, 5); q.fill(); for (const y of [-17, 17]) { q.fillStyle = '#c98a34'; q.beginPath(); q.arc(x+4, y, 11, 0, 7); q.fill(); q.fillStyle = '#ffdf97'; q.beginPath(); q.arc(x+2, y-3, 6, 0, 7); q.fill(); } }
        return {can, x0, w, h, M, top};
      });
    }
    function track(n, part = 1) {                                // part: how much of it already shines
      const y = screenY(height(n)), put = lit => { const a = trackArt(n, lit); g.drawImage(a.can, a.x0, y-a.top-a.M, a.w, a.h); return a; };
      if (part >= 1) return put(true); const a = put(false); if (part <= 0) return;
      const c = rail(n), [cx, cy] = at(c, part), left = c.s > 0 ? 0 : cx, wide = c.s > 0 ? cx : 1024-cx; g.save(); g.beginPath();
      if (part < T) g.rect(left, y-40, wide, 90); else if (part <= 1-T) g.rect(0, y-cy, 1024, cy+60); else { g.rect(0, y-cy+45, 1024, cy+15); g.rect(c.s > 0 ? cx : 0, y-cy-45, c.s > 0 ? 1024-cx : cx, 95); }
      g.clip(); put(true); g.restore();
    }

    // ----- scenery -----
    const shadowed = (key, x, y, w, h, draw) => D.baked(g, 'prop'+key, [x-30, y-30, w+60, h+60], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 40; q.shadowOffsetX = 8; q.shadowOffsetY = 18; draw(q); });
    const sprite = (name, k = 1, flip = false) => { const i = img['map_'+name], w = i.width*k, h = i.height*k; g.save(); if (flip) g.scale(-1, 1);
      shadowed(name+k, -w/2, -h/2, w, h, q => q.drawImage(i, -w/2, -h/2, w, h)); g.restore(); };
    function cog(name, x, y, k, a) { const i = img['gear_'+name], r = i.width/2*k;
      D.baked(g, 'gs'+name+k, [x-r-14, y-r-6, 2*r+28, 2*r+34], q => { const v = q.createRadialGradient(x+3, y+9, r*.5, x+3, y+9, r+12); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(.8, 'rgba(0,0,0,.42)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(x-r-14, y-r-6, 2*r+28, 2*r+34); });
      workshopGears.draw(g, i, x, y, a, k); }
    const BRICKS = [[['red',[[0,0],[1,0],[0,1]],-86,-80],['yellow',[[0,0],[1,0]],-20,16]], [['blue',[[0,0],[1,0],[2,0]],-100,-60],['green',[[0,0],[0,1]],10,-10],['orange',[[0,0]],-72,20]],
      [['purple',[[0,0],[0,1],[1,1]],-80,-90],['cyan',[[0,0],[1,0]],-40,50]], [['green',[[0,0],[1,0]],-90,-70],['red',[[0,0]],30,-60],['blue',[[0,0],[1,0],[1,1]],-50,6]]];
    function prop(p, spin) {
      const [kind, arg] = p.item.split(':'), y = screenY(p.h); if (y < -240 || y > env.H()+240) return;
      const wall = WALL[kind], x = 512 + p.side*(362 + 24*roll(p.seed+5)), tilt = (roll(p.seed+9)-.5)*.3;
      g.save(); g.translate(x, y);
      if (wall) { const i = img['map_'+kind]; g.translate((wall < 0 ? i.width/2 : 1024-i.width/2) - x, 0); if (kind === 'pocket') g.drawImage(i, -i.width/2, -i.height/2); else sprite(kind); }
      else if (kind === 'blocks') sprite(kind, .92, p.side > 0);
      else if (kind === 'spools') sprite(kind, .98, p.side < 0);
      else if (kind === 'dome') sprite(kind, 1.05);
      else if (kind === 'bell') { g.rotate(tilt*2); sprite(kind, 1.6); }
      else if (kind === 'cog') { g.rotate(spin*(p.seed%4 ? 1 : -1)); sprite(kind, 1.15); }
      else if (kind === 'gears') { const s = +arg; if (s === 0) { cog('a', 8, 26, 1.15, spin); cog('b', -64, -78, 1.05, -spin*15/16+.2); } else if (s === 1) { cog('d', 0, 10, .95, -spin*.6); cog('c', 84, -92, 1, spin*34/16*.6); } else { cog('e', -10, 0, 1, spin*.4); cog('b', 78, 92, 1.1, -spin); } }
      else if (kind === 'button') { g.rotate(tilt*3); const col = D.PAINT[arg]; shadowed('btn'+arg, -72, -72, 144, 144, q => {
        const v = q.createRadialGradient(-22, -26, 8, 0, 0, 74); v.addColorStop(0, D.mix(col, '#ffffff', .32)); v.addColorStop(.55, D.mix(col, '#000000', .12)); v.addColorStop(1, D.mix(col, '#000000', .5)); q.fillStyle = v; q.beginPath(); q.arc(0, 0, 70, 0, 7); q.fill();
        q.shadowColor = 'transparent'; q.strokeStyle = D.mix(col, '#000000', .5); q.lineWidth = 5; q.beginPath(); q.arc(0, 0, 50, 0, 7); q.stroke(); q.strokeStyle = D.mix(col, '#ffffff', .4); q.lineWidth = 2.5; q.beginPath(); q.arc(1, 2.5, 50, 0, 7); q.stroke();
        for (const [a, b] of [[-15,-15],[15,-15],[-15,15],[15,15]]) { q.fillStyle = '#0b0f0e'; q.beginPath(); q.arc(a, b, 7.5, 0, 7); q.fill(); }
        q.lineCap = 'round'; for (const [w, s] of [[8,'#8a6a3c'],[5,'#e2c490']]) { q.strokeStyle = s; q.lineWidth = w; q.beginPath(); q.moveTo(-15,-15); q.lineTo(15,15); q.moveTo(15,-15); q.lineTo(-15,15); q.stroke(); } }); }
      else if (kind === 'yarn') { const col = D.PAINT[arg]; g.rotate(tilt); shadowed('yarn'+arg, -76, -76, 152, 152, q => {
        q.fillStyle = D.mix(col, '#000000', .55); q.beginPath(); q.arc(0, 0, 70, 0, 7); q.fill(); q.shadowColor = 'transparent'; q.save(); q.clip(); q.lineCap = 'round';
        for (let k = 0; k < 4; k++) { q.save(); q.rotate(k*.95-.4); q.translate(0, k*9-14); for (let i = -7; i <= 7; i++) { const y = i*9.5; for (const [w, s] of [[9.5, D.mix(col, '#000000', .5)], [7, D.mix(col, '#1a1010', .16+.1*(k%2))], [2, D.mix(col, '#ffffff', .3)]]) { q.strokeStyle = s; q.lineWidth = w; q.beginPath(); q.moveTo(-60+k*16, y); q.quadraticCurveTo(0, y-22, 60-k*6, y+4); q.stroke(); } } q.restore(); }
        const v = q.createRadialGradient(-24, -28, 10, 0, 0, 74); v.addColorStop(0, 'rgba(255,255,255,.16)'); v.addColorStop(.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); q.fillStyle = v; q.fillRect(-80, -80, 160, 160); q.restore(); }); }
      else if (kind === 'bricks') { g.rotate(tilt*1.4); for (const [c, cells, a, b] of BRICKS[+arg]) D.drawBlock(g, cells, c, 62, a, b); }
      else if (kind === 'keys') { const a = +arg; g.rotate(tilt*2); const k = img.key, l = img.lock; shadowed('keys'+a, -100, -100, 200, 200, q => { q.save(); q.rotate(a ? .5 : -.6); q.drawImage(k, -70, -k.height/k.width*70, 140, k.height/k.width*140); q.restore(); if (a) q.drawImage(l, 20, 14, 78, 78*l.height/l.width); }); }
      else if (kind === 'clock') { cog('e', 0, 0, 1, 0); D.baked(g, 'dial', [-60, -60, 120, 120], q => { q.fillStyle = '#f1e2c2'; q.beginPath(); q.arc(0, 0, 51, 0, 7); q.fill(); q.lineWidth = 4; q.strokeStyle = '#3a2408'; q.stroke(); for (let i = 0; i < 12; i++) { q.save(); q.rotate(i*TAU/12); q.fillStyle = '#4a3014'; q.fillRect(-1.8, -46, 3.6, i%3 ? 7 : 12); q.restore(); } });
        const t = spin*2; for (const [a, l, w] of [[t/12+p.seed, 25, 6], [t+p.seed*2, 38, 4]]) { g.save(); g.rotate(a); g.fillStyle = '#22160a'; D.round(g, -w/2, -l, w, l+8, 2); g.fill(); g.restore(); } g.fillStyle = '#b77a2b'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); }
      else if (kind === 'stars') { for (const [a, b, r, z] of +arg ? [[-10,10,62,.2],[70,-76,30,-.3]] : [[10,-24,50,-.15],[-66,62,34,.3],[74,66,24,.1]]) { g.save(); g.translate(a, b); g.rotate(z); shadowed('star'+r, -r, -r, 2*r, 2*r, q => {
        const star = R => { q.beginPath(); for (let i = 0; i < 10; i++) { const v = i*Math.PI/5 - Math.PI/2, k = i%2 ? R*.5 : R; q.lineTo(Math.cos(v)*k, Math.sin(v)*k); } q.closePath(); };
        q.lineJoin = 'round'; q.fillStyle = q.strokeStyle = '#a8792a'; q.lineWidth = 8; star(r*.9); q.fill(); q.stroke(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(-r, -r, r, r); v.addColorStop(0, '#f1cf7c'); v.addColorStop(1, '#b17d2c'); q.fillStyle = v; star(r*.88); q.fill();
        q.setLineDash([r*.13, r*.1]); q.lineCap = 'round'; q.lineWidth = Math.max(2, r*.05); q.strokeStyle = '#6d4710'; star(r*.7); q.stroke(); }); g.restore(); } }
      g.restore();
    }
    function sign(d) {                                           // name plate at the start of each district
      const h = d.first === 1 ? -GAP*.76 : seam((d.first-1)/10) + 74, side = d.first === 1 ? -1 : -bulge(d.first-1), y = screenY(h); if (y < -90 || y > env.H()+90) return;
      const x = 512 + side*(d.first === 1 ? 0 : 372); g.save(); g.translate(x, y); g.scale(1.12, 1.12); sprite('plaque');
      D.text(g, d.first % 50 === 1 ? 'WORLD ' + d.world : `LEVELS ${d.first}–${d.last}`, 0, -18, 17, '#ffc93d', 800, 'center', 1.5); D.text(g, d.name, 0, 10, 25); g.restore();
    }

    // ----- medals, robot, cart -----
    function medal(n, k = 1, state) {
      const y = screenY(height(n)); if (y < -130 || y > env.H()+130) return; const x = across(n), done = state === 'done', current = state === 'now';
      g.save(); g.translate(x, y); g.scale(k, k);
      D.baked(g, 'under', [-120,-100,240,230], q => { const v = q.createRadialGradient(0, 12, 50, 0, 12, 100); v.addColorStop(0, 'rgba(0,0,0,.75)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-120, -100, 240, 230); });
      if (current) { g.save(); g.globalAlpha = calm() ? .85 : .72 + .28*Math.sin(now()/330); D.baked(g, 'halo', [-170,-170,340,340], q => { const v = q.createRadialGradient(0, 0, 60, 0, 0, 168); v.addColorStop(0, 'rgba(255,170,50,.95)'); v.addColorStop(.35, 'rgba(255,140,30,.4)'); v.addColorStop(1, 'rgba(255,120,20,0)'); q.fillStyle = v; q.fillRect(-170, -170, 340, 340); }); g.restore(); }
      g.drawImage(img[done ? 'node_done' : current ? 'node_now' : 'node_locked'], -110, -110);
      if (n > LAST) D.text(g, 'SOON', 0, -10, 32); else D.text(g, String(n), 0, current ? -2 : -17, (current ? 76 : 58)*(n > 99 ? .8 : 1), done || current ? '#fdf0d4' : '#cfc5b0');
      if (done && n <= LAST) { const won = stars[n] ?? 0; D.baked(g, 'won'+won, [-76,46,152,72], q => workshopStars.row(q, 0, 79, 21, won, 2.05, -.42)); }
      if (!done && n <= LAST && n%workshopCampaign.PLAY_EVERY === 0) { g.save(); g.translate(84, -66); g.rotate(.12); g.globalAlpha = current ? 1 : .85; workshopArcade.card(g, img, 62); g.restore(); }   // a toy hunt play waits here
      g.restore();
    }
    // The robot and his cart are rendered from one 3D model in every pose they need (tools/render3d). A frame knows where the
    // cart's middle on the rail is, or for the frames without a cart, his feet or the spot the cart stands on.
    const clamp = v => Math.max(0, Math.min(1, v)), K = .8, FR = env.frames, SIDE = 140, NEAR = 60;       // stage units per rendered pixel; where he waits beside a medal
    function sprite3(name, i, x, y, flip, alpha = 1) { const list = FR[name], f = list[Math.max(0, Math.min(list.length-1, i))]; g.save(); g.globalAlpha *= alpha; g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(img['bot_'+name], f[0], f[1], f[2], f[3], -f[4]*K, -f[5]*K, f[2]*K, f[3]*K); g.restore(); return f; }
    // Between two frames there is a short dissolve; quick movements (30 frames a second) are shown frame by frame, or he would look doubled.
    function flow(name, v, x, y, flip, loop) { const n = FR[name].length, i = Math.floor(v), f = clamp((v-i-.3)/.4); sprite3(name, loop ? i%n : i, x, y, flip); if (f > .02 && (loop || i+1 < n)) sprite3(name, loop ? (i+1)%n : i+1, x, y, flip, f); }
    const shade3 = (x, y, rx, ry, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(rx/100, ry/100); D.baked(g, 'foot', [-100,-100,200,200], q => { const v = q.createRadialGradient(0, 0, 10, 0, 0, 100); v.addColorStop(0, 'rgba(0,0,0,.62)'); v.addColorStop(.55, 'rgba(0,0,0,.4)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-100, -100, 200, 200); }); g.restore(); };
    // His own shadow follows his feet: f[6], f[7] where he stands on the ground and f[8] how high he is, all in stage units.
    const footing = (name, i, x, y, flip) => { const f = FR[name][Math.max(0, Math.min(FR[name].length-1, i))], up = Math.min(1, f[8]/90); shade3(x+(flip ? -1 : 1)*f[6], y+f[7]+4, 56*(1-.3*up), 24*(1-.3*up), 1-.6*up); };
    const cartShade = (x, y, a = 0) => shade3(x, y+8, 92-30*Math.abs(Math.sin(a*Math.PI/180)), 44+30*Math.abs(Math.sin(a*Math.PI/180)));
    const emptyCart = (x, y, gone, flip) => { cartShade(x, y); sprite3('cart', ((Math.floor(gone/8)%6)+6)%6, x, y, flip); };
    const HOLD = 48/11;                                        // seconds in one idle loop
    function waiting(n) { const s = bulge(n), x = across(n), y = screenY(height(n)); if (y < -260 || y > env.H()+260) return; emptyCart(x-s*STOP, y, 0, s < 0);
      const v = calm() ? 0 : (now()-settled)/1000/HOLD*48 % 48; footing('idle', 0, x+s*SIDE, y+NEAR, s < 0); flow('idle', v, x+s*SIDE, y+NEAR, s < 0, true); }
    // ----- one frame -----
    function step(t) {
      const dt = Math.min(50, t-last); last = t; const was = cam;
      if (ride) { const k = t-ride.t0; if (!ride.hopped && k >= ride.ready) { ride.hopped = true; env.sfx('hop'); } if (!ride.off && k >= ride.ready+INTO) { ride.off = true; env.sfx('exit'); }
        if (!ride.braked && k >= ride.stop-250) { ride.braked = true; env.sfx('brake'); } if (!ride.leapt && k >= ride.stop+OUT*.30) { ride.leapt = true; env.sfx('hop'); }
        if (!ride.landed && k >= ride.stop+OUT*.50) { ride.landed = true; burst = {n:ride.to, t0:t}; env.sfx('unlock'); } if (!ride.down && k >= ride.stop+OUT*.90) { ride.down = true; env.sfx('land'); }
        if (k >= ride.stop+OUT) { const r = ride; ride = null; settled = t; r.done?.(); } }
      if (glide) { const k = Math.min(1, (t-glide.t0)/glide.dur); cam = glide.from + (glide.to-glide.from)*ease(k); if (k >= 1) glide = null; }
      else if (!finger && Math.abs(speed) > .01) { cam += speed*dt; speed *= Math.exp(-dt/(calm() ? 60 : 420)); const c = limit(cam); if (c !== cam) { cam += (c-cam)*Math.min(1, dt/90); speed *= .7; } if (Math.abs(speed) <= .01) { speed = 0; cam = limit(cam); } }
      else if (!finger) { const c = limit(cam); if (c !== cam) cam = Math.abs(c-cam) < .5 ? c : cam + (c-cam)*Math.min(1, dt/90); }
      turned += (cam-was)/260;                                   // the scenery's gears are driven by the climb
    }
    // From a level just won to the next: the cart rolls up, he hops in, rides the bow, brakes, leaps onto the new medal, cheers, and steps down beside it.
    const INTO = 640, OUT = 1850;
    // Phones unpack a picture the first time it is drawn; doing that while the win dialog is up keeps the ride smooth.
    const warm = () => { for (const k of Object.keys(img)) if (k.startsWith('bot_')) img[k].decode?.().catch(() => {}); };
    function travel(from, done) {
      if (from >= LAST || calm()) { look(height(Math.min(LAST, from+1))); done?.(); return; }
      const w = walk(rail(from), 40), way = w.len-2*LEAD, dur = 700+way*2.1, ready = 660; settled = now();
      ride = {from, to:from+1, t0:now(), ready, dur, stop:ready+INTO+dur, done, walk:w, way, tick:0}; look(height(from)); glide = {from:cam, to:limit(height(from+1)), t0:now()+ready+INTO*.6, dur:dur+200}; env.sfx('roll');
    }
    const soft = k => k < .5 ? 2*k*k : 1-2*(1-k)**2;
    // Draws whatever part of the journey the moment calls for, and returns how much of the track is lit.
    function journey(t) {
      const r = ride, k = t-r.t0, s = r.s ?? (r.s = bulge(r.from)), flip = s < 0, x0 = across(r.from), y0 = screenY(height(r.from)), x1 = across(r.to), y1 = screenY(height(r.to));
      if (k < r.ready) { const u = Math.min(1, k/(r.ready-40)), gone = 2*STOP*soft(u); emptyCart(x0-s*STOP+s*gone, y0, gone, flip); const v = k/r.ready*(FR.ready.length-1); footing('ready', 0, x0+s*SIDE, y0+NEAR, flip); return () => sprite3('ready', Math.round(v), x0+s*SIDE, y0+NEAR, flip); }
      if (k < r.ready+INTO) { const v = (k-r.ready)/INTO*(FR.into.length-1), x = x0+s*STOP; cartShade(x, y0); if (v < 11) footing('into', Math.round(v), x, y0, flip); return () => sprite3('into', Math.round(v), x, y0, flip); }
      if (k < r.stop) {
        const gone = LEAD + r.way*soft((k-r.ready-INTO)/r.dur), p = r.walk.find(gone), c = rail(r.from), [x, y] = at(c, p), [dx, dy] = slope(c, p), a = Math.atan2(dy, dx)*180/Math.PI, X = x, Y = y0-y, tick = Math.floor(gone/66); r.lit = p;
        if (tick !== r.tick) { r.tick = tick; env.sfx('tick'); } cartShade(X, Y, a);
        return () => { g.save(); g.translate(X, Y); g.rotate(Math.sin(gone/15)*.012); g.translate(0, -Math.abs(Math.sin(gone/33))*1.6); if (a < 2 || a > 178) sprite3('roll', ((Math.floor(gone/8)%6)+6)%6, 0, 0, a > 90); else flow('ride', a/6, 0, 0); g.restore(); };
      }
      r.lit = 1; const v = (k-r.stop)/OUT*(FR.out.length-1), x = x1+s*STOP, i = Math.round(v), bare = FR.out[i][9]; if (bare) emptyCart(x, y1, 0, !flip); else cartShade(x, y1);
      return () => { if (i > 16) footing('out', i, x, y1, !flip); sprite3('out', i, x, y1, !flip); };
    }
    function draw() {
      stars = env.stars(); const t = now(), H = env.H(), current = env.current(), through = env.through(), s = hud(); if (!last) last = t;
      view ??= {pat:{1:g.createPattern(img.map_grain1, 'repeat'), 2:g.createPattern(img.map_grain2, 'repeat')}}; gears ??= workshopGears.create([15]); const g0 = gears.update(t, calm())[0];
      if (glide && glide.t0 > t) { const hold = glide; glide = null; const keep = cam; step(t); cam = keep; glide = hold; } else step(t);
      const spin = turned + g0.angle;
      g.save(); g.beginPath(); g.rect(0, 0, 1024, H); g.clip();
      const low = levelAt(cam-(H-base())-GAP), high = levelAt(cam+base()+GAP);
      for (let d = 0; d < 10; d++) { const top = d < 9 ? screenY(seam(d+1)) : 0, bottom = d ? screenY(seam(d)) : H; if (bottom < 0 || top > H) continue; const y = Math.max(0, d < 9 ? top-2 : 0); cloth(y, Math.min(H, bottom)-y, DISTRICTS[d]); }
      for (let d = 1; d < 10; d++) edge(d);
      for (let n = low; n <= high; n++) { const p = scenery(n); if (p) prop(p, spin); }
      DISTRICTS.forEach(sign);
      const along = ride ? ride.lit ?? 0 : 0;
      if (low <= 2) { const a = trackArt(0, true); g.drawImage(a.can, a.x0, screenY(0)-a.M, a.w, a.h); }
      for (let n = Math.max(1, low-1); n <= Math.min(LAST, high); n++) track(n, ride?.from === n ? along : n <= through && !(ride && n > ride.from) ? 1 : 0);
      { const y = screenY(seam(5)); if (y > -120 && y < H+120) { const [bx] = at(rail(50), .5); g.save(); g.translate(bx, y+6); g.scale(1.08, 1.08); sprite('bridge'); g.restore(); } }
      for (let n = Math.min(LAST+1, high+1); n >= low; n--) {
        const lit = ride && n === ride.to && !ride.landed; const state = n <= through && !lit ? 'done' : n === current && !lit ? 'now' : 'locked'; let k = 1;
        if (ride?.from === n) { const v = Math.min(1, (t-ride.t0)/420); k = 1 + .16*Math.sin(Math.PI*v); }
        if (burst?.n === n) { const v = Math.min(1, (t-burst.t0)/620); k = 1 + .3*Math.sin(Math.PI*v)*(1-v); }
        medal(n, k, state);
      }
      if (burst) { const v = (t-burst.t0)/900; if (v >= 1) burst = null; else { const x = across(burst.n), y = screenY(height(burst.n)); g.save(); g.globalCompositeOperation = 'lighter';
        g.globalAlpha = (1-v)**2; g.strokeStyle = '#ffc45a'; g.lineWidth = 14*(1-v)+2; g.beginPath(); g.arc(x, y, 84+150*(1-(1-v)**3), 0, 7); g.stroke();
        for (let i = 0; i < 16; i++) { const a = i*TAU/16+.2, r = 90 + (130+60*roll(i))*(1-(1-v)**2); g.fillStyle = i%2 ? '#ffe9a8' : '#ff9d2e'; g.beginPath(); g.arc(x+Math.cos(a)*r, y+Math.sin(a)*r+60*v*v, 8*(1-v), 0, 7); g.fill(); } g.restore(); } }
      if (ride) journey(t)(); else waiting(current);
      // warm dust in the lamplight, nearer than the cloth so it slides past faster
      if (!calm()) { g.fillStyle = '#ffd890'; for (let i = 0; i < 16; i++) { const y = ((roll(i)*H*1.3 + cam*(1.25+.3*roll(i+40)) - t*.012*(1+roll(i+7))) % (H*1.3) + H*1.3) % (H*1.3), x = roll(i+20)*1024 + 26*Math.sin(t/2600+i*2); g.globalAlpha = .1 + .22*roll(i+60); g.beginPath(); g.arc(x, y, 1.8+2.6*roll(i+80), 0, 7); g.fill(); } g.globalAlpha = 1; }
      shade(H, s); g.restore(); controls(s, current);
    }
    function shade(H, s) {                                       // lamplight from the top left, dusk toward the edges
      D.baked1(g, 'dusk'+Math.round(H), [0,0,1024,H], q => {
        let v = q.createRadialGradient(120, 160, 60, 420, 520, 1150); v.addColorStop(0, 'rgba(255,196,110,.30)'); v.addColorStop(.35, 'rgba(255,180,90,.10)'); v.addColorStop(1, 'rgba(255,180,90,0)'); q.fillStyle = v; q.fillRect(0, 0, 1024, H);
        v = q.createRadialGradient(512, H*.52, H*.28, 512, H*.52, H*.68); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,4,8,.55)'); q.fillStyle = v; q.fillRect(0, 0, 1024, H);
        v = q.createLinearGradient(0, 0, 0, s.top+190); v.addColorStop(0, 'rgba(4,10,18,.85)'); v.addColorStop(.6, 'rgba(4,10,18,.55)'); v.addColorStop(1, 'rgba(4,10,18,0)'); q.fillStyle = v; q.fillRect(0, 0, 1024, s.top+190);
        v = q.createLinearGradient(0, 1200+s.play, 0, H); v.addColorStop(0, 'rgba(3,12,14,0)'); v.addColorStop(.4, 'rgba(3,12,14,.6)'); v.addColorStop(1, 'rgba(3,12,14,.9)'); q.fillStyle = v; q.fillRect(0, 1200+s.play, 1024, H); });
    }
    const away = () => { const d = height(env.current()) - cam; return Math.abs(d) > GAP*2.4 ? Math.sign(d) : 0; };
    function controls(s, current) {
      D.baked(g, 'lamp', [0,0,260,380], q => { q.drawImage(img.map_lamp, 0, 0); q.globalCompositeOperation = 'destination-in'; const v = q.createLinearGradient(0, 200, 0, 350); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(0, 0, 260, 380); });
      g.save(); g.translate(0, s.top); shadowed('title', 290, 6, 432, 134, q => q.drawImage(img.map_title, 290, 6)); shadowed('coin', 744, 28, 166, 72, q => q.drawImage(img.map_coin, 744, 28)); g.drawImage(img.map_gear, 916, 18);
      D.text(g, String(env.coins()), 848, 63, 30); D.text(g, district(levelAt(cam)).name, 508, 110, 27); g.restore();
      // hearts, on a pill of their own under the coins
      g.save(); g.translate(0, s.top); D.baked(g, 'heartpill', [730,96,196,92], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 16; q.shadowOffsetY = 8; q.fillStyle = '#9a6a26'; D.round(q, 752, 106, 150, 62, 31); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, 108, 0, 166); v.addColorStop(0, '#0b3f42'); v.addColorStop(1, '#052326'); q.fillStyle = v; D.round(q, 755, 109, 144, 56, 28); q.fill(); });
      const left = env.hearts(), beat = left > 0 && !calm() ? .05*Math.max(0, Math.sin(now()/240))*(now()%2400 < 760 ? 1 : 0) : 0; workshopHearts.heart(g, img, 792, 137, 52*(1+beat), left < 1); D.text(g, String(left), 856, 138, 32); g.restore();
      const dir = away(); if (dir && !ride) { g.save(); g.translate(512, 1226+s.play); D.baked(g, 'recall', [-150,-44,300,88], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 16; q.shadowOffsetY = 8; q.fillStyle = '#a56d22'; D.round(q, -126, -30, 252, 60, 30); q.fill(); q.shadowColor = 'transparent'; q.fillStyle = '#0a3a3c'; D.round(q, -122, -26, 244, 52, 26); q.fill(); });
        D.text(g, 'Back to ' + current, 14, 1, 28); g.fillStyle = '#ffc93d'; g.beginPath(); g.moveTo(-100, dir*8); g.lineTo(-78, dir*8); g.lineTo(-89, -dir*9); g.fill(); g.restore(); }
      g.save(); g.translate(0, s.play); shadowed('play', 130, 1256, 762, 230, q => q.drawImage(img.map_play, 130, 1256)); D.text(g, 'Play Level ' + env.selected(), 512, 1366, 76); g.restore();
    }

    // ----- scrolling -----
    const down = (id, y) => { if (finger) return; finger = {id, y0:y, cam0:cam, y, t:now(), moved:false}; speed = 0; if (!ride) glide = null; };
    function drag(id, y) {
      if (!finger || finger.id !== id) return; const d = (y-finger.y0); if (!finger.moved && Math.abs(d) < 14) return;
      if (!finger.moved) { finger.moved = true; finger.y0 = y; finger.cam0 = cam; glide = null; }
      const t = now(), raw = finger.cam0 + (y-finger.y0), c = limit(raw), before = cam; cam = c + (raw-c)*.35;   // firmer past either end
      const dt = Math.max(1, t-finger.t); speed = speed*.6 + .4*Math.max(-6, Math.min(6, (cam-before)/dt)); finger.t = t; finger.y = y;
    }
    const release = id => { if (!finger || finger.id !== id) return; if (finger.moved) movedAt = now(); if (now()-finger.t > 90) speed = 0; finger = null; };
    const nudge = d => { glide = null; speed = 0; cam = limit(cam+d); };
    return {draw, travel, warm, look, down, drag, release, nudge, away, height, across, screenY, hud, justScrolled:() => now()-movedAt < 80,
      goTo:(n, dur = 700) => look(height(n), dur), get cam() { return cam; }, set cam(v) { cam = limit(v); }, get riding() { return Boolean(ride); }, stop:() => { ride = burst = glide = finger = null; speed = 0; }, base};
  }
  return {create, height, across, rail, at, slope, walk, scenery, district, levelAt, seam, DISTRICTS, GAP, LAST, STOP};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = workshopMap;
