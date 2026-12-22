/* What the world map's side icons open: the daily gift, the prize wheel, the toy hunt with its chest, the bookshelf,
   and the good deeds that win back hearts.
   campaign.js decides and saves every prize before it is shown; this file only stages it. */
const workshopArcade = (() => {
  const TAU = Math.PI*2, clamp = (t, a=0, b=1) => Math.max(a, Math.min(b, t)), out = t => 1-(1-clamp(t))**3, soft = t => { t = clamp(t); return t*t*(3-2*t); };
  const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1-Math.exp(-6*t)*Math.cos(t*13);
  const TOOL = {freeze:['freezeIcon','Freeze'], hammer:['hammer','Hammer'], sand:['sand','Hourglass'], heart:['heart','heart'], play:[null,'toy hunt play']};
  const label = (kind, n) => kind === 'coins' ? '+' + n + ' coins' : '+' + n + ' ' + TOOL[kind][1] + (n > 1 ? 's' : '');
  function foil(q, x, y, s, r, seed) { q.save(); workshopDraw.round(q, x, y, s, s, r); q.clip(); const v = q.createLinearGradient(x, y, x+s, y+s); v.addColorStop(0, '#ffe7a6'); v.addColorStop(.3, '#d9a144'); v.addColorStop(.52, '#f6d083'); v.addColorStop(.75, '#b87a28'); v.addColorStop(1, '#8a5616'); q.fillStyle = v; q.fillRect(x, y, s, s);
    q.strokeStyle = 'rgba(120,70,16,.35)'; q.lineWidth = Math.max(1, s*.018); for (let k = -6; k < 12; k++) { q.beginPath(); q.moveTo(x+k*s*.14, y); q.lineTo(x+k*s*.14+s, y+s); q.stroke(); q.beginPath(); q.moveTo(x+k*s*.14+s, y); q.lineTo(x+k*s*.14, y+s); q.stroke(); }
    q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(x, y, s, s*.04); if (s > 90) { q.translate(x+s/2, y+s/2); q.rotate((seed*37%9-4)*.02); q.fillStyle = 'rgba(92,52,10,.5)'; q.beginPath(); q.arc(0, 0, s*.27, 0, 7); q.fill(); workshopDraw.text(q, '?', 0, 3, s*.42, '#fff0c4'); } q.restore(); }
  // The toy hunt's card, as an icon.
  const card = (g, img, size) => workshopDraw.baked(g, 'card'+size, [-size*.6,-size*.6,size*1.2,size*1.2], q => { const k = size/122; q.scale(k, k); for (let i = 0; i < 4; i++) { const x = -56+(i%2)*58, y = -56+(i>>1)*58; q.fillStyle = '#06292c'; workshopDraw.round(q, x, y, 54, 54, 9); q.fill(); if (i !== 3) foil(q, x+2, y+2, 50, 8, i); } const c = img.toy_car, z = 78/Math.max(c.width, c.height); q.drawImage(c, 24-c.width*z/2, 28-c.height*z/2, c.width*z, c.height*z); });
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, refresh, go, write} = env, img = D.images; let name = null, t0 = 0, prize = null, spin = null, angle = 0, scratch = null, flying = [], chest = null, placing = null, hop = null, bits = [], last = 0, covers = new Map();
    const age = () => now()-t0, extra = () => H()-1536;
    const shadowed = (key, box, draw, blur = 26, dy = 12, ox = 0, oy = 0) => D.baked(g, 'arc'+key, [box[0]-40, box[1]-40, box[2]+80, box[3]+90], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = blur*2; q.shadowOffsetY = dy*2; draw(q); }, ox, oy);
    function fit(key, x, y, size, to = g) { const i = img[key], k = size/Math.max(i.width, i.height), w = i.width*k, h = i.height*k; to.drawImage(i, x-w/2, y-h/2, w, h); }
    const thing = (kind, x, y, size, to = g) => { if (kind === 'play') { to.save(); to.translate(x, y); card(to, img, size); to.restore(); } else fit(kind === 'coins' ? 'coins' : TOOL[kind][0], x, y, size, to); };

    // ----- furniture shared by the screens -----
    function backdrop(tint) {
      const h = H(); D.baked1(g, 'room'+name+Math.round(h), [0,0,1024,h], q => { q.fillStyle = q.createPattern(img.fabric, 'repeat'); q.fillRect(0, 0, 1024, h); q.fillStyle = tint; q.globalAlpha = .34; q.fillRect(0, 0, 1024, h); q.globalAlpha = 1;
        const far = Math.hypot(512, h*.55), v = q.createRadialGradient(512, h*.45, 80, 512, h*.45, far); v.addColorStop(0, 'rgba(255,206,130,.28)'); v.addColorStop(.5, 'rgba(255,190,110,.05)'); v.addColorStop(1, 'rgba(0,4,8,.66)'); q.fillStyle = v; q.fillRect(0, 0, 1024, h); });
    }
    function header(title) {
      const y = extra()*.2; g.save(); g.translate(0, y);
      shadowed('back', [70,22,96,96], q => { const v = q.createRadialGradient(100, 46, 8, 118, 70, 52); v.addColorStop(0, '#2c7a78'); v.addColorStop(1, '#0a3a3c'); q.fillStyle = '#b07a2c'; q.beginPath(); q.arc(118, 70, 48, 0, 7); q.fill(); q.shadowColor = 'transparent'; q.fillStyle = v; q.beginPath(); q.arc(118, 70, 42, 0, 7); q.fill(); q.strokeStyle = '#fbefd2'; q.lineWidth = 11; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.moveTo(127, 49); q.lineTo(106, 70); q.lineTo(127, 91); q.stroke(); });
      shadowed('sign', [262,20,440,100], q => { q.fillStyle = '#8d5c1c'; D.round(q, 262, 20, 440, 100, 44); q.fill(); q.shadowColor = 'transparent'; const m = q.createLinearGradient(0, 20, 0, 120); m.addColorStop(0, '#f0c777'); m.addColorStop(.5, '#b07a2c'); m.addColorStop(1, '#7a4c14'); q.fillStyle = m; D.round(q, 264, 21, 436, 95, 42); q.fill(); const v = q.createLinearGradient(0, 28, 0, 110); v.addColorStop(0, '#0d4b4d'); v.addColorStop(1, '#06292c'); q.fillStyle = v; D.round(q, 272, 29, 420, 79, 34); q.fill(); });
      D.text(g, title, 482, 71, 46); shadowed('purse', [744,28,166,72], q => q.drawImage(img.map_coin, 744, 28), 12, 6); D.text(g, String(save().state().coins), 848, 63, 30); g.restore();
    }
    // The map's orange plate, any size.
    function plate(text, x, y, w, on = true, press = 0) { if (!text) return; const h = w*230/762; g.save(); g.translate(x, y); const k = 1+press; g.scale(k, k); if (!on) g.globalAlpha = .5; shadowed('plate'+w, [-w/2,-h/2,w,h], q => q.drawImage(img.map_play, -w/2, -h/2, w, h), 14, 8); g.font = `800 ${h*.34}px ${D.FONT}`; D.text(g, text, 0, -h*.02, h*.34*Math.min(1, w*.74/g.measureText(text).width)); g.restore(); }
    // A quieter one for second choices.
    function teal(text, x, y, w) { shadowed('teal'+w, [-w/2,-44,w,88], q => { const m = q.createLinearGradient(0, -44, 0, 44); m.addColorStop(0, '#f0c777'); m.addColorStop(.5, '#b07a2c'); m.addColorStop(1, '#7a4c14'); q.fillStyle = m; D.round(q, -w/2, -44, w, 88, 40); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, -37, 0, 37); v.addColorStop(0, '#12676a'); v.addColorStop(1, '#073237'); q.fillStyle = v; D.round(q, -w/2+7, -37, w-14, 74, 34); q.fill(); }, 14, 8, x, y); D.text(g, text, x, y, 36); }
    const pulse = () => calm() ? 0 : .018*Math.sin(now()/260);
    function rays(x, y, R, a) { g.save(); g.translate(x, y); g.rotate(calm() ? 0 : now()/2600); g.globalAlpha *= a; for (let i = 0; i < 16; i++) { g.rotate(TAU/16); const r = R*(i%2 ? 1 : .78), v = g.createLinearGradient(0, 0, r, 0); v.addColorStop(0, 'rgba(255,218,110,.62)'); v.addColorStop(1, 'rgba(255,218,110,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(0, 0); g.lineTo(r, -r*.105); g.lineTo(r, r*.105); g.fill(); } g.restore(); }
    const dim = a => { g.fillStyle = `rgba(1,9,12,${a})`; g.fillRect(-600, 0, 2224, H()); };
    function sprinkle(x, y, n, power, colors = ['#ffd65c','#fff3c4','#ff9d2e']) { if (!calm()) for (let i = 0; i < n; i++) { const a = Math.random()*TAU, v = power*(.35+Math.random()*.8); bits.push({x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v-power*.35, r:4+Math.random()*7, a:Math.random()*6, w:(Math.random()-.5)*10, life:.6+Math.random()*.7, t:0, c:colors[i%colors.length]}); } }
    function dust(dt) { bits = bits.filter(b => (b.t += dt) < b.life); for (const b of bits) { b.vy += 1500*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.a += b.w*dt; const k = 1-b.t/b.life; g.save(); g.globalAlpha = Math.min(1, k*2); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.r, -b.r*.6, 2*b.r, 1.2*b.r); g.restore(); } }

    // ----- a prize held up for all to see -----
    function award(kind, n, title, then) { prize = {kind, n, title, then, t0:now()}; sfx(kind === 'coins' ? 'coins' : kind === 'heart' ? 'mend' : 'found'); refresh(); }
    function drawPrize() {
      const p = prize, t = now()-p.t0, k = calm() ? 1 : spring(t/620), cy = H()*.42; dim((name === 'love' ? .86 : .72)*soft(t/220)); rays(512, cy, 520, soft(t/400)); D.text(g, p.title, 512, cy-300, 54, '#ffd65c');
      if (p.kind === 'heart') workshopHearts.mending(g, img, 512, cy, 290, calm() ? 9e3 : t); else { g.save(); g.translate(512, cy); g.scale(k, k); g.rotate((1-k)*.5); thing(p.kind, 0, 0, 300); g.restore(); } D.text(g, label(p.kind, p.n), 512, cy+236, 62); plate('Collect', 512, cy+392, 430, true, pulse());
    }

    // ----- icons on the map -----
    const ICONS = () => { const s = save().state(), y = extra()*.2+(extra() > 200 ? 400 : 372), list = [{id:'wheel', label:'Prize wheel', word:'Spin', x:94, y, n:s.wheel.spins + (save().wheelFresh() ? 1 : 0)}, {id:'hunt', label:'Toy hunt', word:'Toy hunt', x:930, y, n:s.hunt.plays + (s.hunt.left ? 1 : 0), ready:save().chestReady()}, {id:'shelf', label:'Bookshelf', word:'Shelf', x:930, y:y+206}, {id:'love', label:'For him: win back hearts', word:'For him', x:94, y:y+206, ready:s.hearts < 1}];
      if (save().giftReady()) list.push({id:'gift', label:'Daily gift', word:'Gift', x:94, y:y+412}); return list; };
    function drawIcons() {
      const t = now(); for (const [i, c] of ICONS().entries()) {
        const live = c.id === 'gift' || c.ready || c.n > 0, beat = calm() || !live ? 0 : Math.max(0, Math.sin(((t+i*900)%3600)/3600*TAU*3))*((t+i*900)%3600 < 1200 ? 1 : 0); g.save(); g.translate(c.x, c.y);
        shadowed('tray', [-82,-82,164,164], q => q.drawImage(img.tile, -82, -82, 164, 164), 12, 7);
        g.save(); g.translate(0, -4-beat*7); g.rotate(beat*.07*Math.sin(t/45)); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetY = 5;
        if (c.id === 'gift') fit('gift', 0, 0, 122); else if (c.id === 'wheel') { g.save(); g.rotate(calm() ? 0 : t/2600); fit('wheel', 0, 0, 122); g.restore(); fit('pointer', 0, -58, 40); } else if (c.id === 'shelf') fit('bookcase', 0, 2, 132); else if (c.id === 'love') fit('heart', 0, 2, 112);
        else card(g, img, 122);
        g.restore(); D.baked(g, 'word'+c.word, [-84,62,168,48], q => { q.font = `800 27px ${D.FONT}`; const w = q.measureText(c.word).width+30; q.fillStyle = 'rgba(3,24,28,.9)'; D.round(q, -w/2, 68, w, 36, 18); q.fill(); D.text(q, c.word, 0, 87, 27); });
        const bx = c.x < 512 ? 68 : -68; if (c.ready) D.badge(g, bx, -66, '!'); else if (c.n) D.badge(g, bx, -66, Math.min(99, c.n)); g.restore(); }
    }
    const placeIcons = () => { for (const c of ICONS()) button(c.label + (c.n ? ', ' + c.n : ''), c.x-84, c.y-86, 168, 194, () => { sfx('tap'); go(c.id); }); };

    // ----- daily gift: the map stays behind it -----
    function drawGift() {
      const t = age(), cy = H()*.47, land = spring(t/520), wait = clamp((t-560)/640), shake = wait < 1 ? Math.sin(t/28)*.05*wait : 0, open = clamp((t-1200)/520); dim(.72*soft(t/240)); if (!prize && t > 1240 && gift.got) { sprinkle(512, cy-90, 46, 900, ['#ffa13d','#27a5a0','#fbefd2','#ffd65c']); award(...gift.got, "Today's gift", () => go('map')); }
      if (!gift.popped && t > 1200) { gift.popped = true; sfx('gift'); } g.save(); g.translate(512, cy-(1-land)*560); g.rotate(shake); g.scale(1.25, 1.25);
      if (open <= 0) fit('gift', 0, 0, 380); else { const a = 1-soft((t-1500)/300); g.globalAlpha = a; g.drawImage(img.gift_box, -146, -46, 292, 292*img.gift_box.height/img.gift_box.width); g.save(); g.translate(open*190, -90-420*open+260*open*open); g.rotate(open*1.5); fit('gift_lid', 0, 0, 340); g.restore(); } g.restore();
    }
    let gift = {};

    // ----- prize wheel -----
    const WY = () => extra()*.52+606, SLICE = TAU/8;
    function startSpin() { if (spin || prize) return; const i = save().spin(); if (i === null) { sfx('bump'); return; } const from = angle, aim = i*SLICE + (Math.random()-.5)*SLICE*.62, turns = 5+Math.floor(Math.random()*2); let to = aim; while (to < from+turns*TAU) to += TAU;
      spin = {i, from, to, t0:now(), dur:calm() ? 1 : 4700, peg:Math.floor(from/SLICE+.5)}; sfx('whirl'); refresh(); }
    function drawWheel() {
      backdrop('#3a1d4a'); header('Prize Wheel'); const cy = WY(), w = save().wheel(); let kick = 0;
      if (spin) { const k = clamp((now()-spin.t0)/spin.dur), e = 1-(1-k)**3.4; angle = spin.from+(spin.to-spin.from)*e; const peg = Math.floor(angle/SLICE+.5), phase = (angle/SLICE+.5)%1, speed = (1-k)**2.4; if (peg !== spin.peg) { spin.peg = peg; sfx('peg'); } kick = -.5*Math.max(0, 1-phase*3.2)*Math.min(1, speed*4+.25); if (k >= 1) { const [kind, n] = C.SLICES[spin.i]; spin = null; angle %= TAU; sfx('prize'); sprinkle(512, cy-330, 40, 900); award(kind, n, 'You won!', () => { prize = null; refresh(); }); } }
      D.baked1(g, 'wheelshade'+Math.round(cy), [0,cy-512,1024,1024], q => { const v = q.createRadialGradient(512, cy+26, 330, 512, cy+26, 470); v.addColorStop(0, 'rgba(0,0,0,.75)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(0, cy-512, 1024, 1024); });
      g.save(); g.translate(512, cy); g.rotate(angle); fit('wheel', 0, 0, 824); C.SLICES.forEach(([kind, n], i) => { g.save(); g.rotate(-i*SLICE); g.translate(0, -238); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 5; thing(kind, 0, 0, kind === 'coins' ? 112 : 122); g.shadowColor = 'transparent'; if (kind === 'coins') D.text(g, String(n), 0, 78, 48); g.restore(); }); g.restore();
      // gloss that stays put while the wheel turns, and lamps that chase
      D.baked(g, 'gloss', [-360,-360,720,720], q => { q.beginPath(); q.arc(0, 0, 350, 0, 7); q.clip(); const v = q.createLinearGradient(-200, -350, 120, 200); v.addColorStop(0, 'rgba(255,255,255,.22)'); v.addColorStop(.42, 'rgba(255,255,255,.05)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); q.fillStyle = v; q.fillRect(-360, -360, 720, 720); }, 512, cy);
      g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const on = calm() ? .5 : spin ? (Math.floor(now()/90)+i)%4 === 0 ? 1 : .15 : .35+.35*Math.sin(now()/500+i*Math.PI); const a = (i+.5)*TAU/16+angle, x = 512+Math.cos(a)*379, y = cy+Math.sin(a)*379; g.globalAlpha = on; D.baked(g, 'lampglow', [-34,-34,68,68], q => { const v = q.createRadialGradient(0, 0, 3, 0, 0, 33); v.addColorStop(0, 'rgba(255,232,160,.95)'); v.addColorStop(1, 'rgba(255,190,90,0)'); q.fillStyle = v; q.fillRect(-34, -34, 68, 68); }, x, y); } g.restore();
      g.save(); g.translate(512, cy-424); g.rotate(kick); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 9; fit('pointer', 0, 46, 150); g.restore();
      const by = cy+526, can = w.spins > 0; plate(spin ? 'Good luck!' : can ? 'Spin' : 'No spins left', 512, by, 500, can || Boolean(spin), can && !spin ? pulse() : 0); if (can && !spin) D.badge(g, 738, by-58, w.spins);
      const gy = by+108; D.text(g, 'One free spin a day. Earn more today:', 512, gy, 30, '#ffd65c');
      C.GOALS.forEach((goal, i) => { const y = gy+58+i*66, done = w[goal.id] >= goal.need; g.fillStyle = 'rgba(2,20,24,.72)'; D.round(g, 112, y-28, 800, 56, 28); g.fill(); g.fillStyle = done ? 'rgba(47,164,90,.85)' : 'rgba(224,138,30,.8)'; const k = w[goal.id]/goal.need; if (k > 0) { g.save(); D.round(g, 112, y-28, 800, 56, 28); g.clip(); g.fillRect(112, y-28, 800*k, 56); g.restore(); } D.text(g, goal.text, 146, y+1, 30, '#fbefd2', 800, 'left'); D.text(g, done ? 'Done, +1 spin' : w[goal.id] + ' / ' + goal.need, 880, y+1, 30, '#fbefd2', 800, 'right'); });
    }

    // ----- toy hunt -----
    const S = 172, BY = () => extra()*.5+868, cellXY = i => [512-2*S+(i%4)*S, BY()-2*S+(i>>2)*S];
    const cover = i => { let c = covers.get(i); if (!c) { c = D.canvas(S*2, S*2); const q = c.getContext('2d'); q.scale(2, 2); foil(q, 7, 7, S-14, 18, i+1); covers.set(i, c); } return c; };
    // One square being scratched: committed the moment it is touched, then rubbed away by the finger or, for a tap, by itself.
    function begin(i, x, y) { const r = save().scratch(i); if (!r) return false; scratch = {i, toy:r.toy, ready:r.ready, done:new Set(), at:[x, y], moved:0, auto:null, end:null, noise:0}; cover(i); refresh(); return true; }
    function rub(x, y) { const s = scratch, [cx, cy] = cellXY(s.i), q = cover(s.i).getContext('2d'); q.save(); q.globalCompositeOperation = 'destination-out'; q.lineCap = 'round'; q.lineWidth = 50; q.beginPath(); q.moveTo(s.at[0]-cx, s.at[1]-cy); q.lineTo(x-cx, y-cy); q.stroke(); q.restore();
      const d = Math.hypot(x-s.at[0], y-s.at[1]); s.moved += d; const n = Math.max(1, Math.ceil(d/14)); for (let k = 1; k <= n; k++) { const X = s.at[0]+(x-s.at[0])*k/n-cx, Y = s.at[1]+(y-s.at[1])*k/n-cy; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if (Math.hypot((a+.5)*S/8-X, (b+.5)*S/8-Y) < 28) s.done.add(a*8+b); }
      if (d > 3 && x > cx && x < cx+S && y > cy && y < cy+S && !calm()) for (let k = 0; k < 2; k++) bits.push({x, y, vx:(Math.random()-.5)*260, vy:-60-Math.random()*200, r:2+Math.random()*4, a:Math.random()*6, w:8, life:.5+Math.random()*.4, t:0, c:Math.random() < .5 ? '#f6d083' : '#b87a28'});
      if (d > 2 && now()-s.noise > 330) { s.noise = now(); sfx('scrape'); } s.at = [x, y]; if (s.done.size >= 40 && !s.end) uncover(); }
    function uncover() { const s = scratch; if (s.end) return; s.end = now(); s.auto = null; const [x, y] = cellXY(s.i); sfx(s.toy ? 'found' : 'nothing'); if (s.toy) sprinkle(x+S/2, y+S/2, 22, 620); }
    function drawHunt() {
      backdrop('#0d3f5c'); header('Toy Hunt'); const h = save().hunt(), board = {s:S, w:4*S, h:4*S, x:512-2*S, y:BY()-2*S, columns:4, rows:4}, s = scratch, t = now(); D.frame(g, board, false);
      if (s?.auto) { const k = clamp((t-s.auto)/560), [cx, cy] = cellXY(s.i), zig = k*7, row = Math.floor(zig), f = zig-row; rub(cx+18+(S-36)*(row%2 ? 1-f : f), cy+16+(S-32)*k); if (k >= 1 && !s.end) uncover(); }
      for (let i = 0; i < 16; i++) { const [x, y] = cellXY(i), open = h.open >> i & 1, live = s?.i === i;
        D.baked(g, 'well', [0,0,S,S], q => { q.fillStyle = '#03191c'; D.round(q, 6, 6, S-12, S-12, 20); q.fill(); const v = q.createLinearGradient(0, 0, 0, S); v.addColorStop(0, '#0a3436'); v.addColorStop(1, '#125054'); q.fillStyle = v; D.round(q, 10, 13, S-20, S-21, 17); q.fill(); }, x, y);
        if (open) { const toy = h.cells[i], pop = live && s.end ? spring((t-s.end)/480) : 1; if (toy) { g.save(); g.translate(x+S/2, y+S/2+2); g.scale(live && !s.end ? 1 : .85+.15*pop, live && !s.end ? 1 : .85+.15*pop); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 6; fit('toy_'+toy, 0, 0, 136); g.restore(); }
          else D.baked(g, 'bare', [0,0,S,S], q => { q.strokeStyle = 'rgba(143,217,182,.22)'; q.lineWidth = 7; q.lineCap = 'round'; q.beginPath(); for (let k = 0; k < 40; k++) { const a = k*.33, r = 3+k*.95; q.lineTo(S/2+Math.cos(a)*r, S/2+Math.sin(a)*r); } q.stroke(); }, x, y); }
        if (!open || live) { g.save(); if (live && s.end) { const k = clamp((t-s.end)/300); g.globalAlpha = 1-k; } if (!open && h.scratches && !h.ready && !calm()) { const w = Math.max(0, Math.sin(t/420-(i%4+(i>>2))*.7)-.86)*22; g.translate(0, -w); } g.drawImage(open ? cover(i) : D.memo('foil'+i%5, () => { const c = D.canvas(S*2, S*2), q = c.getContext('2d'); q.scale(2, 2); foil(q, 7, 7, S-14, 18, i%5+1); return c; }), x, y, S, S); g.restore(); } }
      if (s?.end && t-s.end > 420) { const [x, y] = cellXY(s.i); if (s.toy) flying.push({toy:s.toy, from:[x+S/2, y+S/2], n:h.found[s.toy]-1, t0:t}); covers.delete(s.i); scratch = null; refresh(); }
      tray(h, t); flying = flying.filter(f => { const k = clamp((t-f.t0)/640), [x1, y1] = slot(f.toy, f.n), e = soft(k), x = f.from[0]+(x1-f.from[0])*e, y = f.from[1]+(y1-f.from[1])*e-170*Math.sin(Math.PI*k); g.save(); g.translate(x, y); g.rotate(Math.sin(k*Math.PI)*.5); fit('toy_'+f.toy, 0, 0, 136-52*e); g.restore(); if (k >= 1) { sfx('shelve'); sprinkle(x1, y1, 12, 380); } return k < 1; });
      const y = BY()+2*S+150, full = h.ready && !scratch && !flying.length;
      if (full) plate('Open the chest!', 512, y, 560, true, pulse()); else { const n = h.scratches, next = Math.floor(save().state().completedThrough/C.PLAY_EVERY+1)*C.PLAY_EVERY; D.text(g, n ? n + (n === 1 ? ' scratch left' : ' scratches left') : 'No scratches left', 512, y-24, 54, n ? '#fbefd2' : '#ffb25c'); D.text(g, n ? 'Scratch a square with your finger' : next <= C.LAST ? 'Finish level ' + next + ' to earn a play' : 'Look for plays on the prize wheel', 512, y+34, 34, '#ffd65c'); D.text(g, 'Every ' + C.PLAY_EVERY + 'th level earns a play, good for ' + C.SCRATCHES + ' scratches.', 512, y+84, 28, '#a9c9c4'); }
    }
    // The tray counts toward the chest: three cars, three more, and two buttons.
    const TY = () => extra()*.36+268, slot = (toy, n) => toy === 'car' ? [108+n*80+(n > 2 ? 30 : 0), TY()] : [640+n*80, TY()];
    function tray(h, t) {
      const y = TY(), late = toy => flying.filter(f => f.toy === toy).length + (scratch?.toy === toy ? 1 : 0), have = {car:h.found.car-late('car'), button:h.found.button-late('button')};
      shadowed('tray2', [44,y-84,936,168], q => { q.fillStyle = '#8d5c1c'; D.round(q, 44, y-84, 936, 168, 40); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, y-80, 0, y+80); v.addColorStop(0, '#0d4b4d'); v.addColorStop(1, '#06292c'); q.fillStyle = v; D.round(q, 49, y-79, 926, 156, 36); q.fill(); for (const [x, w] of [[64,250],[334,250],[596,170]]) { q.fillStyle = '#03191c'; D.round(q, x, y-58, w, 116, 26); q.fill(); q.strokeStyle = 'rgba(255,255,255,.08)'; q.lineWidth = 2; q.stroke(); } });
      for (const toy of ['car', 'button']) for (let n = 0; n < (toy === 'car' ? C.CARS : C.BUTTONS); n++) { const [x, yy] = slot(toy, n); if (n < have[toy]) fit('toy_'+toy, x, yy, 84); else D.baked(g, 'ghost'+toy, [-46,-46,92,92], q => { fit('toy_'+toy, 0, 0, 78, q); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(160,205,200,.26)'; q.fillRect(-46, -46, 92, 92); }, x, yy); }
      for (const [x, ok] of [[302, have.car >= 3], [572, have.car >= 6], [754, have.button >= 2]]) if (ok) { g.save(); g.translate(x, y-54); g.fillStyle = '#2fa45a'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-9, 1); g.lineTo(-2, 8); g.lineTo(10, -7); g.stroke(); g.restore(); }
      const ready = h.ready && !flying.length && !scratch; g.save(); g.translate(874, y-6); if (ready && !calm()) { rays(0, 0, 170, .8); g.rotate(Math.sin(t/60)*.05*Math.max(0, Math.sin(t/300))); } lid(0, 0, 16, 172); g.restore();
    }
    function lid(k, x, y, w) { const i = Math.round(clamp(k)*8), c = img.chest, cw = c.width/3, ch = c.height/3, h = w*ch/cw; g.drawImage(c, (i%3)*cw, Math.floor(i/3)*ch, cw, ch, x-w/2, y-h*.70, w, h); }

    // ----- the chest -----
    function openChest() { const got = save().openChest(); if (!got) return; chest = {got, t0:now(), said:0}; covers.clear(); sfx('chest'); refresh(); }
    function drawChest() {
      const c = chest, t = calm() ? 9e3 : now()-c.t0, cy = H()*.60, shake = t < 700 ? Math.sin(t/26)*.035*soft(t/500) : 0, open = soft((t-700)/620), rise = out((t-1250)/800); dim(.8*soft(t/250)); if (open > 0) rays(512, cy-120-200*rise, 640, open); if (open >= 1 && !c.said) { c.said = 1; sprinkle(512, cy-60, 60, 1200, ['#ffd65c','#fff3c4','#ff9d2e','#8fd9b6']); }
      g.save(); g.translate(512, cy); g.rotate(shake); const sq = t > 700 && t < 1100 ? Math.sin((t-700)/400*Math.PI)*.05 : 0; g.scale(1+sq, 1-sq); lid(open, 0, 0, 640); g.restore();
      if (rise > 0) { const y = cy-90-330*rise, bob = calm() ? 0 : Math.sin(t/500)*8, size = 90+330*spring((t-1250)/900); g.save(); g.translate(512, y+bob); g.rotate(calm() ? 0 : Math.sin(t/800)*.05); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24; g.shadowOffsetY = 16; if (c.got.item) fit('clay_'+c.got.item, 0, 0, size); else thing('coins', 0, 0, size); g.restore(); }
      if (t > 1900) { D.text(g, c.got.item ? c.got.name + '!' : label('coins', c.got.coins), 512, cy-742, 78, '#ffd65c'); D.text(g, c.got.item ? 'A new clay toy for your bookshelf' : 'Your bookshelf is full, so here are coins', 512, cy-672, 34); plate(c.got.item ? 'Put it on the shelf' : 'Collect', 512, cy+250, 560, true, pulse()); if (!c.ready) { c.ready = true; refresh(); } }
    }
    function closeChest() { const got = chest.got; chest = null; if (got.item) { placing = {...got, t0:now()+350}; go('shelf'); } else refresh(); }

    // ----- bookshelf -----
    const CASE = () => { const i = img.bookcase, w = 940; return {x:42, y:extra()*.6+128, w, h:w*i.height/i.width}; };
    const FLOOR = [.432,.683,.933], LIP = [.4587,.7091,.9591];   // where each shelf's top and its plate sit, as shares of the case's height
    const spot = (row, k) => { const c = CASE(); return [c.x+c.w*(.175+.2165*k), c.y+c.h*FLOOR[row]]; };
    function drawShelf() {
      backdrop('#5a3a1c'); header('Bookshelf'); const c = CASE(), have = save().state().shelf, t = now(); shadowed('case'+Math.round(c.y), [c.x,c.y,c.w,c.h], q => q.drawImage(img.bookcase, c.x, c.y, c.w, c.h), 34, 16);
      C.SHELVES.forEach((q, row) => { let n = 0; q.items.forEach(([id], k) => { const [x, y] = spot(row, k), i = img['clay_'+id], size = 196/Math.max(i.width, i.height*.92), w = i.width*size, h = i.height*size, late = placing?.item === id; if (have[id] && !(late && t < placing.t0+520)) n++;
          D.baked(g, 'itemshade', [-100,-26,200,52], z => { const v = z.createRadialGradient(0, 0, 4, 0, 0, 96); v.addColorStop(0, 'rgba(0,0,0,.6)'); v.addColorStop(1, 'rgba(0,0,0,0)'); z.scale(1, .25); z.fillStyle = v; z.fillRect(-100, -104, 200, 208); }, x, y-6);
          if (have[id]) { let dy = 0, sx = 1, sy = 1; if (late) { const u = (t-placing.t0)/520; if (u < 0) return; if (u < 1) dy = -(1-u*u)*900; else { const v = (t-placing.t0-520)/500, b = Math.exp(-v*5)*Math.cos(v*16)*.16; sx = 1+b; sy = 1-b; if (!placing.landed) { placing.landed = true; sfx('shelve'); sprinkle(x, y-60, 26, 560); } } }
            else if (hop?.id === id) { const v = (t-hop.t0)/620; if (v < 1) { dy = -Math.sin(v*Math.PI)*46; sx = 1-.06*Math.sin(v*TAU); sy = 1+.06*Math.sin(v*TAU); } else hop = null; }
            g.save(); g.translate(x, y+dy); g.scale(sx, sy); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12; g.shadowOffsetX = 5; g.shadowOffsetY = 5; g.drawImage(i, -w/2, -h, w, h); g.restore(); }
          else D.baked(g, 'shape'+id, [-104,-216,208,226], z => { z.save(); z.drawImage(i, -w/2, -h, w, h); z.globalCompositeOperation = 'source-in'; z.fillStyle = 'rgba(20,8,2,.62)'; z.fillRect(-104, -216, 208, 226); z.restore(); D.text(z, '?', 0, -h*.46, 64, 'rgba(255,226,170,.55)'); }, x, y); });
        const y = c.y+c.h*LIP[row], full = n === 4; g.font = `800 31px ${D.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,240,200,.7)'; g.fillText(q.name + '  ' + n + '/4', 512, y+1.5); g.fillStyle = '#4a2707'; g.fillText(q.name + '  ' + n + '/4', 512, y);
        const px = c.x+c.w-92; if (full) { g.fillStyle = '#2fa45a'; g.beginPath(); g.arc(px, y, 25, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(px-10, y+1); g.lineTo(px-2, y+9); g.lineTo(px+11, y-8); g.stroke(); } else { thing(q.reward, px-22, y-2, 54); D.text(g, '×'+C.SHELF_PRIZE, px+26, y+1, 30); } });
      D.text(g, 'Fill a shelf to win its tools', 512, c.y+c.h+38, 32, '#ffd65c'); if (placing && t > placing.t0+1500) { const p = placing; placing = null; if (p.reward) { sfx('cheer'); award(p.reward[0], p.reward[1], C.SHELVES[p.shelf].name + ' complete!', () => { prize = null; refresh(); }); } refresh(); }
    }

    // ----- good deeds for him: hearts, coins and tools on her word -----
    const CARD = 286, HY = () => extra()*.3+214, CY = i => extra()*.47+410+i*(CARD+26+extra()*.09); let dealt = [], tilt = ['#ff9f96','#ffcf70','#8fd9b6'];
    const wrap = (text, size, wide) => { g.font = `800 ${size}px ${D.FONT}`; const lines = ['']; for (const word of text.split(' ')) { const longer = (lines.at(-1) + ' ' + word).trim(); if (g.measureText(longer).width > wide && lines.at(-1)) lines.push(word); else lines[lines.length-1] = longer; } return lines; };
    // What a card offers right now: its buttons as [label, x, width, action].
    function choices(deed) { if (!deed || (deed.pays === 'heart' && save().state().hearts >= C.HEARTS)) return []; const done = ['I did it', deed.say ? 756 : 632, deed.say ? 330 : 420, () => didIt(deed)]; return deed.say ? [['Write it', 432, 290, () => compose(deed)], done] : [done]; }
    const compose = (deed, words) => write(deed, () => didIt(deed), words);
    function didIt(deed) { const got = save().deed(deed.id); if (!got) return sfx('bump'); sprinkle(512, H()*.42, 40, 800, ['#ff8a84','#ffd65c','#fff3c4']); award(...got, 'That was sweet!', () => { prize = null; refresh(); }); }
    const untilMidnight = () => { const d = new Date(), end = new Date(d.getFullYear(), d.getMonth(), d.getDate()+1), m = Math.max(1, Math.ceil((end-d)/6e4)), h = Math.floor(m/60); return (h ? h + ' h ' : '') + m%60 + ' min'; };
    function drawLove() {
      backdrop('#c2185b'); header('For Him'); const n = save().state().hearts, deeds = save().deeds(), t = now(), hy = HY(), full = n >= C.HEARTS;
      const beat = calm() ? 0 : .05*Math.max(0, Math.sin(t/240))*(t%2400 < 760 ? 1 : 0); for (let i = 0; i < C.HEARTS; i++) workshopHearts.heart(g, img, 512+(i-(C.HEARTS-1)/2)*132, hy, 122*(i < n ? 1+beat : 1), i >= n);
      D.text(g, full ? 'All your hearts are full' : 'All five hearts come back in ' + untilMidnight(), 512, hy+92, 34, '#ffd65c'); D.text(g, 'Do something sweet for him, then tap “I did it”.', 512, hy+140, 31);
      deeds.forEach((deed, i) => { const id = deed?.id ?? '', was = dealt[i]; if (!was || was.id !== id) dealt[i] = {id, t0:t+(was ? 0 : i*110)}; const k = calm() ? 1 : spring(clamp((t-dealt[i].t0)/650)), y = CY(i);
        g.save(); g.translate(512+(1-k)*1100, y+CARD/2); g.rotate((1-k)*.12); g.translate(-512, -CARD/2);
        shadowed('letter'+i, [62,0,900,CARD], q => { q.fillStyle = '#8c5a34'; D.round(q, 62, 0, 900, CARD, 30); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, 0, 0, CARD); v.addColorStop(0, '#fff6e2'); v.addColorStop(1, '#efd9b0'); q.fillStyle = v; D.round(q, 65, 2, 894, CARD-8, 28); q.fill();
          q.save(); q.clip(); q.fillStyle = tilt[i]; q.globalAlpha = .5; q.fillRect(65, 0, 190, CARD); q.globalAlpha = 1; q.strokeStyle = 'rgba(140,90,40,.35)'; q.lineWidth = 3; q.setLineDash([12, 10]); q.beginPath(); q.moveTo(255, 0); q.lineTo(255, CARD); q.stroke(); q.restore(); });
        if (deed) { const wait = !choices(deed).length; g.save(); if (wait) g.globalAlpha = .5; g.shadowColor = 'rgba(80,30,0,.4)'; g.shadowBlur = 10; g.shadowOffsetY = 6; thing(deed.pays, 160, CARD/2-26, 132); g.restore(); 
          const lines = wrap(deed.text, 42, 640), top = lines.length > 1 ? 52 : 74; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4a2208'; g.font = `800 44px ${D.FONT}`; g.fillText('+' + deed.amount, 160, CARD-50); g.font = `800 42px ${D.FONT}`; lines.forEach((line, k) => g.fillText(line, 606, top+k*50));
          if (wait) { g.font = `800 32px ${D.FONT}`; g.fillStyle = '#a33a2c'; g.fillText('Your hearts are already full', 606, 206); } g.restore(); for (const [word, x, w] of choices(deed)) if (word === 'I did it') plate(word, x, CARD-78, w); else teal(word, x, CARD-78, w); }
        else { g.fillStyle = '#2fa45a'; g.beginPath(); g.arc(160, CARD/2, 50, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(138, CARD/2+2); g.lineTo(154, CARD/2+18); g.lineTo(182, CARD/2-16); g.stroke(); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4a2208'; g.font = `800 40px ${D.FONT}`; g.fillText('All done for today', 606, CARD/2-24); g.font = `800 32px ${D.FONT}`; g.fillText('New ideas tomorrow', 606, CARD/2+28); g.restore(); }
        g.restore(); });
      const key = n + deeds.map(d => d?.id).join(); if (key !== drawnLove) { drawnLove = key; if (!prize) refresh(); }
    }
    let drawnLove = '';

    // ----- switching, buttons and fingers -----
    function enter(to) { name = to; t0 = now(); prize = chest = spin = scratch = null; flying = []; bits = []; hop = null; dealt = []; if (to !== 'shelf') placing = null; if (to === 'gift') { gift = {got:save().claimGift()}; if (!gift.got) return go('map'); } if (to === 'wheel') save().wheel(); if (to === 'hunt') { covers.clear(); save().hunt(); } }
    function place() {
      const y = extra()*.2; if (prize) { const cy = H()*.42; button('Collect', 297, cy+327, 430, 130, () => { sfx('tap'); prize.then(); }); return; }
      if (chest) { if (chest.ready) { const cy = H()*.60; button(chest.got.item ? 'Put it on the shelf' : 'Collect', 232, cy+166, 560, 168, () => { sfx('tap'); closeChest(); }); } return; }
      if (name === 'gift') return;
      button('Back to world map', 64, 16+y, 108, 108, () => { sfx('tap'); go('map'); });
      if (name === 'wheel') { const w = save().wheel(); if (!spin) button(w.spins ? 'Spin the wheel, ' + w.spins + ' left' : 'No spins left', 262, WY()+450, 500, 152, startSpin); }
      if (name === 'love') save().deeds().forEach((deed, i) => { for (const [word, x, w, act] of choices(deed)) button(word + ': ' + deed.text, x-w/2, CY(i)+CARD-144, w, 138, () => { sfx('tap'); act(); }); });
      if (name === 'hunt') { const h = save().hunt(); if (h.ready && !scratch && !flying.length) button('Open the chest', 232, BY()+2*S+66, 560, 168, openChest); else for (let i = 0; i < 16; i++) { const [x, yy] = cellXY(i), open = h.open >> i & 1; button('Square ' + (i+1) + (open ? h.cells[i] ? ': ' + h.cells[i] : ': empty' : ''), x+4, yy+4, S-8, S-8, () => tap(i)); } }
      if (name === 'shelf') C.SHELVES.forEach((q, row) => q.items.forEach(([id, word], k) => { const [x, yy] = spot(row, k), have = save().state().shelf[id]; button(have ? word : 'Not found yet', x-96, yy-206, 192, 210, () => { if (!have) return sfx('bump'); hop = {id, t0:now()}; sfx('hop'); }); }));
    }
    // A click with no scratching before it: a keyboard, a screen reader, or a plain tap.
    function tap(i) { if (scratch || flying.length) return; const [x, y] = cellXY(i); if (begin(i, x+18, y+16)) auto(); else if (!(save().hunt().open >> i & 1)) sfx('bump'); }
    const auto = () => { const s = scratch, [x, y] = cellXY(s.i); s.at = [x+18, y+16]; if (calm()) uncover(); else s.auto = now(); };
    function down(x, y) { if (name !== 'hunt' || prize || chest || scratch) return; const [x0, y0] = cellXY(0), a = Math.floor((x-x0)/S), b = Math.floor((y-y0)/S); if (a < 0 || b < 0 || a > 3 || b > 3) return; if (begin(b*4+a, x, y)) scratch.held = true; }
    const move = (x, y) => { if (scratch?.held && !scratch.end) rub(x, y); };
    const up = () => { const s = scratch; if (!s?.held) return; s.held = false; if (s.end) return; if (s.moved < 30) auto(); else uncover(); };
    function draw() {
      const t = now(), dt = Math.min(.05, (t-last)/1000); last = t;
      if (name === 'gift') drawGift(); else if (name === 'wheel') drawWheel(); else if (name === 'hunt') drawHunt(); else if (name === 'shelf') drawShelf(); else if (name === 'love') drawLove();
      if (chest) drawChest(); dust(dt); if (prize) drawPrize();
      if (name === 'hunt' && save().chestReady() !== wasReady) { wasReady = save().chestReady(); refresh(); } if (name === 'hunt' && flying.length !== wasFlying) { wasFlying = flying.length; refresh(); }
    }
    let wasReady = false, wasFlying = 0;
    return {enter, place, draw, write:compose, drawIcons, placeIcons, down, move, up, get state() { return {name, prize:prize && {kind:prize.kind, n:prize.n}, spinning:Boolean(spin), scratching:scratch?.i ?? null, flying:flying.length, chest:chest && {...chest.got, ready:Boolean(chest.ready)}, placing:Boolean(placing)}; }, cell:cellXY, S};
  }
  return {create, label, card};
})();
