/* The placard robot: brows, eyes, hands and body move separately. Presentation only; it reads the session, never changes it. */
const workshopRobot = (() => {
  const X = 560, Y = 90, S = 360;                       // stage rectangle shared by every robot sprite
  const EYES = {l:[724.6,181.3,17.6,20.6,-.1], r:[769.6,194.6,18.8,21.4,-.07]};
  const PUPIL = {l:[-4.6,9.4,7.6], r:[-7.6,9,7.8]};     // resting offset and size: looking down at the board
  const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b-a)*t;
  const smooth = t => { t = clamp(t); return t*t*(3-2*t); }, hump = t => Math.sin(Math.PI*clamp(t))**2;

  const LET_GO = 240, DROP = 620, GONE = 950;            // his exit, in ms after the grief
  function mode(snap) {
    if (snap.state === 'won' || snap.state === 'failed') return snap.state;
    return snap.state === 'playing' ? 'watching' : 'idle';
  }
  // 0 = relaxed with a full clock, 1 = terrified in the last seconds. It climbs the whole way down, sooner on a longer clock.
  function worry(snap, total) {
    if (snap.state !== 'playing' && snap.state !== 'failed') return 0;
    const left = snap.seconds/total, panic = Math.min(12, total*.3), late = clamp((panic-snap.seconds)/(panic*.75));
    return clamp(Math.max(.72*smooth((.85-left)/.7), .72+.28*late - (late > 0 ? 0 : 1)));
  }
    // `hold`: how long he grieves in plain sight after time runs out. `wait`: how long the player has been thinking before the first move.
  function pose(state, age, level, look, calm, {hold=0, wait=0}={}) {
    const p = {x:0, y:0, angle:0, scale:1, browY:lerp(4,-8,level), browA:lerp(-15,24,level), open:lerp(.94,1.12,level),
      pupil:lerp(1.08,.74,level), lookX:0, lookY:0, topA:0, sideA:0, topY:0, sideX:0, sideY:0, behind:false, lid:0, sweat:0, tear:0, mouth:-.55*clamp((level-.35)/.5)};
    if (state === 'failed') {                             // a start, then grief while the stars fall. Then he lets go, hangs in the air for a moment, and drops behind the placard
      if (calm) return Object.assign(p, {hidden:true, y:112, browA:27, mouth:-1});
      const start = hump(age/320), grief = smooth((age-180)/520), t = age-hold, free = smooth(t/LET_GO), over = smooth((t-LET_GO)/260), fall = Math.max(0, t-DROP)/1000, sob = grief*Math.sin(age/150)*(1-free);
      if (look) { p.lookX = clamp(look[0],-1,1)*grief; p.lookY = clamp(look[1],-1,1)*grief; }
      if (t > 0) { p.lookX *= 1-free; p.lookY = lerp(p.lookY, .7, free); }
      // Both hands come clear of the placard's edges before anything passes behind it, so from then on the placard hides him whole.
      return Object.assign(p, {x:-124*over, y:-9*start + 13*grief + 1.2*sob - 30*over + 1700*fall*fall, angle:-.045*grief*(1-over) + .006*sob, scale:lerp(1,.94,over), hidden:t >= GONE, behind:t >= LET_GO, falling:t >= DROP, leaving:t > 0,
        topY:-64*free, sideX:72*free, sideY:-52*free, topA:-.12*start - .3*free + .16*Math.sin(t/38)*over, sideA:.12*start + .3*free + .16*Math.sin(t/38)*over, browY:lerp(-9,1,grief), browA:lerp(24,33,grief), open:lerp(1.2,.98,grief) + .2*free, pupil:lerp(.62,1.02,grief) - .35*free, lid:.2*grief*(1-free), mouth:lerp(-.3,-1,grief), tear:grief > .6 && t < 0 ? ((age-500)%1150)/1150 : 0});
    }
    if (state === 'won') {
      const t = calm ? 1 : clamp(age/1400), b = t === 1 ? 0 : Math.sin(3*Math.PI*t)**2;
      return Object.assign(p, {y:-6*b, angle:.03*Math.sin(6*Math.PI*t), browY:-6, browA:-4, open:1.02, pupil:1.15, topY:-5*b, sideY:-4*b, topA:-.1*b, sideA:.1*b, lid:.12, mouth:1});
    }
    if (look) { p.lookX = clamp(look[0],-1,1); p.lookY = clamp(look[1],-1,1); }
    if (calm) return p;
    const beat = age % 3700, shake = clamp((level-.72)/.28);
    if (beat > 3480) p.lid = hump((beat-3480)/200);
    if (state === 'idle' && wait > 0) return eager(p, wait);
    if (level > .3) {                                     // nervous fingers, faster as time goes
      const tap = Math.sin(age/lerp(330,95,level));
      p.topA = .05*level*tap; p.sideA = -.05*level*Math.sin(age/lerp(390,110,level)); p.topY = -1.5*level*Math.max(0,tap);
      p.browY += .8*level*tap;
    } else { const breathe = Math.sin(age/900); p.y = breathe*.9; }
    if (shake > 0) { p.x = Math.sin(age/23)*1.5*shake; p.angle = Math.sin(age/31)*.008*shake; }
    p.sweat = level > .62 ? (age % 1500)/1500 : 0;
    return p;
  }
  // No block touched yet: he cannot wait. He studies the board, drums his fingers, bounces, looks at you, and starts over, a little keener each time.
  const BEATS = 7600;
  function eager(p, wait) {
    const t = wait % BEATS, keen = Math.min(1.35, 1 + .12*Math.floor(wait/BEATS)), span = (a, b, soft=260) => smooth((t-a)/soft)*(1-smooth((t-b+soft)/soft));
    const study = span(0,2100), drum = span(1900,3900), bounce = span(3800,5500,200), ask = span(5300,7200);
    const beat = Math.sin(t/62), hop = Math.abs(Math.sin((t-3800)/1500*Math.PI*3.5));
    p.y += keen*(13*study - 25*bounce*hop - 9*ask); p.x += keen*(-12*study + 6*ask); p.angle += keen*(-.1*study + .02*Math.sin(t/260)*drum + .05*Math.sin((t-3800)/1500*Math.PI*3.5)*bounce + .08*ask);
    p.lookX = -.9*study + 1.2*Math.sin((t-300)/330)*study - .3*drum + .15*ask; p.lookY = .75*study + .2*drum - .55*ask - .3*bounce;
    p.browY += -5*bounce - 7*ask - 2*study; p.browA += 7*study + 4*drum*Math.sin(t/240) - 9*ask; p.open += .07*bounce + .07*ask; p.pupil += .1*(bounce+ask); p.mouth = .9*Math.max(bounce, ask);
    p.topY = -7*drum*Math.max(0,beat) + keen*(18*bounce*hop - 9*study + 5*ask); p.topA = .13*drum*beat; p.sideY = -7*drum*Math.max(0,-beat) + keen*(18*bounce*hop - 9*study + 5*ask); p.sideA = -.13*drum*beat;   // the hands keep hold of the placard while he bounces
    if (t > 2060 && t < 2240) p.lid = hump((t-2060)/180); if (t > 6350 && t < 6530) p.lid = hump((t-6350)/180);
    return p;
  }
  // Tapped: a quick turn of his own on top of whatever he is doing, `u` running from 0 to 1. His hands stay on the placard when he jumps.
  const POKES = {
    giggle:[1250, (p, u, k) => { p.angle += .045*Math.sin(u*46)*k; p.y -= 7*Math.abs(Math.sin(u*23))*k; p.topY += 7*Math.abs(Math.sin(u*23))*k; p.sideY += 7*Math.abs(Math.sin(u*23))*k; p.lid = Math.max(p.lid, k); p.mouth = lerp(p.mouth, 1, k); p.browY -= 5*k; }],
    jump:[950, (p, u, k) => { const h = 34*Math.sin(Math.PI*clamp(u/.42)) + 9*Math.sin(Math.PI*clamp((u-.42)/.26)); p.y -= h; p.topY += h*.9; p.sideY += h*.9; p.open += .2*k; p.pupil -= .32*k; p.browY -= 12*k; p.lookX *= 1-k; p.lookY = lerp(p.lookY, -.4, k); p.mouth = lerp(p.mouth, .8, k); }],
    wave:[1500, (p, u, k) => { p.sideX += 66*k; p.sideY -= 92*k; p.sideA += k*(.25+.42*Math.sin(u*30)); p.angle += .045*k; p.mouth = lerp(p.mouth, 1, k); p.lookX = lerp(p.lookX, -.2, k); p.lookY = lerp(p.lookY, -.5, k); p.browY -= 5*k; }],
    wink:[1100, (p, u, k) => { p.wink = smooth((u-.22)/.1)*(1-smooth((u-.62)/.12)); p.angle -= .05*k; p.mouth = lerp(p.mouth, 1, k); p.browY -= 3*k; p.lookX = lerp(p.lookX, -.3, k); p.lookY = lerp(p.lookY, -.4, k); }],
    cheer:[1500, (p, u, k) => { const h = Math.abs(Math.sin(u*Math.PI*3))*26*k, arms = .5+.5*Math.sin(u*38); p.y -= h; p.topY += h*.4-46*k; p.sideY += h*.4-78*k; p.sideX += 60*k; p.topA -= (.12+.16*arms)*k; p.sideA += (.18+.3*arms)*k; p.angle += .05*Math.sin(u*19)*k; p.mouth = lerp(p.mouth, 1, k); p.browY -= 8*k; p.lookX *= 1-k; p.lookY = lerp(p.lookY, -.5, k); }],
    nod:[1400, (p, u, k) => { const n = Math.sin(u*Math.PI*5); p.y += 9*n*k; p.topY -= 9*n*k; p.sideY -= 9*n*k; p.lookX *= 1-k; p.lookY = lerp(p.lookY, -.35+.3*n, k); p.mouth = lerp(p.mouth, .9, k); p.browY -= 5*k; }],
    shiver:[1300, (p, u, k) => { p.x += 3.4*Math.sin(u*150)*k; p.angle += .012*Math.sin(u*120)*k; p.browA = lerp(p.browA, 24, k); p.mouth = lerp(p.mouth, -.7, k); p.open += .06*k; p.pupil -= .2*k; }]};
  // When time has run out or she starts over: how he moves, what he says, his voice. They take turns, all forty of them.
  const PEP = [
    ['wave','That one was just practice!','bot_yay'], ['cheer','You’ve got this. I can feel it in my gears!','bot_go'], ['wink','Every try makes you smarter.','bot_think'], ['cheer','Shake it off! Fresh start!','bot_yay'],
    ['giggle','Oops happens. Even to robots.','bot_giggle'], ['wave','I believe in you. Beep boop!','bot_love'], ['jump','Ooh, this is going to be a good one!','bot_wow'], ['wink','New plan! I love new plans.','bot_think'],
    ['nod','Deep breath. We’ll get it together.','bot_hum'], ['cheer','Another round! Ding ding!','bot_go'], ['wave','Tricky one! Good thing it’s you.','bot_hey'], ['giggle','I’ve dropped bolts harder than that.','bot_giggle'],
    ['wink','Toymakers never give up.','bot_yay'], ['cheer','Go team! That’s you and me.','bot_go'], ['nod','Slow and steady. We’ll find the way out.','bot_hum'], ['wave','You’re my favorite puzzle solver.','bot_love'],
    ['jump','Again, again! This is fun!','bot_tickle'], ['wink','Psst. You’re better at this than I am.','bot_think'], ['cheer','My bolts are tingling. This is the one!','bot_yay'], ['giggle','Nobody gets them all the first time.','bot_giggle'],
    ['cheer','Round two! I brought confetti!','bot_yay'], ['wink','That puzzle got lucky. Just once.','bot_think'], ['nod','Rest your thumbs. Then we go again.','bot_hum'], ['wave','I saw that! You were so close!','bot_hey'],
    ['giggle','I tripped on a button once. True story.','bot_giggle'], ['cheer','Gears oiled. Bolts tight. Let’s go!','bot_go'], ['wave','Win or lose, I like playing with you.','bot_love'], ['jump','Wait! I think you’ve almost cracked it!','bot_wow'],
    ['wink','Pro tip: blink. I always forget to.','bot_think'], ['nod','Big puzzles are just small moves.','bot_hum'], ['cheer','Wind me up! We’re going back in!','bot_yay'], ['giggle','The blocks are giggling. Show them!','bot_giggle'],
    ['wave','Chin up, champ. I saved your seat.','bot_love'], ['wink','Now you know all its tricks.','bot_think'], ['jump','Ooh! Ooh! Try it one more time!','bot_tickle'], ['nod','No rush to be perfect. Just have fun.','bot_hum'],
    ['cheer','Three cheers for trying again!','bot_yay'], ['giggle','Even my toaster cousin burns toast.','bot_giggle'], ['wave','High five! Mind the metal fingers.','bot_hey'], ['wink','Comebacks are your specialty.','bot_go']];
  function create() {
    let state = null, entered = 0, shown = null, last = 0, drawn = null, touched = null;
    const poke = (kind, now) => { touched = {kind, t0:now}; };
    function bend(p, now, calm) { if (!touched) return p; const [ms, act] = POKES[touched.kind], u = (now-touched.t0)/ms; if (u >= 1 || state === 'failed') { touched = null; return p; } const q = {...p}; act(q, calm ? .3 : u, calm ? .6 : smooth(u/.14)*(1-smooth((u-.8)/.2))); return q; }
    function update(snap, total, {now, look=null, calm=false, hold=0, wait=0}) {
      const next = mode(snap); if (next !== state) { state = next; entered = now; }
      if (snap.suspended && drawn && state !== 'failed') { last = now; return drawn; }
      const goal = pose(state, now-entered, worry(snap, total), look, calm, {hold, wait});
      // Ease between moods so nothing snaps.
      const k = !shown || calm || goal.leaving ? 1 : 1 - Math.exp(-Math.max(0, now-last)/90); last = now;
      shown = shown && k < 1 ? Object.fromEntries(Object.entries(goal).map(([n, v]) => [n, typeof v === 'number' && !['sweat','lid','tear'].includes(n) ? lerp(shown[n] ?? v, v, k) : v])) : {...goal};
      return drawn = bend(shown, now, calm);
    }
    return {update, poke, get state() { return state; }, get pose() { return drawn; }};
  }
  // His arms, drawn from the shoulder to wherever the hand is, so a hand is never left floating.
  const joint = (x, y, px, py, dx, dy, a) => [px+dx + Math.cos(a)*(x-px) - Math.sin(a)*(y-py), py+dy + Math.sin(a)*(x-px) + Math.cos(a)*(y-py)];
  function limb(g, from, to, bend, colours) {
    const [ax, ay] = from, [bx, by] = to, len = Math.hypot(bx-ax, by-ay) || 1, out = bend*Math.max(.25, 1-len/150);
    const ex = (ax+bx)/2 + (by-ay)/len*out, ey = (ay+by)/2 - (bx-ax)/len*out;            // the elbow
    g.save(); g.lineCap = g.lineJoin = 'round';
    for (const [w, c] of colours) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ex, ey); g.lineTo(bx, by); g.stroke(); }
    g.fillStyle = '#2f7276'; g.strokeStyle = '#102a2c'; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, colours[0][0]*.55, 0, 7); g.fill(); g.stroke(); g.restore();
  }
  const STEEL = [[16,'#1d1610'],[12,'#777b7d'],[4,'#c3c7c8']], TEAL = [[15,'#0f2426'],[11,'#21575b'],[4,'#3f8a8d']];
  const hands = (g, art, p) => { part(g, art.robot_top, 698, 217, 0, p.topY, p.topA); part(g, art.robot_side, 790, 316, p.sideX, p.sideY, p.sideA); };
  // While he falls nothing of him shows outside the placard's lower half, whose right corner curves in.
  const cover = g => { g.beginPath(); g.moveTo(-600, -400); g.lineTo(1624, -400); g.lineTo(1624, 318); g.lineTo(768, 318); g.lineTo(738, 372); g.lineTo(716, 412); g.lineTo(-600, 412); g.closePath(); g.clip(); };
  const whole = (g, p) => { g.translate(784+p.x, 250+p.y); g.rotate(p.angle); g.scale(p.scale, p.scale); g.translate(-784, -250); };
  function part(g, img, px, py, dx, dy, a) { g.save(); g.translate(px+dx, py+dy); g.rotate(a); g.translate(-px, -py); g.drawImage(img, X, Y, S, S); g.restore(); }
  function back(g, art, p, baked) {
    if (p.hidden) return;
    g.save(); if (p.falling) cover(g); whole(g, p);
    limb(g, [714,236], joint(704,220, 698,217, 0,p.topY,p.topA), -7, TEAL);
    baked(g, 'robot', [X,Y,S,S], q => { q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 32; q.shadowOffsetX = 10; q.shadowOffsetY = 16; q.drawImage(art.robot_torso, X, Y, S, S); });
    limb(g, [791,279], joint(793,319, 790,316, p.sideX,p.sideY,p.sideA), 9, STEEL);
    for (const k of ['l','r']) {
      const [x,y,rx,ry,a] = EYES[k], [ox,oy,r] = PUPIL[k];
      g.save(); g.translate(x, y); g.scale(1+(p.open-1)*.5, p.open); g.translate(-x, -y);
      g.drawImage(art['robot_eye_'+k], X, Y, S, S);
      g.beginPath(); g.ellipse(x, y, rx-1.6, ry-1.6, a, 0, 7); g.clip();
      const cx = x+ox+p.lookX*5, cy = y+oy+p.lookY*4-(p.pupil < 1 ? (1-p.pupil)*8 : 0), R = r*p.pupil;
      g.fillStyle = '#0d0b0b'; g.beginPath(); g.ellipse(cx, cy, R*.95, R*1.08, a, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx-R*.12, cy-R*.5, R*.25, 0, 7); g.fill();
      const lid = k === 'r' ? Math.max(p.lid, p.wink ?? 0) : p.lid; if (lid > 0) {                                            // a rounded tin lid; shut all the way, the seam curls up into a smile
        const edge = y-ry-2+(2*ry+4)*lid, v = g.createRadialGradient(x-rx*.25, y-ry*.45, 1, x, y, ry*1.35); v.addColorStop(0, '#79bdbb'); v.addColorStop(.5, '#4c9496'); v.addColorStop(1, '#2b6468'); g.fillStyle = v; g.fillRect(x-rx-2, y-ry-2, 2*rx+4, (2*ry+4)*lid);
        g.strokeStyle = '#0f2f32'; g.lineCap = 'round'; const shut = smooth((lid-.72)/.28); g.lineWidth = 1.6+2.2*shut; g.beginPath(); if (shut > 0) { const by = lerp(edge, y+ry*.34, shut), w = lerp(rx+2, rx*.78, shut); g.moveTo(x-w, by); g.quadraticCurveTo(x, by-ry*1.05*shut, x+w, by); } else { g.moveTo(x-rx-2, edge); g.lineTo(x+rx+2, edge); } g.stroke(); }
      g.restore();
    }
    // Inner ends rise and outer ends fall as he worries.
    part(g, art.robot_brow_l, 729, 150, 0, p.browY, -p.browA*Math.PI/180);
    part(g, art.robot_brow_r, 779, 164, 0, p.browY, p.browA*Math.PI/180);
    if (Math.abs(p.mouth) > .08) {                        // no mouth at rest, as in the artwork; it shows with a feeling
      g.save(); g.translate(739, 221.5); g.rotate(.27); g.globalAlpha = Math.min(1, Math.abs(p.mouth)*1.8); g.lineCap = 'round'; const bow = q => { g.beginPath(); g.moveTo(-10.5, q - 3.2*p.mouth); g.quadraticCurveTo(0, q + 6.5*p.mouth, 10.5, q - 3.2*p.mouth); g.stroke(); };
      g.strokeStyle = 'rgba(170,225,220,.55)'; g.lineWidth = 3; bow(1.6); g.strokeStyle = '#0b2628'; g.lineWidth = 3.4; bow(0); g.restore();
    }
    if (p.tear > 0) for (const [x, y, lag] of [[721,199,0],[771,214,.45]]) {
      const t = (p.tear+lag)%1, r = 4.6*Math.min(1, t*5), Y = y+58*t*t; g.save(); g.globalAlpha = Math.min(1, (1-t)*3); const v = g.createLinearGradient(0, Y-9, 0, Y+6); v.addColorStop(0, '#e9f8ff'); v.addColorStop(1, '#69bdf2'); g.fillStyle = v;
      g.beginPath(); g.moveTo(x, Y-r*2.1); g.quadraticCurveTo(x+r*1.5, Y+r*.2, x, Y+r); g.quadraticCurveTo(x-r*1.5, Y+r*.2, x, Y-r*2.1); g.fill(); g.restore(); }
    if (p.sweat > 0) { const t = p.sweat, y = 140+t*46; g.globalAlpha = Math.min(1, (1-t)*3); g.fillStyle = '#a9e2ff';
      g.beginPath(); g.moveTo(814, y-11); g.quadraticCurveTo(822, y+2, 814, y+6); g.quadraticCurveTo(806, y+2, 814, y-11); g.fill(); }
    if (p.behind) hands(g, art, p);
    g.restore();
  }
  function front(g, art, p) {
    if (p.hidden || p.behind) return;
    g.save(); whole(g, p);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 7; g.shadowOffsetY = 4;
    hands(g, art, p);
    g.restore();
  }
  return {create, back, front, worry, pose, mode, POKES:Object.keys(POKES), PEP, LET_GO, DROP, GONE};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = workshopRobot;
