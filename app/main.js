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
let play = null, travel = null, anims = [], selected = 1;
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
const shift = () => { const extra = H - 1536; return {head:extra*.3, board:extra*.55, tools:extra*.8, map:extra/2}; };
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
    button('Settings', 915, 20+s.map, 92, 92, openSettings);
    button('Play level ' + selected, 150, 1268+s.map, 724, 200, () => startLevel(selected));
    const first = windowStart();
    NODES.forEach(([x,y], i) => { const n = first+i; if (n >= 1 && n <= C.LAST)
      button((save.unlocked(n) ? 'Level ' : 'Locked level ') + n, x-78, y-78+s.map, 156, 156, () => choose(n)); });
    button('Earlier levels', 36, 990+s.map, 170, 110, () => page(-3));
    button('Later levels', 818, 1180+s.map, 170, 100, () => page(3));
  }
}

// ---------- world map ----------
const NODES = [[473,1108],[556,912],[405,750],[556,474],[540,254]];
let mapFocus = 1;
const windowStart = () => mapFocus - 3;
function page(d) { const next = Math.max(1, Math.min(save.current(), mapFocus + d)); if (next === mapFocus) return; mapFocus = selected = next; sfx('tap'); placeHits(); }
function choose(n) { if (!save.unlocked(n)) { sfx('bump'); say('Level ' + n + ' is locked'); return; } selected = n; sfx('tap'); startLevel(n); }
function openMap(from) {
  leavePlay(); screen = 'map'; selected = mapFocus = save.current(); travel = null;
  if (from && from < mapFocus) {
    travel = {from, a:tween(1100, () => { travel = null; if (from === 50 && mapFocus === 51) info('Clockwork Atelier', 'World 1 is complete. Keys and locks await upstairs.', [['Continue', () => {}, 'go']]); })};
  }
  placeHits(); say('World map. Level ' + mapFocus + ' is next.');
}
function medal(n, x, y, here = save.current()) {
  if (n > C.LAST) { g.drawImage(D.images.node_locked, x-110, y-110); D.text(g, 'SOON', x, y-10, 34); return; }
  const done = n < 1 || n <= stock().completedThrough, current = n === here && !done;
  const art = done ? 'node_done' : current ? 'node_now' : 'node_locked';
  if (current) { g.save(); g.shadowColor = '#ff9a1f'; g.shadowBlur = 40 + (calm() ? 0 : 16*Math.sin(now()/300)); g.drawImage(D.images[art], x-110, y-110); g.restore(); }
  else g.drawImage(D.images[art], x-110, y-110);
  D.text(g, n < 1 ? '★' : String(n), x, y - (current ? 4 : 17), current ? 78 : 60, done || current ? '#fdf0d4' : '#e8ddc6');
}
// A spark climbs the track from the finished medal to the next one.
function spark(t) {
  const [x0,y0] = NODES[3], [x1,y1] = NODES[4], at = k => [x0 + (x1-x0)*k - Math.sin(k*Math.PI)*235, y0 + (y1-y0)*k];
  for (let i = 10; i >= 0; i--) { const [x,y] = at(Math.max(0, t - i*.025)); g.save(); g.globalAlpha = 1 - i/11; g.fillStyle = '#ffe9a8'; g.shadowColor = '#ffb020'; g.shadowBlur = 30;
    g.beginPath(); g.arc(x, y, 22 - i*1.6, 0, 7); g.fill(); g.restore(); }
}
function drawMap() {
  const s = shift(), img = D.images.map, left = -offX/scale, width = innerWidth/scale;
  if (s.map > 0) {
    g.fillStyle = '#0c1522'; g.fillRect(left, 0, width, s.map+2);
    g.fillStyle = g.createPattern(D.images.fabric, 'repeat'); g.fillRect(left, 1530+s.map, width, H);
  }
  g.save(); g.translate(0, s.map); g.drawImage(img, 0, 0);
  if (s.map > 0) for (const [y0,y1,c] of [[0,70,'12,21,34'],[1536,1446,'6,38,43']]) {
    const fade = g.createLinearGradient(0, y0, 0, y1); fade.addColorStop(0, `rgba(${c},1)`); fade.addColorStop(1, `rgba(${c},0)`); g.fillStyle = fade; g.fillRect(0, Math.min(y0,y1), 1024, Math.abs(y1-y0)); }
  const state = stock(), t = travel ? prog(travel.a) : 1;
  D.text(g, state.coins.toLocaleString('en-US').replace(',', ''), 848, 63, 30);
  // While travelling, show the window the player just left, then switch.
  const focus = travel ? travel.from : mapFocus;
  NODES.forEach(([x,y], i) => medal(focus-3+i, x, y, travel ? -1 : save.current()));
  if (travel) spark(ease(t));
  D.text(g, mapFocus <= 51 ? 'World 1' : 'World 2', 154, 877, 34);
  D.text(g, 'Play Level ' + selected, 512, 1366, 76);
  if (mapFocus > 1) D.text(g, '▼', 120, 1045, 44, '#e8c36a');
  if (mapFocus < save.current()) D.text(g, '▲', 904, 1228, 44, '#e8c36a');
  g.restore();
}

// ---------- play ----------
const levelData = n => data.levels[n-1];
function startLevel(n) {
  if (!save.unlocked(n)) return;
  leavePlay(); sfx('tap');
  const entry = levelData(n), level = entry.level;
  const engine = workshopGeometry.create(level, data.shapes);
  play = {n, level, par:entry.par, engine, drag:makeDrag(engine), session:workshopSession.create({seconds:level.countdownSeconds}),
    offsets:new Map(), ghosts:[], board:D.boardFor(level.columns, level.rows), armed:false, hammerUsed:false, pointer:null, held:null,
    note:'', noteUntil:0, result:null, shards:[], start:new Map(engine.snapshot().map(p => [p.id, p])), lastSecond:null, sandFx:null};
  screen = 'game'; travel = null; placeHits();
  say('Level ' + n + '. ' + WORLD(n) + '. Drag blocks to the gate of their color.');
  const intro = {arrows:['Arrow blocks','Arrow blocks only slide the way their arrows point.'], ice:['Frozen blocks','The number shows how many blocks must leave before the ice melts.'],
    crate:['Crates','A crate opens after enough blocks have left the board.'], screw:['Screws','Screwed blocks stay put until the screwdriver of their color leaves.'],
    keys:['Key and lock','Send the key block out through its gate to open the lock.'], shell:['Nested blocks','The first gate peels off the outer color. The block inside needs its own gate.']}[entry.intro];
  if (n === 1) info('Welcome!', 'Drag each block straight out through the gate that matches its color. Clear the board before time runs out.', [['Start', () => {}, 'go']]);
  else if (intro) info(intro[0], intro[1], [['Got it', () => {}, 'go']]);
}
const makeDrag = engine => workshopDrag.create(engine, {axisThresholdCells:.08, edgeExitOnRelease:true});
function leavePlay() { play = null; anims = []; }
function restart() {
  if (!play) return; const n = play.n, from = new Map(play.engine.snapshot().map(p => [p.id, p])), shown = play;
  if (dialog.open) dialog.close();
  const level = shown.level, engine = workshopGeometry.create(level, data.shapes);
  shown.engine = engine; shown.drag = makeDrag(engine); shown.session.restart(); shown.offsets.clear(); shown.ghosts = []; shown.shards = [];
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
  o.dx = d.dx; o.dy = d.dy; o.cell = step;
}
function cancel() {
  if (!play || play.pointer === null) return;
  play.drag.finish(false); play.offsets.delete(play.held); play.pointer = play.held = null;
}
function up(e) {
  if (!play || e.pointerId !== play.pointer) return;
  if (!play.session.canCommit()) return cancel();
  play.drag.update(...cellAt(...toStage(e)));
  const id = play.held, engine = play.engine, before = engine.snapshot().find(p => p.id === id), o = play.offsets.get(id);
  const result = play.drag.finish(true); play.pointer = play.held = null;
  const after = engine.snapshot().find(p => p.id === id);
  if (result.exited) {
    play.offsets.delete(id);
    const gate = play.level.gates.find(gt => gt.id === result.gateId), dir = [Math.sign(result.dx), Math.sign(result.dy)];
    const cells = cellsOf(before), span = dir[0] ? Math.max(...cells.map(c => c[0]))+1 : Math.max(...cells.map(c => c[1]))+1;
    const reach = dir[0] < 0 ? before.column+span : dir[0] > 0 ? engine.columns-before.column : dir[1] < 0 ? before.row+span : engine.rows-before.row;
    const ghost = {piece:before, cells, from:[o.dx, o.dy], to:[dir[0]*reach, dir[1]*reach], gate};
    play.ghosts.push(ghost); ghost.a = tween(260, () => { if (play) play.ghosts = play.ghosts.filter(x => x !== ghost); });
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
  tween(500, () => { if (play === p) info("Time's up", 'The workshop clock ran out. Try a different order.', [['Try again', restart, 'go'], ['World map', () => openMap()]], true); });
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
  g.drawImage(D.images.gearl, 0, H-158); g.drawImage(D.images.gearr, 918, H-121);
  g.save(); g.translate(0, s.head);
  g.drawImage(D.images['head'+ice], 0, 0);
  D.text(g, 'Level ' + p.n, 511, 47, 42);
  D.text(g, WORLD(p.n), 511, 84, 24, '#ffc93d', 800, 'center', 2);
  D.text(g, 'Moves ' + snap.moves + '  ·  par ' + p.par, 511, 146, 25);
  D.text(g, String(stock().coins), 806, 66, 30);
  D.clock(g, {seconds:snap.seconds, total:p.level.countdownSeconds, frozen, failed:snap.state === 'failed'});
  blink(snap);
  if (p.sandFx) { const t = prog(p.sandFx); g.globalAlpha = 1 - t*t; D.text(g, '+30s', 512, 420 - t*60, 56, '#ffd65c'); g.globalAlpha = 1; }
  g.restore();
  g.save(); g.translate(0, s.board); drawBoard(p, frozen); g.restore();
  g.save(); g.translate(0, s.tools); drawTools(p, frozen); g.restore();
  if (frozen) g.drawImage(D.images.frost, 0, 0, 1024, 1536, 0, 0, 1024, H);
  const msg = now() < p.noteUntil ? p.note : '';
  if (msg) { g.font = `800 30px ${D.FONT}`; const w = g.measureText(msg).width + 48;
    g.fillStyle = 'rgba(3,24,28,.92)'; D.round(g, 512-w/2, s.tools+1246, w, 50, 25); g.fill(); D.text(g, msg, 512, s.tools+1272, 30); }
}
// The robot blinks, and worries when time is short.
function blink(snap) {
  if (calm()) return;
  const t = now() % 4200, worried = snap.state === 'playing' && snap.seconds <= 10;
  const lid = t < 140 ? Math.sin(t/140*Math.PI) : 0;
  if (lid > 0) for (const [x,y,r] of [[720,180,15],[760,189,14]]) {
    g.save(); g.beginPath(); g.ellipse(x, y, r, r*1.15, .2, 0, 7); g.clip(); g.fillStyle = '#4e9a9e'; g.fillRect(x-r-2, y-r*1.2, 2*r+4, 2.4*r*lid); g.restore(); }
  if (worried) { g.fillStyle = 'rgba(150,215,255,.9)'; const d = (now()/12) % 34; g.beginPath(); g.ellipse(816, 150+d, 7, 11, 0, 0, 7); g.fill(); }
}
function drawBoard(p, frozen) {
  const b = p.board, engine = p.engine, pieces = engine.snapshot();
  D.frame(g, b, frozen);
  const tile = D.tile(b.s, frozen);
  for (let y = 0; y < b.rows; y++) for (let x = 0; x < b.columns; x++) g.drawImage(tile, b.x + x*b.s, b.y + y*b.s);
  const used = new Set([...pieces, ...p.ghosts.map(x => x.piece)].flatMap(x => [x.color, x.inner]).filter(Boolean));
  for (const gt of p.level.gates) D.gate(g, gt, b, {dim:!used.has(gt.color)});
  const at = piece => { const o = p.offsets.get(piece.id); let dx = 0, dy = 0;
    if (o) { const k = o.anim ? 1 - ease(prog(o.anim)) : 1; dx = o.dx*k; dy = o.dy*k; }
    return [b.x + (piece.column+dx)*b.s, b.y + (piece.row+dy)*b.s]; };
  g.save(); g.beginPath(); g.rect(b.x-14, b.y-14, b.w+28, b.h+28); g.clip();
  const order = [...pieces].sort((a,c) => (a.id === p.held) - (c.id === p.held) || a.row - c.row);
  for (const piece of order) {
    if (piece.crate && engine.crateAt(piece.column + cellsOf(piece)[0][0], piece.row + cellsOf(piece)[0][1])) continue;
    const [x,y] = at(piece), held = piece.id === p.held;
    if (held) { g.save(); g.shadowColor = 'rgba(255,255,255,.75)'; g.shadowBlur = 22; drawPiece(piece, x, y-4, engine); g.restore(); }
    else drawPiece(piece, x, y, engine);
    if (p.armed && engine.canDestroy(piece.id)) { g.save(); g.strokeStyle = '#ffd65c'; g.setLineDash([10,9]); g.lineWidth = 4;
      for (const [cx,cy] of cellsOf(piece)) g.strokeRect(x+cx*b.s+12, y+cy*b.s+12, b.s-24, b.s-24); g.restore(); }
  }
  for (const c of p.level.crates ?? []) if (c.open > engine.exitCount()) D.crate(g, b, {...c, left:c.open - engine.exitCount()});
  g.restore();
  // Departing blocks slide under the lip of their own gate.
  for (const ghost of p.ghosts) {
    const t = ease(prog(ghost.a)), dx = ghost.from[0] + (ghost.to[0]-ghost.from[0])*t, dy = ghost.from[1] + (ghost.to[1]-ghost.from[1])*t;
    const side = ghost.gate.side, clip = {x:b.x, y:b.y, w:b.w, h:b.h};
    if (side === 'left') { clip.x -= 40; clip.w += 40; } if (side === 'right') clip.w += 40; if (side === 'top') { clip.y -= 40; clip.h += 40; } if (side === 'bottom') clip.h += 40;
    g.save(); g.beginPath(); g.rect(clip.x, clip.y, clip.w, clip.h); g.clip(); drawPiece(ghost.piece, b.x + (ghost.piece.column+dx)*b.s, b.y + (ghost.piece.row+dy)*b.s, engine); g.restore();
    D.gate(g, ghost.gate, b, {lipOnly:true});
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
function drawTools(p, frozen) {
  const inv = stock().inventory, icons = ['freezeIcon','hammer','sand','restartIcon'], xs = [112,322,526,735], ws = [174,174,173,170];
  xs.forEach((x, i) => {
    const active = (i === 0 && frozen) || (i === 1 && p.armed);
    if (active) { g.save(); g.shadowColor = i ? '#ffd65c' : '#46c8ff'; g.shadowBlur = 40; }
    g.drawImage(D.images['tool'+i+(frozen?'_ice':'')], x-18, 1290);
    if (active) { g.strokeStyle = i ? '#ffd65c' : '#7fdcff'; g.lineWidth = 5; D.round(g, x+2, 1320, ws[i]-4, 154, 28); g.stroke(); g.restore(); }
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
  if (screen === 'map') drawMap();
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
globalThis.workshopDebug = {get play() { return play; }, get screen() { return screen; }, toClient:(col, row) => [offX + (play.board.x + col*play.board.s)*scale, (play.board.y + shift().board + row*play.board.s)*scale], save:() => stock()};
})();
