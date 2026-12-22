/* Putting away what she has won: the thing is held up at the bottom of the screen, its place lights up above, and she drags it there. Close to its
   place it snaps in by itself. The bookcase uses it for toys and the dressing room for clothes; until then the save keeps each of them as new. */
const workshopUnpack = (() => {
  const T = workshopStage, {clamp, soft, spring, out} = T, SNAP = 95, NEAR = 200, FLY = 170, REST = 640, IDLE = 1100, LOOP = 2700;   // stage units: snaps while still held, and when let go
  // `list`: what is still to be put away. `goal(id)`: where it belongs on the screen, {x, y, size}. `aim(id)` brings that place into view.
  function create(env, {list, goal, aim, paint, name, title, hint, aside, setAside, put, landed, done, reach = 1}) {
    const {g, D, now, calm, sfx, say, button, H, refresh, F} = env; let id = null, phase = '', t0 = 0, at = null, hold = null, from = null, idle = 0, shook = -1e9, count = 0;
    const size = () => Math.min(430, 330+(H()-1536)*.16), low = () => H()-84, home = () => ({x:512, y:low()-198-size()/2, size:size()}), mix = (a, b, k) => ({x:a.x+(b.x-a.x)*k, y:a.y+(b.y-a.y)*k, size:a.size+(b.size-a.size)*k});
    const far = (p, q) => Math.hypot(p.x-q.x, p.y-q.y);
    function start(first) { const all = list(); count = 0; if (!all.length) return stop(); show(all.includes(first) ? first : all[0]); }
    function show(k) { id = k; phase = 'show'; t0 = idle = now(); at = hold = from = null; aim(k); sfx(count++ ? 'found' : 'prize'); say(title(k) + ' ' + name(k) + '. ' + hint); refresh(); }
    function stop() { id = null; phase = ''; hold = null; }
    // In the hand it takes the size it will have on the shelf as it gets there.
    const held = () => { const h = home(), z = goal(id), k = clamp(1-(far(at, z)-SNAP*reach)/Math.max(1, far(h, z)*.7)); return {...at, size:h.size+(z.size-h.size)*soft(k)}; };
    function settle() { from = at ? held() : home(); hold = null; phase = 'snap'; t0 = now(); put(id); refresh(); }
    function down(x, y, e) { if (!id || phase !== 'show' && phase !== 'back') return; const p = where(); if (Math.abs(x-p.x) > p.size*.6 || Math.abs(y-p.y) > p.size*.6) return; hold = {dx:p.x-x, dy:p.y-y, x, y, e:e?.pointerId, moved:false}; at = {x:p.x, y:p.y}; phase = 'held'; sfx('hop'); }
    function move(x, y, e) { if (!hold || e?.pointerId !== hold.e) return; hold.moved ||= Math.hypot(x-hold.x, y-hold.y) > 14; at = {x:x+hold.dx, y:y+hold.dy}; if (hold.moved && far(at, goal(id)) < SNAP*reach) settle(); }
    function up(e) { if (!hold || e && e.pointerId !== hold.e) return; const near = hold.moved && far(at, goal(id)) < NEAR*reach; if (near) return settle(); from = held(); if (!hold.moved) shook = now(); else sfx('swish'); hold = null; phase = 'back'; t0 = idle = now(); }
    const where = () => phase === 'held' ? held() : phase === 'back' ? mix(from, home(), calm() ? 1 : out((now()-t0)/320)) : phase === 'snap' ? mix(from, goal(id), calm() ? 1 : soft((now()-t0)/FLY)) : home();
    function draw() {
      if (!id) return; const t = now(), z = goal(id), h = home(), age = t-t0;
      if (phase === 'snap' && (calm() || age >= FLY)) { phase = 'rest'; t0 = t; landed(id, z); }
      if (phase === 'rest') { if (t-t0 < REST) return; const all = list(); if (all.length) return show(all[0]); stop(); done?.(); return refresh(); }
      const dusk = g.createLinearGradient(0, h.y-h.size*.95, 0, h.y-h.size*.3); dusk.addColorStop(0, 'rgba(1,9,12,0)'); dusk.addColorStop(1, 'rgba(1,9,12,.86)'); g.fillStyle = dusk; g.fillRect(-2600, h.y-h.size*.95, 6224, H());
      // its place, waiting
      const beat = calm() ? .5 : .5+.5*Math.sin(t/240), r = z.size*(.56+.04*beat); g.save(); g.globalCompositeOperation = 'lighter'; const glow = g.createRadialGradient(z.x, z.y, r*.2, z.x, z.y, r*1.35); glow.addColorStop(0, `rgba(255,214,110,${.34+.2*beat})`); glow.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = glow; g.fillRect(z.x-r*1.4, z.y-r*1.4, r*2.8, r*2.8); g.restore();
      g.save(); g.strokeStyle = '#ffe49a'; g.lineWidth = 6; g.setLineDash([20, 15]); g.lineDashOffset = calm() ? 0 : -t/40; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 8; D.round(g, z.x-r, z.y-r, 2*r, 2*r, r*.32); g.stroke(); g.restore();
      const p = where(), k = phase === 'show' && !calm() ? spring(age/560) : 1, wag = t-shook < 420 && !calm() ? Math.sin((t-shook)/28)*.09*(1-(t-shook)/420) : 0, still = phase === 'show' || phase === 'back' && age > 320;
      if (still) { F.rays(h.x, h.y, h.size*.95, .75*soft(age/300), undefined, .45); if (t-idle > IDLE && !calm()) { const u = ((t-idle-IDLE)%LOOP)/LOOP, go = soft(u/.62), ghost = mix(h, z, go); if (u < .8) { g.save(); g.globalAlpha = .5*Math.min(1, u*8, (.8-u)*8); paint(id, ghost.x, ghost.y, ghost.size); g.restore(); } } }
      g.save(); g.translate(p.x, p.y); g.rotate(wag+(still && !calm() ? Math.sin(t/700)*.03 : 0)); g.scale(k, k); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = phase === 'held' ? 34 : 18; g.shadowOffsetY = phase === 'held' ? 26 : 10; paint(id, 0, 0, p.size); g.restore();
      F.fitText(title(id), 512, h.y-h.size/2-22, 46, 900, '#ffd65c'); F.fitText(name(id), 512, low()-146, 56, 900); const left = list().length-1; F.fitText(hint + (left > 0 ? '  ' + left + ' more to go.' : ''), 512, low()-88, 34, 920, '#cfe3dc'); F.teal(aside, 512, low(), 470);
    }
    // The finger drags it; a keyboard or a screen reader has a button that puts it in its place.
    function place() { if (!id || phase === 'snap' || phase === 'rest') return; const h = home(); button('Put away: ' + name(id), h.x-h.size/2, h.y-h.size/2, h.size, h.size, e => { if (e.detail === 0 && phase !== 'held') settle(); }); button(aside, 277, low()-48, 470, 96, () => { if (hold) return; sfx('tap'); const k = id; stop(); setAside(k); refresh(); }); }
    return {start, stop, down, move, up, draw, place, get on() { return Boolean(id); }, get id() { return id; }, get flying() { return phase === 'snap' ? id : null; }, get state() { return id && {id, phase, at:where(), goal:goal(id)}; }};
  }
  return {create};
})();
