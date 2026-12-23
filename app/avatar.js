/* The portrait, a woman or a man: a clay figure put together from separately rendered parts (tools/render3d/avatar.py and men.py), tinted, dressed and framed.
   The face is drawn on top, so it can blink and smile. */
const workshopAvatar = (() => {
  const D = workshopDraw, A = workshopWardrobe, S = workshopSheets, W = A.w, H = A.h, {mix} = D;
  const SKIN = {1:'#ffe6d4', 2:'#fbd3b0', 3:'#f3c39c', 4:'#e2a878', 5:'#c98a58', 6:'#a66a3e', 7:'#7d4a2a', 8:'#5a3420'};
  const TINT = {1:'#2b201e', 2:'#4a2d1e', 3:'#6b3f22', 4:'#93602f', 5:'#c99349', 6:'#f0cf82', 7:'#b94e2b', 8:'#7f2531', 9:'#c4beb8', 10:'#ec86ae', 11:'#5588cc', 12:'#9164c6'};
  const EYES = {1:'#5a3418', 2:'#2a1b12', 3:'#80602c', 4:'#3f7f4c', 5:'#3f7fc0', 6:'#6d7f8a'};
  const HAIR = Object.keys(A.parts).filter(k => k.startsWith('hair-') && !k.endsWith('-back') && !A.sheets[k]).map(k => k.slice(5)).sort();
  const HIS_HAIR = ['mshort','mcrew','mbuzz','mquiff','mslick','mcurls','mspiky','mflattop','mshag','mtopknot','mflow','mlocs','mmohawk','mafro','mbald'], isMan = l => l?.sex === 'man', cutFor = (id, l) => isMan(l) && A.parts[id+'-m'] ? id+'-m' : id, tinted = id => /^(hair|beard)-/.test(id);   // his clothes are wider in the shoulders
  const kindOf = id => A.sheets[id] ?? (id === 'skin' ? 'skin' : id.split('-')[0]), made = new Map();
  function put(q, id, color, cut = 0) {
    const r = A.parts[id]; if (!r) return true; const im = S.part(kindOf(id)); if (!im) return false; const [x, y, w, h, ox, oy] = r;
    if (!color && !cut) { q.drawImage(im, x, y, w, h, ox, oy, w, h); return true; }
    const c = D.canvas(w, h), k = c.getContext('2d'); k.drawImage(im, x, y, w, h, 0, 0, w, h); if (color) { if (id.startsWith('skin')) { k.globalCompositeOperation = 'screen'; k.fillStyle = '#5c2c18'; k.fillRect(0, 0, w, h); } k.globalCompositeOperation = 'multiply'; k.fillStyle = color; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'destination-in'; k.drawImage(im, x, y, w, h, 0, 0, w, h); }
    if (cut > oy) { k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, w, cut-oy); } q.drawImage(c, ox, oy); return true;
  }
  // Everything behind the face and everything in front of it, kept until she changes.
  function layers(l) {
    const key = ['sex','skin','hair','tint','body','hat','face','neck','ears','beard'].map(k => l[k]).join('|'); let m = made.get(key); if (m) { made.delete(key); made.set(key, m); return m; }
    const under = D.canvas(W, H), over = D.canvas(W, H), u = under.getContext('2d'), o = over.getContext('2d'), hair = TINT[l.tint], man = isMan(l), body = cutFor(l.body, l), cut = man && l.hat === 'hat-party' ? 0 : Math.round((A.clip?.[l.hat] ?? 0)*H); let ok = true; const lay = (...a) => { ok = put(...a) && ok; };
    if (l.hat) lay(u, l.hat+'-back'); lay(u, 'hair-'+l.hair+'-back', hair); lay(u, body+'-back'); lay(u, man ? 'skin-m' : 'skin', SKIN[l.skin]); lay(u, body); if (l.neck) lay(u, l.neck); if (man && l.beard) { u.globalAlpha = l.beard === 'beard-stubble' ? .42 : 1; lay(u, l.beard, hair); u.globalAlpha = 1; }
    lay(o, 'hair-'+l.hair, hair, cut); if (l.face) lay(o, l.face); if (l.hat) lay(o, l.hat); if (l.ears) lay(o, l.ears);
    m = {under, over}; if (ok) { made.set(key, m); if (made.size > 6) made.delete(made.keys().next().value); } else m.waiting = true; return m;
  }
  // `mood` 0 calm to 1 beaming; `lid` 1 is shut.
  function face(g, l, {lid = 0, mood = .4, look = 0}) {
    const man = isMan(l), skin = SKIN[l.skin], dark = mix(TINT[l.tint], '#000000', .25); g.save(); for (const [x, y] of A.cheeks) { const v = g.createRadialGradient(x*W, y*H, 2, x*W, y*H, 34); v.addColorStop(0, `rgba(240,90,90,${(.3+.16*mood)*(man ? .45 : 1)})`); v.addColorStop(1, 'rgba(240,90,90,0)'); g.fillStyle = v; g.fillRect(x*W-36, y*H-36, 72, 72); }
    A.eyes.forEach(([x, y], i) => { const s = i ? 1 : -1; g.save(); g.translate(x*W, y*H); g.lineCap = 'round'; g.strokeStyle = '#2a1710';
      if (lid > .6) { g.lineWidth = 5; g.beginPath(); g.moveTo(-16, 1); g.quadraticCurveTo(0, 11, 16, 1); g.stroke(); }
      else { g.scale(1, 1-lid*.8); const v = g.createLinearGradient(0, -23, 0, 23); v.addColorStop(0, '#1c100b'); v.addColorStop(.45, mix(EYES[l.eyes], '#000000', .45)); v.addColorStop(1, mix(EYES[l.eyes], '#ffffff', .18)); g.fillStyle = v; g.beginPath(); g.ellipse(look*3, 0, 17, 23, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(look*3-5, -8.5, 6.2, 0, 7); g.arc(look*3+5.5, 8, 3, 0, 7); g.fill();
        g.lineWidth = 3.6; if (!man) for (const [a, b, c, d] of [[12,-17,20,-24],[16.5,-8,25,-13]]) { g.beginPath(); g.moveTo(s*a, b); g.lineTo(s*c, d); g.stroke(); } }
      g.restore(); g.strokeStyle = dark; g.lineWidth = man ? 10 : 6; g.lineCap = 'round'; g.globalAlpha = man ? .92 : .85; g.beginPath(); if (man) { g.moveTo(x*W-17*s, y*H-37-3*mood); g.quadraticCurveTo(x*W+4*s, y*H-44-4*mood, x*W+21*s, y*H-37-2*mood); } else { g.moveTo(x*W-15*s, y*H-39-3*mood); g.quadraticCurveTo(x*W+2*s, y*H-48-4*mood, x*W+18*s, y*H-40-2*mood); } g.stroke(); g.globalAlpha = 1; });
    const [mx, my] = A.mouth; g.translate(mx*W, my*H+4); g.strokeStyle = mix(skin, '#6a1408', .72); g.lineWidth = 5.6; g.lineCap = 'round'; const w = 17+8*mood, d = 11+10*mood; g.beginPath(); g.moveTo(-w, -2); g.quadraticCurveTo(0, d, w, -2); if (mood > .75) { g.closePath(); g.fillStyle = '#8c1f1c'; g.fill(); g.lineJoin = 'round'; } g.stroke(); g.restore();
  }

  // ----- frames -----
  const thick = w => w*.082;
  function ring(q, w, h, t) { D.round(q, -w/2-t, -h/2-t, w+2*t, h+2*t, t*1.7); }
  function hole(q, w, h, t) { const r = t*.8, x = -w/2, y = -h/2; q.moveTo(x+r, y); q.arcTo(x, y, x, y+h, r); q.arcTo(x, y+h, x+w, y+h, r); q.arcTo(x+w, y+h, x+w, y, r); q.arcTo(x+w, y, x, y, r); q.closePath(); }
  const BITS = ['#e8474d','#fbb414','#22a955','#0f63d8','#94339a'];
  function drawFrame(q, id, w, h) {
    const t = thick(w), n = +(/w(\d+)$/.exec(id)?.[1] ?? 0), look = n ? workshopWorlds.WORLDS[n-1] : null, [dark, mid, light] = look ? n%2 ? look.metal : [look.wood[0], look.wood[1], look.wood[2]] : ['#5d3318','#a5663a','#dba06c'], motif = look?.motif ?? (n ? 'studs' : 'oak');
    q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = t*1.6; q.shadowOffsetY = t*.7; q.fillStyle = dark; ring(q, w, h, t); hole(q, w, h, t); q.fill(); q.restore();
    q.save(); ring(q, w, h, t*.94); hole(q, w, h, t); q.clip(); const v = q.createLinearGradient(-w/2, -h/2, w/2, h/2); v.addColorStop(0, light); v.addColorStop(.4, mid); v.addColorStop(1, mix(mid, '#000000', .28)); q.fillStyle = v; q.fillRect(-w, -h, 2*w, 2*h);
    if (motif === 'oak') { q.globalAlpha = .35; q.strokeStyle = dark; q.lineWidth = t*.07; for (let i = -6; i <= 6; i++) { q.beginPath(); q.moveTo(-w, i*t*.31-h/2-t*.4); q.bezierCurveTo(-w*.3, i*t*.31-h/2-t*.55, w*.3, i*t*.31-h/2-t*.2, w, i*t*.31-h/2-t*.4); q.stroke(); q.beginPath(); q.moveTo(-w, i*t*.31+h/2+t*.4); q.lineTo(w, i*t*.31+h/2+t*.5); q.stroke(); q.beginPath(); q.moveTo(i*t*.31-w/2-t*.4, -h); q.lineTo(i*t*.31-w/2-t*.5, h); q.moveTo(i*t*.31+w/2+t*.4, -h); q.lineTo(i*t*.31+w/2+t*.5, h); q.stroke(); } q.globalAlpha = 1; }
    else {                                                     // an ornament marching round the middle of the moulding
      const W2 = w+t, H2 = h+t, round = 2*(W2+H2), step = t*(motif === 'stripes' || motif === 'waves' || motif === 'sails' ? .62 : .95), count = Math.round(round/step/4)*4, at = d => { d = (d%round+round)%round; return d < W2 ? [-W2/2+d, -H2/2, 0] : d < W2+H2 ? [W2/2, -H2/2+d-W2, Math.PI/2] : d < 2*W2+H2 ? [W2/2-(d-W2-H2), H2/2, Math.PI] : [-W2/2, H2/2-(d-2*W2-H2), -Math.PI/2]; };
      for (let i = 0; i < count; i++) { const [x, y, a] = at(i*round/count); q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = i%2 ? light : dark; const r = t*.24;
        if (motif === 'stripes' || motif === 'dots') { q.fillStyle = i%2 ? 'rgba(255,255,255,.85)' : look.medal; q.beginPath(); q.moveTo(-step*.9, t*.6); q.lineTo(step*.1, t*.6); q.lineTo(step*.9, -t*.6); q.lineTo(-step*.1, -t*.6); q.fill(); }
        else if (motif === 'waves' || motif === 'sails') { q.strokeStyle = i%2 ? light : dark; q.lineWidth = t*.2; q.lineCap = 'round'; q.beginPath(); q.moveTo(-step*.6, t*.42); q.lineTo(step*.6, -t*.42); q.stroke(); }
        else if (motif === 'confetti' || motif === 'splats' || motif === 'folk') { q.fillStyle = BITS[i%5]; q.beginPath(); q.arc(0, (i%3-1)*t*.12, r*(motif === 'splats' ? .7+.5*((i*7)%3)/2 : 1), 0, 7); q.fill(); q.fillStyle = 'rgba(255,255,255,.5)'; q.beginPath(); q.arc(-r*.3, (i%3-1)*t*.12-r*.35, r*.28, 0, 7); q.fill(); }
        else if (motif === 'diamonds' || motif === 'crowns') { q.beginPath(); q.moveTo(-r*1.3, 0); q.lineTo(0, -r*1.3); q.lineTo(r*1.3, 0); q.lineTo(0, r*1.3); q.fill(); if (i%2 === 0) { q.fillStyle = look.medal; q.beginPath(); q.arc(0, 0, r*.5, 0, 7); q.fill(); } }
        else if (motif === 'leaves' || motif === 'flowers') { q.fillStyle = i%2 ? look.medal : mix(look.medal, '#ffffff', .4); q.beginPath(); q.ellipse(0, 0, r*1.5, r*.7, i%2 ? .6 : -.6, 0, 7); q.fill(); }
        else { q.fillStyle = 'rgba(0,0,0,.35)'; q.beginPath(); q.arc(0, r*.2, r, 0, 7); q.fill(); const b = q.createRadialGradient(-r*.3, -r*.3, r*.1, 0, 0, r); b.addColorStop(0, '#ffffff'); b.addColorStop(.35, light); b.addColorStop(1, dark); q.fillStyle = b; q.beginPath(); q.arc(0, 0, r*.92, 0, 7); q.fill(); }
        q.restore(); }
    }
    q.restore(); q.lineWidth = Math.max(1, t*.09); q.strokeStyle = 'rgba(255,255,255,.4)'; ring(q, w, h, t*.86); q.stroke(); q.strokeStyle = 'rgba(0,0,0,.55)'; q.lineWidth = Math.max(1.5, t*.16); q.beginPath(); hole(q, w, h, t); q.stroke();
    if (look) { const im = S.part('crests'), z = w*.3; if (im) { q.save(); q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = t*.5; q.shadowOffsetY = t*.25; q.drawImage(im, (n-1)%5*150, Math.floor((n-1)/5)*150, 150, 150, -z/2, -h/2-t*.5-z*.72, z, z); q.restore(); } }
  }
  function backdrop(g, id, w, h) {
    const n = +(/w(\d+)$/.exec(id)?.[1] ?? 0), im = n && S.scene(n); if (im) { const k = im.width/im.height > w/h ? im.height/h : im.width/w; g.drawImage(im, (im.width-w*k)/2, (im.height-h*k)/2, w*k, h*k, -w/2, -h/2, w, h); g.fillStyle = 'rgba(255,240,214,.14)'; g.fillRect(-w/2, -h/2, w, h); return; }
    const c = n ? workshopWorlds.WORLDS[n-1].cloth[0] : '#7fb8ac', v = g.createRadialGradient(0, -h*.1, w*.1, 0, 0, w*.9); v.addColorStop(0, n ? mix(c, '#ffffff', .4) : '#fbe8c4'); v.addColorStop(1, c); g.fillStyle = v; g.fillRect(-w/2, -h/2, w, h);
  }
  // The whole picture, `w` wide inside its frame, with its middle at (x, y).
  function draw(g, l, x, y, w, {now = 0, calm = false, mood = .4, look = 0, frame = true, cache = ''} = {}) {
    const h = w*H/W, t = thick(w), m = layers(l), k = w/W, beat = now%4300, lid = calm ? 0 : beat > 4140 ? Math.sin((beat-4140)/160*Math.PI) : 0;
    g.save(); g.translate(x, y); g.save(); g.beginPath(); hole(g, w, h, t); g.clip(); backdrop(g, l.scene, w, h);
    g.save(); g.translate(0, h*.03+(calm ? 0 : Math.sin(now/1100)*h*.004)); g.scale(k, k); g.translate(-W/2, -H/2); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16*k; g.drawImage(m.under, 0, 0); g.shadowColor = 'transparent'; if (!m.waiting) face(g, l, {lid, mood, look}); g.drawImage(m.over, 0, 0); g.restore();
    if (l.pal) S.toy(g, l.pal, w*.29, h/2-w*.17, w*.36); const v = g.createLinearGradient(0, -h/2, 0, -h/2+t*1.4); v.addColorStop(0, 'rgba(0,0,0,.38)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(-w/2, -h/2, w, t*1.4); g.restore();
    if (frame) { const crest = /w\d+$/.test(l.frame) && !S.part('crests'), b = w*.36, box = [-w/2-t-b*.2, -h/2-t-b, w+2*t+b*.4, h+2*t+b*1.3]; if (crest) drawFrame(g, l.frame, w, h); else g.drawImage(S.shape('frame'+l.frame+Math.round(w)+cache, () => { const c = D.canvas(box[2]*2, box[3]*2), q = c.getContext('2d'); q.scale(2, 2); q.translate(-box[0], -box[1]); drawFrame(q, l.frame, w, h); return c; }), box[0], box[1], box[2], box[3]); }
    g.restore();
  }
  // One thing to wear, on its own, fitted into a square: for the wardrobe, stickers and prizes. `ghost` shows only its outline.
  function item(g, id, x, y, size, ghost, l = {}) {
    id = id === 'hair-mbald' ? 'skin-m' : cutFor(id, l);
    if (/^scene-/.test(id)) { g.save(); g.translate(x, y); g.beginPath(); D.round(g, -size*.42, -size*.42, size*.84, size*.84, size*.1); g.clip(); if (ghost) { g.fillStyle = ghost; g.fillRect(-size/2, -size/2, size, size); } else backdrop(g, id, size*.84, size*.84); g.restore(); return; }
    if (/^frame-/.test(id)) { const w = size*.52, h = w*H/W; g.save(); g.translate(x, y+size*.05); if (ghost) { g.fillStyle = ghost; ring(g, w, h, thick(w)*1.6); hole(g, w, h, thick(w)); g.fill('evenodd'); } else { backdrop(g, l.scene ?? '', w, h); g.scale(w/200, w/200); drawFrame(g, id, 200, 200*H/W); } g.restore(); return; }
    const pair = id.startsWith('ears-') && A.parts[id];             // earrings hang close together, not a head's width apart
    if (pair) { const [px, py, pw, ph, , , one] = pair, im = S.part(kindOf(id)), gap = one*.3, k = size*.86/Math.max(ph, 2*one+gap), c = im && S.shape('i'+id+(ghost ?? ''), () => { const c = D.canvas(2*one+gap, ph), q = c.getContext('2d'); q.drawImage(im, px, py, one, ph, 0, 0, one, ph); q.drawImage(im, px+pw-one, py, one, ph, one+gap, 0, one, ph); if (ghost) { q.globalCompositeOperation = 'source-in'; q.fillStyle = ghost; q.fillRect(0, 0, c.width, ph); } return c; }); if (c) g.drawImage(c, x-c.width*k/2, y-ph*k/2, c.width*k, ph*k); return; }
    const c = S.shape('i'+id+(ghost ?? '')+(tinted(id) ? l.tint : id === 'skin-m' ? l.skin : ''), () => { const c = D.canvas(W, H), q = c.getContext('2d'), hue = tinted(id) ? TINT[l.tint] : id === 'skin-m' ? SKIN[l.skin] : null; if (!put(q, id+'-back', hue) || !put(q, id, hue)) return null; if (ghost) { q.globalCompositeOperation = 'source-in'; q.fillStyle = ghost; q.fillRect(0, 0, W, H); } return c; }); if (!c) return;
    const boxes = [A.parts[id], A.parts[id+'-back']].filter(Boolean), x0 = Math.min(...boxes.map(b => b[4])), y0 = Math.min(...boxes.map(b => b[5])), x1 = Math.max(...boxes.map(b => b[4]+b[2])), y1 = Math.max(...boxes.map(b => b[5]+b[3])), k = size/Math.max(x1-x0, y1-y0); g.drawImage(c, x0, y0, x1-x0, y1-y0, x-(x1-x0)*k/2, y-(y1-y0)*k/2, (x1-x0)*k, (y1-y0)*k);
  }
  return {draw, item, SKIN, TINT, EYES, HAIR, HIS_HAIR, names:A.names, ratio:H/W, thick};
})();
