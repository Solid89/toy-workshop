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
  } else {
    placeMapHits();
  }
}

// ---------- world map ----------
let road = null, recall = null;
const map = workshopMap.create({g, D, now, calm, sfx:n => sfx(n), H:() => H, current:() => save.current(), selected:() => selected, coins:() => stock().coins,
  through:() => stock().completedThrough});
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
  button('Play level ' + selected, 150, 1268+s.play, 724, 200, () => startLevel(selected));
  followMap();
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
const onMap = () => screen === 'map' && !dialog.open;
addEventListener('pointerdown', e => { if (onMap() && e.button <= 0) map.down(e.pointerId, e.clientY/scale); });
addEventListener('pointermove', e => { if (onMap()) map.drag(e.pointerId, e.clientY/scale); });
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, e => map.release(e.pointerId));
addEventListener('click', e => { if (screen === 'map' && map.justScrolled() && hits.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
addEventListener('wheel', e => { if (onMap()) map.nudge(-e.deltaY/scale*(e.deltaMode ? 30 : 1)); }, {passive:true});
addEventListener('keydown', e => { if (!onMap()) return; const d = {ArrowUp:1, ArrowDown:-1, PageUp:5, PageDown:-5}[e.key]; if (d) { e.preventDefault(); map.nudge(d*workshopMap.GAP); } });

// ---------- play ----------
const levelData = n => data.levels[n-1];
function startLevel(n) {
  if (!save.unlocked(n)) return;
  leavePlay(); sfx('tap');
  const entry = levelData(n), level = entry.level;
  const engine = workshopGeometry.create(level, data.shapes);
  play = {n, level, par:entry.par, engine, drag:makeDrag(engine), session:workshopSession.create({seconds:level.countdownSeconds}),
    offsets:new Map(), ghosts:[], board:D.boardFor(level.columns, level.rows), armed:false, hammerUsed:false, pointer:null, held:null,
    note:'', noteUntil:0, result:null, shards:[], start:new Map(engine.snapshot().map(p => [p.id, p])), lastSecond:null, sandFx:null, robot:workshopRobot.create(), gulps:[]};
  screen = 'game'; map.stop(); placeHits();
  say('Level ' + n + '. ' + WORLD(n) + '. Drag blocks to the gate of their color.');
  const intro = {arrows:['Arrow blocks','Arrow blocks only slide the way their arrows point.'], ice:['Frozen blocks','The number shows how many blocks must leave before the ice melts.'],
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
  shown.engine = engine; shown.drag = makeDrag(engine); shown.session.restart(); shown.offsets.clear(); shown.ghosts = []; shown.shards = []; shown.gulps = [];
  Object.assign(shown, {armed:false, hammerUsed:false, pointer:null, held:null, result:null, note:'', sandFx:null, lastSecond:null});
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
  play.pointer = e.pointerId; play.held = id; play.offsets.set(id, {dx:0, dy:0, cell:[0,0]}); view.setPointerCapture(e.pointerId); sfx('pick'); e.preventDefault();
}
function move(e) {
  if (!play || e.pointerId !== play.pointer) return;
  if (!play.session.canCommit()) return cancel();
  const d = play.drag.update(...cellAt(...toStage(e)));
  if (!d) return;
  const o = play.offsets.get(d.id), step = [Math.round(d.dx), Math.round(d.dy)];
  if (step.join() !== o.cell.join()) sfx('tick');
  o.dx = d.dx; o.dy = d.dy; o.cell = step; o.pull = 0;
  // Exits are magnetic: the block leans toward its own exit, then is taken without letting go.
  if (!d.exit) return;
  o.pull = d.exit.pull; o.gate = d.exit.gateId;
  const lean = .22*o.pull*o.pull; o.dx += d.exit.dir[0]*lean; o.dy += d.exit.dir[1]*lean;
  if (d.exit.take) drop(d.exit);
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
    const from = [o.dx, o.dy], far = reach, piece = {...before, inner:null};
    const ghost = {piece, cells, from, to:[land[0]+dir[0]*reach, land[1]+dir[1]*reach], dir, gate}, gulp = {gate}, p = play;
    p.ghosts.push(ghost); ghost.a = tween(190 + 70*Math.min(4, far), () => { p.ghosts = p.ghosts.filter(x => x !== ghost); });
    p.gulps.push(gulp); gulp.a = tween(ghost.a.dur + 260, () => { p.gulps = p.gulps.filter(x => x !== gulp); });
  }
  if (result.exited) {
    play.offsets.delete(id);
    sfx('exit');
    if (result.keyId) { note('Lock opened'); sfx('unlock'); }
    else if (result.driver) { note('Unscrewed'); sfx('unlock'); }
    else if (result.thawed) note('Thawed');
  } else {
    if (!result.peeled && !result.dx && !result.dy) sfx('bump');
    const rest = {dx:before.column + o.dx - after.column, dy:before.row + o.dy - after.row};
    if (rest.dx || rest.dy) { play.offsets.set(id, rest); rest.anim = tween(120, () => { if (play?.offsets.get(id) === rest) play.offsets.delete(id); }); }
    else play.offsets.delete(id);
    if (result.peeled) { sfx('exit'); note('Outer layer off'); }
  }
  record(result);
}
function record(result) {
  const p = play, round = p.session.record(result, p.engine.snapshot().length);
  if (round.state === 'won') finish(round);
}
function finish(round) {
  const p = play; p.result = 'won'; sfx('win');
  let got = {coins:0, first:false}, saved = true;
  try { got = save.win(p.n, round.moves); } catch { saved = false; }
  const next = p.n < C.LAST ? p.n+1 : null;
  tween(650, () => {
    if (play !== p) return;
    info(next ? 'Level ' + p.n + ' complete!' : 'You finished Toy Workshop!',
      round.moves + ' moves · par ' + p.par + (got.coins ? ' · +' + got.coins + ' coins' : '') + (p.hammerUsed ? ' · hammer used' : '') + (saved ? '' : ' · could not save'),
      [[next ? 'Next level' : 'World map', () => openMap(got.first ? p.n : undefined), 'go'], ['Replay', restart], ['World map', () => openMap(got.first ? p.n : undefined)]].filter((b,i) => next || i < 2), true);
  });
}
function fail() {
  const p = play; p.result = 'failed'; cancel(); p.armed = false; sfx('fail');
  // Leave the robot time to duck behind the placard before the dialog covers him.
  tween(1500, () => { if (play === p) info("Time's up", 'The workshop clock ran out. Try a different order.', [['Try again', restart, 'go'], ['World map', () => openMap()]], true); });
}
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
  if (play.session.activateFreeze(10, () => save.spend('freeze'))) { sfx('freeze'); note('Timer frozen'); }
}
function useSand() {
  if (!running() || shop('sand', 'Hourglass')) return;
  if (play.session.snapshot().state === 'ready') play.session.start();
  if (play.sandFx) return;
  if (play.session.addTime(30, () => save.spend('sand'))) { const p = play; sfx('sand'); note('+30 seconds'); p.sandFx = tween(700, () => { p.sandFx = null; }); }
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
  const result = engine.destroy(id); p.armed = false; p.hammerUsed = true; p.note = '';
  sfx('hammer');
  const cells = cellsOf(piece), fx = {piece, cells, a:tween(520, () => { p.shards = p.shards.filter(s => s !== fx); })}; p.shards.push(fx);
  record(result);
}

// ---------- drawing the game screen ----------
function drawPiece(piece, x, y, engine) {
  const b = play.board, cells = cellsOf(piece);
  D.drawBlock(g, cells, piece.color, b.s, x, y);
  D.mech(g, piece, cells, b.s, x, y, {locked:engine.isLocked(piece.id), screwed:engine.isScrewed(piece.id), thaw:engine.thawLeft(piece.id)});
}
function drawGame() {
  const p = play, s = shift(), snap = p.session.snapshot(), frozen = snap.frozen, ice = frozen ? '_ice' : '';
  const pat = g.createPattern(D.images.fabric, 'repeat'); g.fillStyle = pat; g.fillRect(-offX/scale, 0, innerWidth/scale, H);
  if (frozen) { g.fillStyle = 'rgba(20,110,170,.28)'; g.fillRect(-offX/scale, 0, innerWidth/scale, H); }
  // match the fabric to the header's darker lower edge
  const shade = g.createLinearGradient(0, s.head+330, 0, s.head+520); shade.addColorStop(0, 'rgba(0,14,18,0)'); shade.addColorStop(1, 'rgba(0,14,18,.12)');
  g.fillStyle = shade; g.fillRect(-offX/scale, s.head+330, innerWidth/scale, H);
  const gears = cogs.update(now(), frozen || calm()), cog = (i, art, x, y, k = 1) => workshopGears.draw(g, D.images['gear_'+art], x, y, gears[i].angle, k);
  cog(3, 'd', -13, H-30); cog(4, 'e', 1016, H-2);
  g.save(); g.translate(0, s.head);
  g.drawImage(D.images['head'+ice], 0, 0);
  if (!frozen) { // the frozen header has its own, held fast by the ice
    g.save(); g.beginPath(); g.rect(-400, -400, 2400, 900); g.arc(119, 64, 42, 0, 7, true); g.clip();
    D.baked(g, 'cogshade', [-120,-120,260,290], q => { q.fillStyle = '#000'; for (const [x,y,r] of [[58,46,34],[8,74,50],[-8,6,76]]) { const v = q.createRadialGradient(x, y, r*.6, x, y, r+14); v.addColorStop(0, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-120, -120, 260, 290); } });
    cog(2, 'dim', 56, 42, .66); cog(1, 'b', 5.5, 67.5); cog(0, 'a', -12, -3); g.restore();
    D.baked(g, 'cogshade2', [950,260,170,170], q => { const v = q.createRadialGradient(1036, 348, 30, 1036, 348, 66); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(950, 260, 170, 170); });
    cog(5, 'c', 1034, 341);
  }
  D.text(g, 'Level ' + p.n, 511, 47, 42);
  D.text(g, WORLD(p.n), 511, 84, 24, '#ffc93d', 800, 'center', 2);
  D.text(g, 'Moves ' + snap.moves + '  ·  par ' + p.par, 511, 146, 25);
  D.text(g, String(stock().coins), 806, 66, 30);
  const robot = p.robot.update(snap, p.level.countdownSeconds, {now:now(), look:gaze(p), calm:calm()});
  if (!frozen) { workshopRobot.back(g, D.images, robot, D.baked); D.baked(g, 'placard', [205,190,610,270], q => { q.shadowColor = 'rgba(0,0,0,.55)'; q.shadowBlur = 28; q.shadowOffsetY = 14; q.drawImage(D.images.placard, 235, 210); }); }
  D.clock(g, {seconds:snap.seconds, left:snap.remainingMs, now:now(), calm:calm(), total:p.level.countdownSeconds, frozen, failed:snap.state === 'failed'});
  if (!frozen) workshopRobot.front(g, D.images, robot);
  if (p.sandFx) { const t = prog(p.sandFx); g.globalAlpha = 1 - t*t; D.text(g, '+30s', 512, 420 - t*60, 56, '#ffd65c'); g.globalAlpha = 1; }
  g.restore();
  g.save(); g.translate(0, s.board); drawBoard(p, frozen); g.restore();
  g.save(); g.translate(0, s.tools); drawTools(p, frozen); g.restore();
  // the frozen header brings its own frost, so the border starts beside it
  if (frozen) D.baked(g, 'frost'+Math.round(H), [0,0,1024,H], q => { q.drawImage(D.images.frost, 0, 0, 1024, 1536, 0, 0, 1024, H);
    if (s.head > 8) { q.globalCompositeOperation = 'destination-in'; const v = q.createLinearGradient(0, s.head, 0, s.head+110); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); q.fillStyle = v; q.fillRect(0, 0, 1024, H); } });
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
function drawBoard(p, frozen) {
  const b = p.board, engine = p.engine, pieces = engine.snapshot();
  D.frame(g, b, frozen);
  const tile = D.tile(b.s, frozen);
  for (let y = 0; y < b.rows; y++) for (let x = 0; x < b.columns; x++) g.drawImage(tile, b.x + x*b.s, b.y + y*b.s);
  const used = new Set([...pieces, ...p.ghosts.map(x => x.piece)].flatMap(x => [x.color, x.inner]).filter(Boolean));
  const heldAt = p.held && p.offsets.get(p.held);
  const glow = gt => { const gulp = p.gulps.find(x => x.gate === gt), t = gulp ? prog(gulp.a) : 1;
    return Math.max(gulp ? (t < .5 ? 1 : 2-2*t) : 0, heldAt?.pull && heldAt.gate === gt.id ? .75*heldAt.pull : 0); };
  const look = gt => ({dim:!used.has(gt.color), pull:glow(gt)});
  for (const gt of p.level.gates) D.gateFloor(g, gt, b, look(gt));
  const at = piece => { const o = p.offsets.get(piece.id); let dx = 0, dy = 0;
    if (o) { const k = o.anim ? 1 - ease(prog(o.anim)) : 1; dx = o.dx*k; dy = o.dy*k; }
    return [b.x + (piece.column+dx)*b.s, b.y + (piece.row+dy)*b.s]; };
  g.save(); D.openings(g, p.level.gates, b); g.clip();
  const order = [...pieces].sort((a,c) => (a.id === p.held) - (c.id === p.held) || a.row - c.row);
  for (const piece of order) {
    if (piece.crate && engine.crateAt(piece.column + cellsOf(piece)[0][0], piece.row + cellsOf(piece)[0][1])) continue;
    const [x,y] = at(piece), held = piece.id === p.held;
    drawPiece(piece, x, held ? y-4 : y, engine);
    if (p.armed && engine.canDestroy(piece.id)) { g.save(); g.strokeStyle = '#ffd65c'; g.setLineDash([10,9]); g.lineWidth = 4;
      for (const [cx,cy] of cellsOf(piece)) g.strokeRect(x+cx*b.s+12, y+cy*b.s+12, b.s-24, b.s-24); g.restore(); }
  }
  for (const c of p.level.crates ?? []) if (c.open > engine.exitCount()) D.crate(g, b, {...c, left:c.open - engine.exitCount()});
  g.restore();
  // A departing block accelerates over the chute floor and under the lip, as if drawn in.
  for (const ghost of p.ghosts) {
    // it squares up with the opening first, then goes
    const p1 = prog(ghost.a), go = p1**1.9, line = ease(Math.min(1, p1*2.5)), tx = ghost.dir[0] ? go : line, ty = ghost.dir[1] ? go : line;
    const dx = ghost.from[0] + (ghost.to[0]-ghost.from[0])*tx, dy = ghost.from[1] + (ghost.to[1]-ghost.from[1])*ty;
    g.save(); D.openings(g, [ghost.gate], b); g.clip(); drawPiece(ghost.piece, b.x + (ghost.piece.column+dx)*b.s, b.y + (ghost.piece.row+dy)*b.s, engine); g.restore();
  }
  for (const gt of p.level.gates) D.gateLip(g, gt, b, look(gt));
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
function drawTools(p, frozen) {
  const inv = stock().inventory, icons = ['freezeIcon','hammer','sand','restartIcon'], xs = [112,322,526,735], ws = [174,174,173,170];
  xs.forEach((x, i) => {
    const active = (i === 0 && frozen) || (i === 1 && p.armed);
    if (active) { g.save(); g.shadowColor = i ? '#ffd65c' : '#46c8ff'; g.shadowBlur = 40; }
    g.drawImage(D.images['tile'+(frozen?'_ice':'')], x + ws[i]/2 - 100, 1297);
    if (active) { g.strokeStyle = i ? '#ffd65c' : '#7fdcff'; g.lineWidth = 5; D.round(g, x + ws[i]/2 - 89, 1308, 178, 176, 36); g.stroke(); g.restore(); }
    const size = [132,136,134,126][i];
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.drawImage(D.images[icons[i]], x + ws[i]/2 - size/2, 1397 - size/2, size, size); g.restore();
    if (i < 3) D.badge(g, [264,470,677][i], 1322, [inv.freeze, inv.hammer, inv.sand][i]);
  });
}

// ---------- dialogs ----------
let pausedByDialog = false;
function info(title, body, actions, sticky=false) {
  cancel();
  if (play && !play.result) { play.session.suspend(); pausedByDialog = true; }
  document.getElementById('dialog-title').textContent = title;
  document.getElementById('dialog-body').textContent = body;
  document.getElementById('dialog-actions').replaceChildren(...actions.map(([label, fn, cls, disabled]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.disabled = Boolean(disabled);
    b.onclick = () => { dialog.close(); fn(); }; return b; }));
  dialog.dataset.sticky = String(sticky);
  document.getElementById('save-status').textContent = saveBroken ? 'Progress cannot be saved in this browser.' : '';
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener('cancel', e => { if (dialog.dataset.sticky === 'true') e.preventDefault(); });
dialog.addEventListener('close', () => { if (pausedByDialog && play && !document.hidden && !dialog.open) { play.session.resume(); pausedByDialog = false; } placeHits(); });
function openPause() { if (play && !play.result) info('Paused', 'The clock is stopped.', [['Resume', () => {}, 'go'], ['Restart', restart], ['World map', () => openMap()]]); }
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
  if (screen === 'map') { map.draw(); followMap(); }
  else if (play) {
    const s = play.session.tick();
    if (s.state === 'failed' && !play.result) fail();
    if (s.state === 'playing' && !s.frozen && s.seconds <= 3 && s.seconds !== play.lastSecond) { play.lastSecond = s.seconds; sfx('warn'); }
    drawGame();
  }
}
view.addEventListener('pointerdown', down);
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
Promise.all([D.load(workshopArt), document.fonts?.load('800 40px Toy')]).then(() => { layout(); openMap(); frame(); document.body.dataset.ready = 'true'; });
// Read-only hook for automated browser checks.
globalThis.workshopDebug = {get play() { return play; }, get screen() { return screen; }, toClient:(col, row) => [offX + (play.board.x + col*play.board.s)*scale, (play.board.y + shift().board + row*play.board.s)*scale], save:() => stock(), map, cogs};
})();
