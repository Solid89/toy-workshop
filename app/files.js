/* Where the files beside the page come from: pictures, sounds and scenes. The Home Screen version has a worker that keeps them, and the Android app
   carries them, so there they are simply asked for. A page inside Claude may not have such a worker: here the game keeps them itself, in this
   browser's own store, or in memory where it gets none. Once all are in, it plays on without a network for as long as it stays open. */
const workshopFiles = (() => {
  const MARKS = typeof workshopFileMarks === 'undefined' ? {} : workshopFileMarks, page = globalThis.document?.documentElement;
  const own = Boolean(page) && !page.dataset.kept && !globalThis.workshopOffline && /^http/.test(globalThis.location?.protocol ?? '');
  const held = new Map(), going = new Map(), here = new Set(), status = {text:null, ready:false}, wait = ms => new Promise(ok => setTimeout(ok, ms)); let base = null, broken = false;
  // Some phones never answer the first request for the store: after two seconds the game goes on without it.
  const db = () => broken ? Promise.reject(Error('no store')) : base ??= Promise.race([wait(2000).then(() => { throw Error('late'); }), new Promise((ok, no) => { const r = indexedDB.open('toy-workshop-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })]).catch(e => { broken = true; throw e; });
  const deal = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('files', mode), r = fn(t.objectStore('files')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
  const fetched = async (path, o) => { const r = await fetch(path, o); if (!r.ok) throw Error(r.status + ' ' + path); return r.arrayBuffer(); };
  const right = async (path, data) => !globalThis.crypto?.subtle || [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('').startsWith(MARKS[path]);
  // Straight after an update the browser may still hand out the old file: then it is asked for afresh.
  const newest = async path => { const data = await fetched(path); return !MARKS[path] || await right(path, data) ? data : fetched(path, {cache:'reload'}); };
  async function kept(path) { if (held.has(path)) return held.get(path); try { const q = await deal('readonly', s => s.get(path)); if (q?.mark === MARKS[path] && q.data?.byteLength) { here.add(path); return q.data; } } catch { /* asked for again */ } return null; }
  async function keep(path, data) { try { await deal('readwrite', s => s.put({mark:MARKS[path], data}, path)); } catch { held.set(path, data); } here.add(path); }
  // The bytes of one file. Whoever gets them may use them up: what stays here is a copy.
  function get(path) {
    if (!own) return fetched(path);
    if (!going.has(path)) going.set(path, (async () => { const old = await kept(path); if (old) return old; const data = await newest(path); await keep(path, data); return data; })().finally(() => going.delete(path)));
    return going.get(path).then(data => data.slice(0));
  }
  function image(img, path) {
    if (!own || path.startsWith('data:')) { img.src = path; return; }
    get(path).then(data => { const url = URL.createObjectURL(new Blob([data], {type:'image/webp'})), free = () => URL.revokeObjectURL(url); img.addEventListener('load', free, {once:true}); img.addEventListener('error', free, {once:true}); img.src = url; }, () => img.onerror?.());
  }
  // Everything else follows quietly, two at a time, once the game is open.
  let filling = false;
  async function fill() {
    if (!own || filling || status.ready) return; filling = true; const all = Object.keys(MARKS), tell = () => { status.text = 'Loading the rest of the game: ' + Math.round(100*here.size/all.length) + '%'; };
    try {
      tell(); try { const old = await deal('readonly', s => s.getAllKeys()); for (const k of old) if (!(k in MARKS)) await deal('readwrite', s => s.delete(k)); } catch { /* nothing to tidy */ }
      for (let round = 0; round < 4 && here.size < all.length; round++) { if (round) await wait(5000); const todo = all.filter(p => !here.has(p)); await Promise.all([0, 1].map(async () => { while (todo.length) { try { await get(todo.shift()); } catch { /* next round */ } tell(); } })); }
      status.ready = here.size === all.length; status.text = status.ready ? 'All loaded. Plays without internet while it stays open.' : 'Part of the game is still missing. It goes on once you are online.';
    } finally { filling = false; }
  }
  if (own) addEventListener('online', fill);
  return {get, image, fill, own, status};
})();
if (typeof module !== 'undefined') module.exports = workshopFiles;
