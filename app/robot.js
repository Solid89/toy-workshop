/* The placard robot: brows, eyes, hands and body move separately. Presentation only; it reads the session, never changes it. */
const workshopRobot = (() => {
  const X = 560, Y = 90, S = 360;                       // stage rectangle shared by every robot sprite
  const EYES = {l:[724.6,181.3,17.6,20.6,-.1], r:[769.6,194.6,18.8,21.4,-.07]};
  const PUPIL = {l:[-4.6,9.4,7.6], r:[-7.6,9,7.8]};     // resting offset and size: looking down at the board
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b-a)*t;
  const smooth = t => { t = clamp(t); return t*t*(3-2*t); }, hump = t => Math.sin(Math.PI*clamp(t))**2;

  function mode(snap) {
    if (snap.state === 'won' || snap.state === 'failed') return snap.state;
    return snap.state === 'playing' ? 'watching' : 'idle';
  }
  // 0 = relaxed with a full clock, 1 = terrified in the last seconds. It climbs the whole way down.
  function worry(snap, total) {
    if (snap.state !== 'playing' && snap.state !== 'failed') return 0;
    const left = snap.seconds/total, late = clamp((12-snap.seconds)/9);
    return clamp(Math.max(.72*smooth((.85-left)/.7), .72+.28*late - (late > 0 ? 0 : 1)));
  }
  function pose(state, age, level, look, calm) {
    const p = {x:0, y:0, angle:0, scale:1, hands:1, browY:lerp(4,-8,level), browA:lerp(-15,24,level), open:lerp(.94,1.12,level),
      pupil:lerp(1.08,.74,level), lookX:0, lookY:0, topA:0, sideA:0, topY:0, sideY:0, lid:0, sweat:0};
    if (state === 'failed') {                             // lets go, drops, and is gone behind the placard
      const t = calm ? 1 : age/900, dip = smooth((t-.16)/.84), flinch = calm ? 0 : hump(t/.3);
      Object.assign(p, {x:-178*dip, y:lerp(0,112,dip) - 7*flinch, angle:-.1*dip, scale:lerp(1,.68,dip), hands:1-smooth((t-.1)/.28), hidden:t >= 1,
        topA:-.25*smooth(t*3), sideA:.25*smooth(t*3), browY:-9, browA:27, open:1.16, pupil:.66});
      return p;
    }
    if (state === 'won') {
      const t = calm ? 1 : clamp(age/1400), b = t === 1 ? 0 : Math.sin(3*Math.PI*t)**2;
      return Object.assign(p, {y:-6*b, angle:.03*Math.sin(6*Math.PI*t), browY:-6, browA:-4, open:1.02, pupil:1.15, topY:-5*b, sideY:-4*b, topA:-.1*b, sideA:.1*b, lid:.12});
    }
    if (look) { p.lookX = clamp(look[0],-1,1); p.lookY = clamp(look[1],-1,1); }
    if (calm) return p;
    const beat = age % 3700, shake = clamp((level-.72)/.28);
    if (beat > 3480) p.lid = hump((beat-3480)/200);
    if (level > .3) {                                     // nervous fingers, faster as time goes
      const tap = Math.sin(age/lerp(330,95,level));
      p.topA = .05*level*tap; p.sideA = -.05*level*Math.sin(age/lerp(390,110,level)); p.topY = -1.5*level*Math.max(0,tap);
      p.browY += .8*level*tap;
    } else { const breathe = Math.sin(age/900); p.y = breathe*.9; }
    if (shake > 0) { p.x = Math.sin(age/23)*1.5*shake; p.angle = Math.sin(age/31)*.008*shake; }
    p.sweat = level > .62 ? (age % 1500)/1500 : 0;
    return p;
  }
  function create() {
    let state = null, entered = 0, shown = null, last = 0, drawn = null;
    function update(snap, total, {now, look=null, calm=false}) {
      const next = mode(snap); if (next !== state) { state = next; entered = now; }
      if (snap.suspended && drawn && state !== 'failed') { last = now; return drawn; }
      const goal = pose(state, now-entered, worry(snap, total), look, calm);
      // Ease between moods so nothing snaps; the retreat already carries its own timing.
      const k = !shown || calm || state === 'failed' ? 1 : 1 - Math.exp(-Math.max(0, now-last)/90); last = now;
      shown = shown && k < 1 ? Object.fromEntries(Object.entries(goal).map(([n, v]) => [n, typeof v === 'number' && !['sweat','lid'].includes(n) ? lerp(shown[n] ?? v, v, k) : v])) : {...goal};
      return drawn = shown;
    }
    return {update, get state() { return state; }, get pose() { return drawn; }};
  }
  const whole = (g, p) => { g.translate(784+p.x, 250+p.y); g.rotate(p.angle); g.scale(p.scale, p.scale); g.translate(-784, -250); };
  function part(g, img, px, py, dx, dy, a) { g.save(); g.translate(px+dx, py+dy); g.rotate(a); g.translate(-px, -py); g.drawImage(img, X, Y, S, S); g.restore(); }
  function back(g, art, p, baked) {
    if (p.hidden) return;
    g.save(); whole(g, p);
    baked(g, 'robot', [X,Y,S,S], q => { q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 32; q.shadowOffsetX = 10; q.shadowOffsetY = 16; q.drawImage(art.robot_body, X, Y, S, S); });
    for (const k of ['l','r']) {
      const [x,y,rx,ry,a] = EYES[k], [ox,oy,r] = PUPIL[k];
      g.save(); g.translate(x, y); g.scale(1+(p.open-1)*.5, p.open); g.translate(-x, -y);
      g.drawImage(art['robot_eye_'+k], X, Y, S, S);
      g.beginPath(); g.ellipse(x, y, rx-1.6, ry-1.6, a, 0, 7); g.clip();
      const cx = x+ox+p.lookX*5, cy = y+oy+p.lookY*4-(p.pupil < 1 ? (1-p.pupil)*8 : 0), R = r*p.pupil;
      g.fillStyle = '#0d0b0b'; g.beginPath(); g.ellipse(cx, cy, R*.95, R*1.08, a, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx-R*.12, cy-R*.5, R*.25, 0, 7); g.fill();
      if (p.lid > 0) { g.fillStyle = '#4a9395'; g.fillRect(x-rx-2, y-ry-2, 2*rx+4, (2*ry+4)*p.lid); g.fillStyle = '#1d4a4d'; g.fillRect(x-rx-2, y-ry-2+(2*ry+4)*p.lid, 2*rx+4, 1.6); }
      g.restore();
    }
    // Inner ends rise and outer ends fall as he worries.
    part(g, art.robot_brow_l, 729, 150, 0, p.browY, -p.browA*Math.PI/180);
    part(g, art.robot_brow_r, 779, 164, 0, p.browY, p.browA*Math.PI/180);
    if (p.sweat > 0) { const t = p.sweat, y = 140+t*46; g.globalAlpha = Math.min(1, (1-t)*3); g.fillStyle = '#a9e2ff';
      g.beginPath(); g.moveTo(814, y-11); g.quadraticCurveTo(822, y+2, 814, y+6); g.quadraticCurveTo(806, y+2, 814, y-11); g.fill(); }
    g.restore();
  }
  function front(g, art, p) {
    if (p.hidden || p.hands <= 0) return;
    g.save(); whole(g, p); g.globalAlpha = p.hands;
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 7; g.shadowOffsetY = 4;
    part(g, art.robot_top, 698, 217, 0, p.topY, p.topA); part(g, art.robot_side, 790, 316, 0, p.sideY, p.sideA);
    g.restore();
  }
  return {create, back, front, worry, pose, mode};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = workshopRobot;
