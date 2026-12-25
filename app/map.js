/* The world map: one railway climbing through twenty worlds of fifty levels. Scrolls by finger, wheel or keys; the robot rides it after a win. */
const workshopMap = (() => {
  const LOOK = typeof workshopWorlds === 'undefined' ? require('./worlds.js') : workshopWorlds, {district} = LOOK;
  const GAP = 208, CROSSING = 820, WORLD = 50, LAST = 1000, EAR = 74, LEAD = 100, BOW = 140, TAU = Math.PI*2;
  // Heights grow upward: level 1 is 0. Between two worlds there is room for the picture box with its tunnel.
  // Between two neighbourhoods stands a station: the line forks, the old car is parked on a dead end and the next one waits. So far CARS
  // neighbourhoods have a car of their own; from there on he keeps the last one. Another car: its pictures in app/cars, and CARS one higher.
  const CARS = 5, ROOM = 472, OLD = [480,230], NEW = [480,400], HOUSE = [568,315], YARD = GAP+ROOM;
  const station = n => n > 0 && n%10 === 0 && n/10 < CARS, carOf = n => Math.max(1, Math.min(CARS, Math.ceil(n/10)));
  const worldOf = n => Math.ceil(n/WORLD), height = n => (n-1)*GAP + (worldOf(n)-1)*CROSSING + ROOM*Math.max(0, Math.min(CARS-1, Math.floor((n-1)/10)));
  const OFFSET = [-46, 58, -82, 40, -28, 84, -64, 22];          // the track's sway repeats every eight levels
  const across = n => station(n-1) ? 530 : 512 + OFFSET[((n-1)%8+8)%8];
  const bulge = n => n % 2 ? 1 : -1;                             // which side the track to the next level swings out on
  const DISTRICTS = Array.from({length:LAST/10}, (_, i) => district(i*10+1));
  const seam = d => station(d*10) ? height(d*10)+96 : (height(d*10) + height(d*10+1))/2;           // height of the edge above neighbourhood number d (1-99)
  const levelAt = h => { let a = 1, b = LAST; while (a < b) { const m = (a+b) >> 1; if (h < (height(m)+height(m+1))/2) b = m; else a = m+1; } return a; };
  // Track from level n to n+1 in stage units, y running up: straight out from the medal, round a bow, and straight in to the next.
  // The straights are where the cart stops, STOP from the middle of a medal.
  const STOP = EAR+LEAD, T = .2;
  // A line of straight runs [x, y] and quarter turns [x, y, radius, from, to], as evenly spaced points.
  function poly(...legs) {
    const raw = legs.flatMap(l => { if (l.length === 2) return [l]; const [cx, cy, r, a, b] = l; return Array.from({length:41}, (_, i) => { const v = (a+(b-a)*i/40)*Math.PI/180; return [cx+Math.cos(v)*r, cy+Math.sin(v)*r]; }); });
    const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i-1]+Math.hypot(raw[i][0]-raw[i-1][0], raw[i][1]-raw[i-1][1])); const len = cum.at(-1), pts = [legs[0]]; let j = 1;
    for (let i = 1; i < 400; i++) { const d = len*i/400; while (j < raw.length-1 && cum[j] < d) j++; pts.push(mid(raw[j-1], raw[j], (d-cum[j-1])/((cum[j]-cum[j-1])||1))); }
    pts.push(legs.at(-1)); return {s:-1, poly:pts, len, from:pts[0], to:pts[400]};
  }
  // The lines of the station above level n: straight through, the dead end, out of the station; and the two rides, in with the old car and out with the new.
  const yards = {}, yard = n => yards[n] ??= (() => { const X = across(n)-EAR, R = 108, L = 222, up = [L+R,R,R,270,180], to = across(n+1);
    return {main:poly([X,0], up, [L+R,YARD-R,R,180,90], [to-EAR,YARD]), end:poly([L,96], [L+R,OLD[1]-R,R,180,90], [572,OLD[1]]), out:poly([572,NEW[1]], [L+R,NEW[1]+R,R,270,180], [L,NEW[1]+R+20]),
      last:poly([across(n)-STOP,0], up, [L+R,OLD[1]-R,R,180,90], OLD), first:poly(NEW, [L+R,NEW[1]+R,R,270,180], [L+R,YARD-R,R,180,90], [to-STOP,YARD])}; })();
  function rail(n) { if (station(n)) return yard(n).main;
    const s = bulge(n), x0 = across(n)+s*EAR, x1 = across(n+1)+s*EAR, y1 = height(n+1)-height(n), a = x0+s*LEAD, b = x1+s*LEAD;
    return {s, from:[x0,0], c:[[a,0], [a+s*BOW,0], [b+s*BOW,y1], [b,y1]], to:[x1,y1]};
  }
  const cubic = (c, t) => { const u = 1-t, k = [u*u*u, 3*u*u*t, 3*u*t*t, t*t*t]; return [0,1].map(i => k.reduce((s, v, j) => s + v*c[j][i], 0)); };
  const mid = (a, b, t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t], unit = d => { const l = Math.hypot(...d) || 1; return d.map(v => v/l); };
  const at = (r, t) => { if (!r.poly) return at0(r, t); const v = Math.max(0, Math.min(1, t))*400, i = Math.min(399, Math.floor(v)); return mid(r.poly[i], r.poly[i+1], v-i); };
  const at0 = (r, t) => t < T ? mid(r.from, r.c[0], t/T) : t > 1-T ? mid(r.c[3], r.to, (t-1+T)/T) : cubic(r.c, (t-T)/(1-2*T));
  const slope = (r, t) => { if (r.poly) { const i = Math.max(1, Math.min(399, Math.round(t*400))), a = r.poly[i-1], b = r.poly[i+1]; return unit([b[0]-a[0], b[1]-a[1]]); } if (t <= T) return unit([r.c[0][0]-r.from[0], r.c[0][1]-r.from[1]]); if (t >= 1-T) return unit([r.to[0]-r.c[3][0], r.to[1]-r.c[3][1]]);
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
  function scenery(n, wide = false) {                                          // the piece on the open side of the track between n and n+1
    if (n % 10 === 0 || n < 1 || n >= LAST) return null;         // name plates and stations stand at the seams
    const look = LOOK.world(n), side = -bulge(n), k = (n-1)%WORLD, spot = {side, h:height(n)+GAP*(.5 + .16*(roll(n)-.5)), seed:n};
    if (look.toys) return {...spot, world:look.n, item:look.toys[(k-Math.floor(k/10))%look.toys.length]};
    const list = SCENERY[Math.floor((n-1)/10)]; let item = list[(n-1)%10%list.length];
    if (WALL[item] && (wide || WALL[item] !== side)) item = list.find((v, i) => i >= n%6 && !WALL[v]) ?? list.find(v => !WALL[v]);
    return {...spot, world:look.n, item};
  }
  // Where the rails pass into the tunnel under the picture box after level n, and where they come out behind it.
  const doors = {}, portal = n => doors[n%8] ??= (() => { const c = rail(n), mid = c.to[1]/2, find = y => { let a = T, b = 1-T; for (let i = 0; i < 30; i++) { const m = (a+b)/2; if (at(c, m)[1] < y) a = m; else b = m; } return at(c, a)[0]; }; return {foot:find(mid-320), top:find(mid+320), mid}; })();

  function create(env) {
    const {g, D, now, calm} = env, img = D.images;
    let hurtAt = -1e9;                                         // when a heart was last lost by walking away
    let cam = 0, speed = 0, glide = null, finger = null, movedAt = -1e9, ride = null, burst = null, settled = 0, turned = 0, last = 0, gears = null, view = null, stars = {};
    const hud = () => { const extra = env.H() - 1536; return {top:extra*.2, play:extra*.88, extra}; };
    // Where the camera's own height sits on screen: low, so the climb ahead is what you see.
    const base = () => { const s = hud(), y0 = s.top+150, y1 = 1262+s.play; return y0 + (y1-y0)*.66; };
    const limit = h => Math.max(0, Math.min(height(LAST)+GAP*.7, h));
    const screenY = h => base() + cam - h;
    function look(h, dur = 0, from) { speed = 0; if (from !== undefined) cam = limit(from); h = limit(h); if (!dur || calm()) { cam = h; glide = null; } else glide = {from:cam, to:h, t0:now(), dur}; }

    // ----- cloth -----
    const L = workshopLand, S = workshopSheets;
    function cloth(y, h, dist) {                                 // y,h in stage units; weave and pattern stay fixed to the ground
      const look = LOOK.WORLDS[dist.world-1], off = ((base()+cam) % 384 + 384) % 384; g.fillStyle = dist.color; g.fillRect(0, y, 1024, h);
      g.save(); g.translate(0, off); if (look.motif) { g.fillStyle = L.tile(g, look.motif); g.fillRect(0, y-off, 1024, h); } g.fillStyle = view.pat[dist.world%2]; g.fillRect(0, y-off, 1024, h); g.restore();
    }
    // Each neighbourhood lies over the one below, cut along its lower edge.
    function ground(H) {
      const lo = Math.max(0, Math.floor((levelAt(cam-(H-base())-GAP)-1)/10)), hi = Math.min(DISTRICTS.length-1, Math.floor((levelAt(cam+base()+GAP)-1)/10));
      for (let d = lo; d <= hi; d++) {
        const foot = d > lo ? screenY(seam(d)) : H+60, top = d < hi ? screenY(seam(d+1))-70 : 0, y = Math.max(0, top), dist = DISTRICTS[d]; if (d === lo) { cloth(y, H-y, dist); continue; }
        const f = L.outline(d, dist); g.save(); g.beginPath(); g.moveTo(-4, y); for (let x = -4; x <= 1034; x += 6) g.lineTo(x, foot-f(x)); g.lineTo(1034, y); g.closePath(); g.clip(); cloth(y, Math.min(H, foot+70)-y, dist); g.restore();
        if (foot > -110 && foot < H+110) { const e = L.edge(g, d, dist, DISTRICTS[d-1]); g.drawImage(e.c, 0, foot-e.top, 1024, e.h); }
      }
    }

    // ----- track -----
    const Z = 1.25;
    const START = {from:[across(1)-EAR-190,0], c:[[across(1)-EAR-150,0],[across(1)-EAR-110,0],[across(1)-EAR-70,0],[across(1)-EAR-35,0]], to:[across(1)-EAR,0]};   // where the line begins
    function laid(q, c, n, lit, look, pass = 0) {                 // pass 1: the sleepers alone, 2: the rails alone, 0: both
        const N = c.poly ? 200 : 60, ties = pass === 2 ? [] : walk(c, 33).ts;
        const pt = (t, off = 0) => { const [x, y] = at(c, t), [dx, dy] = slope(c, t); return [x - dy*off, -(y + dx*off)]; };
        const run = off => { q.beginPath(); for (let i = 0; i <= N; i++) q.lineTo(...pt(i/N, off)); };
        q.lineCap = 'butt'; q.lineJoin = 'round';
        q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 14*Z; q.shadowOffsetY = 9*Z;
        const faded = list => list.map(c => D.mix(c, '#2c2722', .62)), wood = lit ? look.wood : faded(look.wood);
        for (const t of ties) { const [x, y] = pt(t), [dx, dy] = slope(c, t); q.save(); q.translate(x, y); q.rotate(Math.atan2(-dy, dx));
          q.fillStyle = wood[0]; D.round(q, -9, -32, 18, 66, 3); q.fill(); q.restore(); }
        q.restore();
        for (const t of ties) { const [x, y] = pt(t), [dx, dy] = slope(c, t), v = roll(t*97+n); q.save(); q.translate(x, y); q.rotate(Math.atan2(-dy, dx));
          q.fillStyle = D.mix(wood[1], '#000000', v*.22); D.round(q, -8, -31, 15, 61, 2.5); q.fill(); q.strokeStyle = wood[2]; q.globalAlpha = .75; q.lineWidth = 1.6; q.beginPath(); q.moveTo(-6.5, -28); q.lineTo(-6.5, 27); q.stroke();
          q.globalAlpha = .25; q.strokeStyle = '#000'; q.lineWidth = 1; q.beginPath(); q.moveTo(1+v*3, -26); q.lineTo(v*4, 25); q.stroke(); q.restore(); }
        const metal = lit ? look.metal : [D.mix(look.metal[0], '#14110e', .6), D.mix(look.metal[1], '#4a453d', .72), D.mix(look.metal[2], '#7d7466', .7)];
        for (const off of pass === 1 ? [] : [-17, 17]) {
          q.save(); q.translate(1.5, 5); run(off); q.lineWidth = 11; q.strokeStyle = 'rgba(0,0,0,.4)'; q.stroke(); q.restore();
          run(off); q.lineWidth = 11; q.strokeStyle = metal[0]; q.stroke(); run(off); q.lineWidth = 8; q.strokeStyle = metal[1]; q.stroke();
          q.save(); q.translate(-.8, -1.6); run(off); q.lineWidth = 2.4; q.strokeStyle = metal[2]; q.stroke(); q.restore();
        }
    }
    const spread = (c, M) => { const xs = Array.from({length:161}, (_, i) => at(c, i/160)[0]), x0 = Math.min(...xs)-M; return [x0, Math.max(...xs)-x0+M]; };
    function trackArt(n, lit, w = worldOf(Math.max(1, n))) {
      const key = n === 0 ? 'start' : station(n) || station(n-1) ? 'at'+n : (n-1)%8 + (n%WORLD ? '' : 'x'), look = LOOK.WORLDS[w-1];
      return L.keep('rail'+key+lit+look.wood[1]+look.metal[1], () => {
        const c = n ? rail(n) : START, top = c.to[1], M = 50, [x0, w] = spread(c, M), h = top+2*M, can = D.canvas(w*Z, h*Z), q = can.getContext('2d'); q.scale(Z, Z); q.translate(-x0, top+M);
        if (station(n)) { const y = yard(n); for (const pass of [1, 2]) for (const l of [y.end, y.out, y.main]) laid(q, l, n, lit, look, pass); } else laid(q, c, n, lit, look);
        if (!n) { const x = c.from[0]; q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 12*Z; q.shadowOffsetY = 7*Z; q.fillStyle = '#7d1f19'; D.round(q, x-14, -40, 24, 80, 6); q.fill(); q.restore(); q.fillStyle = '#c23a30'; D.round(q, x-12, -40, 18, 74, 5); q.fill(); for (const y of [-17, 17]) { q.fillStyle = '#c98a34'; q.beginPath(); q.arc(x+4, y, 11, 0, 7); q.fill(); q.fillStyle = '#ffdf97'; q.beginPath(); q.arc(x+2, y-3, 6, 0, 7); q.fill(); } }
        return {can, x0, w, h, M, top};
      }, 34);
    }
    function track(n, part = 1) {                                // part: how much of it already shines
      const y = screenY(height(n)), put = lit => { // the line changes to the next world's rails inside the tunnel
        const a = trackArt(n, lit); if (n%WORLD) return g.drawImage(a.can, a.x0, y-a.top-a.M, a.w, a.h); const b = trackArt(n, lit, worldOf(n)+1), half = a.h/2, cut = a.can.height/2; g.drawImage(b.can, 0, 0, a.can.width, cut, a.x0, y-a.top-a.M, a.w, half); g.drawImage(a.can, 0, cut, a.can.width, cut, a.x0, y-a.top-a.M+half, a.w, half); };
      if (part >= 1) return put(true); put(false); if (part <= 0) return; if (station(n)) { g.save(); g.globalAlpha = part; put(true); g.restore(); return; }
      const c = rail(n), [cx, cy] = at(c, part), left = c.s > 0 ? 0 : cx, wide = c.s > 0 ? cx : 1024-cx; g.save(); g.beginPath();
      if (part < T) g.rect(left, y-40, wide, 90); else if (part <= 1-T) g.rect(0, y-cy, 1024, cy+60); else { g.rect(0, y-cy+45, 1024, cy+15); g.rect(c.s > 0 ? cx : 0, y-cy-45, c.s > 0 ? 1024-cx : cx, 95); }
      g.clip(); put(true); g.restore();
    }

    // ----- scenery -----
    const shadowed = (key, x, y, w, h, draw) => D.baked(g, 'prop'+key, [x-30, y-30, w+60, h+60], (q, k) => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 20*k; q.shadowOffsetX = 4*k; q.shadowOffsetY = 9*k; draw(q); });
    const sprite = (name, k = 1, flip = false) => { const i = img['map_'+name], w = i.width*k, h = i.height*k; g.save(); if (flip) g.scale(-1, 1);
      shadowed(name+k, -w/2, -h/2, w, h, q => q.drawImage(i, -w/2, -h/2, w, h)); g.restore(); };
    function cog(name, x, y, k, a) { const i = img['gear_'+name], r = i.width/2*k;
      D.baked(g, 'gs'+name+k, [x-r-14, y-r-6, 2*r+28, 2*r+34], q => { const v = q.createRadialGradient(x+3, y+9, r*.5, x+3, y+9, r+12); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(.8, 'rgba(0,0,0,.42)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(x-r-14, y-r-6, 2*r+28, 2*r+34); });
      workshopGears.draw(g, i, x, y, a, k); }
    const BRICKS = [[['red',[[0,0],[1,0],[0,1]],-86,-80],['yellow',[[0,0],[1,0]],-20,16]], [['blue',[[0,0],[1,0],[2,0]],-100,-60],['green',[[0,0],[0,1]],10,-10],['orange',[[0,0]],-72,20]],
      [['purple',[[0,0],[0,1],[1,1]],-80,-90],['cyan',[[0,0],[1,0]],-40,50]], [['green',[[0,0],[1,0]],-90,-70],['red',[[0,0]],30,-60],['blue',[[0,0],[1,0],[1,1]],-50,6]]];
    // Things on the cloth are lit from the upper left: their shadow falls to the lower right.
    const underToy = y => D.baked(g, 'clayshade', [-150,-60,310,140], q => { q.scale(1, .36); const v = q.createRadialGradient(8, 26, 14, 8, 26, 122); v.addColorStop(0, 'rgba(0,0,0,.62)'); v.addColorStop(.6, 'rgba(0,0,0,.34)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-150, -140, 310, 330); }, 0, y);
    // The first toys she meets, waiting below the start of the track. Every few seconds one of them hops.
    const CROWD = [['jackinbox',168,0,206],['rockinghorse',396,34,212],['ragdoll',628,34,200],['spinningtop',850,0,186]];
    function crowd() {
      const y0 = screenY(-GAP*1.74); if (y0 < -240 || y0 > env.H()+240) return;
      CROWD.forEach(([id, x, dy, size], i) => { const u = calm() ? 1 : (now()/520+i*3.1)%12.4; g.save(); g.translate(x, y0+dy); underToy(size*.40); S.toy(g, id, 0, u < 1 ? -34*Math.sin(Math.PI*u) : 0, size); g.restore(); });
    }
    // A clay toy standing beside the track.
    const names = {}, listOf = w => names[w] ??= [...new Set(LOOK.WORLDS[w-1].toys)].filter(t => S.where(t));
    function clay(p, y) {
      const r = S.prop(p.world, listOf(p.world).indexOf(p.item)); if (!r) return; const size = 236, x = 512 + p.side*(356 + 22*roll(p.seed+5));
      g.save(); g.translate(x, y); underToy(size*.40);
      if (p.side < 0) g.scale(-1, 1); g.drawImage(r.im, r.x, r.y, r.s, r.s, -size/2, -size/2, size, size); g.restore();
    }
    function prop(p, spin) {
      const [kind, arg] = p.item.split(':'), y = screenY(p.h); if (y < -240 || y > env.H()+240) return;
      if (LOOK.WORLDS[p.world-1].toys && !/^(gears|keys|clock)$/.test(kind)) return clay(p, y);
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
    function sign(d) {                                           // name plate at the start of each neighbourhood
      if (station(d.first-1)) return; const first = d.first%WORLD === 1, h = d.first === 1 ? -GAP*.76 : seam((d.first-1)/10) + (first ? L.BOX.h/2+78 : 80), side = d.first === 1 ? 0 : -bulge(d.first-1), y = screenY(h); if (y < -90 || y > env.H()+90) return;
      g.save(); g.translate(512 + side*372, y); g.scale(1.12, 1.12); sprite('plaque'); D.text(g, first ? 'WORLD ' + d.world : `LEVELS ${d.first}–${d.last}`, 0, -18, 17, '#ffc93d', 800, 'center', 1.5); env.F.fitText(d.name, 0, 10, 25, 172); g.restore();
    }

    // ----- medals, robot, cart -----
    function medal(n, k = 1, state) {
      const y = screenY(height(n)); if (y < -130 || y > env.H()+130) return; const x = across(n), done = state === 'done', current = state === 'now';
      g.save(); g.translate(x, y); g.scale(k, k);
      D.baked(g, 'under', [-120,-100,240,230], q => { const v = q.createRadialGradient(0, 12, 50, 0, 12, 100); v.addColorStop(0, 'rgba(0,0,0,.75)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-120, -100, 240, 230); });
      if (current) { g.save(); g.globalAlpha = calm() ? .85 : .72 + .28*Math.sin(now()/330); D.baked(g, 'halo', [-170,-170,340,340], q => { const v = q.createRadialGradient(0, 0, 60, 0, 0, 168); v.addColorStop(0, 'rgba(255,170,50,.95)'); v.addColorStop(.35, 'rgba(255,140,30,.4)'); v.addColorStop(1, 'rgba(255,120,20,0)'); q.fillStyle = v; q.fillRect(-170, -170, 340, 340); }); g.restore(); }
      g.drawImage(done ? L.medal(img, worldOf(n)) : img[current ? 'node_now' : 'node_locked'], -110, -110);
      D.text(g, String(n), 0, current ? -2 : -17, (current ? 76 : 58)*(n > 999 ? .66 : n > 99 ? .8 : 1), done || current ? '#fdf0d4' : '#cfc5b0');
      if (done) { const won = stars[n] ?? 0; D.baked(g, 'won'+won, [-78,46,156,76], q => { q.fillStyle = 'rgba(3,24,28,.88)'; D.round(q, -72, 57, 144, 54, 27); q.fill(); q.lineWidth = 2.5; q.strokeStyle = '#c99a48'; q.stroke(); workshopStars.row(q, 0, 79, 20, won, 2.05, -.42); }); }
      // a hard one wears a red ribbon with a flame, and says what it pays
      if (workshopCampaign.hard(n) && !done) D.baked(g, 'hardone', [-96,38,192,64], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 10; q.shadowOffsetY = 5; q.fillStyle = '#ffd88a'; D.round(q, -74, 46, 148, 44, 22); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, 48, 0, 88); v.addColorStop(0, '#e8492f'); v.addColorStop(1, '#a3170f'); q.fillStyle = v; D.round(q, -70, 50, 140, 36, 18); q.fill(); D.text(q, 'HARD', 0, 69, 27, '#fff3d4'); });
      // what waits here: a toy for all three stars, a wheel spin at the end of a neighbourhood, a trophy at the end of a world
      const toy = workshopCampaign.squareLevel(n) && !env.marks()['toy-'+n], spin = !done && n%10 === 0; if (toy || spin) { const bob = calm() ? 0 : Math.sin(now()/520+n)*4; g.save(); g.translate(86, -70+bob); g.rotate(.1); g.globalAlpha = done || current ? 1 : .9;
        if (n%WORLD === 0) S.toy(g, 'tr'+String(worldOf(n)).padStart(2, '0'), 4, -22, 128); else if (spin) env.F.fit('wheel', 0, 0, 78); else { workshopStage.card(g, D.images, 66); } g.restore(); }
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
    // His car. Its pictures come in when it is first needed; until then the red one stands in. In a sheet: 0-15 the headings from right to away,
    // 16-20 the wheels turning, 21-26 the car alone, 27 its near side. He himself is drawn once for all cars.
    const sheet = k => k > 1 && S.pic(`cars/car${k}.webp`) || null;
    function carPic(k, i, x, y, flip, alpha = 1) { const im = sheet(k), f = FR['car'+(im ? k : 1)][i]; g.save(); g.globalAlpha *= alpha; g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im ?? img.bot_car1, f[0], f[1], f[2], f[3], -f[4]*K, -f[5]*K, f[2]*K, f[3]*K); g.restore(); }
    const turnOf = gone => ((Math.floor(gone/8)%6)+6)%6;
    const emptyCart = (x, y, gone, flip, k = carOf(env.current())) => { cartShade(x, y); carPic(k, 21+turnOf(gone), x, y, flip); };
    function driving(k, x, y, a, gone, t) {                      // a: heading, 0 right, 90 away from us, 180 left
      cartShade(x, y, a); g.save(); g.translate(x, y); g.rotate(Math.sin(gone/15)*.012); g.translate(0, -Math.abs(Math.sin(gone/33))*1.6);
      if (k === 4 && !calm()) smoke(a, t, 1);
      if (a < 2 || a > 178) { const i = turnOf(gone); sprite3('ride', 0, 0, 0, a > 90); carPic(k, i ? 15+i : 0, 0, 0, a > 90); }
      else { const v = a/6, i = Math.min(29, Math.floor(v)), f = clamp((v-i-.3)/.4), one = [i, 1], two = [i+1, f]; for (const [j, o] of [one, two]) if (o > .02) sprite3('ride', j > 15 ? 30-j : j, 0, 0, j > 15, o); for (const [j, o] of [one, two]) if (o > .02) carPic(k, j > 15 ? 30-j : j, 0, 0, j > 15, o); }
      g.restore();
    }
    function smoke(a, t, more, flip = false) { const r = a*Math.PI/180, X = -.86, Y = .40, px = (X*Math.cos(r)-Y*Math.sin(r))*64*(flip ? -1 : 1), py = -(2.05*.866+(X*Math.sin(r)+Y*Math.cos(r))*.5)*64; for (let i = 0; i < 4; i++) { const u = (t/1500+i/4)%1; g.save(); g.globalAlpha *= .8*(1-u)*Math.min(1, u*6)*more; g.fillStyle = '#f3efe6'; g.beginPath(); g.arc(px+(flip ? 1 : -1)*Math.cos(r)*50*u+6*Math.sin(u*9+i), py-70*u, 7+15*u, 0, 7); g.fill(); g.restore(); } }
    // Getting in and out: the car behind him, his shadow in it, him, and its near side before his legs. It dips under his weight.
    function boarding(name, i, k, x, y, flip) {
      const [, , , , , , , , , bare, sink = 0, tilt = 0, dark = 0, before = 0] = FR[name][i]; if (bare) { emptyCart(x, y, 0, flip, k); return sprite3(name, i, x, y, flip); }
      const car = part => { g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.transform(1, tilt*.866, -tilt/.866, 1, 0, sink); part(); g.restore(); }; cartShade(x, y);
      car(() => { carPic(k, 21, 0, 0); if (dark > .02) sprite3('seat', 0, 0, 0, false, dark); if (before) carPic(k, 27, 0, 0); }); sprite3(name, i, x, y, flip); if (!before) car(() => carPic(k, 27, 0, 0));
    }
    const HOLD = 48/11;                                        // seconds in one idle loop
    const home = n => { const s = bulge(n); return [across(n)+s*SIDE, screenY(height(n))+NEAR, s < 0]; };
    let act = null;
    function waiting(n) {
      const s = bulge(n), y = screenY(height(n)), [x, y1, flip] = home(n); if (y < -260 || y > env.H()+260) return; emptyCart(across(n)-s*STOP, y, 0, s < 0);
      const v = calm() ? 0 : (now()-settled)/1000/HOLD*48 % 48; if (!act) { footing('idle', 0, x, y1, flip); return flow('idle', v, x, y1, flip, true); }
      const list = FR[act.name], k = (now()-act.t0)/act.ms*(list.length-1), i = calm() ? 0 : Math.min(list.length-1, Math.round(k)); footing(act.name, i, x, y1, flip); if (now()-act.t0 < 130 && !calm()) sprite3('idle', Math.floor(act.from), x, y1, flip, 1-(now()-act.t0)/130); sprite3(act.name, i, x, y1, flip, calm() ? 1 : Math.min(1, (now()-act.t0)/90)); if (k >= list.length-1) { act = null; settled = now(); }
    }
    // Something to say, in a bubble over his head for a moment.
    let word = null; const say = (text, hold = 2100) => { word = {text, t0:now(), hold}; };
    function speak(n) { if (!word) return; const t = now()-word.t0; if (t > word.hold) { word = null; return; } const [x, y] = home(n); if (y < 260 || y > env.H()) return; const k = calm() ? 1 : t < 380 ? 1-Math.exp(-t/70)*Math.cos(t/60) : t > word.hold-160 ? (word.hold-t)/160 : 1; env.F.bubble(word.text, x, y-206, k, {size:33, wide:360, side:x < 512 ? 1 : -1}); }
    const ACTS = {joy:1350, giggle:1300, dance:2300};
    function react(name, text, hold) { if (ride) return; act = {name, t0:now(), ms:ACTS[name], from:calm() ? 0 : (now()-settled)/1000/HOLD*48 % 48}; if (text) say(text, hold); }
    // ----- one frame -----
    function step(t) {
      const real = t-last, dt = Math.min(50, real); last = t; const was = cam; if (ride?.plan) { steps(t); turned += (cam-was)/260; return; }
      if (ride?.paused) { ride.t0 += real; if (glide) glide.t0 += real; }   // he waits in the tunnel while the next world is unveiled
      else if (ride?.gate && t-ride.t0 >= ride.ready+INTO+ride.dur/2) { const go = ride.gate; ride.gate = null; ride.paused = true; go(() => { if (ride) ride.paused = false; }); }
      if (ride) { const k = t-ride.t0; if (!ride.rolled && k >= 0) { ride.rolled = true; env.sfx('roll'); } if (!ride.hopped && k >= ride.ready) { ride.hopped = true; env.sfx('hop'); } if (!ride.off && k >= ride.ready+INTO) { ride.off = true; env.sfx('whistle'); }
        if (!ride.braked && k >= ride.stop-250) { ride.braked = true; env.sfx('brake'); } if (!ride.leapt && k >= ride.stop+OUT*.30) { ride.leapt = true; env.sfx('hop'); }
        if (!ride.landed && k >= ride.stop+OUT*.50) { ride.landed = true; burst = {n:ride.to, t0:t}; env.sfx('ready'); } if (!ride.down && k >= ride.stop+OUT*.90) { ride.down = true; env.sfx('land'); }
        if (k >= ride.stop+OUT) { const r = ride; ride = null; settled = t; r.done?.(); } }
      if (glide) { const k = Math.min(1, (t-glide.t0)/glide.dur); cam = glide.from + (glide.to-glide.from)*ease(k); if (k >= 1) glide = null; }
      else if (!finger && Math.abs(speed) > .01) { cam += speed*dt; speed *= Math.exp(-dt/(calm() ? 60 : 420)); const c = limit(cam); if (c !== cam) { cam += (c-cam)*Math.min(1, dt/90); speed *= .7; } if (Math.abs(speed) <= .01) { speed = 0; cam = limit(cam); } }
      else if (!finger) { const c = limit(cam); if (c !== cam) cam = Math.abs(c-cam) < .5 ? c : cam + (c-cam)*Math.min(1, dt/90); }
      turned += (cam-was)/260;                                   // the scenery's gears are driven by the climb
    }
    // From a level just won to the next: the cart rolls up, he hops in, rides the bow, brakes, leaps onto the new medal, cheers, and steps down beside it.
    const INTO = 640, OUT = 1850;
    // Phones unpack a picture the first time it is drawn; doing that while the win dialog is up keeps the ride smooth.
    const hurry = () => { if (ride?.plan && now() >= ride.t0) { ride.hurry = true; ride.t0 = Math.min(ride.t0, now()-since.out2); } };   // straight to the end of a change of cars
    const warm = () => { for (const k of Object.keys(img)) if (k.startsWith('bot_')) img[k].decode?.().catch(() => {}); };
    function travel(from, done, gate, wait = 0) {
      act = word = null; if (from >= LAST || calm()) { look(height(Math.min(LAST, from+1))); if (gate) gate(() => done?.()); else done?.(); return; }
      if (station(from)) { sheet(carOf(from+1)); settled = now(); look(height(from)); ride = {from, to:from+1, t0:now()+wait, done, plan:true, cue:0, tick:0, lit:0}; return; }
      const w = walk(rail(from), 40), way = w.len-2*LEAD, dur = 700+way*(from%WORLD ? 2.1 : 2.6), ready = 660; settled = now();
      ride = {from, to:from+1, t0:now()+wait, ready, dur, stop:ready+INTO+dur, done, gate, walk:w, way, tick:0}; look(height(from)); glide = {from:cam, to:limit(height(from+1)), t0:now()+wait+ready+INTO*.6, dur:dur+200};
    }
    const soft = k => k < .5 ? 2*k*k : 1-2*(1-k)**2;
    function journey(t) {
      const r = ride; if (r.plan) return changing(t);
      const k = Math.max(0, t-r.t0), s = r.s ?? (r.s = bulge(r.from)), flip = s < 0, x0 = across(r.from), y0 = screenY(height(r.from)), x1 = across(r.to), y1 = screenY(height(r.to)), car = carOf(r.from);
      if (k < r.ready) { const u = Math.min(1, k/(r.ready-40)), gone = 2*STOP*soft(u); emptyCart(x0-s*STOP+s*gone, y0, gone, flip, car); const v = k/r.ready*(FR.ready.length-1); footing('ready', 0, x0+s*SIDE, y0+NEAR, flip); return () => sprite3('ready', Math.round(v), x0+s*SIDE, y0+NEAR, flip); }
      if (k < r.ready+INTO) { const v = (k-r.ready)/INTO*(FR.into.length-1), x = x0+s*STOP; if (v < 11) footing('into', Math.round(v), x, y0, flip); return () => boarding('into', Math.round(v), car, x, y0, flip); }
      if (k < r.stop) {
        const gone = LEAD + r.way*soft((k-r.ready-INTO)/r.dur), p = r.walk.find(gone), c = rail(r.from), [x, y] = at(c, p), [dx, dy] = slope(c, p), a = Math.atan2(dy, dx)*180/Math.PI, Y = y0-y, tick = Math.floor(gone/66); r.lit = p;
        if (tick !== r.tick) { r.tick = tick; env.sfx('tick'); }
        return () => { g.save(); if (r.from%WORLD === 0) tunnel(r.from, Y); driving(car, x, Y, a, gone, t); g.restore(); };
      }
      r.lit = 1; const x = x1+s*STOP, i = Math.round((k-r.stop)/OUT*(FR.out.length-1));
      return () => { if (i > 16) footing('out', i, x, y1, !flip); boarding('out', i, car, x, y1, !flip); };
    }
    // The change of cars at a station: in with the old one, out over the platform, off with the new one.
    const PLAN = [['ready',660],['into',INTO],['old',2500],['out',OUT],['wow',1500],['cross',1500],['into2',INTO],['new',2300],['out2',OUT]], WHOLE = PLAN.reduce((s, p) => s+p[1], 0), since = {}; PLAN.reduce((v, [name, ms]) => { since[name] = v; return v+ms; }, 0);
    const CUES = [['ready',0,'roll'],['into',0,'hop'],['old',0,'whistle'],['old',2250,'brake'],['out',OUT*.30,'hop'],['out',OUT*.90,'land'],['wow',-250,'bot_wow'],['wow',200,'hop'],['cross',60,'hop'],['cross',435,'hop'],['cross',810,'hop'],['cross',1185,'hop'],['into2',0,'hop'],['into2',260,'party'],['new',0,'whistle'],['new',2050,'brake'],['out2',OUT*.30,'hop'],['out2',OUT*.50,'ready'],['out2',OUT*.90,'land']];
    function steps(t) {                                          // the view and the sounds of it
      const r = ride, k = t-r.t0, h0 = height(r.from), there = h0+330, go = (a, d, from, to) => from+(to-from)*ease(clamp((k-a)/d)); if (k < 0) return;
      cam = limit(k < since.new-200 ? go(since.old-150, 1900, h0, there) : go(since.new-200, 2300, there, height(r.to)));
      while (r.cue < CUES.length && k >= since[CUES[r.cue][0]]+CUES[r.cue][1]) { const [, , name] = CUES[r.cue++]; if (!r.hurry) env.sfx(name); }
      if (!r.landed && k >= since.out2+OUT*.5) { r.landed = true; burst = {n:r.to, t0:t}; } r.lit = clamp((k-since.old+200)/500);
      if (k >= WHOLE) { ride = null; settled = t; r.done?.(); }
    }
    function awaiting(n, t) {                                      // the next car, shining until he sits in it
      const [x, h] = NEW, y = screenY(height(n))-h, seed = i => roll(i*7.3+n); if (!calm()) { g.save(); g.translate(x, y-40); g.globalAlpha = .55+.15*Math.sin(t/300); g.beginPath(); g.rect(-400,-400,800,440); g.clip(); env.F.rays(0, 0, 170, .8); g.restore(); } emptyCart(x, y, 0, true, carOf(n+1));
      if (!calm()) for (let i = 0; i < 9; i++) { const u = (t/1300+seed(i))%1, a = seed(i+20)*TAU, r = 60+60*seed(i+40), z = 13*Math.sin(Math.PI*u); g.save(); g.translate(x+Math.cos(a)*r*1.3, y-50+Math.sin(a)*r*.8); g.rotate(u); g.fillStyle = '#fff3c0'; g.beginPath(); for (let j = 0; j < 8; j++) { const b = j*Math.PI/4, q = j%2 ? z*.3 : z; g.lineTo(Math.cos(b)*q, Math.sin(b)*q); } g.fill(); g.restore(); }
    }
    function changing(t) {
      const r = ride, n = r.from, k = Math.max(0, Math.min(WHOLE-1, t-r.t0)), name = PLAN.findLast(p => k >= since[p[0]])[0], ms = PLAN.find(p => p[0] === name)[1], u = (k-since[name])/ms, y = screenY(height(n)), y1 = screenY(height(r.to)), was = carOf(n), now_ = carOf(r.to), x0 = across(n);
      const [ox, oh] = OLD, [nx, nh] = NEW, oy = y-oh, ny = y-nh, px = ox+STOP+SIDE, py = oy+NEAR, qx = nx+STOP-SIDE, qy = ny+NEAR, frame = f => Math.round(u*(FR[f].length-1));
      const roller = (car, c) => { const gone = c.len*soft(u), p = gone/c.len, [x, h] = at(c, p), [dx, dy] = slope(c, p); let a = Math.atan2(dy, dx)*180/Math.PI; if (a < -90) a = 180; const tick = Math.floor(gone/66); if (tick !== r.tick) { r.tick = tick; env.sfx('tick'); } driving(car, x, y-h, Math.max(0, a), gone, t); };
      return () => {
        if (k < since.into2) awaiting(n, t); if (k >= since.wow) emptyCart(ox, oy, 0, false, was);
        if (name === 'ready') { const gone = 2*STOP*soft(Math.min(1, u*ms/620)), i = frame('ready'); emptyCart(x0+STOP-gone, y, gone, true, was); footing('ready', 0, x0-SIDE, y+NEAR, true); sprite3('ready', i, x0-SIDE, y+NEAR, true); }
        if (name === 'into') { const i = frame('into'); if (i < 11) footing('into', i, x0-STOP, y, true); boarding('into', i, was, x0-STOP, y, true); }
        if (name === 'old') roller(was, yard(n).last);
        if (name === 'out') { const i = frame('out'); if (i > 16) footing('out', i, ox, oy); boarding('out', i, was, ox+(i < 12 ? 7*Math.exp(-u*30)*Math.cos(u*90) : 0), oy, false); }
        if (name === 'wow') { const i = frame('joy'); footing('joy', i, px, py, true); sprite3('joy', i, px, py, true); }
        if (name === 'cross') { const v = u*4, h = Math.min(3, Math.floor(v)), f = v-h, w = (h+clamp((f-.12)/.76))/4, x = px+(qx-px)*w, z = py+(qy-py)*w, i = Math.round(f*(FR.cross.length-1)); footing('cross', i, x, z); sprite3('cross', i, x, z); }
        if (name === 'into2') { const i = frame('into'); if (i < 11) footing('into', i, nx, ny, true); boarding('into', i, now_, nx, ny, true); }
        if (name === 'new') roller(now_, yard(n).first);
        if (name === 'out2') { const i = frame('out'), x = across(r.to)-STOP; if (i > 16) footing('out', i, x, y1); boarding('out', i, now_, x, y1, false); }
        const w = k-since.wow+350; if (w > 0 && k < since.cross+450) env.F.bubble(WOW[n/10%WOW.length], px, py-206, 1-Math.exp(-w/70)*Math.cos(w/60), {size:33, wide:360, side:-1});
        streamers(k-since.into2-250, y);
      };
    }
    const WOW = ['Oh! Oh! A new one!', 'Is that one MINE?!', 'It’s made of BRICKS!', 'So many gears!', 'Fit for a parade!'];
    function streamers(k, y) { if (k < 0 || k > 2600) return; const u = k/2600, e = 1-(1-u)**2.2; for (let i = 0; i < 70; i++) { const a = -Math.PI*(.15+.7*roll(i+.3)), v = 260+330*roll(i*2.7); g.save(); g.globalAlpha = Math.min(1, (1-u)*3); g.translate(700+Math.cos(a)*v*e, y-470+Math.sin(a)*v*e+700*u*u); g.rotate(k/160+i); g.scale(1, Math.cos(k/110+i)); g.fillStyle = ['#e8453a','#f6b92c','#2f80d8','#3fb468','#fff3dc','#1d8a86'][i%6]; g.fillRect(-9, -5, 18, 10); g.restore(); } }
    // The house and platform lie under the rails; the buffers, the parked car and the next one over them.
    const near = (y, up, down) => y > -down && y-up < env.H();
    function halt(n) {
      const y = screenY(height(Math.max(1, n))); if (!near(y, 760, 0)) return; const im = S.pic(`cars/station${n/10+1}.webp`), k = n ? 1 : .8, [x, h] = n ? HOUSE : [236,34], w = 9.6*64*k, high = 9.4*64*k; if (!im) return;
      g.drawImage(im, x-w/2, y-h-.3*55.4*k-high/2, w, high); env.F.fitText(district(n+1).name, x+(n ? 2.35*64 : -3), y-h-(n ? 1.35*32+2.30*55.4 : (.6*32+2.30*55.4)*k), 30*k, 150*k, '#ffe3a0');
    }
    function parked(n, through, t) {
      const y = screenY(height(n)); if (!near(y, 760, 0)) return; const w = 2.4*64, busy = ride?.plan && ride.from === n; for (const [, h] of [OLD, NEW]) g.drawImage(img.buffer, 578-w/2, y-h-.5*55.4-w/2, w, w); if (busy) return;
      if (n <= through && !(ride && ride.from <= n)) return emptyCart(OLD[0], y-OLD[1], 0, false, carOf(n));
      const k = carOf(n+1), im = sheet(k), f = FR['car'+k][21]; if (!im) return; cartShade(NEW[0], y-NEW[1]);   // still a surprise: only its shape
      const c = S.shape('car'+k, () => { const c = D.canvas(f[2], f[3]), q = c.getContext('2d'); q.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1d1712'; q.fillRect(0, 0, f[2], f[3]); return c; });
      g.save(); g.translate(NEW[0], y-NEW[1]); g.scale(-1, 1); g.drawImage(c, -f[4]*K, -f[5]*K, f[2]*K, f[3]*K); g.restore(); D.text(g, '?', NEW[0], y-NEW[1]-52, 54, '#ffd45e');
    }
    function tunnel(n, y) { const mid = screenY(height(n)+portal(n).mid), {h, arch} = L.BOX, foot = mid+h/2, x = portal(n).foot; g.beginPath(); if (y > mid) { g.rect(0, foot, 1024, 2000); g.rect(x-arch[0]/2, foot-arch[1]*.55, arch[0], arch[1]*.55); g.moveTo(x+arch[0]/2, foot-arch[1]*.55); g.arc(x, foot-arch[1]*.55, arch[0]/2, 0, Math.PI, true); } else g.rect(0, -2000, 1024, 2000+mid-h/2); g.clip(); }
    function draw() {
      stars = env.stars(); const t = now(), H = env.H(), current = env.current(), through = env.through(), s = hud(); if (!last) last = t;
      view ??= {pat:{1:g.createPattern(img.map_grain1, 'repeat'), 2:g.createPattern(img.map_grain2, 'repeat')}}; gears ??= workshopGears.create([15]); const g0 = gears.update(t, calm())[0];
      if (glide && glide.t0 > t) { const hold = glide; glide = null; const keep = cam; step(t); cam = keep; glide = hold; } else step(t);
      const spin = turned + g0.angle;
      if (env.side() > 1) sides(H);
      g.save(); g.beginPath(); g.rect(-env.side(), 0, 1024+2*env.side(), H); g.clip();
      const low = levelAt(cam-(H-base())-GAP), high = levelAt(cam+base()+GAP);
      g.save(); g.beginPath(); g.rect(0, 0, 1024, H); g.clip(); ground(H); g.restore(); for (let n = low; n <= high; n++) { const p = n > 1 && scenery(n, env.side() > 4); if (p) prop(p, spin); }
      for (let i = Math.max(0, Math.floor((low-1)/10)-1); i <= Math.min(DISTRICTS.length-1, Math.floor((high-1)/10)+1); i++) sign(DISTRICTS[i]); if (low <= 2) crowd(); for (let n = Math.max(0, Math.floor((low-1)/10)*10); n <= high; n += 10) if (!n || station(n)) halt(n);
      const along = ride ? ride.lit ?? 0 : 0;
      if (low <= 2) { const a = trackArt(0, true); g.drawImage(a.can, a.x0, screenY(0)-a.M, a.w, a.h); }
      for (let n = Math.max(1, low-1); n <= Math.min(LAST-1, high); n++) track(n, ride?.from === n ? along : n <= through && !(ride && n > ride.from) ? 1 : 0);
      for (let n = Math.max(10, Math.floor((low-1)/10)*10); n <= high; n += 10) if (station(n)) parked(n, through, t);
      for (let w = worldOf(low); w <= Math.min(LAST/WORLD-1, worldOf(Math.min(LAST, high))); w++) { const n = w*WORLD, y = screenY(height(n)+portal(n).mid); if (y > -420 && y < H+420) L.box(g, w+1, y, portal(n).foot, through >= n); }
      if (high >= LAST-2) { const y = screenY(height(LAST)+GAP*.95); g.save(); g.translate(512, y); if (!calm()) env.F.rays(0, 0, 210, .5); S.toy(g, 'trophycup', 0, 0, 250); g.restore(); }   // the end of the line
      for (let n = Math.min(LAST, high+1); n >= Math.max(1, low-1); n--) {
        const lit = ride && n === ride.to && !ride.landed; const state = n <= through && !lit ? 'done' : n === current && !lit ? 'now' : 'locked'; let k = 1;
        if (ride?.from === n) { const v = clamp((t-ride.t0)/420); k = 1 + .16*Math.sin(Math.PI*v); }
        if (burst?.n === n) { const v = Math.min(1, (t-burst.t0)/620); k = 1 + .3*Math.sin(Math.PI*v)*(1-v); }
        medal(n, k, state);
      }
      if (burst) { const v = (t-burst.t0)/900; if (v >= 1) burst = null; else { const x = across(burst.n), y = screenY(height(burst.n)); g.save(); g.globalCompositeOperation = 'lighter';
        g.globalAlpha = (1-v)**2; g.strokeStyle = '#ffc45a'; g.lineWidth = 14*(1-v)+2; g.beginPath(); g.arc(x, y, 84+150*(1-(1-v)**3), 0, 7); g.stroke();
        for (let i = 0; i < 16; i++) { const a = i*TAU/16+.2, r = 90 + (130+60*roll(i))*(1-(1-v)**2); g.fillStyle = i%2 ? '#ffe9a8' : '#ff9d2e'; g.beginPath(); g.arc(x+Math.cos(a)*r, y+Math.sin(a)*r+60*v*v, 8*(1-v), 0, 7); g.fill(); } g.restore(); } }
      if (ride) journey(t)(); else waiting(current);
      if (!calm()) L.air(g, LOOK.world(levelAt(cam+GAP)).air, t, cam, H);
      if (!ride) speak(current); shade(H, s); g.restore(); if (env.side() > 1) duskSides(H); controls(s, current);
    }
    // Wider than a phone: the cloth carries on to both edges of the window, mirrored so every seam meets, and falls into shadow.
    function sides(H) { const out = env.side(); for (const right of [0, 1]) for (let k = 0; k*1024 < out; k++) { g.save(); g.translate(right ? 1024*(k+1) : -1024*(k+1), 0); if (!(k%2)) { g.translate(1024, 0); g.scale(-1, 1); } g.beginPath(); g.rect(0, 0, 1024, H); g.clip(); ground(H); g.restore(); } }
    function duskSides(H) { const out = env.side(), c = D.memo('ydusk'+Math.round(H), () => D.canvas(2, 2)); for (const right of [0, 1]) { const x = right ? 1024 : -out; g.drawImage(c, right ? 1022 : 0, 0, 2, c.height, x, 0, out, H); const v = g.createLinearGradient(right ? 1024 : 0, 0, right ? 1024+out : -out, 0); v.addColorStop(0, 'rgba(0,6,10,0)'); v.addColorStop(1, 'rgba(0,6,10,.62)'); g.fillStyle = v; g.fillRect(x, 0, out, H); } }
    function shade(H, s) {                                       // the edges of the screen fall back so the way ahead stands out
      D.baked1(g, 'dusk'+Math.round(H), [0,0,1024,H], q => {
        let v = q.createRadialGradient(512, H*.5, H*.30, 512, H*.5, H*.70); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,4,8,.46)'); q.fillStyle = v; q.fillRect(0, 0, 1024, H);
        v = q.createLinearGradient(0, 0, 0, s.top+200); v.addColorStop(0, 'rgba(4,10,18,.82)'); v.addColorStop(.6, 'rgba(4,10,18,.5)'); v.addColorStop(1, 'rgba(4,10,18,0)'); q.fillStyle = v; q.fillRect(0, 0, 1024, s.top+200);
        v = q.createLinearGradient(0, 1200+s.play, 0, H); v.addColorStop(0, 'rgba(3,12,14,0)'); v.addColorStop(.4, 'rgba(3,12,14,.6)'); v.addColorStop(1, 'rgba(3,12,14,.9)'); q.fillStyle = v; q.fillRect(0, 1200+s.play, 1024, H); });
    }
    const away = () => { const d = height(env.current()) - cam; return Math.abs(d) > GAP*2.4 ? Math.sign(d) : 0; };
    function controls(s, current) {
      g.save(); g.translate(0, s.top); shadowed('title', 290, 6, 432, 134, q => q.drawImage(img.map_title, 290, 6)); shadowed('coin', 744, 28, 166, 72, q => q.drawImage(img.map_coin, 744, 28)); g.drawImage(img.map_gear, 916, 18);
      D.text(g, String(env.coins()), 848, 63, 30); env.F.fitText(district(levelAt(cam)).name, 494, 110, 27, 196); g.fillStyle = '#ffc93d'; g.beginPath(); g.moveTo(616, 104); g.lineTo(634, 104); g.lineTo(625, 116); g.fill(); g.restore();   // the arrow: tap for every world
      // hearts, on a pill of their own under the coins
      g.save(); g.translate(0, s.top); D.baked(g, 'heartpill', [730,96,196,92], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 16; q.shadowOffsetY = 8; q.fillStyle = '#9a6a26'; D.round(q, 752, 106, 150, 62, 31); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, 108, 0, 166); v.addColorStop(0, '#0b3f42'); v.addColorStop(1, '#052326'); q.fillStyle = v; D.round(q, 755, 109, 144, 56, 28); q.fill(); });
      const left = env.hearts(), beat = left > 0 && !calm() ? .05*Math.max(0, Math.sin(now()/240))*(now()%2400 < 760 ? 1 : 0) : 0; const cut = calm() ? 9e3 : now()-hurtAt, shown = cut < 1230 ? left+1 : left; // the heart and the word together in the middle of the pill, the word by the ink of its letters, which phones place differently
      const word = shown >= 5 ? 'Full' : String(shown); g.font = '800 32px '+D.FONT; g.textBaseline = 'alphabetic'; const ink = g.measureText(word), from = 827-(52+9+ink.width)/2, hx = from+26;
      workshopHearts.heart(g, img, hx, 137, 52*(1+beat), shown < 1); g.textAlign = 'left'; const base = 137+(ink.actualBoundingBoxAscent-ink.actualBoundingBoxDescent)/2; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(word, from+61, base+2); g.fillStyle = '#fbefd2'; g.fillText(word, from+61, base); if (cut < 2600) workshopHearts.broken(g, img, hx, 137, 74, cut); g.restore();
      const dir = away(); if (dir && !ride) { g.save(); g.translate(512, 1226+s.play); D.baked(g, 'recall', [-150,-44,300,88], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 16; q.shadowOffsetY = 8; q.fillStyle = '#a56d22'; D.round(q, -126, -30, 252, 60, 30); q.fill(); q.shadowColor = 'transparent'; q.fillStyle = '#0a3a3c'; D.round(q, -122, -26, 244, 52, 26); q.fill(); });
        D.text(g, 'Back to ' + current, 14, 1, 28); g.fillStyle = '#ffc93d'; g.beginPath(); g.moveTo(-100, dir*8); g.lineTo(-78, dir*8); g.lineTo(-89, -dir*9); g.fill(); g.restore(); }
      g.save(); g.translate(0, s.play); shadowed('play', 130, 1256, 762, 230, q => q.drawImage(img.map_play, 130, 1256)); const hard = workshopCampaign.hard(env.selected()); env.F.fitText('Play Level ' + env.selected(), 512, hard ? 1348 : 1366, hard ? 68 : 76, 600); if (hard) env.F.fitText('Hard level. Pays double!', 512, 1406, 32, 560, '#ffe9a8'); g.restore();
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
    return {draw, travel, hurry, warm, look, down, drag, release, nudge, away, height, across, screenY, hud, justScrolled:() => now()-movedAt < 80,
      goTo:(n, dur = 700) => { const h = height(n); Math.abs(h-cam) > 14*GAP ? look(h, dur, h+Math.sign(cam-h)*9*GAP) : look(h, dur); }, hurt:() => { hurtAt = now(); }, home, react, say, get changing() { return Boolean(ride?.plan) && now() >= ride.t0; }, cart:(x, y, gone, k = 1) => { g.save(); g.translate(x, y); g.scale(k, k); emptyCart(0, 0, gone, false); g.restore(); }, bot:(name, u, x, y, flip, k = 1) => { const n = FR[name].length, i = Math.max(0, Math.min(n-1, Math.round(u*(n-1)))); g.save(); g.translate(x, y); g.scale(k, k); footing(name, i, 0, 0, flip); sprite3(name, i, 0, 0, flip); g.restore(); }, get acting() { return act?.name ?? null; }, get word() { return word?.text ?? null; }, get cam() { return cam; }, set cam(v) { cam = limit(v); }, get riding() { return Boolean(ride); }, get moving() { return Boolean(ride) && now() >= ride.t0; }, get booked() { return Boolean(ride); }, stop:() => { ride = burst = glide = finger = act = word = null; speed = 0; }, base};
  }
  return {create, height, across, rail, at, slope, walk, scenery, portal, district, levelAt, seam, DISTRICTS, GAP, CROSSING, WORLD, LAST, STOP, CARS, station, carOf, yard};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = workshopMap;
