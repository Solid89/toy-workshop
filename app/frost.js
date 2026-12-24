/* The freeze item's ice: it closes in from the edges of the screen, holds, and melts away from the middle with water running off it. */
const workshopFrost = (() => {
  const MW = 84, MH = 132, clamp = v => Math.max(0, Math.min(1, v));
  function create(env) {
    const {g, D, now, calm, H, view} = env, sheets = {}; let order = null, mask = null, wet = null;
    // `p.ice` runs from 0 (none) to 1 (frozen solid). Returns true in the moment the thaw begins.
    function step(p, frozen) {
      const t = now(), dt = Math.min(80, t-p.icedAt), was = p.ice; p.icedAt = t; p.ice = calm() ? +frozen : clamp(p.ice+(frozen ? dt/520 : -dt/2300));
      const begins = !frozen && was > 0 && !p.thawing; if (begins) p.thawing = true; if (frozen || !p.ice) p.thawing = false; if (p.ice > 0 && p.ice < 1) thaw(p.ice); return begins;
    }
    // Where the ice has gone so far, and the wet edge of what is left.
    function thaw(ice) {
      if (!order) { const lump = (x, y, k) => Math.sin(x*k*1.3+y*k*.7)*.5 + Math.sin(x*k*.6-y*k*1.7+2)*.5; order = new Float32Array(MW*MH); mask = D.canvas(MW, MH); wet = D.canvas(MW, MH);
        for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const u = x/(MW-1)*2-1, v = y/(MH-1)*2-1.05; order[y*MW+x] = clamp(.1 + .62*Math.hypot(u, v*.92)**1.35 + .1*lump(u, v, 5) + .06*lump(v, u, 11) + .05*lump(u, v, 21)); } }
      const line = -.14 + (1-ice)*1.28;
      for (const [c, [red, green, blue]] of [[mask, [0,0,0]], [wet, [226,248,255]]]) { const q = c.getContext('2d'), im = q.createImageData(MW, MH), d = im.data;
        for (let i = 0; i < order.length; i++) { const e = (order[i]-line)/.12; d[i*4] = red; d[i*4+1] = green; d[i*4+2] = blue; d[i*4+3] = c === mask ? 255*clamp(e) : 150*Math.exp(-(((e-.55)/.42)**2)); } q.putImageData(im, 0, 0); }
    }
    // Paints a frozen part of the scene, less whatever has melted. `top` is where the part's own origin sits on the stage.
    function icy(name, [x, y, w, h], top, paint, sharp = 1, damp = 1, over = 0) {
      const {scale, dpr, offX} = view(), k = Math.min(1, dpr*scale)*sharp, c = sheets[name] ??= D.canvas(8, 8), q = c.getContext('2d'), cw = Math.ceil(w*k), ch = Math.ceil(h*k);
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } else { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cw, ch); }
      q.globalCompositeOperation = 'source-over'; q.setTransform(k, 0, 0, k, -x*k, -y*k); paint(q); const left = -offX/scale-over, wide = innerWidth/scale;
      q.globalCompositeOperation = 'destination-in'; q.drawImage(mask, left, -top, wide, H()); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = damp; q.drawImage(wet, left, -top, wide, H()); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; g.drawImage(c, x, y, cw/k, ch/k);
    }
    // Meltwater: runnels down the board, and drops falling from the clock and the frame.
    function water(ice, b, s) {
      const u = 1-ice, hash = i => { const v = Math.sin(i*127.1+3)*43758.5; return v-Math.floor(v); };
      const drop = (x, y, r, a) => { g.fillStyle = `rgba(168,226,255,${a})`; g.beginPath(); g.moveTo(x, y-r*2.3); g.quadraticCurveTo(x+r*1.25, y-r*.1, x, y+r); g.quadraticCurveTo(x-r*1.25, y-r*.1, x, y-r*2.3); g.fill(); g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x-r*.28, y-r*.1, r*.24, 0, 7); g.fill(); };
      for (let i = 0; i < 22; i++) { const v = (u-hash(i)*.62)/.38; if (v <= 0 || v >= 1) continue; const x = b.x+hash(i+40)*b.w, y0 = b.y+s.board+hash(i+80)*b.h*.45, len = (.2+.5*hash(i+9))*b.h*v**1.4, a = .75*Math.min(1, (1-v)*3);
        const w = g.createLinearGradient(0, y0, 0, y0+len); w.addColorStop(0, 'rgba(190,234,255,0)'); w.addColorStop(1, `rgba(200,238,255,${a*.55})`); g.strokeStyle = w; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x+Math.sin(i)*3, y0+len); g.stroke(); drop(x+Math.sin(i)*3, y0+len, 6+3*hash(i+5), a); }
      for (let i = 0; i < 26; i++) { const v = (u-hash(i+200)*.66)/.34; if (v <= 0 || v >= 1) continue; const header = i%2, x = header ? 250+hash(i+240)*530 : b.x-50+hash(i+240)*(b.w+100), y0 = header ? s.head+452 : b.y+b.h+s.board+52, hang = Math.min(1, v/.35), fall = Math.max(0, v-.35)/.65;
        drop(x, y0+hang*7+fall*fall*330, (5+3*hash(i+3))*hang, .95*Math.min(1, (1-v)*4)); }
    }
    return {step, icy, water};
  }
  return {create};
})();
