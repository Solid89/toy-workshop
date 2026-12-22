/* Loose gears: each waits a random while, turns a few teeth, and rests again. No two set off together. */
const workshopGears = (() => {
  const APART = 700;                                        // ms between any two starts
  const swing = t => 1 + 2.2*(t-1)**3 + 1.2*(t-1)**2;       // eases in to rest with a hint of backlash
  function create(teeth, random = Math.random) {
    let clock = null, last = 0;
    const gears = teeth.map(n => ({n, angle:random()*6.28, from:0, by:0, t0:0, dur:0, next:0}));
    const rest = (g, at) => { g.dur = 0; g.next = at + 2200 + random()*8300;
      for (let i = 0; i < 40 && gears.some(o => o !== g && Math.abs((o.dur ? o.t0 : o.next) - g.next) < APART); i++) g.next += APART/2 + random()*APART; };
    function update(now, still = false) {
      if (clock === null) { clock = 0; last = now; gears.forEach(g => rest(g, -1800)); }
      const dt = Math.min(100, Math.max(0, now-last)); last = now;
      if (still) return gears; clock += dt;
      for (const g of gears) {
        if (g.dur) { const t = Math.min(1, (clock-g.t0)/g.dur); g.angle = g.from + g.by*(t < .5 ? 2*t*t*.9 : t >= 1 ? 1 : .45 + .55*swing((t-.5)*2)); if (t === 1) rest(g, clock); }
        else if (clock >= g.next) { const steps = 2 + Math.floor(random()*g.n*.4);
          Object.assign(g, {from:g.angle, by:(random() < .5 ? -1 : 1)*steps*2*Math.PI/g.n, t0:clock, dur:700 + steps*170 + random()*500}); }
      }
      return gears;
    }
    return {update, list:gears, get moving() { return gears.filter(g => g.dur).length; }};
  }
  function draw(g, img, x, y, angle, scale = 1) { g.save(); g.translate(x, y); g.rotate(angle); g.scale(scale, scale); g.drawImage(img, -img.width/2, -img.height/2); g.restore(); }
  return {create, draw};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = workshopGears;
