/* Brass stars: the small ones on the map and beside the move count, and the show at the end of a level. */
const workshopStars = (() => {
  const TAU = Math.PI*2;
  function path(g, r, inner=.52) { // rounded five-point star around 0,0
    const pts = Array.from({length:10}, (_, i) => { const a = -Math.PI/2 + i*Math.PI/5, k = i%2 ? r*inner : r; return [Math.cos(a)*k, Math.sin(a)*k]; });
    g.beginPath(); pts.forEach((p, i) => { const q = pts[(i+1)%10], o = pts[(i+9)%10], c = i%2 ? .1 : .2, a = [p[0]+(o[0]-p[0])*c, p[1]+(o[1]-p[1])*c], b = [p[0]+(q[0]-p[0])*c, p[1]+(q[1]-p[1])*c]; i ? g.lineTo(...a) : g.moveTo(...a); g.quadraticCurveTo(...p, ...b); }); g.closePath();
  }
  const facet = (g, r) => { for (let i = 0; i < 10; i++) { const a = -Math.PI/2 + i*Math.PI/5, b = a + Math.PI/5, k = i%2 ? .52 : 1, l = i%2 ? 1 : .52; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a)*r*k, Math.sin(a)*r*k); g.lineTo(Math.cos(b)*r*l, Math.sin(b)*r*l); g.closePath(); g.fillStyle = `rgba(${[0,1,2,3,8].includes(i) ? '110,55,0' : '255,250,215'},${[.16,.06,.24,.3,.22,.02,.12,.3,.05,.34][i]})`; g.fill(); } };
  // Where a star goes: a pressed socket.
  function socket(g, x, y, r) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(255,255,255,.22)'; g.translate(0, r*.07); path(g, r); g.fill(); g.translate(0, -r*.07); g.fillStyle = '#04191c'; path(g, r); g.fill(); g.lineWidth = r*.06; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke(); g.restore(); }
  function star(g, x, y, r, {tilt=0, sx=1, sy=1, mood=null, dull=0, blink=0, look=0}={}) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(sx, sy);
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = r*.3; g.shadowOffsetY = r*.14; g.fillStyle = dull ? '#5f4a2a' : '#8a4f0a'; path(g, r*1.06); g.fill(); g.restore();
    const v = g.createLinearGradient(-r*.5, -r, r*.5, r); (dull ? [[0,'#e3d3a6'],[.5,'#b99a5c'],[1,'#7d6233']] : [[0,'#fff3b8'],[.45,'#ffc928'],[1,'#e78a08']]).forEach(([t, c]) => v.addColorStop(t, c));
    g.fillStyle = v; path(g, r*.97); g.fill(); g.save(); path(g, r*.97); g.clip(); facet(g, r); g.restore();
    if (mood) { // a small enamelled face
      const e = r*.2, y0 = -r*.02, ink = '#4a2503'; g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = r*.075; g.lineCap = 'round';
      for (const s of [-1, 1]) { if (mood === 'joy' && blink < .5) { g.beginPath(); g.arc(s*e, y0+r*.03, r*.095, Math.PI*1.08, -Math.PI*.08); g.stroke(); }
        else { g.beginPath(); g.ellipse(s*e+look*r*.03, y0, r*.07, r*.1*(1-blink*.9), 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s*e-r*.02, y0-r*.035, r*.024*(1-blink), 0, TAU); g.fill(); g.fillStyle = ink; }
        if (mood === 'sad') { g.beginPath(); g.moveTo(s*(e+r*.1), y0-r*.13); g.lineTo(s*(e-r*.07), y0-r*.22); g.stroke(); } }
      g.beginPath(); if (mood === 'joy') { g.moveTo(-r*.17, r*.16); g.quadraticCurveTo(0, r*.45, r*.17, r*.16); g.closePath(); g.fillStyle = '#8c1f12'; g.fill(); g.stroke(); } else if (mood === 'glad') { g.arc(0, r*.13, r*.13, .25, Math.PI-.25); g.stroke(); } else { g.arc(0, r*.36, r*.13, Math.PI+.35, -.35); g.stroke(); }
    }
    g.restore();
  }
  // Three small stars in a row, `n` of them won.
  function row(g, x, y, r, n, gap=2.25, arc=.18) { for (let i = 0; i < 3; i++) (i < n ? star : socket)(g, x+(i-1)*r*gap, y - (i === 1 ? r*arc : 0), r); }

  // A star coming off its place: it slips, hangs by one point and swings, then lets go and tumbles down the screen.
  // `t` is ms since it slipped, `hang` how long it holds on, `floor` where the screen ends. Returns false once it is gone.
  function slip(g, x, y, r, t, hang, floor) {
    if (t < 0) { star(g, x, y, r); return true; }
    const grow = 1+1.9*(1-(1-Math.min(1, t/320))**3), R = r*grow, k = clamp(t/hang), slack = clamp(t/110), ax = .74*R*slack, ay = .34*R*slack; // the arm it hangs by
    const angle = .95*(1-Math.exp(-4.2*k)*Math.cos(k*hang/92)) + .05*Math.sin(t/70)*(k > .72 ? 1 : 0), px = x-.74*r*slack, py = y-.34*r*slack;
    const mood = {mood:'sad', dull:t > hang*.5 ? 1 : 0, blink:t%1300 < 110 ? 1 : 0};
    if (t < hang) { g.save(); g.translate(px, py); g.rotate(angle); g.translate(ax, ay); star(g, 0, 0, R, mood); g.restore(); return true; }
    const u = (t-hang)/1000, c = Math.cos(angle), s = Math.sin(angle), X = px+ax*c-ay*s + 46*u, Y = py+ax*s+ay*c + 60*u + 1750*u*u; if (Y > floor+3*R) return false;
    star(g, X, Y, R*(1+.5*u), {...mood, tilt:angle+4.6*u, blink:0}); return true;
  }

  // ----- the show -----
  let show = null; const COLORS = ['#e8474d', '#0f63d8', '#22a955', '#fbb414', '#94339a'];
  const out = t => 1-(1-t)**3, clamp = t => Math.max(0, Math.min(1, t));
  const LAND = {3:[300,740,1220], 2:[320,860], 1:[900]};
  function stop() { if (show) { show.stopped = true; cancelAnimationFrame(show.raf); show.canvas.getContext('2d').clearRect(0, 0, show.canvas.width, show.canvas.height); } show = null; }
  // `anchor` keeps the space in the dialog; the canvas covers the whole screen so confetti can fall past it.
  function start(canvas, anchor, count, {calm=false, sfx=()=>{}}={}) {
    stop(); const s = show = {canvas, anchor, count, calm, sfx, t0:performance.now(), landed:0, bits:[], sparks:[], last:0, cheered:false};
    const step = () => { if (s.stopped) return; frame(s, performance.now()-s.t0); s.raf = requestAnimationFrame(step); }; step();
  }
  function confetti(s, x, y, n, power) { for (let i = 0; i < n; i++) { const a = -Math.PI/2 + (Math.random()-.5)*2.3, v = power*(.45+Math.random()*.75); s.bits.push({x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, a:Math.random()*TAU, w:(Math.random()-.5)*11, c:COLORS[i%5], k:8+Math.random()*7, two:i%3 === 0, flip:Math.random()*TAU}); } }
  function frame(s, t) {
    const {canvas, count, calm} = s, dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight, g = canvas.getContext('2d');
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) { canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const box = s.anchor.getBoundingClientRect(), own = canvas.getBoundingClientRect(), cx = box.left-own.left+box.width/2, cy = box.top-own.top+box.height*.56, dt = Math.min(.04, (t-s.last)/1000); s.last = t; if (calm) t = 1e6;
    const at = i => [cx+(i-1)*Math.min(98, box.width*.31), cy-(i === 1 ? 9 : 0), i === 1 ? 45 : 38], land = LAND[count], end = land.at(-1);
    if (!calm) while (s.landed < count && t >= land[s.landed]) { const [x, y, r] = at(s.landed), n = count === 3 ? 16 : count === 2 ? 7 : 0; for (let i = 0; i < n; i++) { const a = i/n*TAU+Math.random()*.4, v = (count === 3 ? 230 : 130)*(.6+Math.random()*.6); s.sparks.push({x:x+Math.cos(a)*r*.7, y:y+Math.sin(a)*r*.7, vx:Math.cos(a)*v, vy:Math.sin(a)*v, t:0}); }
      s.landed++; if (count > 1) s.sfx('star'+s.landed); }
    if (!calm && count === 3 && t > end+260 && !s.cheered) { s.cheered = true; s.sfx('cheer'); confetti(s, cx, cy, 70, 640); }
    if (!calm && count === 3 && t > end+900 && s.cheered === true) { s.cheered = 2; confetti(s, 0, h*.8, 34, 900); confetti(s, w, h*.8, 34, 900); }
    if (!calm && count === 2 && t > end+240 && !s.cheered) { s.cheered = true; s.sfx('nice'); }
    if (!calm && count === 1 && t > 1150 && !s.cheered) { s.cheered = true; s.sfx('sad'); }
    if (calm && !s.cheered) { s.cheered = true; s.landed = count; s.sfx(['sad', 'star2', 'cheer'][count-1]); }
    // turning rays behind three stars
    if (count === 3 && t > end) { const k = clamp((t-end)/500); g.save(); g.translate(cx, cy); g.rotate(calm ? 0 : t/2600); for (let i = 0; i < 14; i++) { const R = (170+(i%2)*46)*out(k); g.rotate(TAU/14); const v = g.createLinearGradient(0, 0, R, 0); v.addColorStop(0, 'rgba(255,214,92,.5)'); v.addColorStop(1, 'rgba(255,214,92,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R*.1); g.lineTo(R, R*.1); g.fill(); } g.restore(); }
    for (let i = 0; i < 3; i++) socket(g, ...at(i));
    for (let i = 0; i < count; i++) {
      const [x, y, r] = at(i), u = t-land[i];
      if (count === 1) { // it rolls in, settles, then slips and hangs by one point
        if (t < 150) continue; const roll = clamp((t-150)/750), slip = clamp((t-1150)/900), swing = slip <= 0 ? 0 : .5*(1-Math.exp(-slip*4)*Math.cos(slip*13)) + (calm ? 0 : Math.sin(t/900)*.035);
        const px = x-(1-out(roll))*170, hang = r*.85; g.save(); g.translate(px-hang*.75*clamp(slip*9), y-hang*.35*clamp(slip*9)); g.rotate(swing); g.translate(hang*.75*clamp(slip*9), hang*.35*clamp(slip*9));
        star(g, 0, 0, r, {tilt:-(1-out(roll))*5, mood:slip > .05 ? 'sad' : 'glad', dull:slip > .05 ? 1 : 0, blink:!calm && t%3100 < 130 ? 1 : 0});
        if (!calm && slip >= 1) { const d = (t-2050)%1900/1900; if (d < .75) { const q = d/.75; g.rotate(-swing); g.fillStyle = `rgba(140,214,255,${.95*(1-q*q)})`; g.beginPath(); const X = r*.2, Y = r*.13+q*q*r*2.1; g.moveTo(X, Y-r*.17); g.quadraticCurveTo(X+r*.13, Y+r*.05, X, Y+r*.08); g.quadraticCurveTo(X-r*.13, Y+r*.05, X, Y-r*.17); g.fill(); } }
        g.restore(); continue;
      }
      const lead = count === 3 ? 300 : 260; if (u < -lead) continue;
      if (u < 0) { const k = 1+u/lead, z = count === 3 ? 4.2-3.2*k*k : 1.9-.9*k; g.save(); g.globalAlpha = Math.min(1, k*2); star(g, x, y-(1-k)*(count === 3 ? 60 : 24), r*z, {tilt:(1-k)*(count === 3 ? -5 : -1.2), mood:'glad'}); g.restore(); continue; }
      const squash = Math.exp(-u/130)*Math.cos(u/38)*(count === 3 ? .34 : .16); let hop = 0, turn = 0;
      if (!calm && t > end+260) { const v = (t-end-260-i*110)/(count === 3 ? 520 : 1500); if (v > 0) { const f = v%1, big = count === 3 ? Math.max(.22, 1-v*.14) : .16; hop = Math.sin(f*Math.PI)*22*big; turn = count === 3 && v < 1 ? out(f)*TAU : Math.sin(v*Math.PI)*.07; } }
      star(g, x, y-hop, r, {sx:1+squash, sy:1-squash, tilt:turn, mood:count === 3 && t > end ? 'joy' : 'glad', blink:!calm && (t+i*700)%2900 < 120 ? 1 : 0});
      if (u < 420 && !calm) { const k = u/420; g.strokeStyle = `rgba(255,236,170,${(1-k)*.9})`; g.lineWidth = 7*(1-k)+1; g.beginPath(); g.arc(x, y, r*(1+k*(count === 3 ? 1.9 : 1)), 0, TAU); g.stroke(); }
    }
    s.sparks = s.sparks.filter(p => (p.t += dt) < .55); for (const p of s.sparks) { p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 260*dt; const k = 1-p.t/.55; g.fillStyle = `rgba(255,226,130,${k})`; g.save(); g.translate(p.x, p.y); g.rotate(p.t*9); const q = 6*k+1; g.beginPath(); g.moveTo(0, -q); g.lineTo(q*.3, -q*.3); g.lineTo(q, 0); g.lineTo(q*.3, q*.3); g.lineTo(0, q); g.lineTo(-q*.3, q*.3); g.lineTo(-q, 0); g.lineTo(-q*.3, -q*.3); g.fill(); g.restore(); }
    // confetti of toy bricks
    s.bits = s.bits.filter(b => b.y < h+30); for (const b of s.bits) { b.vy += 900*dt; b.vx *= 1-.9*dt; b.vy *= 1-1.1*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.a += b.w*dt; b.flip += 7*dt;
      const k = b.k, W = b.two ? k*1.9 : k; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, .55+.45*Math.abs(Math.cos(b.flip))); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-W/2, -k/2+k*.18, W, k); g.fillStyle = b.c; g.fillRect(-W/2, -k/2, W, k); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-W/2, -k/2, W, k*.16);
      for (const d of b.two ? [-.45, .45] : [0]) { g.beginPath(); g.arc(d*k, 0, k*.24, 0, TAU); g.fill(); } g.restore(); }
  }
  return {star, socket, path, row, slip, start, stop, get playing() { return show ? {count:show.count, landed:show.landed, bits:show.bits.length} : null; }};
})();
