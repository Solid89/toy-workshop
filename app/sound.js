/* Every effect is synthesised from the workshop's own noises: ratchets, music boxes, springs, ice and sand.
   Nothing to download or license. */
const workshopSound = (() => {
  let ctx = null, out = null, settings = {sound:true, haptics:true};
  const hiss = new WeakMap();
  // The bench of tools each effect is built from. `at` is seconds from the start of the effect.
  function bench(q, dest, t0) {
    const env = (level, len, at, attack) => { const g = q.createGain(), t = t0 + at; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, .17*level), t+attack); g.gain.exponentialRampToValueAtTime(.0001, t+Math.max(len, attack+.01)); g.connect(dest); return g; };
    const tone = (f, len, {to, type='triangle', level=1, at=0, attack=.006, wobble=0, rate=6}={}) => {
      const o = q.createOscillator(), t = t0 + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t+len);
      if (wobble) { const l = q.createOscillator(), d = q.createGain(); l.frequency.value = rate; d.gain.setValueAtTime(wobble, t); d.gain.exponentialRampToValueAtTime(Math.max(.01, wobble*.15), t+len); l.connect(d).connect(o.frequency); l.start(t); l.stop(t+len+.03); }
      o.connect(env(level, len, at, attack)); o.start(t); o.stop(t+len+.03); return o; };
    const noise = (len, {freq=2000, to, q:sharp=1, type='bandpass', level=1, at=0, attack=.003}={}) => {
      if (!hiss.has(q)) { const b = q.createBuffer(1, q.sampleRate, q.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = s*48271%2147483647; d[i] = s/1073741823.5 - 1; } hiss.set(q, b); }
      const n = q.createBufferSource(), f = q.createBiquadFilter(), t = t0 + at; n.buffer = hiss.get(q); n.loop = true; f.type = type; f.Q.value = sharp; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t+len);
      n.connect(f).connect(env(level, len, at, attack)); n.start(t, at*7%.9); n.stop(t+len+.03); };
    const bell = (f, at=0, level=1, len=.8) => { for (const [m, l, d] of [[1,1,1],[2.76,.3,.5],[5.4,.13,.25]]) tone(f*m, len*d, {type:'sine', level:level*l, at, attack:.003}); };
    const click = (at, f=2600, level=.8) => { noise(.02, {freq:f, q:4, level, at}); tone(f*.32, .02, {type:'square', level:level*.18, at}); };
    const whistle = (at, len) => { for (const f of [587,740,880]) tone(f*.97, len, {to:f, type:'sine', level:.5, at, attack:.04, wobble:5, rate:11}); noise(len, {freq:1900, q:.8, level:.22, at, attack:.03}); };
    const horn = (f, to, at, len, level=.8) => { const o = q.createOscillator(), w = q.createBiquadFilter(), t = t0 + at; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t+len);
      w.type = 'lowpass'; w.Q.value = 5; w.frequency.setValueAtTime(300, t); w.frequency.exponentialRampToValueAtTime(1150, t+len*.35); w.frequency.exponentialRampToValueAtTime(260, t+len); o.connect(w).connect(env(level, len, at, .04)); o.start(t); o.stop(t+len+.03); };
    return {tone, noise, bell, click, whistle, horn};
  }
  const EFFECTS = {
    pick:b => b.tone(520, .05), tick:b => b.tone(260, .03, {type:'square', level:.25}), bump:b => b.tone(110, .09, {type:'sine'}), tap:b => b.tone(440, .04), warn:b => b.tone(880, .06, {type:'square', level:.35}),
    // drawn into the chute, then a small chime
    exit:b => { b.tone(280, .13, {to:760, type:'sine', level:.8}); b.noise(.12, {freq:500, to:2400, level:.35}); b.bell(784, .11, .75, .35); },
    // the toy is wound up, plays its music box, and the workshop train answers
    win:b => { for (let i = 0; i < 6; i++) b.click(i*.045, 1500+i*260, .7); [[523,.3],[659,.42],[784,.54],[1047,.66],[784,.8],[1047,.9],[1319,1]].forEach(([f, at]) => { b.bell(f, at, .8, .6); }); b.tone(262, .5, {at:.3, level:.5}); b.tone(392, .6, {at:.66, level:.5}); b.whistle(1.22, .12); b.whistle(1.4, .42); },
    // the clockwork slows, its spring lets go, and a tired cuckoo calls
    fail:b => { let at = 0; for (let i = 0; i < 6; i++) { b.click(at, 2300-i*270, .9); at += .07 + i*.028; } b.tone(330, .85, {to:62, type:'triangle', level:1, at, wobble:90, rate:15}); b.noise(.25, {freq:900, to:200, level:.5, at}); b.tone(494, .24, {type:'sine', level:.8, at:at+.72, attack:.03}); b.tone(370, .55, {to:311, type:'sine', level:.8, at:at+1, attack:.03}); b.tone(70, .25, {type:'sine', level:1, at:at+1.5}); },
    // frost races across the glass
    freeze:b => { b.noise(1.1, {freq:500, to:3800, q:1.5, level:.55, attack:.35}); for (let i = 0; i < 16; i++) b.noise(.018, {freq:4200+i*37%9*420, q:7, level:.9, at:.05+i*.041+(i*7%5)*.011}); [1568,2093,2637,3136,4186].forEach((f, i) => b.bell(f, .16+i*.09, .32, .9)); b.tone(98, .5, {type:'sine', level:.6}); },
    // cracks, then drips running faster and a warm breath
    thaw:b => { for (let i = 0; i < 5; i++) b.noise(.03, {freq:2600-i*240, q:3, level:.9, at:i*.055}); for (let i = 0; i < 13; i++) { const f = 620+i*271%700; b.tone(f, .055, {to:f*1.75, type:'sine', level:.65, at:.3+i*.125-(i*i)*.0018}); } b.noise(1.3, {freq:900, to:420, q:.7, level:.2, at:.3, attack:.4}); for (const f of [262,330,392]) b.tone(f, 1.2, {type:'sine', level:.22, at:.6, attack:.5}); },
    melt:b => { for (let i = 0; i < 4; i++) b.noise(.025, {freq:3400-i*420, q:3, level:1, at:i*.035}); b.tone(820, .07, {to:1500, type:'sine', level:.6, at:.17}); b.tone(660, .07, {to:1200, type:'sine', level:.5, at:.27}); },
    // whoosh, thunk, ring, and the pieces settling
    hammer:b => { b.noise(.13, {freq:350, to:2200, level:.7, attack:.09}); b.tone(170, .22, {to:44, type:'sine', level:1.7, at:.13}); b.noise(.1, {freq:900, type:'lowpass', level:1.5, at:.13}); [1130,1790,2710].forEach((f, i) => b.tone(f, .3-i*.07, {type:'sine', level:.32, at:.13})); for (let i = 0; i < 8; i++) b.tone(520+i*137%430, .035, {type:'triangle', level:.55-.05*i, at:.27+i*.055+(i%3)*.013}); },
    // sand pouring back up while the dial counts quickly upward
    sand:b => { b.noise(.95, {freq:3000, to:6800, q:.9, level:.6, attack:.08}); for (let i = 0; i < 15; i++) { b.click(.04+i*.058, 1500+i*150, .5); b.tone(330*2**(i/12), .05, {level:.38, at:.04+i*.058}); } b.bell(1175, .95, .8, .7); b.bell(1568, 1.03, .6, .8); },
    unlock:b => { b.click(0, 1700); b.click(.07, 2500); b.tone(180, .07, {type:'square', level:.35, at:.07}); b.bell(1047, .13, .6, .5); },
    door:b => { for (let i = 0; i < 7; i++) b.click(i*.05, 1200+i*90, .7); b.noise(.36, {freq:420, to:900, q:1.2, level:.5}); b.tone(120, .14, {to:70, type:'sine', level:1.3, at:.37}); b.bell(880, .4, .45, .5); },
    crate:b => { b.noise(.07, {freq:1300, q:.8, level:1.5}); b.tone(210, .1, {to:90, type:'square', level:.5}); for (const [f, at] of [[340,.09],[270,.16],[300,.25],[220,.33]]) b.tone(f, .06, {level:.9, at}); },
    // stars: one brighter note each, a cheer for three, a muted horn for one
    // a block catching up with the finger
    rush:b => { b.noise(.15, {freq:420, to:1700, q:.9, level:.6, attack:.04}); b.tone(190, .13, {to:330, type:'sine', level:.5}); },
    // a star creaking on its last point, then falling away
    slip:b => { b.click(0, 1500, .9); for (let i = 0; i < 5; i++) b.tone(760-i*46+(i%2)*120, .1, {to:640-i*40+(i%2)*110, type:'triangle', level:.42, at:.06+i*.13, wobble:26, rate:17}); },
    drop:b => { b.tone(1250, .85, {to:210, type:'sine', level:.75, attack:.03, wobble:22, rate:9}); b.noise(.5, {freq:2600, to:500, level:.2, at:.05}); b.bell(196, .84, .8, .5); b.noise(.05, {freq:600, type:'lowpass', level:1, at:.84}); },
    // two beats, a crack that runs, and the halves falling
    heartbreak:b => { for (const at of [0,.17,.52,.69]) b.tone(at%.52 ? 62 : 74, .13, {to:46, type:'sine', level:1.7, at}); for (let i = 0; i < 6; i++) b.noise(.03, {freq:3300-i*330, q:3, level:1.2, at:.95+i*.045}); b.noise(.12, {freq:1500, q:.7, level:1.3, at:1.22}); [659,622,554,440].forEach((f, i) => b.bell(f, 1.32+i*.2, .75, .7)); b.tone(150, .3, {to:55, type:'sine', level:1.3, at:2.05}); },
    // the halves click together, a warm chord swells, and the heart beats again
    mend:b => { for (let i = 0; i < 5; i++) b.noise(.03, {freq:1500+i*420, q:3, level:1, at:.52+i*.045}); b.tone(180, .4, {to:420, type:'sine', level:.7, at:.1, attack:.1}); [440,554,659,880].forEach((f, i) => b.bell(f, .76+i*.11, .75, .9)); for (const f of [220,277,330]) b.tone(f, 1.2, {type:'sine', level:.4, at:.8, attack:.2}); for (const at of [1.15,1.32,1.85,2.02]) b.tone(74, .13, {to:48, type:'sine', level:1.6, at}); },
    // the last ten seconds, one swing of the pendulum each
    tock:b => { b.noise(.03, {freq:1900, q:5, level:1.3}); b.tone(620, .045, {to:380, type:'square', level:.4}); b.tone(1240, .03, {type:'sine', level:.5}); },
    // the robot lets go, hangs, and falls out of sight
    tumble:b => { b.tone(520, .12, {to:760, type:'sine', level:.7}); b.tone(1150, .42, {to:190, type:'sine', level:.8, at:.36, attack:.03, wobble:14, rate:12}); b.tone(120, .16, {to:48, type:'sine', level:1.8, at:.8}); b.noise(.09, {freq:700, type:'lowpass', level:1.5, at:.8}); for (const [f, at] of [[1480,.86],[1180,.95],[1720,1.03]]) b.tone(f, .07, {type:'triangle', level:.4, at}); },
    // the map: cart wheels, brakes and a landing
    roll:b => { for (let i = 0; i < 9; i++) { b.noise(.04, {freq:700+i%2*260, q:2, level:.75, at:i*.075}); b.tone(150+i%2*34, .04, {type:'square', level:.22, at:i*.075}); } }, hop:b => { b.tone(240, .22, {to:760, type:'sine', level:.9}); b.noise(.06, {freq:900, level:.4}); }, land:b => { b.tone(150, .14, {to:60, type:'sine', level:1.5}); b.noise(.05, {freq:800, type:'lowpass', level:1.2}); b.bell(1175, .03, .3, .4); },
    brake:b => { b.tone(1480, .42, {to:980, type:'triangle', level:.32, wobble:60, rate:28, attack:.05}); b.noise(.4, {freq:3400, to:1800, q:3, level:.4, attack:.05}); },
    // the map's extras
    gift:b => { b.noise(.12, {freq:1800, to:4200, level:.6}); b.tone(300, .2, {to:900, type:'sine', level:.7, at:.05}); [784,988,1175,1568,1976].forEach((f, i) => b.bell(f, .2+i*.07, .6, .6)); }, coins:b => { for (let i = 0; i < 7; i++) b.bell(1760+i%3*310, i*.065, .4, .22); },
    peg:b => { b.click(0, 2100, 1); b.tone(620, .03, {type:'square', level:.25}); }, whirl:b => { b.noise(.5, {freq:300, to:1500, q:.8, level:.7, attack:.2}); b.tone(120, .4, {to:300, type:'sine', level:.6}); }, prize:b => { [523,659,784,1047,1319].forEach((f, i) => { b.bell(f, i*.085, .7, .7); }); b.tone(262, .7, {level:.45, at:.3}); b.tone(392, .7, {level:.4, at:.3}); for (let i = 0; i < 8; i++) b.noise(.02, {freq:3200+i*517%2400, q:3, level:.5, at:.45+i*.06}); },
    scrape:b => { for (let i = 0; i < 5; i++) b.noise(.07, {freq:2500+i%2*900, q:1.1, level:.75, at:i*.07, attack:.015}); }, found:b => { b.tone(330, .09, {to:880, type:'sine', level:.8}); b.bell(1047, .08, .8, .5); b.bell(1568, .17, .7, .7); }, nothing:b => { b.noise(.22, {freq:700, to:260, level:.5}); b.tone(220, .2, {to:150, type:'sine', level:.6, at:.04}); },
    chest:b => { for (let i = 0; i < 4; i++) b.click(i*.06, 900+i*140, 1); b.tone(170, .55, {to:260, type:'sawtooth', level:.16, at:.24, wobble:18, rate:13}); b.tone(80, .2, {type:'sine', level:1.4, at:.26}); [523,659,784,1047,1319,1568,2093].forEach((f, i) => b.bell(f, .7+i*.08, .55, .9)); for (const f of [262,330,392]) b.tone(f, 1.1, {type:'sine', level:.35, at:.75, attack:.2}); }, shelve:b => { b.tone(210, .1, {to:120, level:1.1}); b.noise(.05, {freq:700, type:'lowpass', level:1.2}); b.bell(1319, .1, .6, .8); b.bell(1760, .2, .5, .9); },
    star1:b => { b.tone(130, .1, {type:'sine', level:1}); b.bell(784, 0, .9, .6); }, star2:b => { b.tone(146, .1, {type:'sine', level:1}); b.bell(988, 0, .9, .6); }, star3:b => { b.tone(165, .12, {type:'sine', level:1.2}); b.bell(1319, 0, 1, .9); b.bell(1568, .05, .6, .9); },
    cheer:b => { b.noise(.09, {freq:1500, q:.6, level:1.5}); b.tone(420, .34, {to:1700, type:'sine', level:.6, at:.03}); [1047,1319,1568,2093,2637,2093,2637,3136].forEach((f, i) => b.bell(f, .3+i*.075, .42, .6)); for (const f of [262,392,523,659]) b.tone(f, .9, {level:.4, at:.34, attack:.03}); for (let i = 0; i < 18; i++) b.noise(.02, {freq:3000+i*611%2600, q:3, level:.5, at:.5+i*.055}); },
    sad:b => { b.horn(311, 303, 0, .34); b.horn(294, 286, .36, .34); b.horn(277, 268, .72, .34); b.horn(262, 208, 1.08, .95, .9); b.tone(900, .06, {to:420, type:'sine', level:.4, at:2.1}); }
  };
  const BUZZ = {exit:25, win:[30,60,30], bump:12, hammer:45, fail:80, freeze:[10,20,10,20,10], thaw:15, sand:[8,30,8,30,8], star3:40, cheer:[40,40,40,40,80], crate:30, door:20, drop:35, heartbreak:[20,60,20,200,90], mend:[15,30,40,120,30], tumble:30, tock:6, land:20, found:20, peg:4, chest:[30,40,30,40,60], prize:[30,40,60], gift:25};
  function play(name) {
    if (settings.haptics && globalThis.navigator?.vibrate && BUZZ[name]) navigator.vibrate(BUZZ[name]);
    if (!settings.sound || !EFFECTS[name]) return;
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) { ctx = new Audio(); out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    EFFECTS[name](bench(ctx, out, ctx.currentTime + .005));
  }
  // Renders one effect without speakers, so tests can measure it.
  async function render(name, seconds=3.5) {
    const q = new OfflineAudioContext(1, Math.round(22050*seconds), 22050); EFFECTS[name](bench(q, q.destination, .005)); return (await q.startRendering()).getChannelData(0);
  }
  return {play, render, names:Object.keys(EFFECTS), configure:s => { settings = s; }};
})();
