/* Progress as a code to copy: every phone, browser and app keeps its own save, so this is how it moves from one to another, and how it survives a
   lost phone. The code is the save itself, squeezed; what is pasted goes through the same strict checks as a stored save. */
const workshopBackup = (() => {
  // Lists of levels become a row of numbers and collections a row of names before squeezing: a finished game fits in a third of the letters.
  const LEVELS = {stars:'', perfect:'', practiceBestMoves:','}, SETS = ['shelf', 'closet', 'marks'], id = n => 'level-' + String(n).padStart(3, '0');
  const slim = raw => { const s = JSON.parse(raw); for (const k in LEVELS) { const row = []; for (let n = 1; n <= 1000; n++) row.push(s[k][id(n)] ?? 0); while (row.length && !row.at(-1)) row.pop(); s[k] = row.join(LEVELS[k]); } for (const k of SETS) s[k] = Object.keys(s[k]).join(' '); return JSON.stringify(s); };
  const whole = raw => { const s = JSON.parse(raw); for (const k in LEVELS) s[k] = Object.fromEntries(s[k].split(LEVELS[k]).flatMap((v, i) => +v ? [[id(i+1), +v]] : [])); for (const k of SETS) s[k] = Object.fromEntries(s[k].split(' ').filter(Boolean).map(v => [v, 1])); return JSON.stringify(s); };
  const squeeze = (bytes, how) => new Response(new Blob([bytes]).stream().pipeThrough(how)).arrayBuffer().then(b => new Uint8Array(b));
  async function pack(text) {
    let bytes = new TextEncoder().encode(slim(text)), mark = 'TW0.'; if (typeof CompressionStream !== 'undefined') { bytes = await squeeze(bytes, new CompressionStream('gzip')); mark = 'TW1.'; }
    let s = ''; for (const b of bytes) s += String.fromCharCode(b); return mark + btoa(s).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  }
  async function unpack(code) {
    const m = /TW([01])\.([\w-]+)/.exec(code.replace(/\s+/g, '')); if (!m || m[2].length > 4e5) throw Error('Not a Toy Workshop code');
    const bytes = Uint8Array.from(atob(m[2].replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)); return whole(new TextDecoder().decode(m[1] === '1' ? await squeeze(bytes, new DecompressionStream('gzip')) : bytes));
  }
  const put = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const about = s => 'level ' + Math.min(1000, s.completedThrough+1) + ', ' + workshopStage.plural(Object.keys(s.shelf).length, 'toy') + ', ' + s.coins.toLocaleString('en-US') + ' coins';
  function create({info, save, sfx, anew, ...env}) {
    const letters = () => env.letters;
    const field = (label, value, readOnly) => { const f = put('textarea', {id:'words', rows:4, value, readOnly, spellcheck:false, autocapitalize:'off'}); f.setAttribute('aria-label', label); return f; }, hint = text => { const p = put('p', {id:'words-hint'}, text); p.setAttribute('role', 'status'); return p; };
    async function show() {
      let code; try { code = await pack(JSON.stringify({...JSON.parse(save().copy()), letters:letters().copy()})); } catch { return info('Back up', 'This browser could not make a code.', [['OK', () => {}, 'go']]); }
      const area = field('Your backup code', code, true), tip = hint('It holds ' + about(save().peek()) + '.'), copied = () => { tip.textContent = 'Copied. Paste it into a note or a message to yourself.'; }, by = () => { area.focus(); area.select(); area.setSelectionRange(0, code.length); tip.textContent = 'Press and hold the code, then tap Copy.'; };
      info('Back up', 'Keep this code somewhere safe. Pasted into Toy Workshop on another phone or iPad, it brings all your progress along.' + (letters().photos() ? ' His photos stay on this device.' : ''), [['Done', () => {}], ['I have a code to paste', paste]], false, {parts:[area, tip]});
      const copy = put('button', {type:'button', className:'go'}, 'Copy the code'); area.scrollTop = 0; copy.onclick = () => { sfx('tap'); try { navigator.clipboard.writeText(code).then(copied, by); } catch { by(); } }; document.getElementById('dialog-actions').prepend(copy);
    }
    // "open level 500" in place of a code: for whoever wants to look around without playing 499 levels first.
    const tour = text => { const n = +(/^\s*open\s*level\s*(\d{1,4})\s*$/i.exec(text)?.[1] ?? 0); return n >= 1 && n <= 1000 ? save().visit(n) : null; };
    function paste() {
      const area = field('Paste your code here', '', false), tip = hint(''); area.placeholder = 'TW1.…'; info('Paste a code', 'It takes the place of the progress on this device: ' + about(save().peek()) + '.', [['Not now', () => {}]], false, {parts:[area, tip]});
      const go = put('button', {type:'button', className:'go'}, 'Bring it in'); document.getElementById('dialog-actions').prepend(go); let found = null, turn = 0; go.disabled = true;
      area.oninput = async () => { const mine = ++turn; found = null; go.disabled = true; let raw = null; try { raw = tour(area.value) ?? await unpack(area.value); save().read(raw); } catch { raw = null; } if (mine !== turn) return; found = raw; go.disabled = !raw; tip.textContent = raw ? 'Found ' + about(save().read(raw)) + '.' : area.value.trim() ? 'That is not a whole Toy Workshop code.' : ''; };
      go.onclick = () => { if (!found) return; save().paste(found); letters().take(JSON.parse(found).letters); sfx('cheer'); document.getElementById('dialog').close(); anew(); info('Welcome back!', 'Everything is here: ' + about(save().peek()) + '.', [['Hooray', () => {}, 'go']]); };
    }
    return {show};
  }
  return {create, pack, unpack};
})();
