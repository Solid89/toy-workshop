(() => {
  const status = document.getElementById('offline-status');
  if (!globalThis.isSecureContext || !globalThis.navigator?.serviceWorker) {
    status.textContent = 'Offline installation requires HTTPS or a supported localhost browser.';
    return;
  }
  const sw = navigator.serviceWorker;
  function check() {
    if (!sw.controller) return;
    const channel = new MessageChannel();
    const timeout = setTimeout(() => { status.textContent = 'Offline readiness could not be verified.'; channel.port1.close(); }, 5000);
    channel.port1.onmessage = event => {
      clearTimeout(timeout);
      channel.port1.close();
      status.textContent = event.data?.complete === true ? 'Offline package ready.' : 'Offline package incomplete; reconnect to repair.';
    };
    sw.controller.postMessage('workshop-offline-check', [channel.port2]);
  }
  status.textContent = 'Preparing offline package…';
  sw.addEventListener('controllerchange', check);
  sw.register('./offline-sw.js').then(registration => {
    function monitor(worker) {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !sw.controller)
          status.textContent = 'Offline download failed; reconnect and reload.';
      });
    }
    monitor(registration.installing);
    registration.addEventListener('updatefound', () => monitor(registration.installing));
    if (sw.controller) check();
  }).catch(() => {
    if (sw.controller) check();
    else status.textContent = 'Offline setup failed; reconnect and reload.';
  });
})();
