// Fills the phone with the rest of the game after the first visit and tells the settings screen how far it is.
(() => {
  const status = globalThis.workshopOffline = {text:'Getting ready for offline play…', ready:false}, say = (text, ready = false) => { status.text = text; status.ready = ready; };
  const sw = globalThis.isSecureContext && globalThis.navigator?.serviceWorker;
  if (!sw) return say('Offline play needs a web address that starts with https.');
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const done = () => say(iphone && !installed ? 'Ready offline. Tap Share, then Add to Home Screen.' : 'Ready to play offline.', true);
  const ask = () => new Promise(answer => { const c = new MessageChannel(), late = setTimeout(() => answer(null), 8000); c.port1.onmessage = e => { clearTimeout(late); c.port1.close(); answer(e.data); }; sw.controller.postMessage('workshop-offline-check', [c.port2]); });
  let busy = false;
  async function fill() {
    if (busy || !sw.controller) return; busy = true;
    try {
      for (let round = 0; round < 3; round++) {
        const have = await ask(); if (!have) return say('Offline play could not be checked.'); if (!have.core) return say('Part of the game is missing. Reconnect and open it again.');
        const todo = [...have.missing]; let left = todo.length; if (!left) return done();
        const tell = () => say('Getting ready for offline play: ' + Math.round(100*(1-left/have.total)) + '%'); tell();
        await Promise.all([0,1,2].map(async () => { while (todo.length) { const path = todo.shift(); try { const r = await fetch('./' + path); if (r.ok) { await r.arrayBuffer(); left--; tell(); } } catch { /* tried again below */ } } }));
        if (left) await new Promise(ok => setTimeout(ok, 4000));
      }
      const have = await ask(); if (have && !have.missing.length) done(); else say('Not all of the game is on this device yet. Reconnect to finish.');
    } finally { busy = false; }
  }
  navigator.storage?.persist?.().catch(() => {});
  sw.addEventListener('controllerchange', fill); addEventListener('online', fill);
  // The game opens first; then it is stored. If it cannot open, the worker still gets its chance to bring a better version.
  const begin = () => { if (begun) return; begun = true; sw.register('./offline-sw.js').then(reg => { reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', e => { if (e.target.state === 'redundant' && !sw.controller) say('The download stopped. Reconnect and open the game again.'); })); fill(); })
    .catch(() => sw.controller ? fill() : say('Offline play could not be set up. Reconnect and open the game again.')); };
  let begun = false; if (document.body.dataset.ready) begin(); else { addEventListener('workshop-ready', begin, {once:true}); setTimeout(begin, 12000); }
})();
