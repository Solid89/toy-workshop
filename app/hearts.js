/* Hearts: the count on the map, and the one that breaks when a level is lost. */
const workshopHearts = (() => {
  const clamp = (t, a=0, b=1) => Math.max(a, Math.min(b, t)), out = t => 1-(1-t)**3;
  // The crack, top to bottom, as shares of the heart's size.
  const CRACK = [[.03,-.36],[-.07,-.22],[.08,-.10],[-.05,.03],[.09,.15],[-.03,.27],[.04,.52]];
  const heart = (g, art, x, y, size, empty) => { const i = art[empty ? 'heart_empty' : 'heart']; g.drawImage(i, x-size/2, y-size/2, size, size*i.height/i.width); };
  function row(g, art, x, y, size, left, max, gap=.98) { for (let i = 0; i < max; i++) heart(g, art, x+(i-(max-1)/2)*size*gap, y, size, i >= left); }
  function half(g, art, side, x, y, size) { g.save(); g.beginPath(); g.moveTo(CRACK[0][0]*size+x, y-size*.62); for (const [a, b] of CRACK) g.lineTo(x+a*size, y+b*size); g.lineTo(x+side*size, y+size*.62); g.lineTo(x+side*size, y-size*.62); g.closePath(); g.clip(); heart(g, art, x, y, size); g.restore(); }
  // One frame of the break. t in ms. The heart beats twice, a crack runs through it, and the halves fall apart.
  function broken(g, art, x, y, size, t) {
    const beat = t < 900 ? .10*Math.max(0, Math.sin(clamp((t%520)/170)*Math.PI)) + .07*Math.max(0, Math.sin(clamp((t%520-175)/170)*Math.PI)) : 0, pop = out(clamp(t/260)), run = clamp((t-930)/290), part = clamp((t-1230)/240), fall = Math.max(0, t-1430)/1000, shake = run > 0 && part === 0 ? Math.sin(t/14)*size*.018 : 0;
    if (fall > 1.1) return false; const S = size*(.3+.7*pop)*(1+beat);
    g.save(); g.globalAlpha = Math.min(1, (1.1-fall)*3); g.translate(x+shake, y);
    if (!part) heart(g, art, 0, 0, S);
    else for (const s of [-1, 1]) { g.save(); g.translate(s*size*(.07*out(part) + .34*fall), size*(.5*fall*fall*4 - .12*fall)); g.rotate(s*(.16*out(part) + 1.25*fall)); half(g, art, s, 0, 0, S); g.restore(); }
    if (run && !part) { const n = run*(CRACK.length-1), pts = CRACK.slice(0, Math.floor(n)+1), last = CRACK[Math.ceil(n)], f = n%1; if (f) { const a = pts.at(-1); pts.push([a[0]+(last[0]-a[0])*f, a[1]+(last[1]-a[1])*f]); }
      g.lineJoin = g.lineCap = 'round'; for (const [w, c, d] of [[.045,'rgba(255,190,180,.8)',.012],[.04,'#3b0508',0]]) { g.strokeStyle = c; g.lineWidth = S*w; g.beginPath(); pts.forEach(([a, b]) => g.lineTo((a+d)*S, (b+d)*S)); g.stroke(); } }
    if (part) for (let i = 0; i < 9; i++) { const a = i*2.4, d = size*(.12+fall*(.55+i%3*.22)); g.save(); g.translate(Math.cos(a)*d, Math.sin(a)*d*.8+size*1.7*fall*fall); g.rotate(a+fall*7); g.fillStyle = i%2 ? '#ff8a84' : '#b3141d'; const k = size*(.035+.012*(i%3)); g.beginPath(); g.moveTo(0, -k); g.lineTo(k, k*.6); g.lineTo(-k*.8, k*.5); g.closePath(); g.fill(); g.restore(); }
    g.restore(); return true;
  }
  // The same break run backwards: the halves fly together, the crack closes from the bottom up, and the heart beats again.
  function mending(g, art, x, y, size, t) { const back = 2250-t*1.35; if (back > 930) return broken(g, art, x, y, size, back); const s = (t-978)/1000, beat = .12*Math.exp(-s*1.6)*Math.max(0, Math.sin(s*9)) + .03*Math.max(0, Math.sin(s*5)); heart(g, art, x, y, size*(1+beat)); return true; }
  let show = null;
  function stop() { if (show) { show.stopped = true; cancelAnimationFrame(show.raf); show.canvas.getContext('2d').clearRect(0, 0, show.canvas.width, show.canvas.height); } show = null; }
  // `left` is the count after the loss. Afterwards the hearts still held close ranks and take the middle.
  function start(canvas, anchor, {left, max}, art, {calm=false, sfx=()=>{}}={}) {
    stop(); const s = show = {canvas, left, t0:performance.now(), done:false}; sfx('heartbreak');
    const step = () => { if (s.stopped) return; const t = calm ? 9e3 : performance.now()-s.t0, dpr = Math.min(3, devicePixelRatio || 1), w = innerWidth, h = innerHeight, g = canvas.getContext('2d');
      if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) { canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); const box = anchor.getBoundingClientRect(), own = canvas.getBoundingClientRect(), x = box.left-own.left+box.width/2, y = box.top-own.top, k = out(clamp((t-2150)/420)), size = 25+17*k;
      row(g, art, x, y+box.height-16-(box.height/2-16)*k, size, t > 1230 ? left : left+1, max, 1.12); if (!calm) broken(g, art, x, y+42, 88, t); s.done = t > 2600; s.raf = requestAnimationFrame(step); }; step();
  }
  return {heart, row, broken, mending, start, stop, get playing() { return show ? {left:show.left, done:show.done} : null; }};
})();
