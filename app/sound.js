/* Plays the recorded effects and music. Effects live in one file, the sheet, and are cut out of it by a list of times; each tune is its own
   file and is only fetched when it is needed. If a file cannot be reached the game simply stays quiet and tries again later. */
const workshopSound = (() => {
  const SHEET = /*EFFECTS*/{click:.1, at:{}}/*END*/, TUNES = /*TUNES*/{}/*END*/;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), later = typeof setTimeout === 'function' ? setTimeout : () => {};
  let ctx = null, bus = null, room = null, sheet = null, skew = 0, asked = 0, settings = {sound:true, music:true, haptics:true, loud:1, tune:.7}, away = false;
  // ----- files -----
  const bytes = new Map(), tunes = new Map();
  const load = url => { if (!bytes.has(url)) bytes.set(url, fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(e => { bytes.delete(url); throw e; })); return bytes.get(url); };
  const decode = async url => { const raw = await load(url); bytes.delete(url); return ctx.decodeAudioData(raw); };
  function start() {
    if (ctx) return true;
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!Audio) return false;
    ctx = new Audio(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -6; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .12; limit.connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(limit); room = ctx.createGain(); room.connect(limit); levels(0); return true;
  }
  // The sheet starts with one click at a known time: how late it really comes is how much silence this browser's decoder added.
  async function fetchSheet() {
    if (sheet || !ctx || asked && performance.now()-asked < 4000) return;
    asked = performance.now(); try { const b = await decode('audio/effects.mp3'), d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate*.35 | 0); let top = 0, at = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > top*.5) { at = i; break; } skew = clamp(at/b.sampleRate-SHEET.click, -.02, .12); sheet = b; } catch { asked = performance.now(); }
  }
  function wake() { if (!start()) return; if (ctx.state !== 'running' && !away) ctx.resume?.().catch?.(() => {}); fetchSheet(); if (want) follow(); }
  // ----- loudness -----
  let ducks = [];
  function levels(over=.12) {
    if (!ctx) return; const t = ctx.currentTime; ducks = ducks.filter(d => d.till > t); const duck = Math.min(1, ...ducks.map(d => d.to));
    bus.gain.setTargetAtTime(settings.sound ? settings.loud ?? 1 : 0, t, .02); room.gain.setTargetAtTime(settings.music === false ? 0 : (settings.tune ?? .7)*duck, t, over);
  }
  function duck(to, seconds) { if (!ctx) return; ducks.push({to, till:ctx.currentTime+seconds}); levels(.06); later(() => levels(.5), seconds*1000+30); }
  const HUSH = {win:[.12,2.6], fail:[.1,3.2], cheer:[.1,4.6], nice:[.2,2], sad:[.15,2.2], heartbreak:[.12,3], mend:[.2,2.4], section:[0,7], world:[0,14], drumroll:[.1,2.4], prize:[.2,2.2], chest:[.15,3.2], freeze:[.25,1.8], thaw:[.35,1.4], love:[.2,2.2], gift:[.3,1.6], hammer:[.4,.7], curtain:[.3,1.4]};
  const BUZZ = {exit:25, chute:22, win:[30,60,30], bump:12, hammer:45, fail:80, freeze:[10,20,10,20,10], thaw:15, sand:[8,30,8,30,8], star3:40, cheer:[40,40,40,40,80], crate:30, door:20, drop:35, heartbreak:[20,60,20,200,90], mend:[15,30,40,120,30], tumble:30, tock1:6, tock2:6, land:20, found:20, peg:4, chest:[30,40,30,40,60], prize:[30,40,60], gift:25, stamp:30, press:18, alarm:[20,30,20,30,20], section:[40,60,40,60,120], world:[40,60,40,60,40,60,200], boom:20, kiss:12};
  // ----- effects -----
  function play(name, {rate=1, gain=1, pan=0, wait=0}={}) {
    if (settings.haptics && globalThis.navigator?.vibrate && BUZZ[name]) navigator.vibrate(BUZZ[name]);
    const cut = SHEET.at[name]; if (!cut || !settings.sound) return; if (!ctx) wake(); if (!sheet || ctx?.state !== 'running') return fetchSheet();
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime+wait; s.buffer = sheet; s.playbackRate.value = rate; g.gain.value = gain; let end = g; if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = pan; g.connect(end); }
    s.connect(g); end.connect(bus); s.start(t, Math.max(0, cut[0]+skew), cut[1]+.03); HUSH[name] && duck(...HUSH[name]); return s;
  }
  // A bell that belongs to the music: step 0, 1, 2… climbs the scale of whatever tune is playing.
  const ROOT = {C:0, 'C#':1, Db:1, D:2, Eb:3, E:4, F:5, 'F#':6, G:7, Ab:8, A:9, Bb:10, B:11}, MAJOR = [0,2,4,7,9], MINOR = [0,3,5,7,10];
  function chime(step=0, o={}) { const key = TUNES[now?.name]?.key ?? 'F', minor = key.endsWith('m'), scale = minor ? MINOR : MAJOR; let r = ROOT[minor ? key.slice(0, -1) : key] ?? 5; if (r > 6) r -= 12; step = Math.min(step, 9); const semi = r+scale[step%5]+12*(step/5 | 0); play('note', {...o, rate:2**(semi/12)*(now?.rate ?? 1)}); }
  // ----- music -----
  let want = null, now = null, hurry = 1, busy = null;
  function quiet(fade) { if (!now) return; const {src, gain} = now, t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t+fade); src.stop(t+fade+.05); now = null; }
  async function follow(fade=1.1) {
    if (!ctx || busy || want === (now?.name ?? null)) return; if (!want || settings.music === false) return quiet(fade);
    const name = want, t = TUNES[name]; if (!t) return quiet(fade); busy = name;
    try { if (!tunes.has(name)) { const b = await decode(`audio/${name}.mp3`); tunes.set(name, b); while (tunes.size > 2) tunes.delete(tunes.keys().next().value); } } catch { busy = null; later(() => want === name && follow(fade), 9000); return; }
    busy = null; if (want !== name || settings.music === false) return follow(fade);
    const b = tunes.get(name), src = ctx.createBufferSource(), gain = ctx.createGain(), at = ctx.currentTime+.03; tunes.delete(name); tunes.set(name, b); quiet(fade); src.buffer = b; src.loop = true; src.loopStart = .15; src.loopEnd = Math.min(b.duration, .15+t.loop); src.playbackRate.value = hurry; gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at+Math.min(fade, .7)); src.connect(gain).connect(room); src.start(at, .15); now = {name, src, gain, rate:hurry};
  }
  function music(name, fade=1.1) { want = name; if (ctx) follow(fade); }
  function speed(k, over=.6) { hurry = k; if (now && now.rate !== k) { now.rate = k; const p = now.src.playbackRate, t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(k, t+over); } }
  function rest(on) { away = on; if (!ctx) return; if (on) ctx.suspend?.(); else ctx.resume?.().catch?.(() => {}); }
  function configure(s) { settings = {loud:1, tune:.7, music:true, ...s}; levels(.05); if (settings.music === false) { if (now) quiet(.3); } else if (ctx) follow(.5); }
  // For tests: the samples of one effect, straight from the sheet.
  async function sample(name) { start(); await fetchSheet(); const [a, n] = SHEET.at[name], r = sheet.sampleRate, i = Math.round((a+skew)*r); return {rate:r, data:sheet.getChannelData(0).slice(i, i+Math.round(n*r))}; }
  const state = () => ({context:ctx?.state, sheet:!!sheet, skew, want, playing:now?.name ?? null, rate:now?.rate ?? hurry});
  if (typeof document !== 'undefined') { for (const e of ['pointerup','touchend','click','keydown']) document.addEventListener(e, wake, {capture:true, passive:true}); document.addEventListener('visibilitychange', () => rest(document.hidden)); }
  return {play, chime, music, speed, duck, wake, rest, configure, sample, state, names:Object.keys(SHEET.at), tunes:TUNES};
})();
