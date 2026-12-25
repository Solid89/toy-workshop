/* The way on from a won level: a small stitched tray with an exit at each end and one white block of one of the game's shapes, which may leave by either colour,
   It wears no arrow.
   Dragging it out through an exit is the only way on. Tapping an exit's name goes nowhere: the block wiggles and a hint shows. Each exit's name is written in the exit's colour. */
const workshopGates = (() => {
  const EXITS = ['blue', 'green'], S = 90, PAD = 84, EDGE = 88, MS = 320;
  const pick = list => list[Math.floor(Math.random()*list.length)];
  // `ways`: [left, right], each {button, go}. `go` runs once the block is through.
  function make(ways, {D, calm = false, sfx = () => {}}) {
    const shape = pick(Object.values(workshopCampaignData.shapes)), color = 'white', tall = shape.rows.length, wide = shape.rows[0].length;
    const b = {s:S, columns:wide+4, rows:tall, w:(wide+4)*S, h:tall*S, x:PAD, y:EDGE}, gates = ['left', 'right'].map((side, i) => ({id:side, side, start:0, span:tall, color:EXITS[i]}));
    const home = (b.columns-wide)/2*S, W = b.w+2*PAD, H = b.h+2*EDGE, far = home+wide*S+20;
    const box = document.createElement('div'), canvas = document.createElement('canvas'), g = canvas.getContext('2d'); box.className = 'gates'; canvas.width = W; canvas.height = H;
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'A white block between two exits'); canvas.style.setProperty('--cells', W/S);
    let dx = 0, held = null, gone = false;
    function draw() {
      g.clearRect(0, 0, W, H);
      workshopLook.floor(g, b); workshopLook.bezel(g, b, gates, false);   // the same floor and border as a level
      for (const gt of gates) D.gateFloor(g, gt, b);
      g.save(); D.openings(g, gates, b); g.clip(); D.piece(g, {id:'way', color}, shape.cells, S, b.x+home+dx, b.y, {});
      // white, for it may leave by either colour
      g.restore();
      for (const gt of gates) D.gateLip(g, gt, b);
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
    let shaking = 0;
    // Left alone, it asks to be moved: it pulls to one side as if on a rubber band, lets go and springs to rest; the other side the next time.
    const PULL = 620, SPRING = 1200, QUIET = 2400, REACH = S*.55; let due = performance.now()+3000, toward = 1;
    const later = () => { due = performance.now()+3000; };
    function tug() {
      const t = performance.now()-due; if (gone || held || t < 0) return;
      if (t < PULL) dx = toward*REACH*(1-(1-t/PULL)**3);
      else if (t < PULL+SPRING) { const v = (t-PULL)/1000; dx = toward*REACH*Math.exp(-4.2*v)*Math.cos(2*Math.PI*3.2*v); }
      else { dx = 0; due += PULL+SPRING+QUIET; toward = -toward; }
      draw();
    }
    function wiggle() {
      if (gone || held) return; later(); hint.classList.remove('show'); void hint.offsetWidth; hint.classList.add('show'); sfx('bump'); if (calm) return;
      const mine = ++shaking, t0 = performance.now(), step = () => { if (mine !== shaking || gone || held || !box.isConnected) return; const u = Math.min(1, (performance.now()-t0)/520); dx = Math.sin(u*Math.PI*5)*S*.32*(1-u); draw(); if (u < 1) requestAnimationFrame(step); }; step();
    }
    names.forEach(word => { word.onpointerdown = wiggle; });
    canvas.onpointerdown = e => { if (gone) return; shaking++; later(); held = {x:e.clientX-dx*canvas.clientWidth/W, id:e.pointerId}; canvas.setPointerCapture(e.pointerId); e.preventDefault(); };
    canvas.onpointermove = e => { if (!held || e.pointerId !== held.id || gone) return; dx = Math.max(-home, Math.min(home, (e.clientX-held.x)*W/canvas.clientWidth)); draw(); if (Math.abs(dx) >= home-4) { held = null; out(dx > 0 ? 1 : 0); } };
    canvas.onpointerup = canvas.onpointercancel = () => { if (!held || gone) return; held = null; later(); if (Math.abs(dx) > home*.4) out(dx > 0 ? 1 : 0); else slide(0); };
    box.append(canvas, ...names, hint, ...ways.map(w => w.button)); draw();
    let shown = false; const run = () => { if (box.isConnected) { shown = true; tug(); } else if (shown) return; requestAnimationFrame(run); }; if (!calm) requestAnimationFrame(run);
    return box;
  }
  return {make};
})();
