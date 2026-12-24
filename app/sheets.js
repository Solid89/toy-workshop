/* Art that is only fetched when it is needed: the toys, her portrait and the clay scenes. A picture that has not arrived yet leaves a soft
   shape in its place and is asked for again a little later. Only the sheets used last stay in memory, and never fewer than are on the screen. */
const workshopSheets = (() => {
  const D = workshopDraw, SHELVES = workshopToys, CELL = 320, KEEP = 12, REST = 800, pics = new Map(), shapes = new Map(), where = new Map(SHELVES.flatMap(q => q.items.map(([id], i) => [id, [q.id, i]])));
  const tidy = t => { for (const [k, p] of pics) { if (pics.size <= KEEP || t-p.used < REST) return; if (!k.startsWith('avatar/')) pics.delete(k); } };   // the longest unused come first
  function pic(url) {
    const t = performance.now(); let p = pics.get(url); if (p) { pics.delete(url); pics.set(url, p); p.used = t; tidy(t); if (p.failed && t-p.failed > 6000) p = null; else return p.ready ? p.img : null; }
    p = {img:new Image(), ready:false, failed:0, used:t}; p.img.onload = () => { p.ready = true; }; p.img.onerror = () => { p.failed = performance.now(); }; workshopFiles.image(p.img, url); pics.set(url, p);
    tidy(t); return null;
  }
  // Small shapes made from the sheets: silhouettes, clothes, stickers. They may fill ROOM bytes; then those not drawn for a while go, oldest first.
  const ROOM = 40e6; let full = 0; const weight = c => c.width*c.height*4;
  function shape(key, make) {
    const t = performance.now(); let e = shapes.get(key); if (e) { shapes.delete(key); shapes.set(key, e); e.t = t; return e.c; }
    const c = make(); if (!c) return c; shapes.set(key, {c, t}); full += weight(c);
    if (full > ROOM) for (const [k, old] of shapes) { if (full < ROOM*.7 || t-old.t < REST*2) break; shapes.delete(k); full -= weight(old.c); old.c.width = old.c.height = 0; } return c;
  }
  const waiting = (g, x, y, r) => { g.save(); g.globalAlpha *= .5; g.fillStyle = 'rgba(255,240,210,.16)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); };
  // A toy in a square of `size` whose middle is (x, y); it stands on the bottom edge of that square. `ghost` draws only its shape in that colour.
  function toy(g, id, x, y, size, ghost) {
    const [shelf, i] = where.get(id) ?? [], im = shelf && pic(`toys/${shelf}.webp`); if (!im) { waiting(g, x, y+size*.1, size*.3); return false; }
    const sx = i%4*CELL, sy = Math.floor(i/4)*CELL; if (!ghost) { g.drawImage(im, sx, sy, CELL, CELL, x-size/2, y-size/2, size, size); return true; }
    const c = shape('g' + id + ghost, () => { const c = D.canvas(160, 160), q = c.getContext('2d'); q.drawImage(im, sx, sy, CELL, CELL, 0, 0, 160, 160); q.globalCompositeOperation = 'source-in'; q.fillStyle = ghost; q.fillRect(0, 0, 160, 160); return c; }); g.drawImage(c, x-size/2, y-size/2, size, size); return true;
  }
  const prop = (w, i) => { const im = pic(`scenes/t${String(w).padStart(2, '0')}.webp`); return im && {im, x:i%4*256, y:Math.floor(i/4)*256, s:256}; };
  const has = new Set(typeof workshopScenes === 'undefined' ? [] : workshopScenes), scene = w => { const k = 'w' + String(w).padStart(2, '0'); return has.has(k) ? pic(`scenes/${k}.webp`) : null; };
  const part = kind => pic(`avatar/${kind}.webp`), want = shelf => { pic(`toys/${shelf}.webp`); };
  return {pic, toy, prop, scene, part, want, shape, where:id => where.get(id), get loaded() { return [...pics].filter(p => p[1].ready).map(p => p[0]); }};
})();
