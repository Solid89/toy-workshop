p='g/app/map.js'; s=open(p).read()
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
# --- the ground plan: room for a station above level 10
r("height = n => (n-1)*GAP + (worldOf(n)-1)*CROSSING;","height = n => (n-1)*GAP + (worldOf(n)-1)*CROSSING + (n > 10 ? MORE : 0), MORE = 472, D10 = GAP+MORE, OLD = [480,230], NEW = [480,400];")
r("const across = n => 512 +","const across = n => n === 11 ? 540 : 512 +")
r("const seam = d => ","const seam = d => d === 1 ? height(10)+96 : ")
r("const levelAt = h => {","const levelAt = h => { if (h > height(10)+D10/2) h = Math.max(height(10)+GAP*.6, h-MORE);")
r("  function rail(n) {","""  function poly(...legs) {                                      // straight runs and quarter turns, as one even line of points
    const raw = []; for (const l of legs) { if (l.length === 2) { raw.push(l); continue; } const [cx, cy, r, a0, a1] = l; for (let i = 0; i <= 40; i++) { const a = (a0+(a1-a0)*i/40)*Math.PI/180; raw.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); } }
    const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i-1]+Math.hypot(raw[i][0]-raw[i-1][0], raw[i][1]-raw[i-1][1])); const len = cum.at(-1), pts = []; let j = 1;
    for (let i = 0; i <= 400; i++) { const d = len*i/400; while (j < raw.length-1 && cum[j] < d) j++; const k = (d-cum[j-1])/((cum[j]-cum[j-1])||1); pts.push([raw[j-1][0]+(raw[j][0]-raw[j-1][0])*k, raw[j-1][1]+(raw[j][1]-raw[j-1][1])*k]); }
    return {poly:pts, len, from:pts[0], to:pts[400], s:-1};
  }
  const X10 = 496, R = 108, LX = 222, S10 = {
    1010:poly([X10,0],[LX+R,R,R,270,180],[LX+R,D10-R,R,180,90],[540-EAR,D10]),              // straight through
    1011:poly([LX,96],[LX+R,OLD[1]-R,R,180,90],[572,OLD[1]]),                                 // the dead end
    1012:poly([572,NEW[1]],[LX+R,NEW[1]+R,R,270,180],[LX,NEW[1]+R+20]),                       // out of the station
    2001:poly([X10,0],[LX+R,R,R,270,180],[LX+R,OLD[1]-R,R,180,90],OLD),                       // the old car's last ride
    2002:poly(NEW,[LX+R,NEW[1]+R,R,270,180],[LX+R,D10-R,R,180,90],[540-STOP,D10])};           // the new car's first
  function rail(n) { if (S10[n]) return S10[n];""")
r("const at = (r, t) => t < T","const at = (r, t) => { if (!r.poly) return at0(r, t); const v = Math.max(0, Math.min(1, t))*400, i = Math.min(399, Math.floor(v)); return mid(r.poly[i], r.poly[i+1], v-i); };\n  const at0 = (r, t) => t < T")
r("const slope = (r, t) => { if","const slope = (r, t) => { if (r.poly) { const i = Math.max(1, Math.min(399, Math.round(t*400))), a = r.poly[i-1], b = r.poly[i+1]; return unit([b[0]-a[0], b[1]-a[1]]); } if")
# --- the rails: sleepers of all three first, then their metal
r("function trackArt(n, lit, w = worldOf(Math.max(1, n))) {","function trackArt(n, lit, w = worldOf(Math.max(1, n)), pass = 0) {")
r("const key = n === 0 ? 'start' :","const key = n === 0 ? 'start' : n > 1000 || n === 11 ? 'st'+n+pass :")
r("Array.from({length:61}, (_, i) => at(c, i/60)[0])","Array.from({length:161}, (_, i) => at(c, i/160)[0])")
r("for (let i = 0; i <= 60; i++) q.lineTo(...pt(i/60, off)); };","for (let i = 0; i <= 160; i++) q.lineTo(...pt(i/160, off)); };")
r("for (const t of walk(c, 33).ts)","for (const t of pass === 2 ? [] : walk(c, 33).ts)",2)
r("for (const off of [-17, 17]) {","for (const off of pass === 1 ? [] : [-17, 17]) {")
r("    function track(n, part = 1) {","""    const y10 = () => screenY(height(10)), LAID = [1011,1012,1010];
    function station10(over) {                                   // the platform and its house under the rails; the buffers over them
      const y = y10(); if (y < -300 || y > env.H()+1000) return;
      if (!over) { const im = img.station, w = 9.6*64, h = 9.4*64; g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16; g.shadowOffsetY = 8; g.drawImage(im, 568-w/2, y-315-.3*55.4-h/2, w, h); g.restore();
        env.F.fitText('Spool Street', 568+2.35*64, y-315-1.35*32-2.30*55.4, 30, 150, '#ffe3a0');
        for (const pass of [1, 2]) for (const n of LAID) { const a = trackArt(n, true, 1, pass); g.drawImage(a.can, a.x0, y-a.top-a.M, a.w, a.h); } }
      else for (const h of [OLD[1], NEW[1]]) { const w = 2.4*64; g.drawImage(img.buffer, 578-w/2, y-h-.5*55.4-w/2, w, w); }
    }
    function track(n, part = 1) { if (n === 10) return;""")
# --- cars: from level 11 on the new one
r("const emptyCart = (x, y, gone, flip) => { cartShade(x, y); sprite3('cart',","let set = ''; const emptyCart = (x, y, gone, flip, name = set+'cart') => { cartShade(x, y); sprite3(name,")
r("[x, y1, flip] = home(n); if (y < -260","[x, y1, flip] = home(n); set = n > 10 ? 's' : ''; if (y < -260")
r("    const soft = k =>","""    // the change of cars, in one go: [name, milliseconds]
    const PLAN = [['ready',660],['into',640],['old',2500],['out',1850],['wow',1500],['cross',1500],['into2',640],['new',2300],['out2',1850]]; let show = null;
    function change(done) { act = word = null; settled = now(); show = {t0:now(), done, said:{}}; look(height(10)); }
    const stage = k => { for (const [name, ms] of PLAN) { if (k < ms) return [name, k/ms, k, ms]; k -= ms; } return null; };
    const startOf = n => { let v = 0; for (const [name, ms] of PLAN) { if (name === n) return v; v += ms; } return v; };
    function parkedNew(y, t, seen) {                                // it shines until he sits in it
      const x = NEW[0], cy = y-NEW[1]; g.save(); g.translate(x, cy-40); g.globalAlpha = .55+.15*Math.sin(t/300); g.beginPath(); g.rect(-400,-400,800,440); g.clip(); env.F.rays(0, 0, 170, .8); g.restore(); emptyCart(x, cy, 0, true, 'scart');
      for (let i = 0; i < 9; i++) { const u = (t/1300+roll(i*7.3))%1, a = roll(i*3.1)*TAU, r = 60+60*roll(i*5.7), px = x+Math.cos(a)*r*1.3, py = cy-50+Math.sin(a)*r*.8, z = 13*Math.sin(Math.PI*u); g.save(); g.translate(px, py); g.rotate(u); g.fillStyle = '#fff3c0'; g.beginPath(); for (let j = 0; j < 8; j++) { const b = j*Math.PI/4, q = j%2 ? z*.3 : z; g.lineTo(Math.cos(b)*q, Math.sin(b)*q); } g.fill(); g.restore(); }
    }
    function streamers(k) { if (k < 0 || k > 2600) return; const y = y10()-470; for (let i = 0; i < 70; i++) { const u = k/2600, a = -Math.PI*(.15+.7*roll(i+.3)), v = 260+330*roll(i*2.7), x = 700+Math.cos(a)*v*(1-(1-u)**2.2), h = y+Math.sin(a)*v*(1-(1-u)**2.2)+700*u*u; g.save(); g.globalAlpha = Math.min(1, (1-u)*3); g.translate(x, h); g.rotate(k/160+i); g.scale(1, Math.cos(k/110+i)); g.fillStyle = ['#e8453a','#f6b92c','#2f80d8','#3fb468','#fff3dc','#1d8a86'][i%6]; g.fillRect(-9, -5, 18, 10); g.restore(); } }
    function roller(prefix, path, gone, len, y0) { const p = gone/len, [x, y] = at(path, p), [dx, dy] = slope(path, p), a = Math.atan2(dy, dx)*180/Math.PI, A = a < -90 ? 180 : Math.max(0, a), Y = y0-y; cartShade(x, Y, A); g.save(); g.translate(x, Y); g.rotate(Math.sin(gone/15)*.012); g.translate(0, -Math.abs(Math.sin(gone/33))*1.6); if (A < 2 || A > 178) sprite3(prefix+'roll', ((Math.floor(gone/8)%6)+6)%6, 0, 0, A > 90); else flow(prefix+'ride', A/6, 0, 0); g.restore(); }
    function showing(t) {
      const k = t-show.t0, st = stage(k), y = y10(), x0 = across(10), y11 = screenY(height(11)), x11 = across(11); if (!st) { const d = show.done; show = null; settled = t; set = 's'; d?.(); return waiting(11); } const [name, u] = st, B = NEW[1], X = NEW[0];
      // the view: up to the station with the old car, on to level 11 with the new one
      const go = (a, d, from, to) => { const v = ease(clamp((k-a)/d)); return from+(to-from)*v; }; cam = limit(k < startOf('new')-200 ? go(startOf('old')-150, 1900, height(10), height(10)+330) : go(startOf('new')-200, 2300, height(10)+330, height(11)));
      const later = startOf('into2'), seen = k > startOf('out'); if (name !== 'into2' && k < later) parkedNew(y, t, seen);
      if (k >= startOf('wow')) emptyCart(OLD[0], y-OLD[1], 0, false, 'cart');
      if (name === 'ready') { const v = Math.min(1, u*660/620), gone = 2*STOP*soft(v); emptyCart(x0+STOP-gone, y, gone, true, 'cart'); footing('ready', 0, x0-SIDE, y+NEAR, true); sprite3('ready', Math.round(u*(FR.ready.length-1)), x0-SIDE, y+NEAR, true); }
      if (name === 'into') { const v = u*(FR.into.length-1), x = x0-STOP; cartShade(x, y); if (v < 11) footing('into', Math.round(v), x, y, true); sprite3('into', Math.round(v), x, y, true); }
      if (name === 'old') { const c = S10[2001], a = X10-(x0-STOP); roller('', c, a+(c.len-a)*soft(u), c.len, y); }
      if (name === 'out') { const v = u*(FR.out.length-1), i = Math.round(v), jolt = 7*Math.exp(-u*30)*Math.cos(u*90); if (FR.out[i][9]) emptyCart(OLD[0], y-OLD[1], 0, false, 'cart'); else cartShade(OLD[0], y-OLD[1]); if (i > 16) footing('out', i, OLD[0], y-OLD[1]); sprite3('out', i, OLD[0]+jolt, y-OLD[1]); }
      const px = OLD[0]+STOP+SIDE, py = y-OLD[1]+NEAR, qx = X+STOP-SIDE, qy = y-B+NEAR;
      if (name === 'wow') { const i = Math.round(u*(FR.joy.length-1)); footing('joy', i, px, py, true); sprite3('joy', i, px, py, true); }
      if (k > startOf('out')+1500 && k < startOf('cross')+500) { const w = k-startOf('out')-1500; env.F.bubble('Is that one MINE?!', px, py-206, w < 380 ? 1-Math.exp(-w/70)*Math.cos(w/60) : 1, {size:33, wide:360, side:-1}); }
      if (name === 'cross') { const hops = 4, v = u*hops, h = Math.min(hops-1, Math.floor(v)), f = v-h, e = clamp((f-.12)/.76), w = (h+e)/hops, x = px+(qx-px)*w, yy = py+(qy-py)*w, i = Math.round(f*(FR.cross.length-1)); footing('cross', i, x, yy, false); sprite3('cross', i, x, yy, false); }
      if (name === 'into2') { const v = u*(FR.sinto.length-1); cartShade(X, y-B); if (v < 11) footing('sinto', Math.round(v), X, y-B, true); sprite3('sinto', Math.round(v), X, y-B, true); }
      if (name === 'new') { const c = S10[2002]; roller('s', c, c.len*soft(u), c.len, y); }
      if (name === 'out2') { const v = u*53, i = Math.round(v), x = x11-STOP; if (!show.done1 && u > .5) { show.done1 = true; burst = {n:11, t0:t}; } if (i < FR.sout.length) { cartShade(x, y11); sprite3('sout', i, x, y11); } else { emptyCart(x, y11, 0, false, 'scart'); footing('out', i, x, y11); sprite3('out', i, x, y11); } }
      streamers(k-startOf('into2')-250);
    }
    const soft = k =>""")
r("      if (low <= 2) { const a = trackArt(0, true);","      if (low <= 14 && high >= 8) station10(false);\n      if (low <= 2) { const a = trackArt(0, true);")
r("      if (ride) journey(t)(); else waiting(current);","      if (low <= 14 && high >= 8) { station10(true); if (!show && through >= 10) emptyCart(OLD[0], y10()-OLD[1], 0, false, 'cart'); }\n      if (show) showing(t); else if (ride) journey(t)(); else waiting(current);")
r("if (!ride) speak(current);","if (!ride && !show) speak(current);")
r("      const first = d.first%WORLD === 1,","      if (d.first === 11) return; const first = d.first%WORLD === 1,")
r("const lit = ride && n === ride.to && !ride.landed;","const lit = show && !show.done1 && n === 11;")
r("return {draw, travel,","return {draw, change, get showing() { return show && now()-show.t0; }, travel,")
open(p,'w').write(s)
