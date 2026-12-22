/* Screens, input and animation. Rules live in geometry/drag/session; this file only presents them. */
(() => {
const D = workshopDraw, C = workshopCampaign, data = workshopCampaignData;
const view = document.getElementById('view'), g = view.getContext('2d'), hits = document.getElementById('hits');
const dialog = document.getElementById('dialog'), say = t => { document.getElementById('say').textContent = t; };
const WORLD = n => n <= 50 ? 'TOY WORKSHOP' : 'CLOCKWORK ATELIER';
const reducedQuery = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const memory = (() => { const m = new Map(); return {getItem:k => m.get(k) ?? null, setItem:(k,v) => m.set(k,v)}; })();
let storage = memory, save = null, saveBroken = false;
try { localStorage.getItem('x'); storage = localStorage; } catch { saveBroken = true; }
try { save = C.open(storage); save.state(); } catch { save = C.open(memory); saveBroken = true; }
const stock = () => { try { return save.state(); } catch { save = C.open(memory); saveBroken = true; return save.state(); } };
const calm = () => { const m = stock().settings.motion; return m === 'reduced' || (m === 'system' && reducedQuery?.matches); };
const ms = v => calm() ? 0 : v;

let W = 1024, H = 1536, scale = 1, offX = 0, dpr = 1, screen = 'map';
let play = null, anims = [], selected = 1;
const now = () => performance.now();
const tween = (dur, done) => { const a = {t0:now(), dur:Math.max(1, ms(dur)), done}; anims.push(a); return a; };
const prog = a => Math.min(1, (now() - a.t0) / a.dur);
const ease = t => t < .5 ? 2*t*t : 1 - (-2*t+2)**2/2;

// ---------- layout ----------
function layout() {
  const w = innerWidth, h = innerHeight; dpr = Math.min(3, devicePixelRatio || 1);
  view.width = Math.round(w*dpr); view.height = Math.round(h*dpr);
  scale = Math.min(w/1024, h/1536); W = 1024; H = Math.max(1536, h/scale); offX = (w - 1024*scale)/2;
  placeHits();
}
const shift = () => { const extra = H - 1536; return {head:extra*.3, board:extra*.55, tools:extra*.8}; };
const toStage = e => [(e.clientX - offX)/scale, e.clientY/scale];
function button(label, x, y, w, h, fn) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-label', label);
  Object.assign(b.style, {left:(offX+x*scale)+'px', top:y*scale+'px', width:w*scale+'px', height:h*scale+'px'});
  b.addEventListener('click', fn); hits.append(b); return b;
}
function placeHits() {
  hits.replaceChildren();
  const s = shift();
  if (screen === 'game') {
    button('Back to world map', 70, 22+s.head, 96, 96, () => { sfx('tap'); openMap(); });
    button('Settings', 868, 20+s.head, 96, 96, openSettings);
    button('Pause', 246, 236+s.head, 530, 176, openPause);
    [['Freeze timer',useFreeze],['Hammer: break one block',useHammer],['Hourglass: add time',useSand],['Restart level',restart]]
      .forEach(([label, fn], i) => button(label, [112,322,526,735][i], 1300+s.tools, 176, 182, fn));
  } else if (screen === 'map') placeMapHits();
  else arcade.place();
}

// ---------- world map ----------
let road = null, recall = null;
const map = workshopMap.create({g, D, now, calm, sfx:n => sfx(n), H:() => H, frames:workshopFrames, hearts:() => stock().hearts, current:() => save.current(), selected:() => selected, coins:() => stock().coins,
  through:() => stock().completedThrough, stars:() => { const won = {}, all = stock().stars; for (const id in all) won[+id.slice(6)] = all[id]; return won; }});
function placeMapHits() {
  const s = map.hud();
  // Every medal is a real button on a strip that moves with the track, so taps, keyboards and screen readers all work.
  road = document.createElement('div'); road.id = 'road'; hits.append(road);
  for (let n = 1; n <= C.LAST; n++) {
    const b = button((save.unlocked(n) ? 'Level ' : 'Locked level ') + n, workshopMap.across(n)-84, -workshopMap.height(n)-84, 168, 168, () => choose(n));
    b.addEventListener('focus', () => { hits.scrollTop = 0; if (b.matches(':focus-visible')) map.goTo(n, 300); }); road.append(b);
  }
  recall = button('Back to level ' + save.current(), 372, 1186+s.play, 280, 76, () => { sfx('tap'); map.goTo(save.current(), 900); });
  button('Settings', 915, 18+s.top, 92, 92, openSettings);
  button('Hearts: ' + stock().hearts + ' of ' + C.HEARTS, 744, 98+s.top, 166, 80, () => { sfx('tap'); visit('love'); });
  button('Play level ' + selected, 150, 1268+s.play, 724, 200, () => startLevel(selected));
  arcade.placeIcons(); followMap();
}
// The screens behind the map's side icons. The daily gift opens over the map itself.
const EXTRAS = ['gift', 'wheel', 'hunt', 'shelf', 'love'];
const arcade = workshopArcade.create({g, D, C, now, calm, sfx:n => sfx(n), save:() => { stock(); return save; }, button, H:() => H, refresh:() => placeHits(), write:writeToHim, go:visit});
function visit(to) {
  if (to === 'map') { screen = 'map'; road = null; placeHits(); say('World map'); return; }
  if (map.riding) return; screen = to; arcade.enter(to); if (screen === to) { placeHits(); say({gift:'Daily gift', wheel:'Prize wheel', hunt:'Toy hunt', shelf:'Bookshelf', love:'For him. Do something sweet to win back a heart, coins or a tool.'}[to]); }
}
function followMap() { if (!road?.isConnected) return; road.style.transform = `translateY(${(map.base()+map.cam)*scale}px)`; recall.style.display = map.away() && !map.riding ? '' : 'none'; }
function choose(n) { if (map.riding) return; if (!save.unlocked(n)) { sfx('bump'); say('Level ' + n + ' is locked'); return; } selected = n; sfx('tap'); startLevel(n); }
// `from`: the level just won for the first time, which the robot now rides up from.
function openMap(from) {
  const played = play?.n, here = save.current(), first = screen === 'map' && !road; leavePlay(); screen = 'map'; selected = here; map.stop();
  const at = workshopMap.height;
  if (from && from < here) map.travel(from, () => { if (from === 50 && here === 51 && screen === 'map') info('Clockwork Atelier', 'World 1 is complete. Keys and locks await upstairs.', [['Continue', () => {}, 'go']]); });
  else if (first) map.look(at(here), 1500, at(here)-900);
  else if (played && Math.abs(played-here) > 3) map.look(at(played));
  else map.look(at(here), 700, played && played !== here ? at(played) : at(here)-150);
  placeHits(); say('World map. Level ' + here + ' is next.');
}
for (const [type, act] of [['pointerdown', 'down'], ['pointermove', 'move']]) addEventListener(type, e => { if (EXTRAS.includes(screen) && !dialog.open && (type !== 'pointerdown' || e.button <= 0)) arcade[act](...toStage(e)); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { if (EXTRAS.includes(screen)) arcade.up(); });
const onMap = () => screen === 'map' && !dialog.open;
addEventListener('pointerdown', e => { if (onMap() && e.button <= 0) map.down(e.pointerId, e.clientY/scale); });
addEventListener('pointermove', e => { if (onMap()) map.drag(e.pointerId, e.clientY/scale); });
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, e => map.release(e.pointerId));
addEventListener('click', e => { if (screen === 'map' && map.justScrolled() && hits.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
addEventListener('wheel', e => { if (onMap()) map.nudge(-e.deltaY/scale*(e.deltaMode ? 30 : 1)); }, {passive:true});
addEventListener('keydown', e => { if (!onMap()) return; const d = {ArrowUp:1, ArrowDown:-1, PageUp:5, PageDown:-5}[e.key]; if (d) { e.preventDefault(); map.nudge(d*workshopMap.GAP); } });

// ---------- play ----------
// Everything about one attempt that a restart clears. `ice` runs from 0 (none) to 1 (frozen solid).
const fresh = () => ({offsets:new Map(), ghosts:[], gulps:[], shards:[], cracks:[], splits:[], doors:new Map(), uses:0, falls:[], grief:0, lost:false, lostAt:undefined, idleAt:now(), armed:false, pointer:null, held:null, finger:null, result:null,
  note:'', noteUntil:0, sandFx:null, lastSecond:null, ice:0, icedAt:now(), thawing:false});
const levelData = n => data.levels[n-1];
function startLevel(n) {
  if (!save.unlocked(n)) return;
  if (stock().hearts < 1) return noHearts();
  leavePlay(); sfx('tap');
  const entry = levelData(n), level = entry.level;
  const engine = workshopGeometry.create(level, data.shapes);
  play = {n, level, par:entry.par, engine, drag:makeDrag(engine), session:workshopSession.create({seconds:level.countdownSeconds}),
    ...fresh(), board:D.boardFor(level.columns, level.rows), start:new Map(engine.snapshot().map(p => [p.id, p])), robot:workshopRobot.create()};
  screen = 'game'; map.stop(); placeHits();
  say('Level ' + n + '. ' + WORLD(n) + '. Drag blocks to the gate of their color.');
  const intro = {arrows:['Arrow blocks','Arrow blocks only slide the way their arrows point.'], ice:['Frozen blocks','The number in the ice shows how many blocks must leave before it melts.'],
    shutter:['Shuttered exits','An exit with a number is shut. It opens once that many blocks have left through the other exits.'],
    crate:['Crates','A crate opens after enough blocks have left the board.'], screw:['Screws','Screwed blocks stay put until the screwdriver of their color leaves.'],
    keys:['Key and lock','Send the key block out through its gate to open the lock.'], shell:['Nested blocks','The first gate peels off the outer color. The block inside needs its own gate.']}[entry.intro];
  if (n === 1) info('Welcome!', 'Drag blocks anywhere there is room, and take each one to the exit of its color. Clear the board before time runs out.', [['Start', () => {}, 'go']]);
  else if (intro) info(intro[0], intro[1], [['Got it', () => {}, 'go']]);
}
const makeDrag = engine => workshopGlide.create(engine, data.shapes, workshopGeometry.occupiedCells);
function leavePlay() { play = null; anims = []; }
function restart() {
  if (!play) return; const n = play.n, from = new Map(play.engine.snapshot().map(p => [p.id, p])), shown = play;
  if (dialog.open) dialog.close();
  const level = shown.level, engine = workshopGeometry.create(level, data.shapes);
  shown.engine = engine; shown.drag = makeDrag(engine); shown.session.restart(); Object.assign(shown, fresh());
  anims = [];
  // Every block glides back from where it was; departed blocks drop in from their gate.
  for (const p of engine.snapshot()) {
    const cur = from.get(p.id), dx = cur ? cur.column - p.column : 0, dy = cur ? cur.row - p.row : -.6;
    if (dx || dy) { const o = {dx, dy}; shown.offsets.set(p.id, o); o.anim = tween(420, () => { if (shown.offsets.get(p.id) === o) shown.offsets.delete(p.id); }); }
  }
  sfx('tap'); say('Level ' + n + ' restarted');
}
const note = (text, hold=1800) => { play.note = text; play.noteUntil = now()+hold; say(text); };
function sfx(name) { workshopSound.configure(stock().settings); workshopSound.play(name); }
const cellAt = (x, y) => { const b = play.board; return [(x - b.x)/b.s, (y - shift().board - b.y)/b.s]; };
const cellsOf = p => workshopGeometry.occupiedCells({...p, column:0, row:0}, data.shapes);

function down(e) {
  if (screen !== 'game' || !play || play.pointer !== null || e.button > 0 || play.result) return;
  const [x,y] = cellAt(...toStage(e)), col = Math.floor(x), row = Math.floor(y), engine = play.engine;
  if (col < 0 || row < 0 || col >= engine.columns || row >= engine.rows) return;
  const id = engine.at(col, row);
  const crate = engine.crateAt(col, row);
  if (crate) { sfx('bump'); return note('Crate opens after ' + (crate.open - engine.exitCount()) + ' more'); }
  if (!id) return;
  if (play.armed) return smash(id);
  if (engine.isScrewed(id)) { sfx('bump'); return note('Screwed down: clear the screwdriver first'); }
  if (engine.isFrozen(id)) { sfx('bump'); return note('Frozen: ' + engine.thawLeft(id) + ' more to thaw'); }
  if (engine.isLocked(id)) { sfx('bump'); return note('Locked: send out the key block'); }
  if (!play.session.start() || !play.drag.begin(id, x, y)) return;
  const was = play.offsets.get(id), at = was ? shown(was) : [0,0], late = Math.hypot(...at) > .02;   // grabbed again before it had settled
  play.pointer = e.pointerId; play.held = id; play.finger = [x, y]; play.offsets.set(id, {dx:at[0], dy:at[1], cell:[0,0], trail:late ? [[0,0]] : null}); view.setPointerCapture(e.pointerId); sfx('pick'); e.preventDefault();
}
function move(e) {
  if (!play || e.pointerId !== play.pointer) return;
  if (!play.session.canCommit()) return cancel();
  const finger = cellAt(...toStage(e)), d = play.drag.update(...finger);
  if (!d) return;
  const o = play.offsets.get(d.id), step = [Math.round(d.dx), Math.round(d.dy)];
  if (step.join() !== o.cell.join()) sfx('tick');
  o.cell = step; o.pull = 0;
  // Exits are magnetic: the block leans toward its own exit, then is taken without letting go.
  let end = [d.dx, d.dy];
  if (d.exit) { o.pull = d.exit.pull; o.gate = d.exit.gateId; const lean = .22*o.pull*o.pull; end = [end[0]+d.exit.dir[0]*lean, end[1]+d.exit.dir[1]*lean]; }
  // A block held up by another can suddenly have a long way to go once the finger finds a way round. It rushes there along that way.
  const jump = far([o.dx, o.dy], d.path) - Math.hypot(finger[0]-play.finger[0], finger[1]-play.finger[1]); play.finger = finger;
  if (o.trail) o.trail.push(...d.path, end);
  else if (jump > .4 && !calm()) { o.trail = [...d.path, end]; sfx('rush'); }
  else [o.dx, o.dy] = end;
  if (d.exit?.take) drop(d.exit);
}
const far = (from, path) => { let sum = 0, a = from; for (const b of path) { sum += Math.hypot(b[0]-a[0], b[1]-a[1]); a = b; } return sum; };
const shown = o => { const k = o.anim ? 1-ease(prog(o.anim)) : 1; return [o.dx*k, o.dy*k]; };
// Moves every rushing block along its way: fast when far behind, and never slower than a brisk slide.
function rush(p, dt) {
  for (const [id, o] of p.offsets) {
    if (!o.trail) continue;
    let go = Math.max(15, far([o.dx, o.dy], o.trail)/.075)*dt/1000;
    while (o.trail.length && go > 0) { const [x, y] = o.trail[0], left = Math.hypot(x-o.dx, y-o.dy); if (left <= go) { o.dx = x; o.dy = y; go -= left; o.trail.shift(); } else { o.dx += (x-o.dx)*go/left; o.dy += (y-o.dy)*go/left; go = 0; } }
    if (!o.trail.length) { o.trail = null; if (o.settle) p.offsets.delete(id); }
  }
}
// Lets go of the held block: into an exit, or onto the squares beneath it.
function drop(exit) {
  const id = play.held, before = play.engine.snapshot().find(p => p.id === id), o = play.offsets.get(id);
  const result = play.drag.finish(true, exit); play.pointer = play.held = null;
  settle(id, before, o, result);
}
function cancel(e) {
  if (!play || play.pointer === null || (e?.pointerId !== undefined && e.pointerId !== play.pointer)) return;
  play.drag.finish(false); play.offsets.delete(play.held); play.pointer = play.held = null;
}
function up(e) {
  if (!play || e.pointerId !== play.pointer) return;
  if (!play.session.canCommit()) return cancel();
  move(e); if (play.pointer !== null) drop(null);
}
// Shows whatever the engine decided: a departure, a peeled shell or a slide into place.
function settle(id, before, o, result) {
  const engine = play.engine;
  const after = engine.snapshot().find(p => p.id === id);
  if (result.exited || result.peeled) {
    const gate = play.level.gates.find(gt => gt.id === result.gateId), {dir, land} = result, at = {column:before.column+land[0], row:before.row+land[1]};
    const cells = cellsOf(before), wide = Math.max(...cells.map(c => c[0]))+1, tall = Math.max(...cells.map(c => c[1]))+1;
    const reach = (dir[0] < 0 ? at.column+wide : dir[0] > 0 ? engine.columns-at.column : dir[1] < 0 ? at.row+tall : engine.rows-at.row) + .6;
    // if it is still on its way to the exit it finishes that trip first
    const way = o.trail ? [[o.dx, o.dy], ...o.trail] : null, from = way ? way.at(-1) : [o.dx, o.dy], piece = {...before, inner:null}, lead = way ? Math.min(230, 40+far(way[0], way)*26) : 0;
    const ghost = {piece, cells, from, way, lead, to:[land[0]+dir[0]*reach, land[1]+dir[1]*reach], dir, gate}, gulp = {gate}, p = play;
    p.ghosts.push(ghost); ghost.a = tween(lead + 190 + 70*Math.min(4, reach), () => { p.ghosts = p.ghosts.filter(x => x !== ghost); });
    p.gulps.push(gulp); gulp.a = tween(ghost.a.dur + 260, () => { p.gulps = p.gulps.filter(x => x !== gulp); });
  }
  if (result.exited) {
    play.offsets.delete(id);
    sfx('exit');
    for (const other of result.thawed ?? []) { const q = engine.snapshot().find(x => x.id === other); if (!q || q.crate) continue; const fx = {piece:q, cells:cellsOf(q)}, p = play; p.cracks.push(fx); fx.a = tween(760, () => { p.cracks = p.cracks.filter(x => x !== fx); }); sfx('melt'); }
    for (const c of play.level.crates ?? []) if (c.open === engine.exitCount()) { const fx = {crate:c}, p = play; p.splits.push(fx); fx.a = tween(620, () => { p.splits = p.splits.filter(x => x !== fx); }); sfx('crate'); }
    for (const gate of result.opened ?? []) { play.doors.set(gate, tween(620)); sfx('door'); }
    if (result.keyId) { note('Lock opened'); sfx('unlock'); }
    else if (result.driver) { note('Unscrewed'); sfx('unlock'); }
    else if (result.opened) note('Exit open');
    else if (result.thawed) note('Thawed');
  } else {
    if (!result.peeled && !result.dx && !result.dy) sfx('bump');
    const rest = {dx:before.column + o.dx - after.column, dy:before.row + o.dy - after.row};
    if (o.trail) { const turn = ([x, y]) => [before.column+x-after.column, before.row+y-after.row]; play.offsets.set(id, {...rest, settle:true, trail:[...o.trail.map(turn), [0,0]]}); }
    else if (rest.dx || rest.dy) { play.offsets.set(id, rest); rest.anim = tween(120, () => { if (play?.offsets.get(id) === rest) play.offsets.delete(id); }); }
    else play.offsets.delete(id);
    if (result.peeled) { sfx('exit'); note('Outer layer off'); }
    else { const shut = shutBeside(after); if (shut) { sfx('bump'); note('This exit opens after ' + engine.gateLeft(shut.id) + ' more'); } }
  }
  record(result);
}
// The closed exit a block has been brought to, if it would otherwise fit through.
function shutBeside(piece) {
  const cells = workshopGeometry.occupiedCells(piece, data.shapes), {columns, rows} = play.engine;
  return play.level.gates.find(gt => { const side = gt.side === 'left' || gt.side === 'right', edge = {left:0, right:columns-1, top:0, bottom:rows-1}[gt.side];
    return gt.color === piece.color && play.engine.gateLeft(gt.id) > 0 && cells.some(c => c[side ? 0 : 1] === edge) && cells.every(c => c[side ? 1 : 0] >= gt.start && c[side ? 1 : 0] < gt.start+gt.span); });
}
function record(result) {
  const p = play, round = p.session.record(result, p.engine.snapshot().length);
  if (round.state === 'won') finish(round);
}
function finish(round) {
  const p = play, blocks = p.start.size; p.result = 'won'; sfx('win'); map.warm();
  let got = {coins:0, bonus:0, first:false, stars:C.rate(p.uses), plays:0, spins:0}, saved = true;
  try { got = save.win(p.n, round.moves, p.uses, blocks); } catch { saved = false; }
  const next = p.n < C.LAST ? p.n+1 : null, onward = () => openMap(got.first ? p.n : undefined), many = (n, one) => '+' + n + ' ' + one + (n > 1 ? 's' : '');
  const left = Math.ceil(round.remainingMs/1000), lines = ['Finished with ' + Math.floor(left/60) + ':' + String(left%60).padStart(2, '0') + ' left', p.uses ? (p.uses > 1 ? p.uses + ' items used' : 'One item used') : 'No items used'];
  if (got.coins) lines.push('+' + got.coins + ' coins');
  if (got.bonus) lines.push('+' + got.bonus + ' bonus for using no items');
  if (got.plays) lines.push(many(got.plays, 'toy hunt play'));
  if (got.spins) lines.push(many(got.spins, 'wheel spin'));
  if (!saved) lines.push('This result could not be saved.');
  tween(1500, () => {
    if (play !== p) return;
    info(next ? 'Level ' + p.n + ' complete!' : 'You finished Toy Workshop!', lines.join('\n'),
      [[next ? 'Next level' : 'World map', onward, 'go'], ['Replay', restart], ['World map', onward]].filter((b,i) => next || i < 2), true, {stars:got.stars});
  });
}
// ----- a message for him -----
// Suggested words she can change, a link that opens Messages with them, and a copy button where links to other apps are blocked. The game
// cannot see whether anything was sent and never says so. The words are kept only while the page reloads itself, never saved.
let draft = null;
function writeToHim(deed, done, words = deed.say[0]) {
  let k = Math.max(0, deed.say.indexOf(words)); const put = (tag, props, text) => { const e = Object.assign(document.createElement(tag), props); if (text) e.textContent = text; return e; };
  info(deed.text, '', []); const body = document.getElementById('dialog-body'), actions = document.getElementById('dialog-actions');
  const area = put('textarea', {id:'words', rows:4, value:words}); area.setAttribute('aria-label', 'Your message'); const hint = put('p', {id:'words-hint'}, 'Make it yours, or send it as it is.'); hint.setAttribute('role', 'status');
  const link = put('a', {className:'go', target:'_blank', rel:'noopener'}, 'Open Messages'), sync = () => { draft = {id:deed.id, words:area.value}; link.href = 'sms:?&body=' + encodeURIComponent(area.value); };
  const act = (label, fn) => { const b = put('button', {type:'button'}, label); b.onclick = fn; return b; }, close = fn => () => { draft = null; dialog.close(); fn?.(); };
  const copy = act('Copy', () => { const ok = () => { hint.textContent = 'Copied. Paste it into a message to him.'; }, no = () => { area.focus(); area.select(); hint.textContent = 'Press and hold the words, then tap Copy.'; }; try { navigator.clipboard.writeText(area.value).then(ok, no); } catch { no(); } });
  const other = act('Another idea', () => { k = (k+1)%deed.say.length; area.value = deed.say[k]; sync(); sfx('tap'); });
  area.oninput = sync; link.onclick = () => { hint.textContent = 'If Messages did not open, tap Copy instead.'; }; sync();
  const pair = put('div', {className:'pair'}); pair.append(other, copy); body.append(area, hint); actions.replaceChildren(link, pair, act('I did it', close(() => { sfx('tap'); done(); })), act('Not now', close()));
}
dialog.addEventListener('close', () => { draft = null; });
// Where the page can be replaced while it is open, a message being written comes back with it.
function keepDraft() { const hot = globalThis.claude?.hot; hot?.snapshot?.(() => draft ? {draft} : {}); hot?.ready?.(data => { const was = data?.draft, deed = was && save.deeds().find(d => d?.id === was.id && d.say); if (deed && typeof was.words === 'string' && screen === 'map') { visit('love'); arcade.write(deed, was.words); } }); }

// ----- losing stars -----
const STAR_X = [557, 599, 641], STAR_Y = 146;
// Using an item: one star slips off its place and falls. The last one holds until time runs out.
function useItem(p) { const had = C.rate(p.uses); p.uses++; if (C.rate(p.uses) < had) p.falls.push({i:had-1, t0:now()+420, hang:820}); }
// Out of time: the stars go one by one, the last hanging on longest while the robot watches. Then he drops out of sight, and only then the dialog.
function fail() {
  const p = play, lit = C.rate(p.uses); p.result = 'failed'; cancel(); p.armed = false; sfx('fail'); p.lost = true;
  let hearts = 0; try { hearts = save.lose(); } catch { hearts = stock().hearts; }
  if (!calm()) for (let k = 0; k < lit; k++) p.falls.push({i:lit-1-k, t0:now()+350+k*430, hang:k === lit-1 ? 1250 : 560});
  p.grief = 350+(lit-1)*430+1250;
  if (!calm()) tween(p.grief+workshopRobot.LET_GO, () => { if (play === p) sfx('tumble'); });
  tween(p.grief+1250, () => { if (play !== p) return;
    info("Time's up", hearts ? 'You lost a heart. ' + (hearts > 1 ? hearts + ' left.' : 'Only one left.') : 'That was your last heart.\nAll five come back at midnight.', [hearts ? ['Try again', restart, 'go'] : ['Win a heart back', () => { openMap(); visit('love'); }, 'go'], ['World map', () => openMap()]], true, {hearts}); });
}
// Every morning brings all hearts back; before that, a good deed for him wins one.
function noHearts() { info('Out of hearts', 'All five come back at midnight.\nOr do something sweet for him and win one back now.', [['Win a heart back', () => { if (screen !== 'map') openMap(); visit('love'); }, 'go'], ['World map', () => { if (screen !== 'map') openMap(); }]], true, {hearts:0, quiet:true}); }
function drawFalls(p, s) {
  p.falls = p.falls.filter(f => { const t = now()-f.t0;
    if (t >= 0 && !f.slipped) { f.slipped = true; if (!p.lost) sfx('slip'); } if (t >= f.hang && !f.gone) { f.gone = true; sfx('drop'); }
    return workshopStars.slip(g, STAR_X[f.i], STAR_Y+s.head, 19, t, f.hang, H); });
}
// While he grieves he watches the star that is going.
function mourn(p) { const f = p.falls.find(f => now() >= f.t0); if (!f) return [-.2, .9]; const t = now()-f.t0-f.hang; return [-.95, t < 0 ? -.35 : Math.min(1, t/330-.35)]; }

// ---------- tools ----------
const running = () => play && !play.result && !dialog.open && (play.session.snapshot().state === 'ready' || play.session.canCommit());
function shop(tool, label) {
  if (stock().inventory[tool] > 0) return false;
  const price = C.PRICE[tool];
  info('Out of ' + label, 'You have ' + stock().coins + ' coins.', [['Buy one for ' + price, () => { if (save.buy(tool)) sfx('unlock'); }, 'go', stock().coins < price], ['Not now', () => {}]]);
  return true;
}
function useFreeze() {
  if (!running() || shop('freeze', 'Freeze')) return;
  if (play.session.snapshot().state === 'ready') play.session.start();
  if (play.session.activateFreeze(10, () => save.spend('freeze'))) { useItem(play); sfx('freeze'); note('Timer frozen'); }
}
function useSand() {
  if (!running() || shop('sand', 'Hourglass')) return;
  if (play.session.snapshot().state === 'ready') play.session.start();
  if (play.sandFx) return;
  if (play.session.addTime(SAND, () => save.spend('sand'))) { const p = play; useItem(p); sfx('sand'); note('+' + SAND + ' seconds'); p.sandFx = tween(1000, () => { p.sandFx = null; }); p.sandFx.gain = SAND*1000; }
}
function useHammer() {
  if (!play || play.result) return;
  if (play.armed) { play.armed = false; return note('Hammer put away'); }
  if (!running() || shop('hammer', 'Hammer')) return;
  play.armed = true; note('Tap a block to break it', 8000);
}
function smash(id) {
  const p = play, engine = p.engine, piece = engine.snapshot().find(x => x.id === id);
  if (!piece || !engine.canDestroy(id)) { sfx('bump'); return note('That block cannot be broken'); }
  if (p.session.snapshot().state === 'ready') p.session.start();
  if (!p.session.canCommit() || !save.spend('hammer')) return;
  const result = engine.destroy(id); p.armed = false; useItem(p); p.note = '';
  sfx('hammer');
  const cells = cellsOf(piece), fx = {piece, cells, a:tween(520, () => { p.shards = p.shards.filter(s => s !== fx); })}; p.shards.push(fx);
  record(result);
}

// ---------- drawing the game screen ----------
function drawPiece(piece, x, y, engine) {
  const b = play.board, cells = cellsOf(piece);
  D.piece(g, piece, cells, b.s, x, y, {locked:engine.isLocked(piece.id), screwed:engine.isScrewed(piece.id), thaw:engine.thawLeft(piece.id)});
}
// ----- the freeze item's ice: it closes in from the edges and melts away from the middle -----
const MW = 84, MH = 132, melt = {order:null, mask:null, wet:null}, sheets = {};
function iceStep(p, frozen) {
  const t = now(), dt = Math.min(80, t-p.icedAt); p.icedAt = t; const was = p.ice;
  p.ice = calm() ? +frozen : Math.max(0, Math.min(1, p.ice + (frozen ? dt/520 : -dt/2300)));
  if (!frozen && was > 0 && !p.thawing) { p.thawing = true; if (!p.result) { sfx('thaw'); note('Thawing: the clock is running'); } }
  if (frozen || !p.ice) p.thawing = false;
  return p.ice;
}
function meltMask(ice) {
  if (!melt.order) {
    const lump = (x, y, k) => Math.sin(x*k*1.3+y*k*.7)*.5 + Math.sin(x*k*.6-y*k*1.7+2)*.5; melt.order = new Float32Array(MW*MH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const u = x/(MW-1)*2-1, v = y/(MH-1)*2-1.05; melt.order[y*MW+x] = Math.min(1, Math.max(0, .1 + .62*Math.hypot(u, v*.92)**1.35 + .1*lump(u, v, 5) + .06*lump(v, u, 11) + .05*lump(u, v, 21))); }
    for (const k of ['mask', 'wet']) { melt[k] = D.canvas(MW, MH); }
  }
  const line = -.14 + (1-ice)*1.28;
  for (const [k, rgb] of [['mask', [0,0,0]], ['wet', [226,248,255]]]) { const q = melt[k].getContext('2d'), im = q.createImageData(MW, MH), d = im.data;
    for (let i = 0; i < melt.order.length; i++) { const e = (melt.order[i]-line)/.12; d[i*4] = rgb[0]; d[i*4+1] = rgb[1]; d[i*4+2] = rgb[2]; d[i*4+3] = k === 'mask' ? 255*Math.max(0, Math.min(1, e)) : 150*Math.exp(-(((e-.55)/.42)**2)); }
    q.putImageData(im, 0, 0); }
}
// Paints a frozen part of the scene, less whatever has melted. `top` is where the part's own origin sits on the stage.
function icy(name, [x, y, w, h], top, paint, sharp = 1, wet = 1) {
  const k = Math.min(1, dpr*scale)*sharp, c = sheets[name] ??= D.canvas(8, 8), q = c.getContext('2d'), cw = Math.ceil(w*k), ch = Math.ceil(h*k);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } else { q.setTransform(1,0,0,1,0,0); q.clearRect(0, 0, cw, ch); }
  q.globalCompositeOperation = 'source-over'; q.setTransform(k,0,0,k,-x*k,-y*k); paint(q);
  const left = -offX/scale, wide = innerWidth/scale;
  q.globalCompositeOperation = 'destination-in'; q.drawImage(melt.mask, left, -top, wide, H); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = wet; q.drawImage(melt.wet, left, -top, wide, H); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
  g.drawImage(c, x, y, cw/k, ch/k);
}
// Meltwater: runnels down the board and drops falling from the clock and the frame.
function meltwater(p, s) {
  const u = 1-p.ice, b = p.board, hash = i => { const v = Math.sin(i*127.1+3)*43758.5; return v-Math.floor(v); };
  const drop = (x, y, r, a) => { g.fillStyle = `rgba(168,226,255,${a})`; g.beginPath(); g.moveTo(x, y-r*2.3); g.quadraticCurveTo(x+r*1.25, y-r*.1, x, y+r); g.quadraticCurveTo(x-r*1.25, y-r*.1, x, y-r*2.3); g.fill(); g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x-r*.28, y-r*.1, r*.24, 0, 7); g.fill(); };
  for (let i = 0; i < 22; i++) { const v = (u-hash(i)*.62)/.38; if (v <= 0 || v >= 1) continue; const x = b.x+hash(i+40)*b.w, y0 = b.y+s.board+hash(i+80)*b.h*.45, len = (.2+.5*hash(i+9))*b.h*v**1.4, a = .75*Math.min(1, (1-v)*3);
    const w = g.createLinearGradient(0, y0, 0, y0+len); w.addColorStop(0, 'rgba(190,234,255,0)'); w.addColorStop(1, `rgba(200,238,255,${a*.55})`); g.strokeStyle = w; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x+Math.sin(i)*3, y0+len); g.stroke(); drop(x+Math.sin(i)*3, y0+len, 6+3*hash(i+5), a); }
  for (let i = 0; i < 26; i++) { const v = (u-hash(i+200)*.66)/.34; if (v <= 0 || v >= 1) continue; const header = i%2, x = header ? 250+hash(i+240)*530 : b.x-50+hash(i+240)*(b.w+100), y0 = header ? s.head+452 : b.y+b.h+s.board+52, hang = Math.min(1, v/.35), fall = Math.max(0, v-.35)/.65;
    drop(x, y0+hang*7+fall*fall*330, (5+3*hash(i+3))*hang, .95*Math.min(1, (1-v)*4)); }
}
const SAND = 15;                                          // seconds an hourglass adds
const WAIT = 4000;                                        // how long the robot lets you think before he gets restless
function drawGame() {
  const p = play, t = now(); rush(p, Math.min(60, t-(p.drawnAt ?? t))); p.drawnAt = t;
  const s = shift(), snap = p.session.snapshot(), ice = iceStep(p, snap.frozen), solid = ice >= 1, bare = ice <= 0, cold = ice > .5, wide = [-offX/scale, innerWidth/scale];
  if (!solid && !bare) meltMask(ice);
  const pat = g.createPattern(D.images.fabric, 'repeat'); g.fillStyle = pat; g.fillRect(wide[0], 0, wide[1], H);
  if (!bare) { g.fillStyle = `rgba(20,110,170,${.28*ice})`; g.fillRect(wide[0], 0, wide[1], H); }
  // match the fabric to the header's darker lower edge
  const shade = g.createLinearGradient(0, s.head+330, 0, s.head+520); shade.addColorStop(0, 'rgba(0,14,18,0)'); shade.addColorStop(1, 'rgba(0,14,18,.12)');
  g.fillStyle = shade; g.fillRect(wide[0], s.head+330, wide[1], H);
  const gears = cogs.update(now(), snap.frozen || calm()), cog = (i, art, x, y, k = 1) => workshopGears.draw(g, D.images['gear_'+art], x, y, gears[i].angle, k);
  cog(3, 'd', -13, H-30); cog(4, 'e', 1016, H-2);
  g.save(); g.translate(0, s.head);
  const thinking = snap.state === 'ready' && !dialog.open ? Math.max(0, now()-p.idleAt-WAIT) : 0;
  const robot = p.robot.update(snap, p.level.countdownSeconds, {now:now(), look:p.lost ? mourn(p) : gaze(p), calm:calm(), hold:p.grief, wait:thinking});
  // the moves and stars sit on a plate of their own; the robot passes in front of it on his way out
  const early = p.lost && bare, tally = () => {
    D.baked(g, 'tally', [330,110,364,74], q => { q.fillStyle = 'rgba(0,0,0,.4)'; D.round(q, 341, 121, 342, 52, 26); q.fill(); const v = q.createLinearGradient(0, 122, 0, 170); v.addColorStop(0, '#031417'); v.addColorStop(1, '#08282b'); q.fillStyle = v; D.round(q, 343, 122, 338, 48, 24); q.fill(); q.strokeStyle = '#4b7a78'; q.lineWidth = 2; q.stroke(); });
    D.text(g, 'Moves ' + snap.moves, 437, 147, 27);
    // three stars to begin with; the ones on their way down are drawn last, over everything
    D.baked(g, 'sockets', [520,110,160,74], q => { for (const x of STAR_X) { workshopStars.socket(q, x, STAR_Y, 17.5); q.save(); q.translate(x, STAR_Y); workshopStars.path(q, 17.5); q.strokeStyle = 'rgba(255,214,130,.42)'; q.lineWidth = 2.2; q.stroke(); q.restore(); } });
  };
  if (!solid) {
    g.drawImage(D.images.head, 0, 0);
    // the frozen header has its own gears, held fast by the ice
    g.save(); g.beginPath(); g.rect(-400, -400, 2400, 900); g.arc(119, 64, 42, 0, 7, true); g.clip();
    D.baked(g, 'cogshade', [-120,-120,260,290], q => { q.fillStyle = '#000'; for (const [x,y,r] of [[58,46,34],[8,74,50],[-8,6,76]]) { const v = q.createRadialGradient(x, y, r*.6, x, y, r+14); v.addColorStop(0, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-120, -120, 260, 290); } });
    cog(2, 'dim', 56, 42, .66); cog(1, 'b', 5.5, 67.5); cog(0, 'a', -12, -3); g.restore();
    D.baked(g, 'cogshade2', [950,260,170,170], q => { const v = q.createRadialGradient(1036, 348, 30, 1036, 348, 66); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(950, 260, 170, 170); });
    cog(5, 'c', 1034, 341);
    if (early) tally();
    workshopRobot.back(g, D.images, robot, D.baked); D.baked(g, 'placard', [205,190,610,270], q => { q.shadowColor = 'rgba(0,0,0,.55)'; q.shadowBlur = 28; q.shadowOffsetY = 14; q.drawImage(D.images.placard, 235, 210); });
    if (!bare) workshopRobot.front(g, D.images, robot);
  }
  if (solid) g.drawImage(D.images.head_ice, 0, 0); else if (!bare) icy('head', [0, 0, 1024, D.images.head_ice.height], s.head, q => q.drawImage(D.images.head_ice, 0, 0), 1, .3);
  D.text(g, 'Level ' + p.n, 511, 47, 42);
  D.text(g, WORLD(p.n), 511, 84, 24, '#ffc93d', 800, 'center', 2);
  if (!early) tally();
  if (!p.lost) for (let i = 0; i < C.rate(p.uses); i++) D.baked(g, 'lit'+i, [STAR_X[i]-32, STAR_Y-32, 64, 68], q => workshopStars.star(q, STAR_X[i], STAR_Y, 19));
  D.text(g, String(stock().coins), 806, 66, 30);
  // the hourglass pours its time back in along the lamps
  const pour = p.sandFx ? ease(prog(p.sandFx)) : 1, left = Math.max(0, snap.remainingMs - (p.sandFx ? p.sandFx.gain*(1-pour) : 0));
  D.clock(g, {seconds:Math.ceil(left/1000), left, now:now(), calm:calm(), total:p.level.countdownSeconds, frozen:cold, failed:snap.state === 'failed', rise:p.sandFx ? Math.min(1, 3*(1-prog(p.sandFx))) : 0});
  if (bare) workshopRobot.front(g, D.images, robot);
  if (p.sandFx) { const t = prog(p.sandFx); g.globalAlpha = 1 - t**3; D.text(g, '+' + SAND + 's', 512, 420 - t*60, 56, '#ffd65c'); g.globalAlpha = 1; }
  g.restore();
  g.save(); g.translate(0, s.board); drawBoard(p, ice, s.board); g.restore();
  g.save(); g.translate(0, s.tools); drawTools(p, ice, s.tools, snap.frozen); g.restore();
  // the frozen header brings its own frost, so the border makes room for it; on tall phones it also covers the strip above
  const frost = to => D.baked(to, 'frost'+Math.round(H), [0,0,1024,H], q => { q.drawImage(D.images.frost, 0, 0, 1024, 1536, 0, 0, 1024, H);
    if (s.head > 8) { const T = s.head+70, strip = D.canvas(1024, T), z = strip.getContext('2d'); let v = z.createLinearGradient(0, s.head*.5, 0, T);
      z.drawImage(D.images.frost, 0, 560, 1024, T, 0, 0, 1024, T); z.scale(1, -1); z.drawImage(D.images.frost, 0, 1536-T, 1024, T, 0, -T, 1024, T); z.scale(1, -1); z.globalCompositeOperation = 'destination-in'; v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = v; z.fillRect(0, 0, 1024, T);
      q.globalCompositeOperation = 'destination-in'; v = q.createLinearGradient(0, s.head, 0, s.head+110); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); q.fillStyle = v; q.fillRect(0, 0, 1024, H); q.globalCompositeOperation = 'source-over'; q.drawImage(strip, 0, 0); } });
  if (solid) frost(g); else if (!bare) for (const [i, edge] of [[0, 0, 200, H], [824, 0, 200, H], [200, H-170, 624, 170], [200, 0, 624, 60+s.head]].entries()) icy('frost'+i, edge, 0, frost, .7); // it only touches the edges
  if (p.thawing) meltwater(p, s);
  if (p.lost) { const k = calm() ? 1 : Math.min(1, (now()-(p.lostAt ??= now()))/1600); const v = g.createLinearGradient(0, s.head+430, 0, s.head+620); v.addColorStop(0, 'rgba(1,8,14,0)'); v.addColorStop(1, `rgba(1,8,14,${.58*k})`); g.fillStyle = v; g.fillRect(wide[0], s.head+430, wide[1], H); }
  drawFalls(p, s);
  const msg = now() < p.noteUntil ? p.note : '';
  if (msg) { g.font = `800 30px ${D.FONT}`; const w = g.measureText(msg).width + 48;
    g.fillStyle = 'rgba(3,24,28,.92)'; D.round(g, 512-w/2, s.tools+1246, w, 50, 25); g.fill(); D.text(g, msg, 512, s.tools+1272, 30); }
}
// The corner gears, each on its own clock: big, middle and small top left, fine-toothed and riveted at the bottom, one on the right.
const cogs = workshopGears.create([15,16,16,34,6,16]);
// He watches the block being moved.
function gaze(p) {
  const piece = p.held && p.engine.snapshot().find(x => x.id === p.held); if (!piece) return null;
  const o = p.offsets.get(p.held) ?? {dx:0, dy:0};
  return [(piece.column+o.dx+.5)/p.board.columns*2-1.4, (piece.row+o.dy+.5)/p.board.rows*2-1];
}
// The point a share of the way along a run of points.
function along(way, share) {
  let go = far(way[0], way)*share; for (let i = 1; i < way.length; i++) { const [a, b] = [way[i-1], way[i]], d = Math.hypot(b[0]-a[0], b[1]-a[1]); if (d >= go) return d ? [a[0]+(b[0]-a[0])*go/d, a[1]+(b[1]-a[1])*go/d] : b; go -= d; } return way.at(-1);
}
function drawBoard(p, ice, top) {
  const b = p.board, engine = p.engine, pieces = engine.snapshot();
  const bed = (to, cold) => { D.frame(to, b, cold); const tile = D.tile(b.s, cold); for (let y = 0; y < b.rows; y++) for (let x = 0; x < b.columns; x++) to.drawImage(tile, b.x + x*b.s, b.y + y*b.s); };
  if (ice < 1) bed(g, false);
  if (ice >= 1) bed(g, true); else if (ice > 0) icy('board', [b.x-90, b.y-78, b.w+184, b.h+160], top, q => bed(q, true));
  const used = new Set([...pieces, ...p.ghosts.map(x => x.piece)].flatMap(x => [x.color, x.inner]).filter(Boolean));
  const heldAt = p.held && p.offsets.get(p.held);
  const glow = gt => { const gulp = p.gulps.find(x => x.gate === gt), t = gulp ? prog(gulp.a) : 1;
    return Math.max(gulp ? (t < .5 ? 1 : 2-2*t) : 0, heldAt?.pull && heldAt.gate === gt.id ? .75*heldAt.pull : 0); };
  const look = gt => ({dim:!used.has(gt.color), pull:glow(gt)});
  for (const gt of p.level.gates) D.gateFloor(g, gt, b, look(gt));
  const at = piece => { const o = p.offsets.get(piece.id); let dx = 0, dy = 0;
    if (o) [dx, dy] = shown(o);
    return [b.x + (piece.column+dx)*b.s, b.y + (piece.row+dy)*b.s]; };
  g.save(); D.openings(g, p.level.gates, b); g.clip();
  const order = [...pieces].sort((a,c) => (a.id === p.held) - (c.id === p.held) || a.row - c.row);
  for (const piece of order) {
    if (piece.crate && engine.crateAt(piece.column + cellsOf(piece)[0][0], piece.row + cellsOf(piece)[0][1])) continue;
    const [x,y] = at(piece), held = piece.id === p.held;
    drawPiece(piece, x, held ? y-4 : y, engine);
  }
  for (const c of p.level.crates ?? []) if (c.open > engine.exitCount()) D.crate(g, b, {...c, left:c.open - engine.exitCount()});
  g.restore();
  // A departing block accelerates over the chute floor and under the lip, as if drawn in.
  for (const ghost of p.ghosts) {
    // it squares up with the opening first, then goes
    const spent = prog(ghost.a)*ghost.a.dur, p1 = Math.max(0, (spent-ghost.lead)/Math.max(1, ghost.a.dur-ghost.lead)), go = p1**1.9, line = ease(Math.min(1, p1*2.5)), tx = ghost.dir[0] ? go : line, ty = ghost.dir[1] ? go : line;
    let dx = ghost.from[0] + (ghost.to[0]-ghost.from[0])*tx, dy = ghost.from[1] + (ghost.to[1]-ghost.from[1])*ty;
    if (spent < ghost.lead) [dx, dy] = along(ghost.way, spent/ghost.lead);
    g.save(); D.openings(g, [ghost.gate], b); g.clip(); drawPiece(ghost.piece, b.x + (ghost.piece.column+dx)*b.s, b.y + (ghost.piece.row+dy)*b.s, engine); g.restore();
  }
  for (const gt of p.level.gates) { D.gateLip(g, gt, b, look(gt)); const shut = engine.gateLeft(gt.id), door = p.doors.get(gt.id); if (shut || door) D.shutter(g, gt, b, shut, shut ? 0 : ease(prog(door))); }
  for (const fx of p.splits) D.crateBreak(g, b, fx.crate, prog(fx.a));
  // Ice breaking off a block: the shell cracks, then chips tumble away.
  for (const fx of p.cracks) {
    const t = prog(fx.a), home = pieces.find(q => q.id === fx.piece.id) ?? fx.piece, [x0, y0] = at(home);
    if (t < .45) { g.save(); g.globalAlpha = 1 - t/.45; D.piece(g, home, fx.cells, b.s, x0, y0, {thaw:1}); g.restore(); }
    g.save(); g.globalAlpha = Math.min(1, 2.4*(1-t)); fx.cells.forEach(([cx, cy], i) => { for (let k = 0; k < 7; k++) { const a = (i*7+k)*2.4, d = b.s*(.25+t*(.7+k%3*.35)), z = b.s*(.07+.035*(k%3));
      g.save(); g.translate(x0+(cx+.5)*b.s+Math.cos(a)*d, y0+(cy+.5)*b.s+Math.sin(a)*d+t*t*b.s*1.4); g.rotate(a+t*5*(k%2 ? 1 : -1)); g.fillStyle = k%2 ? 'rgba(232,248,255,.95)' : 'rgba(150,216,248,.9)'; g.beginPath(); g.moveTo(0, -z*1.4); g.lineTo(z, z*.2); g.lineTo(z*.2, z); g.lineTo(-z*.8, z*.4); g.closePath(); g.fill(); g.restore(); } });
    g.restore();
  }
  for (const fx of p.shards) {
    const t = prog(fx.a), x0 = b.x + fx.piece.column*b.s, y0 = b.y + fx.piece.row*b.s;
    g.save(); g.globalAlpha = 1 - t; g.fillStyle = D.PAINT[fx.piece.color];
    fx.cells.forEach(([cx,cy], i) => { for (let k = 0; k < 6; k++) { const a = (i*6+k)*2.4, r = t*b.s*(1 + k%3*.5);
      g.save(); g.translate(x0+(cx+.5)*b.s+Math.cos(a)*r, y0+(cy+.5)*b.s+Math.sin(a)*r+t*t*b.s); g.rotate(a+t*6); g.fillRect(-b.s*.12, -b.s*.1, b.s*.24, b.s*.2); g.restore(); } });
    g.restore();
    const h = D.images.hammer, swing = Math.min(1, t*3), hs = b.s*1.7, c = fx.cells[0];
    g.save(); g.globalAlpha = Math.min(1, (1-t)*2); g.translate(x0+(c[0]+1.1)*b.s, y0+(c[1]+.6)*b.s); g.rotate(.9 - 1.6*swing); g.drawImage(h, -hs*.8, -hs*.7, hs, hs); g.restore();
  }
}
function drawTools(p, ice, top, frozen) {
  const inv = stock().inventory, icons = ['freezeIcon','hammer','sand','restartIcon'], xs = [112,322,526,735], ws = [174,174,173,170];
  const trays = (to, art) => xs.forEach((x, i) => to.drawImage(D.images[art], x + ws[i]/2 - 100, 1297));
  if (ice > 0 && ice < 1) { trays(g, 'tile'); icy('tools', [0, 1280, 1024, 240], top, q => trays(q, 'tile_ice'), 1, .6); }
  xs.forEach((x, i) => {
    const active = (i === 0 && frozen) || (i === 1 && p.armed);
    if (active) { g.save(); g.shadowColor = i ? '#ffd65c' : '#46c8ff'; g.shadowBlur = 40; }
    if (ice <= 0 || ice >= 1 || active) g.drawImage(D.images[ice > .5 ? 'tile_ice' : 'tile'], x + ws[i]/2 - 100, 1297);
    if (active) { g.strokeStyle = i ? '#ffd65c' : '#7fdcff'; g.lineWidth = 5; D.round(g, x + ws[i]/2 - 89, 1308, 178, 176, 36); g.stroke(); g.restore(); }
    const size = [132,136,134,126][i];
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.drawImage(D.images[icons[i]], x + ws[i]/2 - size/2, 1397 - size/2, size, size); g.restore();
    if (i < 3) D.badge(g, [264,470,677][i], 1322, [inv.freeze, inv.hammer, inv.sand][i]);
  });
}

// ---------- dialogs ----------
let pausedByDialog = false;
// `show`: {stars:n} for the star show, {hearts:n left} for the breaking heart (quiet: just the row).
function info(title, body, actions, sticky=false, show={}) {
  cancel(); workshopStars.stop(); workshopHearts.stop();
  const party = document.getElementById('party'), shelf = document.getElementById('stars'), hearts = show.hearts !== undefined; party.hidden = shelf.hidden = !show.stars && !hearts;
  if (show.stars) shelf.setAttribute('aria-label', show.stars + (show.stars === 1 ? ' star' : ' stars') + ' of 3'); else if (hearts) shelf.setAttribute('aria-label', show.hearts + ' of ' + C.HEARTS + ' hearts left'); else shelf.removeAttribute('aria-label');
  if (play && !play.result) { play.session.suspend(); pausedByDialog = true; }
  document.getElementById('dialog-title').textContent = title;
  document.getElementById('dialog-body').textContent = body;
  document.getElementById('dialog-actions').replaceChildren(...actions.map(([label, fn, cls, disabled]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.disabled = Boolean(disabled);
    b.onclick = () => { dialog.close(); fn(); }; return b; }));
  dialog.dataset.sticky = String(sticky);
  document.getElementById('save-status').textContent = saveBroken ? 'Progress cannot be saved in this browser.' : '';
  if (!dialog.open) dialog.showModal();
  if (show.stars) workshopStars.start(party, shelf, show.stars, {calm:calm(), sfx});
  if (hearts) workshopHearts.start(party, shelf, {left:show.hearts, max:C.HEARTS}, D.images, {calm:calm() || show.quiet, sfx:show.quiet ? () => {} : sfx});
}
dialog.addEventListener('cancel', e => { if (dialog.dataset.sticky === 'true') e.preventDefault(); });
dialog.addEventListener('close', () => { workshopStars.stop(); workshopHearts.stop(); if (play) play.idleAt = now(); if (pausedByDialog && play && !document.hidden && !dialog.open) { play.session.resume(); pausedByDialog = false; } placeHits(); });
function openPause() { if (play && !play.result) info('Paused', 'Each item you use costs a star.\nRunning out of time costs a heart.', [['Resume', () => {}, 'go'], ['Restart', restart], ['World map', () => openMap()]]); }
function openSettings() {
  const s = stock().settings, again = (name, value) => { save.setting(name, value); openSettings(); };
  info('Settings', 'Drag blocks out through gates of their color. Tap the clock to pause.', [
    ['Sound: ' + (s.sound ? 'On' : 'Off'), () => again('sound', !s.sound)],
    ['Vibration: ' + (s.haptics ? 'On' : 'Off'), () => again('haptics', !s.haptics)],
    ['Motion: ' + {system:'Match device', reduced:'Reduced', full:'Full'}[s.motion], () => again('motion', {system:'reduced', reduced:'full', full:'system'}[s.motion])],
    ['Reset progress…', () => info('Reset all progress?', 'Levels, coins and tools go back to the start. This cannot be undone.', [['Keep my progress', () => {}, 'go'], ['Erase and start over', () => { save.reset(); openMap(); }]])],
    ['Done', () => {}, 'go']]);
}

// ---------- loop ----------
function frame() {
  requestAnimationFrame(frame);
  const t = now();
  for (const a of anims.filter(a => t - a.t0 >= a.dur)) { anims.splice(anims.indexOf(a), 1); a.done?.(); }
  g.setTransform(dpr,0,0,dpr,0,0); g.fillStyle = '#06262b'; g.fillRect(0, 0, innerWidth, innerHeight);
  g.setTransform(dpr*scale,0,0,dpr*scale,dpr*offX,0);
  if (screen === 'map' || screen === 'gift') { map.draw(); if (!map.riding && screen === 'map') arcade.drawIcons(); followMap(); }
  if (EXTRAS.includes(screen)) arcade.draw();
  else if (screen === 'game' && play) {
    const s = play.session.tick();
    if (s.state === 'failed' && !play.result) fail();
    if (s.state === 'playing' && !s.frozen && s.seconds <= 10 && s.seconds !== play.lastSecond) { play.lastSecond = s.seconds; sfx(s.seconds <= 3 ? 'warn' : 'tock'); }
    drawGame();
  }
}
view.addEventListener('pointerdown', e => { if (play) play.idleAt = now(); down(e); });
view.addEventListener('pointermove', move);
view.addEventListener('pointerup', up);
view.addEventListener('pointercancel', cancel);
view.addEventListener('lostpointercapture', cancel);
addEventListener('resize', layout);
addEventListener('keydown', e => { if (e.key === 'Escape' && play?.armed) play.armed = false; });
document.addEventListener('visibilitychange', () => {
  if (!play) return;
  if (document.hidden) { cancel(); play.session.suspend(); } else if (!dialog.open) { play.session.resume(); pausedByDialog = false; }
});
addEventListener('storage', () => { if (screen === 'map') placeHits(); });
Promise.all([D.load(workshopArt), document.fonts?.load('800 40px Toy')]).then(() => { layout(); openMap(); frame(); keepDraft(); document.body.dataset.ready = 'true'; });
// Read-only hook for automated browser checks.
globalThis.workshopDebug = {get play() { return play; }, get screen() { return screen; }, toClient:(col, row) => [offX + (play.board.x + col*play.board.s)*scale, (play.board.y + shift().board + row*play.board.s)*scale], save:() => stock(), map, cogs, arcade};
})();
