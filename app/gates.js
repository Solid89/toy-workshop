/* The way on from a won level: a small stitched tray with an exit at each end and one block of one of the game's shapes, in one colour.
   Dragging it out through an exit is the only way on: nothing here is tapped. Each exit's name is written in the exit's colour. */
const workshopGates = (() => {
  const COLORS = ['red', 'yellow', 'purple'], EXITS = ['blue', 'green'], S = 90, PAD = 70, EDGE = 44, MS = 320;
  const pick = list => list[Math.floor(Math.random()*list.length)];
  // `ways`: [left, right], each {button, go}. `go` runs once the block is through.
  function make(ways, {D, calm = false, sfx = () => {}}) {
    const shape = pick(Object.values(workshopCampaignData.shapes)), color = pick(COLORS), tall = shape.rows.length, wide = shape.rows[0].length;
    const b = {s:S, columns:wide+4, rows:tall, w:(wide+4)*S, h:tall*S, x:PAD, y:EDGE}, gates = ['left', 'right'].map((side, i) => ({id:side, side, start:0, span:tall, color:EXITS[i]}));
    const home = (b.columns-wide)/2*S, W = b.w+2*PAD, H = b.h+2*EDGE, far = home+wide*S+20;
    const box = document.createElement('div'), canvas = document.createElement('canvas'), g = canvas.getContext('2d'); box.className = 'gates'; canvas.width = W; canvas.height = H;
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'A ' + color + ' block between two exits'); canvas.style.setProperty('--cells', W/S);
    let dx = 0, held = null, gone = false;
    function draw() {
      g.clearRect(0, 0, W, H); g.save(); g.translate(b.x, b.y); g.scale(.5, .5); D.frame(g, {x:0, y:0, w:b.w*2, h:b.h*2}, false); g.restore();
      for (let c = 0; c < b.columns; c++) for (let r = 0; r < b.rows; r++) g.drawImage(D.tile(S, false), b.x+c*S, b.y+r*S, S, S);
      for (const gt of gates) D.gateFloor(g, gt, b);
      g.save(); D.openings(g, gates, b); g.clip(); D.piece(g, {id:'way', color}, shape.cells, S, b.x+home+dx, b.y, {}); g.restore();
      for (const gt of gates) D.gateLip(g, gt, b);
      if (!dx) { g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; const y = b.y+b.h/2; for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const x = b.x+b.w/2+d*(wide*S/2+32+i*30); if (x < b.x+10 || x > b.x+b.w-10) continue;
        g.strokeStyle = `rgba(255,244,212,${.85-i*.4})`; g.beginPath(); g.moveTo(x-d*8, y-17); g.lineTo(x+d*9, y); g.lineTo(x-d*8, y+17); g.stroke(); } }
    }
    // Slides to `to`; past an end it leaves, and the way it left by is taken.
    function slide(to, way) {
      const from = dx, t0 = performance.now(); if (way) { gone = true; box.dataset.leaving = ''; sfx('rush'); }
      const step = () => { const u = calm ? 1 : Math.min(1, (performance.now()-t0)/(way ? MS : 180)); dx = from+(to-from)*(way ? u*u : 1-(1-u)**2); draw(); if (u < 1 && box.isConnected) requestAnimationFrame(step); else if (way) way.go(); }; step();
    }
    const out = side => { if (!gone) slide(side ? far : -far, ways[side]); };
    // The names are words, not buttons. The buttons themselves are out of sight, for a screen reader or a keyboard.
    const names = ways.map((w, side) => { w.button.onclick = () => out(side); w.button.className += ' unseen'; const word = document.createElement('p'); word.textContent = w.button.textContent; word.setAttribute('aria-hidden', 'true'); word.style.color = D.mix(D.PAINT[EXITS[side]], '#ffffff', .2); return word; });
    const hint = document.createElement('small'); hint.textContent = 'Slide the block out';
    canvas.onpointerdown = e => { if (gone) return; held = {x:e.clientX-dx*canvas.clientWidth/W, id:e.pointerId}; canvas.setPointerCapture(e.pointerId); e.preventDefault(); };
    canvas.onpointermove = e => { if (!held || e.pointerId !== held.id || gone) return; dx = Math.max(-home, Math.min(home, (e.clientX-held.x)*W/canvas.clientWidth)); draw(); if (Math.abs(dx) >= home-4) { held = null; out(dx > 0 ? 1 : 0); } };
    canvas.onpointerup = canvas.onpointercancel = () => { if (!held || gone) return; held = null; if (Math.abs(dx) > home*.4) out(dx > 0 ? 1 : 0); else slide(0); };
    box.append(canvas, ...names, hint, ...ways.map(w => w.button)); draw(); return box;
  }
  return {make};
})();
