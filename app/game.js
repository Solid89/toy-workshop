/* The puzzle screen: one attempt from the first touch to the last, the finger that moves the blocks, the four tools, and everything drawn on
   the bench. The rules live in geometry, glide and session; this file presents them and tells main.js when a level is won or lost. */
const workshopGame = (() => {
  const GEO = workshopGeometry, X = workshopFittings, S = workshopSound;
  const SAND = 15, FREEZE = 10;                               // seconds an hourglass adds, and seconds the clock stands still
  const FLIP = 8000, FLASH = 1700;                            // running time between two colours of an exit, and how long before the change it flashes
  const WAIT = 4000, YAWN = 24000, TAP = 380, COMBO = 4500;   // how long he lets you think before he fidgets, and before he yawns; how short a tap is; how close together exits count as a run
  const STAR_X = [468, 510, 552], STAR_Y = 146, PAPER = {red:'#f7b9a8', blue:'#a9cbff', green:'#a8e6b8', yellow:'#ffe9a0', purple:'#e0b3ea', rainbow:'#ffffff', wood:'#f2d6ae'};
  const ease = t => t < .5 ? 2*t*t : 1-(-2*t+2)**2/2, cap = s => s[0].toUpperCase()+s.slice(1);
  // What he says when he is tapped: how he moves, the words, his voice.
  const LINES = {
    idle:[['wave','Hi there!','bot_hey'],['giggle','Hee hee! That tickles!','bot_giggle'],['wink','You’ve got this.','bot_yay'],['jump','Eek! You startled me!','bot_wow'],['wave','Ready when you are!','bot_go'],['wink','I already know the answer.','bot_think'],['giggle','Again! Again!','bot_tickle']],
    busy:[['jump','Me? You should be moving blocks!','bot_wow'],['giggle','Hee hee! Not now!','bot_giggle'],['wink','Looking good!','bot_yay'],['wave','I’m cheering for you!','bot_hey'],['jump','Go, go, go!','bot_go'],['wink','Ooh, clever.','bot_think']],
    late:[['jump','Hurry, hurry, hurry!','bot_uhoh'],['jump','The clock! The clock!','bot_uhoh'],['wink','You can still do it!','bot_go']],
    cold:[['shiver','B-b-b-brrr!','bot_oops'],['shiver','Is it s-s-snowing?','bot_uhoh']],
    dark:[['jump','Who turned off the lights?','bot_uhoh'],['giggle','I’m not scared. You’re scared.','bot_giggle']]};
  function create(env) {
    const {g, D, C, now, calm, sfx, save, H, view, F, say, button} = env, shapes = workshopCampaignData.shapes, frost = workshopFrost.create(env);
    let play = null, anims = [], poked = 0;
    const tween = (dur, done) => { const a = {t0:now(), dur:Math.max(1, calm() ? 0 : dur), done}; anims.push(a); return a; }, prog = a => Math.min(1, (now()-a.t0)/a.dur);
    // Puts something on show for a while: `list` holds it until its time is up.
    const flash = (list, fx, dur) => { list.add(fx); fx.a = tween(dur, () => list.delete(fx)); return fx; };
    const shift = () => { const extra = H()-1536; return env.wide() ? {head:0, board:H()/2-843, tools:0} : {head:extra*.3, board:extra*.55, tools:extra*.8}; };
    // A screen held sideways: the board on the right, as tall as the screen; on the left the header with the clock, and under it the tools, in one row
    // or in two. `head` and `tools` are [x, y, size]: where the origin of that part lies, and how large it is drawn. `board`: how far it moves aside.
    const PART = [[0, 0, 1], [0, 0, 1]];
    function seats() {
      if (!env.wide()) return {head:PART[0], tools:PART[1], board:0, pair:false, mid:512, note:shift().tools+1272, room:900};
      const out = env.side(), free = Math.max(0, 2*out+1024-1400), board = 1024+out-455-free*.2-512, room = board+512-440+out, k = Math.min(1, room/930), pair = room < 860, mid = -out+room/2, z = pair ? Math.min(1.05, room/600) : Math.min(1.1, room/940), top = 455*k+70, tall = (pair ? 410 : 200)*z, y = top+(H()-top-tall)/2;
      return {head:[free ? mid-512*k : -out-44*k, 0, k], tools:[mid-512*z, y-1297*z, z], board, pair, mid, note:y-46, room:room-30};
    }
    const within = ([x, y, k], draw) => { g.save(); g.translate(x, y); g.scale(k, k); draw(); g.restore(); };
    const find = id => play.engine.snapshot().find(p => p.id === id), cellsOf = p => GEO.occupiedCells({...p, column:0, row:0}, shapes);
    const cellAt = (x, y) => { const b = play.board; return [(x-seats().board-b.x)/b.s, (y-shift().board-b.y)/b.s]; };
    const note = (text, hold = 1800) => { play.note = text; play.noteUntil = now()+hold; say(text); };

    // ----- an attempt. fresh() is everything a restart clears -----
    const BUSY = 6;                                              // signs on a board that make it a busy one
    const fresh = () => ({offsets:new Map(), ghosts:new Set(), gulps:new Set(), shards:new Set(), cracks:new Set(), splits:new Set(), papers:new Set(), splashes:new Set(), ropes:new Set(), pops:new Set(), doors:new Map(), bolts:new Map(), turning:new Map(), shakes:new Map(), sunk:null,
      uses:0, gold:0, falls:[], grief:0, lost:false, lostAt:undefined, idleAt:now(), armed:false, pointer:null, held:null, mate:null, finger:null, touchedAt:0, based:false, result:null, note:'', noteUntil:0, gain:null, hint:null, second:null, ice:0, icedAt:now(), thawing:false,
      blown:new Set(), burnt:0, rising:null, below:false, resting:new Map(), given:new Set(), combo:-1, exitAt:-1e9, ran:0, leftAt:null, seen:new Map(), lamp:null, lampTo:null, word:null, found:0, loot:[]});
    const setUp = p => { p.engine = GEO.create(p.level, shapes); p.below = p.engine.lifted().length > 0; p.glide = workshopGlide.create(p.engine, shapes, GEO.occupiedCells); p.knots = knots(p.engine); };
    function start(n) {
      const {level, intro} = workshopLevels.decode(workshopCampaignData.lines[n-1], n), s = save().peek(), first = n === s.completedThrough+1, hard = C.hard(n); begin_({n, level, title:'Level ' + n, sub:hard ? 'HARD · DOUBLE COINS' : workshopWorlds.world(n).name.toUpperCase(), hard}, first || s.completedThrough === C.LAST ? 3 : 1);
      say((hard ? 'Hard level ' : 'Level ') + n + '. ' + play.world.name + '. Drag blocks to the exit of their color.'); if (hard && first) { play.robot.poke('jump', now()); play.word = {text:'A hard one! It pays double.', t0:now(), ms:3200}; sfx('bot_wow', {wait:.35}); } if (n <= s.completedThrough) welcome(play); else if (level.news && NEWS[level.news]) { play.robot.poke('wave', now()); play.word = {text:NEWS[level.news], t0:now(), ms:5200}; sfx('bot_wow', {wait:.35}); say(NEWS[level.news]); } return n === 1 ? 'move' : intro;
    }
    const NEWS = {shape:'New: some squares are blocked. Go around them!', t:'New block shape: the T!', z:'New block shape: the zigzag!', x:'New block shape: the cross!', rest:'New: an exit rests after use. Use another to wake it.', bomb:'New: a bomb! Get it out in time or lose a star.', lift:'New: clear the brass square and more blocks come up!'};
    // A level she has already finished: he is glad to see it again.
    const AGAIN = ['Welcome back!', 'You’ve got this!', 'I’m rooting for you.', 'Practice makes perfect.', 'This one again? I like your style.', 'Back for more stars? Yes!']; let back = 0;
    function welcome(p) { const text = AGAIN[back++%AGAIN.length]; p.robot.poke('wave', now()); p.word = {text, t0:now(), ms:2600+text.length*28}; sfx('bot_go', {wait:.25}); say(text); }
    // Today's puzzle: a board that is in no world, costs no hearts and pays once.
    function startDaily() {
      const q = save().puzzle(), {level} = workshopLevels.decode(workshopCampaignData.daily.lines[q.id], q.id+1), d = new Date(); begin_({n:0, daily:true, level, title:'Daily Puzzle', sub:d.toLocaleDateString('en-US', {month:'long', day:'numeric'}).toUpperCase()}, q.done ? 0 : 3); say('Daily puzzle. Drag blocks to the exit of their color.');
    }
    function begin_(more, tokens) {
      leave(); const p = {...more, base:more.level.countdownSeconds, world:workshopWorlds.world(more.n || save().current()), ...fresh(), board:D.boardFor(more.level.columns, more.level.rows), robot:workshopRobot.create()}; wind(p); setUp(p); play = p; p.blocks = p.engine.snapshot().length+p.engine.lifted().length; hide(p, tokens);
    }
    // The clock of an attempt: the level's own time and, when she has been stuck on it, a little more.
    function wind(p) { p.level.countdownSeconds = p.base+(p.daily ? 0 : save().help(p.n)); p.session = workshopSession.create({seconds:p.level.countdownSeconds}); }
    // While a month's event is on, three plain blocks carry its token; a board that is full of signs already gets a single one. Each counts as one.
    function hide(p, many) {
      const e = many && save().live().find(e => e.token); p.tokens = new Set(); if (!e) return; const plain = p.engine.snapshot().filter(q => !['inner', 'core', 'movement', 'order', 'raw', 'turns', 'alarm', 'bonus', 'gold', 'driver', 'keyId', 'lockId', 'screwed', 'thaw', 'wrap', 'crate', 'tied'].some(k => q[k]) && D.SIGNS[q.color]); let r = (p.level.number*2654435761 ^ (e.token.i+1)*40503) >>> 0; const roll = () => { r = (Math.imul(r, 1664525)+1013904223) >>> 0; return r/4294967296; };
      const L = p.level, signs = p.engine.snapshot().length-plain.length+['crates', 'pots', 'ratchets', 'posts', 'barriers'].reduce((n, k) => n+(L[k]?.length ?? 0), 0)+(L.button ? 1 : 0), n = signs >= BUSY ? 1 : many;
      p.token = e.token.i; p.jar = {was:save().peek().tokens?.[e.key] ?? 0, again:!p.daily && p.n <= save().peek().completedThrough, landedAt:-1e9}; for (let i = 0; i < n && plain.length; i++) p.tokens.add(plain.splice(Math.floor(roll()*plain.length), 1)[0].id);
    }
    function leave() { play = null; anims = []; }
    // A new attempt: every block, a full clock and three stars.
    function restart() { const p = play; if (!p) return; const was = p.result; wind(p); putBack(p); if (was === 'won') hide(p, p.daily ? 0 : 1); say(p.title + ' restarted'); if (was === 'won') welcome(p); else if (was) { p.robot.poke('cheer', now()); sfx('bot_go', {wait:.25}); } else pep(p); }
    // Starting over, he has something kind to say. After a lost attempt he has said it already, and only cheers.
    function pep(p) { const [move, text, voice] = env.pep(); p.robot.poke(move, now()); p.word = {text, t0:now(), ms:2600+text.length*28}; sfx(voice, {wait:.25}); say(text); }
    // Starting over in the middle of an attempt brings back the blocks, not the time that has run off the clock or the stars that fell.
    function again() {
      const p = play; if (!p || p.result) return; if (p.session.tick().state === 'ready') return restart(); p.session.rewind(); const {uses, falls, gain, given, second, ice, icedAt, thawing, leftAt} = p; putBack(p, {uses, falls, gain, given, second, ice, icedAt, thawing, leftAt}); if (gain) anims.push(gain.a); note('Fresh start! The clock keeps running.', 2600); pep(p);
    }
    function putBack(p, keep = {}) {
      const from = new Map(p.engine.snapshot().map(q => [q.id, q])); anims = []; setUp(p); Object.assign(p, fresh(), keep);
      for (const q of p.engine.snapshot()) { const cur = from.get(q.id), dx = cur ? cur.column-q.column : 0, dy = cur ? cur.row-q.row : -.6; if (dx || dy) glideHome(p, q.id, {dx, dy}, 420); }   // every block glides back from where it was; the departed drop in
      sfx('swish');
    }
    const glideHome = (p, id, o, dur) => { p.offsets.set(id, o); o.anim = tween(dur, () => { if (p.offsets.get(id) === o) p.offsets.delete(id); }); };
    // The clock only runs while the bench is in view.
    function hold(on) { const p = play; if (!p) return; if (on) { cancel(); p.session.suspend(); } else if (!p.result) { p.idleAt = now(); p.session.resume(); } }
    // Where each rope is tied: the two squares closest to one another.
    const knots = engine => { const pairs = {}; for (const p of engine.snapshot()) if (p.tied) (pairs[p.tied] ??= []).push(p); return Object.values(pairs).filter(q => q.length === 2).map(([a, b]) => { let best = null; for (const u of cellsOf(a)) for (const v of cellsOf(b)) { const d = Math.hypot(a.column+u[0]-b.column-v[0], a.row+u[1]-b.row-v[1]); if (!best || d < best.d) best = {d, ends:[[a.id, u], [b.id, v]]}; } return best.ends; }); };

    // ----- the finger -----
    // In the dark the lantern follows the last touch; steam is wiped off any exit the finger passes.
    function light(x, y) {
      const p = play, b = p.board, Y = y-shift().board; x -= seats().board; if (p.level.dark) p.lampTo = [Math.max(b.x, Math.min(b.x+b.w, x)), Math.max(b.y, Math.min(b.y+b.h, Y))]; if (!p.level.misty) return;
      for (const gt of p.level.gates) { const [mx, my] = X.mouth(gt, b), side = gt.side === 'left' || gt.side === 'right', half = gt.span*b.s/2+34; if (Math.abs(x-mx) < (side ? 78 : half) && Math.abs(Y-my) < (side ? half : 78)) { if (now()-(p.seen.get(gt.id) ?? -1e9) > 3200) sfx('scrape', {gain:.5, rate:1.5}); p.seen.set(gt.id, now()); } }
    }
    function refuse(text) { sfx('bump'); note(text); }
    function down(e, x, y) {
      const p = play; if (!p || p.pointer !== null || e.button > 0 || p.result || p.rising) return; p.idleAt = now(); light(x, y);
      const [cx, cy] = cellAt(x, y), col = Math.floor(cx), row = Math.floor(cy), engine = p.engine; if (col < 0 || row < 0 || col >= engine.columns || row >= engine.rows) return;
      const crate = engine.crateAt(col, row), id = engine.at(col, row); if (crate) return refuse('Crate opens after ' + (crate.open-engine.exitCount()) + ' more'); if (!id) return; if (id === GEO.POST) return refuse((p.level.posts ?? []).some(([x, y]) => x === col && y === row) ? 'Posts stay where they are' : 'Nothing can cross there');
      if (p.armed) return smash(id); const jolt = text => { p.shakes.set(id, tween(300, () => p.shakes.delete(id))); refuse(text); };
      if (engine.isScrewed(id)) return jolt('Screwed down: clear the screwdriver first'); if (engine.isFrozen(id)) return jolt('Frozen: ' + engine.thawLeft(id) + ' more to thaw'); if (engine.isLocked(id)) return jolt('Locked: send out the key block');
      if (!p.session.start() || !p.glide.begin(id, cx, cy)) return; const was = p.offsets.get(id), at = was ? shown(was) : [0, 0], late = Math.hypot(...at) > .02;   // grabbed again before it had settled
      const o = {dx:at[0], dy:at[1], cell:[0, 0], trail:late ? [[0, 0]] : null}; Object.assign(p, {pointer:e.pointerId, held:id, mate:engine.partner(id), finger:[cx, cy], touchedAt:now(), based:false}); p.offsets.set(id, o); if (p.mate) p.offsets.set(p.mate, o);
      sfx('pick'); return true;
    }
    function move(e, x, y) {
      const p = play; if (!p) return; if (e.buttons && !p.result) light(x, y); if (e.pointerId !== p.pointer) return; if (!p.session.canCommit()) return cancel();
      const finger = cellAt(x, y), d = p.glide.update(...finger), o = p.offsets.get(p.held); if (!d) return; if (d.base) carried(p, o, d);
      const cell = [Math.round(d.dx), Math.round(d.dy)]; if (cell.join() !== o.cell.join()) sfx(oneWay(p, o.cell, cell) ? 'oneway' : 'tick', oneWay(p, o.cell, cell) ? {} : {gain:.55}); o.cell = cell; o.pull = 0;
      // Exits are magnetic: the block leans toward its own exit, then is taken without letting go.
      let end = [d.dx, d.dy]; if (d.exit) { o.pull = d.exit.pull; o.gate = d.exit.gateId; const lean = .22*o.pull*o.pull; end = [end[0]+d.exit.dir[0]*lean, end[1]+d.exit.dir[1]*lean]; }
      // A block held up by another can suddenly have a long way to go once the finger finds a way round. It rushes there along that way.
      const jump = far([o.dx, o.dy], d.path)-Math.hypot(finger[0]-p.finger[0], finger[1]-p.finger[1]); p.finger = finger;
      if (o.trail) o.trail.push(...d.path, end); else if (jump > .4 && !calm()) { o.trail = [...d.path, end]; sfx('rush'); } else [o.dx, o.dy] = end;
      if (d.exit?.take) drop(d.exit);
    }
    // Did the held block, or its partner, just roll onto a one-way square?
    const oneWay = (p, from, to) => (p.level.ratchets ?? []).some(r => [p.held, p.mate].filter(Boolean).some(id => { const q = find(id), on = ([dx, dy]) => cellsOf(q).some(c => q.column+c[0]+dx === r.column && q.row+c[1]+dy === r.row); return on(to) && !on(from); }));
    // The held block touched paint or the button on its way: its home square moved under it, and the drag goes on.
    function carried(p, o, d) { const [bx, by] = d.base; o.dx -= bx; o.dy -= by; o.cell = [o.cell[0]-bx, o.cell[1]-by]; o.trail = o.trail?.map(([a, b]) => [a-bx, b-by]) ?? null; p.based = true; touched(p, p.held, d); }
    function touched(p, id, r) {
      if (r.painted) { const q = find(id), on = new Set(cellsOf(q).map(c => (q.column+c[0])+','+(q.row+c[1]))), pot = p.level.pots.find(o => o.color === r.painted && on.has(o.column+','+o.row)); if (pot) flash(p.splashes, {pot}, 620); sfx('dip'); note('Painted ' + r.painted); }
      if (r.pressed && !p.sunk) { p.sunk = tween(560); sfx('press'); if (p.level.barriers) { sfx('close', {wait:.12}); note('The bars are down'); } }
    }
    const far = (from, path) => { let sum = 0, a = from; for (const b of path) { sum += Math.hypot(b[0]-a[0], b[1]-a[1]); a = b; } return sum; };
    const shown = o => { const k = o.anim ? 1-ease(prog(o.anim)) : 1; return [o.dx*k, o.dy*k]; };
    // Moves every rushing block along its way: fast when far behind, and never slower than a brisk slide. A tied pair shares one offset.
    function rush(p, dt) {
      const done = new Set(); for (const [id, o] of p.offsets) {
        if (!o.trail && !done.has(o)) continue; if (!done.has(o)) { done.add(o); let go = Math.max(15, far([o.dx, o.dy], o.trail)/.075)*dt/1000;
          while (o.trail.length && go > 0) { const [x, y] = o.trail[0], left = Math.hypot(x-o.dx, y-o.dy); if (left <= go) { o.dx = x; o.dy = y; go -= left; o.trail.shift(); } else { o.dx += (x-o.dx)*go/left; o.dy += (y-o.dy)*go/left; go = 0; } } if (!o.trail.length) o.trail = null; }
        if (!o.trail && o.settle) p.offsets.delete(id); }
    }
    function cancel(e) { const p = play; if (!p || p.pointer === null || (e?.pointerId !== undefined && e.pointerId !== p.pointer)) return; p.glide.finish(false); p.offsets.delete(p.held); p.offsets.delete(p.mate); p.pointer = p.held = p.mate = null; }
    function up(e, x, y) {
      const p = play; if (!p || e.pointerId !== p.pointer) return; if (!p.session.canCommit()) return cancel(); const id = p.held;
      if (p.glide.still() && now()-p.touchedAt < TAP && p.engine.turnable(id)) { cancel(); return twist(id); } move(e, x, y); if (p.pointer !== null) drop(null);
    }
    // A tap on a block with a turning pin.
    function twist(id) { const p = play, r = p.engine.turn(id); if (!r.ok) { p.shakes.set(id, tween(300, () => p.shakes.delete(id))); return refuse('No room to turn'); } p.offsets.delete(id); p.turning.set(id, tween(240, () => p.turning.delete(id))); p.knots = knots(p.engine); sfx('turn'); touched(p, id, r); record(p, {ok:true, dx:1}); }
    // Lets go of the held block: into an exit, or onto the squares beneath it.
    function drop(exit) { const p = play, id = p.held, was = [id, p.mate].filter(Boolean).map(k => { const piece = find(k); return {id:k, piece, st:state(p, piece)}; }), ends = p.knots.find(k => k.some(([q]) => q === id)), o = p.offsets.get(id), result = p.glide.finish(true, exit); p.pointer = p.held = p.mate = null; settle(p, was, ends, o, result); }

    // ----- showing what the engine decided: a departure, a peeled shell, or a slide into place -----
    function settle(p, was, ends, o, result) {
      const engine = p.engine, out = result.exited || result.peeled ? was.find(w => w.id === result.gone) : null;
      if (out) depart(p, out, o, result); if (result.untied && ends) { const [a, b] = ends.map(([id, c]) => { const q = was.find(w => w.id === id)?.piece; return q ? [q.column+o.dx+c[0]+.5, q.row+o.dy+c[1]+.5] : null; }); if (a && b) flash(p.ropes, {ends:[a, b]}, 460); p.knots = p.knots.filter(k => k !== ends); sfx('rope'); }
      for (const {id, piece} of was) {
        const after = find(id); if (!after) { p.offsets.delete(id); continue; } const rest = {dx:piece.column+o.dx-after.column, dy:piece.row+o.dy-after.row};
        if (o.trail) { const turn = ([x, y]) => [piece.column+x-after.column, piece.row+y-after.row]; p.offsets.set(id, {...rest, settle:true, trail:[...o.trail.map(turn), [0, 0]]}); } else if (rest.dx || rest.dy) glideHome(p, id, rest, 120); else p.offsets.delete(id);
      }
      if (result.exited) consequences(p, out, result); else if (result.peeled) { chuted(p); sfx('doll', {wait:.1}); note(find(result.gone)?.inner ? 'One layer off' : 'The inside is ' + find(result.gone)?.color); }
      else { touched(p, result.id, result); const stop = barrierTo(find(result.id)); if (stop) refuse(stop); else if (!result.dx && !result.dy && !p.based) sfx('bump'); else sfx('put'); }
      record(p, {...result, dx:result.dx || +p.based});
    }
    function depart(p, {piece, st}, o, result) {
      const engine = p.engine, gate = p.level.gates.find(gt => gt.id === result.gateId), {dir, land} = result, at = {column:piece.column+land[0], row:piece.row+land[1]}, cells = cellsOf(piece), wide = Math.max(...cells.map(c => c[0]))+1, tall = Math.max(...cells.map(c => c[1]))+1;
      const reach = (dir[0] < 0 ? at.column+wide : dir[0] > 0 ? engine.columns-at.column : dir[1] < 0 ? at.row+tall : engine.rows-at.row)+.6;
      // if it is still on its way to the exit it finishes that trip first
      const way = o.trail ? [[o.dx, o.dy], ...o.trail] : null, from = way ? way.at(-1) : [o.dx, o.dy], lead = way ? Math.min(230, 40+far(way[0], way)*26) : 0, dur = lead+320+80*Math.min(4, reach);
      flash(p.ghosts, {piece:{...piece, inner:null, core:null}, st, from, way, lead, to:[land[0]+dir[0]*reach, land[1]+dir[1]*reach], dir, gate}, dur); flash(p.gulps, {gate}, dur+260);
    }
    // Every exit rings one step higher while they keep coming.
    function chuted(p) { const t = now(); p.combo = t-p.exitAt < COMBO ? p.combo+1 : 0; p.exitAt = t; sfx('chute'); if (save().peek().settings.sound) S.chime(p.combo, {gain:.8, wait:.05}); }
    const pop = (p, text, gate, color) => { const [x, y] = X.mouth(gate, p.board); flash(p.pops, {text, color, x:Math.max(150, Math.min(874, x)), y}, 1300); };
    function consequences(p, out, r) {
      const engine = p.engine, gate = p.level.gates.find(gt => gt.id === r.gateId), piece = out.piece, news = []; chuted(p);
      for (const id of r.thawed ?? []) { const q = find(id); if (!q || q.crate) continue; flash(p.cracks, {piece:q, cells:cellsOf(q)}, 760); sfx('melt'); news[4] = 'Thawed'; }
      for (const id of r.unwrapped ?? []) { const q = find(id); if (q) flash(p.papers, {piece:q, cells:cellsOf(q)}, 900); sfx('unwrap'); news[4] = 'Unwrapped'; }
      for (const c of p.level.crates ?? []) if (c.open === engine.exitCount()) { flash(p.splits, {crate:c}, 620); sfx('crate'); }
      for (const id of r.opened ?? []) { p.doors.set(id, tween(620)); sfx('door'); news[3] = 'Exit open'; }
      for (const id of r.unbolted ?? []) { p.bolts.set(id, tween(700)); news[2] = 'Exit unlocked'; }
      if (r.driver) { sfx('screw'); news[1] = 'Unscrewed'; } if (r.keyId) { sfx('unlock'); news[2] ??= 'Lock opened'; } if (piece.alarm) sfx('calmed');
      if (r.bonus && !p.given.has(piece.id) && p.session.addTime(r.bonus, () => true)) { p.given.add(piece.id); p.gain = {ms:r.bonus*1000, a:tween(1000, () => { p.gain = null; })}; pop(p, '+' + r.bonus + 's', gate, '#8ff0a8'); sfx('bonus'); } if (p.tokens.has(piece.id)) { const [x, y] = X.mouth(gate, p.board); p.found++; p.loot.push({i:p.token, x:Math.max(30, Math.min(994, x)), y, t0:now()}); sfx('coin'); }
      if (piece.gold) { p.gold += workshopGuide.GOLD; pop(p, '+' + workshopGuide.GOLD, gate, '#ffd65c'); sfx('gold'); }
      const text = news.find(Boolean); if (text) note(text);
    }
    // Why the exit a block has been brought to will not take it, if it would otherwise fit through.
    function barrierTo(q) {
      const p = play, engine = p.engine, cells = GEO.occupiedCells(q, shapes), {columns, rows} = engine, edge = {left:[0, 0], right:[0, columns-1], top:[1, 0], bottom:[1, rows-1]}, waits = n => n + ' more must leave first';
      for (const gt of p.level.gates) { const [axis, wall] = edge[gt.side], fits = cells.some(c => c[axis] === wall) && cells.every(c => c[1-axis] >= gt.start && c[1-axis] < gt.start+gt.span); if (!fits) continue; if (q.raw) return 'Paint it first'; if (q.color !== 'rainbow' && gt.color !== q.color && gt.swap !== q.color) continue;
        if (engine.resting(gt.id)) return 'This exit is resting: use another first';
        if (engine.gateLeft(gt.id)) return 'This exit opens after ' + engine.gateLeft(gt.id) + ' more'; if (engine.gateLocked(gt.id)) return 'Padlocked: send out the key block'; if (engine.wrapLeft(q.id)) return 'Still wrapped: ' + waits(engine.wrapLeft(q.id)); if (engine.isWaiting(q.id)) return 'Number ' + engine.nextInLine() + ' goes first'; if (q.color !== 'rainbow' && engine.gateColor(gt.id) !== q.color) return 'Wait for the exit to turn ' + q.color; }
      return null;
    }
    // Counts the move, then the alarms.
    function record(p, result) {
      if (result.exited || result.peeled || result.destroyed || result.dx || result.dy) p.hint = null;
      const counts = result.exited || result.peeled || result.destroyed || result.dx || result.dy, round = p.session.record(result, p.engine.snapshot().length); if (round.state === 'won') return finish(round); if (!counts || result.destroyed) return;
      p.engine.countDrag(); const rung = p.engine.ringing(); if (rung.length) return fail(rung); if (p.engine.snapshot().some(q => p.engine.alarmLeft(q.id) <= 2 && q.alarm)) sfx('warn', {gain:.6});
    }

    // ----- won and lost -----
    function finish(round) {
      const p = play; p.result = 'won'; sfx('win'); env.warm(); let got = {coins:0, bonus:0, first:false, stars:C.rate(p.uses), stamp:null, prizes:[]}, saved = true; try { got = p.daily ? save().winPuzzle(round.moves, p.uses, p.found) : save().win(p.n, round.moves, p.uses, p.gold, p.found); } catch { saved = false; }
      tween(1500, () => { if (play === p) env.won(p, got, round, saved); });
    }
    // The stars go one by one, the last hanging on longest while the robot watches. Then he drops out of sight, and only then the dialog.
    // `rung`: the alarm blocks that went off, when it was not the clock.
    function fail(rung) {
      const p = play; p.result = 'failed'; cancel(); p.armed = false;
      if (rung) return grieve(p, rung);
      // the clock ran out: more time is offered before anything is lost
      sfx('warn'); tween(500, () => { if (play === p) env.expired(p, {seconds:SAND, price:C.PRICE.sand, buy:() => wound(p), quit:() => grieve(p)}); });
    }
    function wound(p) { if (play !== p || !p.session.revive(SAND, () => save().buyTime())) return false; p.result = null; useItem(p); sfx('sand'); note('+' + SAND + ' seconds'); p.gain = {ms:SAND*1000, text:'+' + SAND + 's', a:tween(1000, () => { p.gain = null; })}; return true; }
    function grieve(p, rung) {
      const lit = C.rate(p.uses), lag = rung ? 900 : 0; p.lost = true; if (rung) { p.session.suspend(); sfx('alarm'); for (const id of rung) p.shakes.set(id, tween(lag+900, () => p.shakes.delete(id))); } sfx('fail', {wait:lag/1000}); sfx('bot_sad', {wait:lag/1000+1.1, gain:.8});
      p.blocksLeft = p.engine.snapshot().length; let left = {hearts:0, stamps:0}; if (p.daily) left.hearts = save().peek().hearts; else try { left = save().lose(p.n); } catch { left.hearts = save().peek().hearts; }
      if (!calm()) for (let k = 0; k < lit; k++) p.falls.push({i:lit-1-k, t0:now()+lag+350+k*430, hang:k === lit-1 ? 1250 : 560}); p.grief = lag+350+(lit-1)*430+1250;
      if (!calm()) tween(p.grief+workshopRobot.LET_GO, () => { if (play === p) sfx('tumble'); }); tween(p.grief+1250, () => { if (play === p) env.lost(p, left, rung ? 'The alarm went off!' : 'Time’s up!'); });
    }
    // Using an item: one star slips off its place and falls. The last one holds until time runs out.
    function useItem(p) { const had = C.rate(p.uses); p.uses++; if (C.rate(p.uses) < had) p.falls.push({i:had-1, t0:now()+420, hang:820}); }
    // A bomb that is not out in time takes a star with it, and play goes on.
    function explode(p, q) { p.blown.add(q.id); useItem(p); p.shakes.set(q.id, tween(600, () => p.shakes.delete(q.id))); sfx('alarm'); note('Boom! The bomb took a star.', 2600); }
    function drawFalls(p, s) { p.falls = p.falls.filter(f => { const t = now()-f.t0; if (t >= 0 && !f.slipped) { f.slipped = true; if (!p.lost) sfx('slip'); } if (t >= f.hang && !f.gone) { f.gone = true; sfx('drop'); } return workshopStars.slip(g, STAR_X[f.i], STAR_Y+s.head, 19, t, f.hang, H()/seats().head[2]); }); }
    // While he grieves he watches the star that is going.
    function mourn(p) { const f = p.falls.find(f => now() >= f.t0); if (!f) return [-.2, .9]; const t = now()-f.t0-f.hang; return [-.95, t < 0 ? -.35 : Math.min(1, t/330-.35)]; }

    // ----- tools -----
    const running = () => { const p = play; return p && !p.result && !p.session.snapshot().suspended && (p.session.snapshot().state === 'ready' || p.session.canCommit()); }, begin = p => { if (p.session.snapshot().state === 'ready') p.session.start(); };
    function shop(tool, label) { const s = save().peek(); if (s.inventory[tool] > 0) return false; const price = C.PRICE[tool]; env.info('Out of ' + label, 'You have ' + s.coins + ' coins.', [['Buy one for ' + price, () => { if (save().buy(tool)) sfx('buy'); }, 'go', s.coins < price], ['Not now', () => {}]]); return true; }
    function useFreeze() { const p = play; if (!running() || shop('freeze', 'Freeze')) return; begin(p); if (p.session.activateFreeze(FREEZE, () => save().spend('freeze'))) { useItem(p); sfx('freeze'); note('The clock is frozen'); } }
    function useSand() { const p = play; if (!running() || shop('sand', 'Hourglass') || p.gain) return; begin(p); if (p.session.addTime(SAND, () => save().spend('sand'))) { useItem(p); sfx('sand'); note('+' + SAND + ' seconds'); p.gain = {ms:SAND*1000, text:'+' + SAND + 's', a:tween(1000, () => { p.gain = null; })}; } }
    // The lightbulb shows a move that works from where the blocks stand now. Nothing is charged when there is none to show.
    function useHint() {
      const p = play; if (!running() || p.hint || shopHint()) return; const found = followRoute(p) ?? p.engine.hint(); if (!found) { sfx('bump'); return note('No easy move from here. Try starting the board over.'); }
      begin(p); if (!p.session.canCommit() || !save().spend('hint')) return; const q = find(found.id); p.hint = {...found, cells:cellsOf(q), column:q.column, row:q.row, t0:now()}; useItem(p); sfx('sand'); note(found.turn ? 'Tap the shining block to turn it' : found.out ?? found.gateId ? 'Take the shining block out' : 'Move the shining block here', 4000);
    }
    // The next drag of the solved way, while the board still stands somewhere along it.
    function followRoute(p) {
      const routes = workshopCampaignData.routes, text = p.daily ? routes.daily[p.level.number-1] : routes.lines[p.n-1], step = text && workshopRoute.next(text, GEO.create(p.level, shapes), p.engine); if (!step) return null;
      if (step.legs[0] === 'turn') return {id:step.id, at:[0, 0], path:[], turn:true};
      const path = []; let x = 0, y = 0; for (const leg of step.legs) { if (leg === 'turn') break; x += leg[0]; y += leg[1]; path.push([x, y]); }
      const last = step.legs.at(-1), probe = path.at(-2) ?? [0, 0], q = find(step.id), out = last !== 'turn' && p.engine.exitPath(step.id, last[0], last[1], {column:q.column+probe[0], row:q.row+probe[1]});
      return {id:step.id, at:out ? probe : [x, y], way:out ? [Math.sign(last[0]), Math.sign(last[1])] : null, path:out ? path.slice(0, -1) : path, out:Boolean(out)};
    }
    function shopHint() { const s = save().peek(); if (s.inventory.hint > 0) return false; env.info('Out of Lightbulbs', 'You have ' + s.coins + ' coins.', [['Buy one for ' + C.HINT, () => { if (save().buy('hint')) sfx('buy'); }, 'go', s.coins < C.HINT], ['Not now', () => {}]]); return true; }
    function drawHint(p, b, sq) {
      const h = p.hint; if (!h) return; const k = calm() ? 1 : .5+.5*Math.sin((now()-h.t0)/180), [ax, ay] = h.at;
      const shape = (dx, dy) => { g.beginPath(); for (const [c, r] of h.cells) { const [x, y] = sq(h.column+c+dx, h.row+r+dy); g.rect(x+3, y+3, b.s-6, b.s-6); } };
      const mid = (dx, dy) => { const xs = h.cells.map(c => c[0]), ys = h.cells.map(c => c[1]); return sq(h.column+dx+(Math.max(...xs)+1)/2, h.row+dy+(Math.max(...ys)+1)/2); };
      g.save(); g.lineJoin = 'round'; g.strokeStyle = '#fff1a8'; g.shadowColor = '#ffd23f'; g.shadowBlur = 14+18*k; g.lineWidth = 3+3*k; shape(0, 0); g.stroke(); g.fillStyle = 'rgba(255,236,150,' + (.18+.2*k) + ')'; g.fill();
      if (ax || ay) { g.setLineDash([9, 8]); shape(ax, ay); g.stroke(); g.setLineDash([]); }
      const path = [mid(0, 0), ...(h.path ?? [[ax, ay]]).map(([x, y]) => mid(x, y))]; if (h.way) { const [x, y] = mid(ax, ay); path.push([x+h.way[0]*b.s*1.6, y+h.way[1]*b.s*1.6]); }
      g.lineWidth = 8; g.beginPath(); path.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
      if (path.length < 2 && !h.way) return void g.restore(); const [x, y] = path.at(-1), [px, py] = path.findLast(q => q[0] !== x || q[1] !== y) ?? [x, y-1], a = Math.atan2(y-py, x-px); g.fillStyle = '#fff1a8'; g.beginPath(); g.moveTo(x+Math.cos(a)*20, y+Math.sin(a)*20); g.lineTo(x+Math.cos(a+2.4)*20, y+Math.sin(a+2.4)*20); g.lineTo(x+Math.cos(a-2.4)*20, y+Math.sin(a-2.4)*20); g.closePath(); g.fill(); g.restore();
    }
    function useHammer() { const p = play; if (!p || p.result) return; if (p.armed) { p.armed = false; sfx('tap'); return note('Hammer put away'); } if (!running() || shop('hammer', 'Hammer')) return; p.armed = true; sfx('swish'); note('Tap a block to break it', 8000); }
    function smash(id) {
      const p = play, engine = p.engine, piece = find(id); if (!piece || !engine.canDestroy(id)) return refuse('That block can’t be broken'); begin(p); if (!p.session.canCommit() || !save().spend('hammer')) return;
      const result = engine.destroy(id); p.armed = false; useItem(p); p.note = ''; if (result.untied) p.knots = knots(engine); sfx('hammer'); flash(p.shards, {piece, cells:cellsOf(piece)}, 520); record(p, result);
    }

    // ----- him -----
    function poke() {
      const p = play; if (!p || p.result) return; const snap = p.session.snapshot(), mood = snap.frozen ? 'cold' : snap.state === 'ready' ? 'idle' : snap.seconds <= 10 ? 'late' : p.level.dark && poked%2 ? 'dark' : 'busy', [move, text, voice] = LINES[mood][poked++%LINES[mood].length]; p.robot.poke(move, now()); p.word = {text, t0:now()}; sfx(voice); say(text);
    }
    // He watches the block being moved.
    function gaze(p) { const q = p.held && find(p.held); if (!q) return null; const o = p.offsets.get(p.held) ?? {dx:0, dy:0}; return [(q.column+o.dx+.5)/p.board.columns*2-1.4, (q.row+o.dy+.5)/p.board.rows*2-1]; }

    // ----- drawing: header, bench, tools -----
    // The corner gears, each on its own clock: big, middle and small top left, fine-toothed and riveted at the bottom, one on the right.
    const cogs = workshopGears.create([15,16,16,34,6,16]);
    function draw() {
      const p = play, t = now(); for (const a of anims.filter(a => t-a.t0 >= a.dur)) { anims.splice(anims.indexOf(a), 1); a.done?.(); } if (play !== p || !p) return; const tick = p.session.tick(); if (tick.state === 'failed' && !p.result) fail(); clockwork(p, tick); rush(p, Math.min(60, t-(p.drawnAt ?? t)));
      const dt = Math.min(60, t-(p.drawnAt ?? t)); p.drawnAt = t; const s = shift(), snap = p.lost ? {...tick, state:'failed', suspended:false} : tick; if (frost.step(p, snap.frozen) && !p.result) { sfx('thaw'); note('Thawing: the clock is running'); }
      const h = H(), {scale, offX} = view(), ice = p.ice, solid = ice >= 1, bare = ice <= 0, cold = ice > .5, wide = [-offX/scale, innerWidth/scale], fill = (style, y = 0) => { g.fillStyle = style; g.fillRect(wide[0], y, wide[1], h); };
      fill('#062528'); fill(D.memo('haze', () => g.createPattern(workshopLook.haze(), 'repeat'))); if (!bare) fill(`rgba(20,110,170,${.28*ice})`); const seat = seats(), wideOn = env.wide(); if (!wideOn) { const shade = g.createLinearGradient(0, s.head+330, 0, s.head+520); shade.addColorStop(0, 'rgba(0,14,18,0)'); shade.addColorStop(1, 'rgba(0,14,18,.12)'); fill(shade, s.head+330); }   // the leather meets the header's darker lower edge
      const gears = cogs.update(t, snap.frozen || calm()), cog = (i, art, x, y, k = 1) => workshopGears.draw(g, D.images['gear_'+art], x, y, gears[i].angle, k); const past = wideOn ? env.side() : 0; cog(3, 'd', -13-past, h-30); cog(4, 'e', 1016+past, h-2);
      const lose = () => { const k = calm() ? 1 : Math.min(1, (t-(p.lostAt ??= t))/1600); if (wideOn) return fill(`rgba(1,8,14,${.58*k})`); const v = g.createLinearGradient(0, s.head+430, 0, s.head+620); v.addColorStop(0, 'rgba(1,8,14,0)'); v.addColorStop(1, `rgba(1,8,14,${.58*k})`); fill(v, s.head+430); };
      const head = () => within([seat.head[0], seat.head[1]+s.head, seat.head[2]], () => drawHead(p, snap, ice, s, cog)); if (!wideOn) head();
      g.save(); g.translate(seat.board, s.board); drawBoard(p, ice, s.board, dt, seat.board); g.restore(); within([seat.tools[0], seat.tools[1]+s.tools, seat.tools[2]], () => drawTools(p, ice, s.tools, snap.frozen, seat.pair)); if (wideOn) { if (p.lost) lose(); head(); }
      // the frozen header brings its own frost, so the border makes room for it; on tall phones it also covers the strip above
      const border = q => { q.drawImage(D.images.frost, 0, 0, 1024, 1536, 0, 0, 1024, h);
        if (s.head > 8) { const T = s.head+70, strip = D.canvas(1024, T), z = strip.getContext('2d'); let v = z.createLinearGradient(0, s.head*.5, 0, T); z.drawImage(D.images.frost, 0, 560, 1024, T, 0, 0, 1024, T); z.scale(1, -1); z.drawImage(D.images.frost, 0, 1536-T, 1024, T, 0, -T, 1024, T); z.scale(1, -1); z.globalCompositeOperation = 'destination-in'; v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = v; z.fillRect(0, 0, 1024, T);
          q.globalCompositeOperation = 'destination-in'; v = q.createLinearGradient(0, s.head, 0, s.head+110); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); q.fillStyle = v; q.fillRect(0, 0, 1024, h); q.globalCompositeOperation = 'source-over'; q.drawImage(strip, 0, 0); } };
      // On a wide window the side growth moves out to the window's own edges, and the frost above and below carries on, mirrored, between them.
      const out = Math.ceil(env.side()), rime = out < 4 ? to => D.baked(to, 'frost'+Math.round(h), [0,0,1024,h], border) : to => D.baked1(to, 'frost'+Math.round(h)+'w'+out, [-out,0,1024+2*out,h], q => {
        const c = D.canvas(1024, h), z = c.getContext('2d'); border(z); for (let k = -Math.ceil(out/624); k <= Math.ceil(out/624); k++) { q.save(); q.translate(512+624*k, 0); if (k%2) q.scale(-1, 1); q.drawImage(c, 200, 0, 624, h, -312, 0, 624, h); q.restore(); }
        for (const right of [0, 1]) { const m = D.canvas(260, h), y = m.getContext('2d'), v = y.createLinearGradient(right ? 0 : 260, 0, right ? 80 : 180, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); y.drawImage(c, right ? 764 : 0, 0, 260, h, 0, 0, 260, h); y.globalCompositeOperation = 'destination-in'; y.fillStyle = v; y.fillRect(0, 0, 260, h); const x = right ? 764+out : -out; q.globalCompositeOperation = 'destination-out'; const w = q.createLinearGradient(right ? x : x+260, 0, right ? x+80 : x+180, 0); w.addColorStop(0, 'rgba(0,0,0,0)'); w.addColorStop(1, '#000'); q.fillStyle = w; q.fillRect(x, 0, 260, h); q.globalCompositeOperation = 'source-over'; q.drawImage(m, x, 0); } });
      if (solid) rime(g); else if (!bare) for (const [i, edge] of [[-out, 0, 200, h], [824+out, 0, 200, h], [200-out, h-170, 624+2*out, 170], [200-out, 0, 624+2*out, 60+s.head]].entries()) frost.icy('frost'+i, edge, 0, rime, .7);   // it only touches the edges
      if (p.thawing) { g.save(); g.translate(seat.board, 0); frost.water(ice, p.board, wideOn ? {...s, head:-9e3} : s); g.restore(); } if (p.lost && !wideOn) lose();
      if (p.jar) drawJar(p, s, seat, t); within(seat.head, () => drawFalls(p, s)); if (p.word) { const u = t-p.word.t0, ms = p.word.ms ?? 2100, k = calm() ? 1 : u < 420 ? workshopStage.spring(u/420) : u > ms-140 ? (ms-u)/140 : 1; if (u > ms) p.word = null; else { const at = seat.head[0]+704*seat.head[2], z = Math.min(1, seat.head[2]*1.35); within([at, 204*seat.head[2]+s.head, z], () => F.bubble(p.word.text, 0, 0, k, {size:33, wide:330, side:-1, lo:(16-at)/z, hi:(1008-at)/z})); } }
      if (tick.state === 'ready' && !tick.suspended && !p.yawned && t-p.idleAt > YAWN) { p.yawned = true; p.robot.poke('wave', t); p.word = {text:'Take your time… yaaawn.', t0:t}; sfx('bot_yawn'); } const msg = t < p.noteUntil ? p.note : ''; if (msg) { g.font = `800 30px ${D.FONT}`; const w = g.measureText(msg).width+48; within([seat.mid, seat.note, Math.min(1, seat.room/w)], () => { g.fillStyle = 'rgba(3,24,28,.92)'; D.round(g, -w/2, -26, w, 50, 25); g.fill(); D.text(g, msg, 0, 0, 30); }); }
    }
    // What the running clock drives: two-colour exits, and the last ten seconds.
    function clockwork(p, snap) {
      if (p.leftAt !== null && snap.remainingMs < p.leftAt) { p.ran += p.leftAt-snap.remainingMs; if (snap.state === 'playing' && !p.result) p.burnt += p.leftAt-snap.remainingMs; } p.leftAt = snap.remainingMs; if (p.result || snap.state !== 'playing') return;
      for (const q of p.engine.snapshot()) if (q.fuse && !p.blown.has(q.id) && p.burnt >= q.fuse*1000) explode(p, q);
      if (p.level.gates.some(gt => gt.swap) && p.ran >= FLIP) { p.ran -= FLIP; p.engine.flip(); sfx('flip'); } if (snap.frozen) return; if (snap.seconds > 10) { if (p.second !== null) p.second = null; return; }
      if (snap.seconds !== p.second) { p.second = snap.seconds; sfx(snap.seconds%2 ? 'tock1' : 'tock2', {gain:.7+.3*(10-snap.seconds)/10}); if (snap.seconds <= 3) sfx('warn', {gain:.8}); }
    }
    // The painted header stops at the sides of a phone. On a wider screen its edges, and the light falling across it, melt into the leather.
    const edged = key => { const im = D.images[key], low = env.wide(); return env.side() < 4 ? im : D.memo('edged'+low+key, () => { const w = im.width, h = im.height, c = D.canvas(w, h), q = c.getContext('2d'), wash = (x0, x1, y0, y1) => { const m = D.canvas(w, h), z = m.getContext('2d'), v = z.createLinearGradient(x0, 0, x1, 0), u = z.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, '#000'); v.addColorStop(.35, 'rgba(0,0,0,.72)'); v.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = v; z.fillRect(0, 0, w, h); u.addColorStop(0, 'rgba(0,0,0,0)'); u.addColorStop(1, '#000'); z.globalCompositeOperation = 'destination-in'; z.fillStyle = u; z.fillRect(0, 0, w, h); q.drawImage(m, 0, 0); };
      q.drawImage(im, 0, 0); q.globalCompositeOperation = 'destination-out'; wash(0, 66, -2, -1); wash(0, 330, 112, 190); wash(w, w-(low ? 150 : 50), -2, -1); if (low) { const v = q.createLinearGradient(0, h, 0, h-150); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(0, 0, w, h); } return c; }); };
    // The collectibles: each lifts off its block's exit, floats across and drops into the jar beside the clock.
    const JAR = {x:142, y:400, w:138}, FLIGHT = 950;
    function drawJar(p, s, seat, t) {
      const [hx, hy, k] = seat.head, to = [hx+JAR.x*k, hy+s.head+(JAR.y-JAR.w)*k], icon = (x, y, z) => F.token(p.token, x, y, z);
      p.loot = p.loot.filter(f => { if (t-f.t0 < (calm() ? 250 : FLIGHT)) return true; p.jar.landedAt = t; sfx('put'); return false; });
      const lot = workshopEvents.LOT, was = p.jar.was, n = was+Math.max(0, (p.jar.again ? Math.min(1, p.found) : p.found)-p.loot.length), of = (Math.floor(was/lot)+1)*lot, bump = calm() ? 0 : Math.max(0, Math.sin(Math.PI*Math.min(1, (t-p.jar.landedAt)/260)));
      within(seat.head, () => workshopJar.draw(g, D, icon, {...JAR, y:JAR.y+s.head, n, of, bump}));
      for (const f of p.loot) { if (calm()) continue; const u = (t-f.t0)/FLIGHT, pop = Math.min(1, u/.22), v = Math.max(0, (u-.22)/.78), e = v*v*(3-2*v), x0 = f.x+seat.board, y0 = f.y+s.board;
        const x = x0+(to[0]-x0)*e, y = y0-70*ease(pop)*(1-e)+(to[1]-y0)*e-170*Math.sin(Math.PI*e), z = (70+55*Math.sin(Math.PI*Math.min(1, u*1.5)))*(1-.45*Math.max(0, (v-.8)/.2));
        g.save(); g.translate(x, y); g.rotate(e*Math.PI*2); g.shadowColor = 'rgba(255,220,120,.9)'; g.shadowBlur = 18; icon(0, 0, z); g.restore(); }
    }
    function drawHead(p, snap, ice, s, cog) {
      const solid = ice >= 1, bare = ice <= 0, t = now(), eager = snap.state === 'ready' && !snap.suspended ? Math.max(0, t-p.idleAt-WAIT) : 0, robot = p.robot.update(snap, p.level.countdownSeconds, {now:t, look:p.lost ? mourn(p) : gaze(p), calm:calm(), hold:p.grief, wait:eager}), early = p.lost && bare;
      // the stars sit on a plate of their own; the robot passes in front of it on his way out
      const tally = () => {
        D.baked(g, 'tally', [330,110,364,74], q => { q.fillStyle = 'rgba(0,0,0,.4)'; D.round(q, 343, 121, 333, 52, 26); q.fill(); const v = q.createLinearGradient(0, 122, 0, 170); v.addColorStop(0, '#031417'); v.addColorStop(1, '#08282b'); q.fillStyle = v; D.round(q, 345, 122, 329, 48, 24); q.fill(); q.strokeStyle = '#4b7a78'; q.lineWidth = 2; q.stroke(); });
        D.baked(g, 'sockets', [432,110,160,74], q => { for (const x of STAR_X) { workshopStars.socket(q, x, STAR_Y, 17.5); q.save(); q.translate(x, STAR_Y); workshopStars.path(q, 17.5); q.strokeStyle = 'rgba(255,214,130,.42)'; q.lineWidth = 2.2; q.stroke(); q.restore(); } });
      };
      if (!solid) {
        // only what stands up out of the floor is taken from the header picture; the floor itself shows between
        g.drawImage(D.memo('wornhead'+env.wide()+(env.side() < 4), () => { const im = edged('head'), c = D.canvas(im.width, im.height), q = c.getContext('2d');
          const pieces = () => { q.beginPath(); for (const [bx, by] of [[119, 73], [916, 75]]) { q.moveTo(bx+43, by); q.arc(bx, by, 43, 0, 7); } q.roundRect(345, 18, 330, 92, 30); q.roundRect(394, 121, 232, 49, 24); q.roundRect(711, 37, 148, 58, 29); q.roundRect(270, 221, 481, 181, 90); for (const bx of [287, 734]) { q.moveTo(bx+44, 331); q.arc(bx, 331, 44, 0, 7); } };
          q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 20; q.shadowOffsetX = 6; q.shadowOffsetY = 10; pieces(); q.fillStyle = '#0a3236'; q.fill(); q.restore(); q.save(); pieces(); q.clip(); q.drawImage(im, 0, 0); q.restore(); return c; }), 0, 0); for (const [bx, by, br] of [[119,75,44],[911,75,44]]) D.baked(g, 'topcast'+bx, [bx-90, by-90, 190, 200], q => { q.beginPath(); q.rect(bx-90, by-90, 190, 200); q.arc(bx, by, br, 0, 7); q.clip('evenodd'); q.shadowColor = 'rgba(0,0,0,.85)'; q.shadowBlur = 22; q.shadowOffsetX = 9; q.shadowOffsetY = 14; q.fillStyle = '#000'; q.beginPath(); q.arc(bx, by, br, 0, 7); q.fill(); }); if (early) tally();
        workshopRobot.back(g, D.images, robot, D.baked); D.baked(g, 'placard', [205,190,610,270], q => { q.shadowColor = 'rgba(0,0,0,.55)'; q.shadowBlur = 28; q.shadowOffsetY = 14; q.drawImage(D.images.placard, 235, 210); }); if (!bare) workshopRobot.front(g, D.images, robot);
      }
      if (solid) g.drawImage(edged('head_ice'), 0, 0); else if (!bare && env.wide()) { g.save(); g.globalAlpha = ice; g.drawImage(edged('head_ice'), 0, 0); g.restore(); } else if (!bare) frost.icy('head', [0, 0, 1024, D.images.head_ice.height], s.head, q => q.drawImage(edged('head_ice'), 0, 0), 1, .3);
      g.save(); g.beginPath(); g.rect(-400, -400, 2400, 900); g.arc(119, 64, 42, 0, 7, true); g.clip();
        D.baked(g, 'cogshade', [-120,-120,260,290], q => { for (const [x, y, r] of [[58,46,34],[8,74,50],[-8,6,76]]) { const v = q.createRadialGradient(x, y, r*.6, x, y, r+14); v.addColorStop(0, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-120, -120, 260, 290); } }); cog(2, 'dim', 56, 42, .66); cog(1, 'b', 5.5, 67.5); cog(0, 'a', -12, -3); g.restore();
        if (!env.wide()) { D.baked(g, 'cogshade2', [950,260,170,170], q => { const v = q.createRadialGradient(1036, 348, 30, 1036, 348, 66); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(950, 260, 170, 170); }); cog(5, 'c', 1034, 341); }   // the same gears, frozen or not: the frost grows over them
      F.fitText(p.title, 511, 47, 42, 260, p.hard ? '#ffb08a' : undefined); F.fitText(p.sub, 511, 84, 24, 246, p.hard ? '#ff8a5c' : '#ffc93d'); if (!early) tally(); if (!p.lost) for (let i = 0; i < C.rate(p.uses); i++) D.baked(g, 'lit'+i, [STAR_X[i]-32, STAR_Y-32, 64, 68], q => workshopStars.star(q, STAR_X[i], STAR_Y, 19)); F.fitText(String(save().peek().coins), 806, 66, 30, 92);
      // added time pours back in along the lamps
      const pour = p.gain ? prog(p.gain.a) : 1, left = Math.max(0, snap.remainingMs-(p.gain ? p.gain.ms*(1-ease(pour)) : 0)); D.clock(g, {seconds:Math.ceil(left/1000), left, now:t, calm:calm(), total:p.level.countdownSeconds, frozen:ice > .5, failed:snap.state === 'failed', rise:p.gain ? Math.min(1, 3*(1-pour)) : 0});
      if (bare) workshopRobot.front(g, D.images, robot); if (p.gain?.text) { g.globalAlpha = 1-pour**3; D.text(g, p.gain.text, 512, 420-pour*60, 56, '#ffd65c'); g.globalAlpha = 1; }
    }
    // The point a share of the way along a run of points.
    function along(way, share) { let go = far(way[0], way)*share; for (let i = 1; i < way.length; i++) { const [a, b] = [way[i-1], way[i]], d = Math.hypot(b[0]-a[0], b[1]-a[1]); if (d >= go) return d ? [a[0]+(b[0]-a[0])*go/d, a[1]+(b[1]-a[1])*go/d] : b; go -= d; } return way.at(-1); }
    const state = (p, q) => { const e = p.engine; return {locked:e.isLocked(q.id), screwed:e.isScrewed(q.id), thaw:e.thawLeft(q.id), wrap:e.wrapLeft(q.id), alarm:q.alarm ? e.alarmLeft(q.id) : null, next:q.order ? !e.isWaiting(q.id) : false, token:p.tokens.has(q.id)}; };
    function drawBoard(p, ice, top, dt, aside = 0) {
      const b = p.board, L = p.level, engine = p.engine, pieces = engine.snapshot(), t = now(), sq = (c, r) => [b.x+c*b.s, b.y+r*b.s];
      const bed = (to, cold) => { workshopLook.floor(to, b); workshopLook.bezel(to, b, L.gates, cold); }; if (ice < 1) bed(g, false); if (ice >= 1) bed(g, true); else if (ice > 0) frost.icy('board', [b.x-90, b.y-78, b.w+184, b.h+160], top, q => bed(q, true), 1, 1, aside);
      if (p.below && !engine.lifted().length) { p.below = false; const up = new Set(L.pieces.filter(q => q.lifted).map(q => q.id)); p.rising = {ids:up, a:tween(calm() ? 1 : 1300, () => { p.rising = null; })}; sfx('door', {rate:.7}); note('Up comes more!'); }
      if (p.below) workshopMech.seam(g, b, L.lift, t);
      workshopMech.barriers(g, b, L);
      // built into the bench
      const sunk = p.sunk ? ease(prog(p.sunk)) : 0; for (const q of L.pots ?? []) { const fx = [...p.splashes].find(f => f.pot === q); X.pot(g, b.s, ...sq(q.column, q.row), q.color, t, fx ? prog(fx.a) : 1); } for (const q of L.ratchets ?? []) X.ratchet(g, b.s, ...sq(q.column, q.row), q.way, t); if (L.button) X.button(g, b.s, ...sq(L.button.column, L.button.row), Math.min(1, sunk*2)); for (const q of L.barriers ?? []) X.barrier(g, b.s, ...sq(...q), sunk, ''); for (const q of L.posts ?? []) X.post(g, b.s, ...sq(...q));
      const gates = L.gates.map(gt => gt.swap ? {...gt, color:engine.gateColor(gt.id)} : gt), used = new Set([...pieces, ...engine.lifted(), ...[...p.ghosts].map(f => f.piece)].flatMap(q => q.raw ? L.pots.map(o => o.color) : [q.color, q.inner, q.core])), any = used.has('rainbow'), held = p.held && p.offsets.get(p.held);
      const glow = gt => { const gulp = [...p.gulps].find(f => f.gate.id === gt.id), u = gulp ? prog(gulp.a) : 1, soon = gt.swap && !p.result ? Math.max(0, (p.ran-FLIP+FLASH)/FLASH) : 0; return Math.max(gulp ? (u < .5 ? 1 : 2-2*u) : 0, held?.pull && held.gate === gt.id ? .75*held.pull : 0, soon ? .55*soon*(.5+.5*Math.sin(t/60)) : 0); };
      const look = gt => ({pull:glow(gt)});
      // An exit nobody needs any more shuts for good; one that was never needed is shut from the start.
      const idle = gt => !any && !used.has(gt.color) && !(gt.swap && used.has(gt.swap)); p.retired ??= new Map(L.gates.filter(idle).map(gt => [gt.id, -1e9])); for (const gt of L.gates) if (idle(gt) && !p.retired.has(gt.id)) { p.retired.set(gt.id, t); if (p.result !== 'won') sfx('door', {gain:.5, rate:.8}); } else if (!idle(gt)) p.retired.delete(gt.id);
      const over = gt => { const t0 = p.retired.get(gt.id); return t0 === undefined ? 0 : calm() ? 1 : ease(Math.min(1, (t-t0)/950)); }; for (const gt of gates) D.gateFloor(g, gt, b, look(gt));
      const at = q => { const o = p.offsets.get(q.id), [dx, dy] = o ? shown(o) : [0, 0]; return [b.x+(q.column+dx)*b.s, b.y+(q.row+dy)*b.s-(q.id === p.held || q.id === p.mate ? 4 : 0)]; };
      function put(q, x, y, st) {
        const cells = cellsOf(q), turn = p.turning.get(q.id), jolt = p.shakes.get(q.id); if (jolt) x += Math.sin(t/17)*b.s*.05*(1-prog(jolt)); if (!turn) { if (!q.crate) { g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); workshopLook.under(g, q, cells, b.s, x, y, q.id === p.held); g.restore(); } D.piece(g, q, cells, b.s, x, y, st); if (q.color === 'rainbow' && !calm() && !st.thaw && !st.wrap) workshopMech.rainbow(g, cells, b.s, x, y, t); if (q.fuse && !p.blown.has(q.id)) { const [cx, cy] = D.centreOf(cells); workshopMech.bomb(g, x+cx*b.s, y+cy*b.s, b.s, Math.max(0, Math.ceil(q.fuse-p.burnt/1000)), t); } return st.token && tokenOn(q, cells, b.s, x, y); }
        const [cx, cy] = X.pivot(q, cells), X0 = x+cx*b.s, Y0 = y+cy*b.s; g.save(); g.translate(X0, Y0); g.rotate(-(1-ease(prog(turn)))*Math.PI/2); g.translate(-X0, -Y0); D.piece(g, q, cells, b.s, x, y, st); g.restore();
      }
      const tokenOn = (q, cells, s, x, y) => { const [cx, cy] = D.centreOf(cells), X0 = x+cx*s, Y0 = y+cy*s; D.baked(g, 'tokenbed'+s, [-s*.5,-s*.5,s,s], q => { const v = q.createRadialGradient(0, s*.04, s*.1, 0, s*.04, s*.46); v.addColorStop(0, 'rgba(0,0,0,.62)'); v.addColorStop(.7, 'rgba(0,0,0,.34)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(-s*.5, -s*.5, s, s); }, X0, Y0); F.token(p.token, X0, Y0, s*.8); };
      g.save(); D.openings(g, gates, b); g.clip(); const up = q => +(q.id === p.held || q.id === p.mate);
      const coming = p.rising?.ids; for (const q of [...pieces].sort((a, c) => up(a)-up(c) || a.row-c.row)) { if (coming?.has(q.id)) continue; if (q.crate) { const [cx, cy] = cellsOf(q)[0]; if (engine.crateAt(q.column+cx, q.row+cy)) continue; } put(q, ...at(q), state(p, q)); }
      if (p.rising) workshopMech.shaft(g, b, L.lift, prog(p.rising.a), () => { for (const q of pieces) if (p.rising.ids.has(q.id)) put(q, ...at(q), state(p, q)); });
      drawHint(p, b, sq);
      for (const ends of p.knots) { const [u, v] = ends.map(([id, c]) => { const q = pieces.find(k => k.id === id); if (!q) return null; const [x, y] = at(q); return [x+(c[0]+.5)*b.s, y+(c[1]+.5)*b.s]; }); if (u && v) X.rope(g, b.s, u, v); } for (const f of p.ropes) X.rope(g, b.s, ...f.ends.map(([x, y]) => sq(x, y)), prog(f.a));
      for (const c of L.crates ?? []) if (c.open > engine.exitCount()) D.crate(g, b, {...c, left:c.open-engine.exitCount()}); g.restore();
      // A departing block squares up with the opening, then accelerates over the chute floor and under the lip, as if drawn in.
      for (const f of p.ghosts) {
        const spent = prog(f.a)*f.a.dur, k = Math.max(0, (spent-f.lead)/Math.max(1, f.a.dur-f.lead)), go = k*k*k*(k*(6*k-15)+10), line = ease(Math.min(1, k*2.5)); let dx = f.from[0]+(f.to[0]-f.from[0])*(f.dir[0] ? go : line), dy = f.from[1]+(f.to[1]-f.from[1])*(f.dir[1] ? go : line); if (spent < f.lead) [dx, dy] = along(f.way, spent/f.lead);
        g.save(); D.openings(g, [f.gate], b); g.clip(); workshopLook.under(g, f.piece, cellsOf(f.piece), b.s, ...sq(f.piece.column+dx, f.piece.row+dy)); D.piece(g, f.piece, cellsOf(f.piece), b.s, ...sq(f.piece.column+dx, f.piece.row+dy), f.st); if (f.st.token) tokenOn(f.piece, cellsOf(f.piece), b.s, ...sq(f.piece.column+dx, f.piece.row+dy)); g.restore();
      }
      for (const gt of gates) {
        D.gateLip(g, gt, b, look(gt)); const gone = over(gt); if (gone) D.retire(g, gt, b, gone); if (gone && !calm()) D.fume(g, gt, b, (t-p.retired.get(gt.id))/1900); if (gone === 1) continue; const shut = engine.gateLeft(gt.id), door = p.doors.get(gt.id), bolt = p.bolts.get(gt.id); if (shut || door) D.shutter(g, gt, b, shut, shut ? 0 : ease(prog(door))); if (gt.lockId && (engine.gateLocked(gt.id) || bolt)) X.padlock(g, gt, b, bolt ? prog(bolt) : 0); if (gone < .5) D.gatePin(g, gt, b);
        if (gt.rests) { const on = engine.resting(gt.id) && !gone, was = p.resting.get(gt.id) ?? {on:false, at:-1e9}; if (was.on !== on) { p.resting.set(gt.id, {on, at:t}); sfx('door', {gain:.5, rate:on ? .9 : 1.2}); } const s = p.resting.get(gt.id); if (s) { const k = calm() ? 1 : Math.min(1, (t-s.at)/320); workshopMech.shutter(g, gt, b, s.on ? k : 1-k); } }
        if (gt.swap) { const own = L.gates.find(q => q.id === gt.id), other = gt.color === own.color ? own.swap : own.color; X.turner(g, gt, b, gt.color, other, Math.max(0, 1-p.ran/FLIP), t); }
      }
      drawEffects(p, b, pieces, at, sq); if (L.misty) X.mist(g, b, gates.filter(gt => !p.retired.has(gt.id)), t, p.seen);
      if (L.dark) { const to = p.lampTo ?? [b.x+b.w/2, b.y+b.h/2], k = calm() ? 1 : 1-Math.exp(-dt/70); p.lamp = p.lamp ? [p.lamp[0]+(to[0]-p.lamp[0])*k, p.lamp[1]+(to[1]-p.lamp[1])*k] : to; const lift = p.result === 'won' ? 1 : 0; if (!lift) X.dark(g, b, p.lamp, gates.filter(gt => !p.retired.has(gt.id)), calm() ? 0 : t, gt => gt.color); }
      for (const f of p.pops) { const u = prog(f.a); g.globalAlpha = Math.min(1, 3*(1-u)); D.text(g, f.text, f.x, f.y-18-70*ease(u), 52*workshopStage.spring(Math.min(1, u*3)), f.color); g.globalAlpha = 1; }
    }
    function drawEffects(p, b, pieces, at, sq) {
      for (const f of p.splits) D.crateBreak(g, b, f.crate, prog(f.a)); for (const f of p.splashes) X.splash(g, b.s, ...sq(f.pot.column, f.pot.row), f.pot.color, prog(f.a));
      const chips = (cells, x0, y0, n, each) => cells.forEach(([cx, cy], i) => { for (let k = 0; k < n; k++) { g.save(); g.translate(x0+(cx+.5)*b.s, y0+(cy+.5)*b.s); each((i*n+k)*2.4, k); g.restore(); } });
      // ice breaking off a block: the shell cracks, then chips tumble away
      for (const f of p.cracks) { const u = prog(f.a), home = pieces.find(q => q.id === f.piece.id) ?? f.piece, [x, y] = at(home); if (u < .45) { g.save(); g.globalAlpha = 1-u/.45; D.piece(g, home, f.cells, b.s, x, y, {thaw:1}); g.restore(); }
        g.save(); g.globalAlpha = Math.min(1, 2.4*(1-u)); chips(f.cells, x, y, 7, (a, k) => { const d = b.s*(.25+u*(.7+k%3*.35)), z = b.s*(.07+.035*(k%3)); g.translate(Math.cos(a)*d, Math.sin(a)*d+u*u*b.s*1.4); g.rotate(a+u*5*(k%2 ? 1 : -1)); g.fillStyle = k%2 ? 'rgba(232,248,255,.95)' : 'rgba(150,216,248,.9)'; g.beginPath(); g.moveTo(0, -z*1.4); g.lineTo(z, z*.2); g.lineTo(z*.2, z); g.lineTo(-z*.8, z*.4); g.closePath(); g.fill(); }); g.restore(); }
      // paper torn off: scraps in the block's own colour and curls of ribbon
      for (const f of p.papers) { const u = prog(f.a), [x, y] = at(pieces.find(q => q.id === f.piece.id) ?? f.piece); g.save(); g.globalAlpha = Math.min(1, 2.2*(1-u)); chips(f.cells, x, y, 8, (a, k) => { const d = b.s*(.2+(1-(1-u)**2)*(.8+k%4*.3)); g.translate(Math.cos(a)*d+Math.sin(u*9+k)*b.s*.1, Math.sin(a)*d-b.s*.6*u+u*u*b.s*2); g.rotate(a+u*4*(k%2 ? 1 : -1)); g.scale(1, .3+.7*Math.abs(Math.cos(u*9+k))); g.fillStyle = k%3 ? PAPER[f.piece.color] ?? '#fff' : '#ffd15a'; g.fillRect(-b.s*.12, -b.s*(k%3 ? .1 : .03), b.s*.24, b.s*(k%3 ? .2 : .06)); }); g.restore(); }
      for (const f of p.shards) { const u = prog(f.a), [x, y] = sq(f.piece.column, f.piece.row); g.save(); g.globalAlpha = 1-u; g.fillStyle = D.PAINT[f.piece.color]; chips(f.cells, x, y, 6, (a, k) => { const r = u*b.s*(1+k%3*.5); g.translate(Math.cos(a)*r, Math.sin(a)*r+u*u*b.s); g.rotate(a+u*6); g.fillRect(-b.s*.12, -b.s*.1, b.s*.24, b.s*.2); }); g.restore();
        const swing = Math.min(1, u*3), hs = b.s*1.7, c = f.cells[0]; g.save(); g.globalAlpha = Math.min(1, (1-u)*2); g.translate(x+(c[0]+1.1)*b.s, y+(c[1]+.6)*b.s); g.rotate(.9-1.6*swing); g.drawImage(D.images.hammer, -hs*.8, -hs*.7, hs, hs); g.restore(); }
    }
    const PAIR = [[172, 0], [186, 0], [200, 0], [-286, 210], [-272, 210]];                                    // in two rows: how far each tool moves
    const TX = [54, 240, 426, 612, 798], TW = [172, 172, 172, 172, 172], ICONS = ['freezeIcon', 'hammer', 'sand', 'bulb', 'restartIcon'];
    function drawTools(p, ice, top, frozen, pair) {
      const inv = save().peek().inventory, trays = (to, art) => TX.forEach((x, i) => to.drawImage(D.images[art], x+TW[i]/2-100, 1297)); if (ice > 0 && ice < 1 && !pair) { trays(g, 'tile'); frost.icy('tools', [0, 1280, 1024, 240], top, q => trays(q, 'tile_ice'), 1, .6); }
      TX.forEach((x, i) => {
        g.save(); if (pair) g.translate(...PAIR[i]); D.baked(g, 'traycast'+i, [x+TW[i]/2-120, 1292, 260, 236], q => { q.shadowColor = 'rgba(0,0,0,.8)'; q.shadowBlur = 26; q.shadowOffsetX = 8; q.shadowOffsetY = 16; q.fillStyle = '#06282a'; D.round(q, x+TW[i]/2-86, 1312, 172, 170, 36); q.fill(); }); const active = (i === 0 && frozen) || (i === 1 && p.armed), mid = x+TW[i]/2, size = [132, 136, 134, 138, 126][i]; if (active) { g.save(); g.shadowColor = i ? '#ffd65c' : '#46c8ff'; g.shadowBlur = 40; } if (ice <= 0 || ice >= 1 || active || pair) g.drawImage(D.images[ice > .5 ? 'tile_ice' : 'tile'], mid-100, 1297);
        if (active) { g.strokeStyle = i ? '#ffd65c' : '#7fdcff'; g.lineWidth = 5; D.round(g, mid-89, 1308, 178, 176, 36); g.stroke(); g.restore(); } g.save(); g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 16; g.shadowOffsetX = 9; g.shadowOffsetY = 15; g.translate(mid, 1397); if (i === 1 && active && !calm()) g.rotate(Math.sin(now()/160)*.12); g.drawImage(workshopLook.worn(D.images[ICONS[i]]), -size/2, -size/2, size, size); g.restore();
        if (i < 4) D.badge(g, mid+66, 1322, [inv.freeze, inv.hammer, inv.sand, inv.hint][i]); g.restore();
      });
    }

    // ----- buttons -----
    function place() {
      const s = shift(), seat = seats(), at = ([x0, y0, k], dy, label, x, y, w, h, fn) => button(label, x0+x*k, y0+dy+y*k, w*k, h*k, fn), top = (...a) => at(seat.head, s.head, ...a); top('Back to world map', 70, 22, 96, 96, () => { sfx('close'); env.home(); }); top('Settings', 868, 20, 96, 96, () => { sfx('open'); env.go('settings', 'game'); }); top('Pause', 246, 236, 530, 176, pause); top('The robot', 652, 116, 200, 118, poke);
      [['Freeze timer', useFreeze], ['Hammer: break one block', useHammer], ['Hourglass: add time', useSand], ['Lightbulb: show a move', useHint], ['Restart level', again]].forEach(([label, fn], i) => { const [dx, dy] = seat.pair ? PAIR[i] : [0, 0]; at(seat.tools, s.tools, label, TX[i]+dx, 1300+dy, 172, 182, fn); });
    }
    function pause() { const p = play; if (p && !p.result) { sfx('tap'); env.info('Paused', p.daily ? 'The daily puzzle never costs a heart.\nTry as often as you like.' : 'Each item you use costs a star.\nRunning out of time or leaving costs a heart.', [['Resume', () => {}, 'go'], ['Start over', again], ['World map', () => env.home()]]); } }
    return {start, startDaily, leave, restart, again, hold, draw, place, down, move, up, cancel, disarm:() => { if (play?.armed) play.armed = false; }, cogs, SAND, FLIP, get play() { return play; },
      // something is moving, or time is short: worth drawing at full speed
      get lively() { const p = play; return Boolean(p) && (p.lost || p.thawing || anims.length > 0 || p.loot.length > 0 || Boolean(p.word) || p.second !== null); },
      // the clock has started and nobody has won or lost yet
      get running() { return Boolean(play) && !play.result && play.session.tick().state !== 'ready'; }, toStage:(col, row) => [seats().board+play.board.x+col*play.board.s, play.board.y+shift().board+row*play.board.s]};
  }
  return {create, SAND, FREEZE, FLIP};
})();
