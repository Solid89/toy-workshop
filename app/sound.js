/* Small synthesised effects: no audio files to download or license. */
const workshopSound = (() => {
  let ctx = null, settings = {sound:true, haptics:true};
  const NOTES = {pick:[[520,.05,'triangle']], tick:[[260,.03,'square',.25]], bump:[[110,.09,'sine']], exit:[[523,.08],[784,.14,'triangle',1,.07]],
    win:[[523,.12],[659,.12,'triangle',1,.11],[784,.12,'triangle',1,.22],[1047,.3,'triangle',1,.33]], fail:[[330,.2,'sawtooth',.5],[220,.35,'sawtooth',.5,.18]],
    freeze:[[1200,.25,'sine',.7],[1600,.35,'sine',.5,.1]], hammer:[[90,.18,'square'],[60,.25,'sine',1,.04]], sand:[[880,.1],[988,.1,'triangle',1,.09],[1175,.2,'triangle',1,.18]],
    unlock:[[700,.07,'square',.4],[1050,.15,'triangle',1,.08]], tap:[[440,.04,'triangle']], warn:[[880,.06,'square',.35]]};
  function play(name) {
    if (settings.haptics && globalThis.navigator?.vibrate) { const v = {exit:25,win:[30,60,30],bump:12,hammer:45,fail:80}[name]; if (v) navigator.vibrate(v); }
    if (!settings.sound) return;
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio) return;
    ctx ??= new Audio(); if (ctx.state === 'suspended') ctx.resume();
    for (const [freq, len, type='triangle', level=1, delay=0] of NOTES[name] ?? []) {
      const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16*level, t+.008); g.gain.exponentialRampToValueAtTime(.0001, t+len);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+len+.02);
    }
  }
  return {play, configure:s => { settings = s; }};
})();
