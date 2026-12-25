/* Puts the game together: saving, layout, sound, the buttons over the canvas, dialogs, and the way from one screen to the next. The screens
   themselves live in game, map, arcade, bookcase, love, calendar, portrait, guide and settings; the rules in campaign and the engine. */
(() => {
const D = workshopDraw, C = workshopCampaign, W = workshopWorlds, sound = workshopSound, $ = id => document.getElementById(id);
const canvas = $('view'), g = canvas.getContext('2d'), hits = $('hits'), dialog = $('dialog'), say = text => { $('say').textContent = text; };
const now = () => performance.now(), sfx = (name, o) => sound.play(name, o);

// ---------- progress ----------
// Where the browser refuses to store anything the game still runs, and says so.
const memory = (() => { const m = new Map(); return {getItem:k => m.get(k) ?? null, setItem:(k, v) => m.set(k, v)}; })();
let storage = memory, save = null, unsaved = false; try { localStorage.getItem('x'); storage = localStorage; } catch { unsaved = true; } try { save = C.open(storage); save.state(); } catch { save = C.open(memory); unsaved = true; }
const stock = () => { try { return save.peek(); } catch { save = C.open(memory); unsaved = true; return save.peek(); } };
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), calm = () => { const m = stock().settings.motion; return m === 'reduced' || (m === 'system' && Boolean(still?.matches)); };

// ---------- layout ----------
let H = 1536, scale = 1, offX = 0, dpr = 1, screen = 'map', strips = [];
// Every screen is a column of 1024 by at least 1536. A level on a screen held sideways is the exception: there it is lower and wider, so that the
// board can be as tall as the screen, with the clock and the tools beside it (game.js, `seats`).
const sideways = () => screen === 'game' && innerWidth > innerHeight*1.15;
function measure() { const w = innerWidth, h = innerHeight; if (sideways()) { scale = Math.min(h/980, w/1400); H = h/scale; } else { scale = Math.min(w/1024, h/1536); H = Math.max(1536, h/scale); } offX = (w-1024*scale)/2; }
function layout() { dpr = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(innerWidth*dpr); canvas.height = Math.round(innerHeight*dpr); refresh(); }
const toStage = e => [(e.clientX-offX)/scale, e.clientY/scale];
// Every thing on the canvas that can be tapped is also a real button, so keyboards and screen readers work too.
function box(tag, label, x, y, w, h) { const b = document.createElement(tag); b.setAttribute('aria-label', label); Object.assign(b.style, {left:(offX+x*scale)+'px', top:y*scale+'px', width:w*scale+'px', height:h*scale+'px'}); hits.append(b); return b; }
function button(label, x, y, w, h, act) { const b = box('button', label, x, y, w, h); b.type = 'button'; b.addEventListener('click', act); return b; }
function range(label, value, min, max, x, y, w, h) { const r = box('input', label, x, y, w, h); Object.assign(r, {type:'range', min, max, step:1}); r.value = value; return r; }
// A window from height y0 down, whose buttons move with the current screen's scrolling.
function strip(y0) { const clip = document.createElement('div'), inner = document.createElement('div'); clip.className = 'clip'; clip.style.top = y0*scale+'px'; inner.style.top = -y0*scale+'px'; clip.append(inner); clip.addEventListener('scroll', () => { clip.scrollTop = 0; }); hits.append(clip); strips.push(inner); return inner; }
function refresh() { measure(); const at = document.activeElement?.getAttribute?.('aria-label'), had = hits.contains(document.activeElement); hits.replaceChildren(); strips = []; road = null; if (F.prize) F.placePrize(); else screens[screen].place(); if (had && at) [...hits.querySelectorAll('button,input')].find(b => b.getAttribute('aria-label') === at)?.focus({preventScroll:true}); follow(); }

// ---------- what every screen shares ----------
const env = {g, D, C, now, calm, sfx, say, button, range, strip, refresh, info, save:() => { stock(); return save; }, H:() => H, view:() => ({scale, dpr, offX}), side:() => offX/scale, wide:sideways, apart:() => offX/scale > 180 ? Math.min(300, offX/scale*.5) : 0, go, home, daily:() => playDaily(), anew:() => { owed = null; openMap(); }, write:writeToHim, tune:applySound, music:sound.music, status, pep:() => pep(), won, lost, warm:() => map.warm(), expired:(p, offer) => expired(p, offer), ad:(finish, cancel) => ad(finish, cancel),
  frames:workshopFrames, hearts:() => stock().hearts, unlimited:() => { stock(); return save.unlimited(); }, current:() => save.current(), selected:() => selected, coins:() => stock().coins, through:() => stock().completedThrough, marks:() => stock().marks, stars:starTable};
const F = env.F = workshopStage.create(env); workshopStickers.use(F, () => save.look()); let selected = 1, road = null, laid = null;
let counted = {}; function starTable() { const all = stock().stars; if (counted.of !== all) { counted = {of:all, by:{}}; for (const id in all) counted.by[+id.slice(6)] = all[id]; } return counted.by; }
const map = env.map = workshopMap.create(env), game = workshopGame.create(env), party = workshopParty.create(env), arcade = workshopArcade.create(env), bookcase = workshopBookcase.create(env), love = workshopLove.create(env), calendar = workshopCalendar.create(env), portrait = env.portrait = workshopPortrait.create(env), shop = workshopShop.create(env), store = env.store = workshopStore.create(env), letters = env.letters = workshopLetters.create(env), settings = workshopSettings.create(env), guide = workshopGuide.create(env), atlas = workshopAtlas.create(env);
const roads = {place:placeMap, draw:drawMap, down:(x, y, e) => party.busy || map.down(e.pointerId, y), move:(x, y, e) => map.drag(e.pointerId, y), up:e => map.release(e.pointerId), wheel:d => party.busy || map.nudge(-d), scroll:{justScrolled:map.justScrolled}};
const screens = {map:roads, game, gift:arcade, wheel:arcade, hunt:arcade, shelf:bookcase, love, letters, event:calendar, shop, portrait, settings, guide, atlas};
const NAMES = {game:'Puzzle', gift:'Daily gift', wheel:'Prize wheel', hunt:'Toy hunt', shelf:'Bookcase', shop:'Outfit shop', love:'Love notes: what you did for him, and what he did for you', letters:'Notes and photos from him', event:'Events', portrait:'Dress up your portrait', settings:'Settings', guide:'How to play', atlas:'Every world'};
// He takes turns with what he says when she starts over or runs out of time.
let pepped = Math.floor(Math.random()*99); const pep = () => { try { pepped = save.pep(); } catch { pepped++; } return workshopRobot.PEP[pepped%workshopRobot.PEP.length]; };

// ---------- sound ----------
function applySound() { const s = stock().settings; D.signs = s.symbols; sound.configure({sound:s.sound, music:s.music, haptics:s.haptics, loud:s.loud/10, tune:s.tune/10}); }
// One radio for the whole game, whatever day it is.
function score() { if (!party.busy) sound.music(W.track(save.current())); }

// ---------- getting about ----------
function go(to, arg) {
  if (to === 'map') { if (game.play) return openMap(); if (screen !== 'map') fade(); show('map'); return say('World map'); } if (screen === 'map' && (map.moving || party.busy)) return; const from = screen;
  if (from !== to) fade(); if (from === 'game') game.hold(true); screen = to; measure(); if (to === 'game') game.hold(false); else screens[to].enter(to, arg); if (screen !== to) return; show(to); say(NAMES[to]);
}
// The screen being left stays on top for a moment and thins away over the next one.
function fade() {
  if (calm() || !canvas.width || !canvas.animate) return; const ghost = document.createElement('canvas'); ghost.width = canvas.width; ghost.height = canvas.height; ghost.getContext('2d').drawImage(canvas, 0, 0); ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true'); canvas.after(ghost);
  const a = ghost.animate([{opacity:1, transform:'scale(1)'}, {opacity:0, transform:'scale(1.04)'}], {duration:240, easing:'ease-out', fill:'forwards'}); a.onfinish = a.oncancel = () => ghost.remove();
}
function show(to) { screen = to; refresh(); score(); }
// Back to the map. A level just won for the first time is ridden up from: first its prizes fly to where they belong, then he sets off.
// What an event paid is held up on its own before that, whichever level won it.
let owed = null, begun = false, festive = [], letter = false;
function openMap() {
  try { save.checkIn(); } catch {}
  const played = game.play?.n, here = save.current(), first = !begun, due = owed, at = workshopMap.height, treats = festive; owed = null; festive = []; begun = true; game.leave(); F.clear(); party.stop(); map.stop(); screen = 'map'; measure(); selected = here;
  // A finished event gets a party of its own, one after another; then its card leaves the map and the next one moves up.
  let gone = null; const fete = () => { const e = save.unfeted()[0]; if (!e) { const today = save.holiday(); if (today) { save.greet(today.key); map.look(at(due?.from ?? here), 1); say(today.title + '. ' + today.hello + ' ' + today.line); return party.day(today, fete); } if (letters.due(() => { go('map'); fete(); })) return; if (gone && !save.running().some(q => q.key === gone.key)) { arcade.retire(gone); score(); } return onward(); } save.fete(e.key); gone = e; map.look(at(due?.from ?? here), 1); party.event(e, save.running().find(q => q.key !== e.key) ?? null, fete); say(e.name + ' complete! Every prize is yours.'); };
  const onward = () => {
  if (due) { const n = due.from, fly = due.prizes.filter(p => !['perfect', 'heart'].includes(p.kind)), wait = Math.max(gone && !calm() ? 1900 : 0, fly.length && !calm() ? 1000+170*Math.min(7, fly.length) : 0); arcade.fly(fly); map.travel(n, () => { if (screen !== 'map') return; refresh(); if (n%C.WORLD === 0) letters.give('photo', () => go('map')); else if (n%C.SECTION === 0) party.section(n+1); score(); }, n%C.WORLD ? null : done => party.world(n/C.WORLD+1, done), wait); }
  else if (first) map.look(at(here), 1500, at(here)-900); else if (played && Math.abs(played-here) > 3) map.look(at(played)); else map.look(at(here), 700, played && played !== here ? at(played) : at(here)-150);
  if (letter) { letter = false; letters.give('note', () => go('map')); } };
  if (treats.length) { const n = due?.from ?? here, toys = treats.filter(p => p.kind === 'toy').length, wear = treats.some(p => p.kind === 'item'), names = [...new Set(treats.map(p => p.from))]; map.look(at(n), 1); sfx('win'); F.award(treats, names.length > 1 ? 'You won event prizes!' : names[0] + ' prize!', fete, {note:[toys && (toys > 1 ? 'New toys are' : 'A new toy is') + ' waiting in your bookcase.', wear && 'Tap your portrait to try ' + (toys ? 'on the rest.' : 'it on.')].filter(Boolean).join(' ')}); F.sprinkle(512, H*.4, 70, 1200, workshopStage.PARTY); } else fete();
  refresh(); score(); say('World map. Level ' + here + ' is next.');
}
// An attempt that has begun ends with a win or costs a heart, so leaving one asks first.
function home(then = () => {}) {
  if (!game.running || game.play.daily) { openMap(); return then(); }
  info('Leave this puzzle?', 'The clock has started, so leaving costs a heart.' + (stock().stamps ? '\nOne star would come off your toy hunt card, too.' : ''), [['Keep playing', () => {}, 'go'], ['Leave and lose a heart', () => { save.lose(); openMap(); map.hurt(); sfx('heartbreak'); then(); }, 'leave']]);
}
function play(n) {
  if (map.changing) return map.hurry(); if (map.moving || party.busy) return; if (!save.unlocked(n)) { sfx('bump'); return say('Level ' + n + ' is locked'); } if (stock().hearts < 1) return noHearts(); selected = n; owed = null; map.stop(); party.stop(); sfx('open'); const kind = game.start(n); show('game'); const k = kind && workshopGuide.kind(kind);
  if (k && n > stock().completedThrough) info(n === 1 ? 'Welcome!' : k.name, k.text, [[n === 1 ? 'Start' : 'Got it', () => {}, 'go']], false, {scene:k.id});
}

// The puzzle of the day costs no hearts, so it can be tried with none left.
function playDaily() { if (map.moving || party.busy) return; owed = null; map.stop(); party.stop(); sfx('open'); game.startDaily(); show('game'); }

// ---------- the map ----------
const TALK = [['joy','Hello, hello!','bot_hey'],['giggle','Hee hee! That tickles!','bot_tickle'],['dance','Watch this!','bot_dance'],['joy','Next stop: everywhere!','bot_yay'],['giggle','Beep boop. That means I like you.','bot_love'],['joy','All aboard!','bot_go'],['dance','My gears feel groovy!','bot_dance'],['giggle','Who built you? You’re great.','bot_giggle'],['joy','I counted your toys. Twice.','bot_think'],['joy','Did you hug him today?','bot_love']]; let talk = 0;
function chat() { if (map.riding || map.acting) return; const [move, text, voice] = TALK[talk++%TALK.length]; map.react(move, text, 2300); sfx(voice); say(text); }
// Her portrait and the icons fade away as he drives off, and come back once he has arrived.
let shownAt = 0, shown = 1; const FADE = 450; function drawExtras() {
  const t = now(), away = map.moving || party.busy, dt = Math.min(60, t-shownAt); shownAt = t; shown = party.busy ? 0 : calm() ? +!away : Math.max(0, Math.min(1, shown+(away ? -dt : dt)/FADE)); if (!shown) return;
  g.save(); g.globalAlpha = shown*shown*(3-2*shown); portrait.badge(); arcade.drawIcons(); g.restore();
}
function drawMap() { if (!party.covers) { map.draw(); drawExtras(); } party.draw(); }
function placeMap() {
  if (party.busy) return party.place(); const s = map.hud(), here = save.current(); road = document.createElement('div'); road.id = 'road'; hits.append(road); laid = new Map(); pave();
  if (!map.riding) { const [x, , flip] = map.home(here), b = button('The robot', x-78, -map.height(here)-128, 156, 196, chat); b.dataset.flip = flip; road.append(b); }
  road.recall = button('Back to level ' + here, 372, 1186+s.play, 280, 76, () => { sfx('tap'); map.goTo(save.current(), 900); });
  button('Every world', 290, 6+s.top, 432, 134, () => { sfx('open'); go('atlas'); }); button('Settings', 915, 18+s.top, 92, 92, () => { sfx('open'); go('settings', 'map'); }); button('Hearts: ' + stock().hearts + ' of ' + C.HEARTS, 744, 98+s.top, 166, 80, () => { sfx('open'); save.family() ? go('love') : store.store(); });
  button('Coins: ' + stock().coins + '. Outfit shop', 744, 20+s.top, 166, 76, () => { sfx('open'); go('shop', 'map'); }); button('Play level ' + selected + (C.hard(selected) ? ', a hard one' : ''), 150, 1268+s.play, 724, 200, () => play(selected)); if (!map.moving) { portrait.placeBadge(); arcade.placeIcons(); }
}
// Only the medals near the screen have a button; more are laid as the track goes by.
function pave() {
  const mid = workshopMap.levelAt(map.cam), low = Math.max(1, mid-14), high = Math.min(C.LAST, mid+14); laid.mid = mid; for (const [n, b] of laid) if (n < low || n > high) { b.remove(); laid.delete(n); }
  for (let n = low; n <= high; n++) if (!laid.has(n)) { const b = button((save.unlocked(n) ? 'Level ' : 'Locked level ') + n, map.across(n)-84, -map.height(n)-84, 168, 168, () => play(n)); b.addEventListener('focus', () => { hits.scrollTop = 0; if (b.matches(':focus-visible')) map.goTo(n, 300); }); road.append(b); laid.set(n, b); }
}
function follow() { if (road?.isConnected) { road.style.transform = `translateY(${(map.base()+map.cam)*scale}px)`; road.recall.style.display = map.away() && !map.riding ? '' : 'none'; if (Math.abs(workshopMap.levelAt(map.cam)-laid.mid) > 4) pave(); } const pos = screens[screen].scroll?.pos ?? 0; for (const inner of strips) inner.style.transform = `translateY(${-pos*scale}px)`; }

// ---------- fingers, wheel and keys ----------
const open = () => dialog.open, current = () => screens[screen];
canvas.addEventListener('pointerdown', e => { if (screen === 'game' && game.down(e, ...toStage(e))) { canvas.setPointerCapture(e.pointerId); e.preventDefault(); } });
addEventListener('pointerdown', e => { if (screen !== 'game' && !open() && e.button <= 0 && !F.prize) current().down?.(...toStage(e), e); });
addEventListener('pointermove', e => { if (open()) return; screen === 'game' ? game.move(e, ...toStage(e)) : F.prize || current().move?.(...toStage(e), e); });
addEventListener('pointerup', e => { screen === 'game' ? game.up(e, ...toStage(e)) : current().up?.(e); }); addEventListener('pointercancel', e => { screen === 'game' ? game.cancel(e) : current().up?.(e); }); canvas.addEventListener('lostpointercapture', e => game.cancel(e));
addEventListener('click', e => { if (screen !== 'game' && current().scroll?.justScrolled() && hits.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
addEventListener('wheel', e => { if (!open() && !F.prize) current().wheel?.(e.deltaY/scale*(e.deltaMode ? 30 : 1)); }, {passive:true});
addEventListener('keydown', e => { if (open() || F.prize || e.target.type === 'range') return; if (e.key === 'Escape') { if (screen === 'game') game.disarm(); else if (screen !== 'map') hits.querySelector('button[aria-label^="Back"]')?.click(); return; } const d = {ArrowUp:-208, ArrowDown:208, PageUp:-1040, PageDown:1040}[e.key]; if (d && current().wheel) { e.preventDefault(); current().wheel(d); } });
// The Back key of an Android phone, asked by the app made from this game: true when there was something here to go back from.
globalThis.workshopBack = () => { if (open()) { if (dialog.dataset.sticky !== 'true') dialog.close(); return true; } if (F.prize) return true; if (screen === 'map') return false; hits.querySelector('button[aria-label^="Back"]')?.click(); return true; };
const rest = () => { if (screen === 'game') game.hold(document.hidden || open()); };
document.addEventListener('visibilitychange', rest); addEventListener('resize', layout); addEventListener('storage', () => { save.forget(); if (screen === 'map' && !map.riding) refresh(); });

// ---------- dialogs ----------
const put = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
// Stands where the iPhone app will play its ad.
const ad = (finish, cancel) => info('Advertisement', 'A short ad will play here in the iPhone app.', [['Finish the ad', finish, 'go'], ['Cancel', cancel]]);
// `actions`: [label, what it does, style, disabled], or two of them side by side. `more`: {stars} for the star show, {hearts, quiet} for the breaking heart, {scene} for a
// block kind at play, {parts} for more under the text, {after} once it is on screen.
function info(title, text, actions, sticky = false, more = {}) {
  game.cancel(); workshopStars.stop(); workshopHearts.stop(); workshopGuide.stop(); workshopStickers.stop(); const sky = $('party'), shelf = $('stars'), hearts = more.hearts !== undefined; sky.hidden = shelf.hidden = !more.stars && !hearts; $('scene').hidden = !more.scene;
  if (more.stars) shelf.setAttribute('aria-label', workshopStage.plural(more.stars, 'star') + ' of 3'); else if (hearts) shelf.setAttribute('aria-label', more.hearts + ' of ' + C.HEARTS + ' hearts left'); else shelf.removeAttribute('aria-label');
  dialog.classList.toggle('still', calm()); $('dialog-title').textContent = title; $('dialog-body').textContent = text; $('extras').replaceChildren(...more.parts ?? []); const act = ([label, fn, style = '', off = false]) => { const b = put('button', {type:'button', className:style, disabled:off}, label); b.onclick = () => { sfx('tap'); dialog.close(); fn(); }; return b; };
  // a won level leaves by one of two exits: the second button on the left, the first on the right
  $('dialog-actions').replaceChildren(...more.exits ? [workshopGates.make([actions[1], actions[0]].map(a => { const button = act(a); button.autofocus = a[2] === 'go'; return {button, go:() => { dialog.close(); a[1](); }}; }), {D, calm:calm(), sfx})] : actions.map(a => Array.isArray(a[0]) ? put('div', {className:'pair'}, ...a.map(act)) : act(a))); dialog.dataset.sticky = String(sticky); $('save-status').textContent = unsaved ? 'Progress cannot be saved in this browser.' : ''; if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; rest();
  if (more.stars) workshopStars.start(sky, shelf, more.stars, {calm:calm(), sfx}); if (hearts) workshopHearts.start(sky, shelf, {left:more.hearts, max:C.HEARTS}, D.images, {calm:calm() || more.quiet, sfx:more.quiet ? () => {} : sfx}); if (more.scene) workshopGuide.start($('scene'), more.scene, {calm:calm()}); more.after?.(); fit(Boolean(more.exits));
}
// The won screen never scrolls: on a short phone its parts are drawn smaller, as far as it takes.
function fit(on) {
  dialog.classList.toggle('fit', on); dialog.style.removeProperty('--k'); if (!on) return;
  for (let k = 1; dialog.scrollHeight > dialog.clientHeight && k > .4; ) dialog.style.setProperty('--k', k -= .04);
}
addEventListener('resize', () => { if (dialog.open && dialog.classList.contains('fit')) fit(true); });
dialog.addEventListener('cancel', e => { if (dialog.dataset.sticky === 'true') e.preventDefault(); });
// A tap beside a pop-up closes it, as its Close button would. A won or lost level stays: it is left through its own buttons.
const beside = e => { const r = dialog.getBoundingClientRect(); return e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
let pressed = false; dialog.addEventListener('pointerdown', e => { pressed = beside(e); });
dialog.addEventListener('click', e => { if (pressed && beside(e) && dialog.dataset.sticky !== 'true') { sfx('close'); dialog.close(); } pressed = false; });
dialog.addEventListener('close', () => { draft = null; workshopStars.stop(); workshopHearts.stop(); workshopGuide.stop(); workshopStickers.stop(); rest(); refresh(); });
// The winner's screen: stars, coins, then every prize slapped on as a sticker. The words only say how it went.
function won(p, got, round, saved) {
  let text2 = ''; const last = p.n >= C.LAST && !p.daily, left = Math.ceil(round.remainingMs/1000), went = Math.floor(left/60) + ':' + String(left%60).padStart(2, '0') + ' left on the clock' + (p.uses ? '\n' + workshopStage.plural(p.uses, 'item') + ' used' : ''), prizes = got.prizes.filter(q => q.kind !== 'event' && q.kind !== 'token'), loot = got.prizes.find(q => q.kind === 'token'), events = got.prizes.filter(q => q.kind === 'event'), parts = []; festive.push(...prizes.filter(q => q.event).map(q => ({...q, from:events.find(e => e.id === q.event)?.name ?? 'Event'}))); if (got.total && got.first) text2 = got.total%C.PUZZLE_BIG ? workshopStage.plural(C.PUZZLE_BIG-got.total%C.PUZZLE_BIG, 'more puzzle') + ' for a double scratch' : 'Five solved: two scratches!'; if (p.daily && got.first && got.total%C.PUZZLE_BIG === 0) letter = true; if (got.first && !p.daily) owed = {from:p.n, prizes:got.prizes};
  const lag = calm() ? 0 : [0, 1500, 1500, 2100][got.stars], opts = {calm:calm(), sfx}; let stickers = null, card = null;
  if (got.coins || got.bonus) { const c = put('canvas', {width:120, height:120}); F.fit('coins', 60, 60, 112, c.getContext('2d')); parts.push(put('p', {className:'purse'}, c, put('b', {}, '+' + (got.coins+got.bonus)), p.hard && got.first || got.bonus ? put('small', {}, [p.hard && got.first && 'double for a hard one', got.bonus && got.bonus + ' for no items'].filter(Boolean).join(', ')) : '')); }
  if (prizes.length) parts.push(stickers = put('div', {id:'stickers'})); if (got.stamp) { parts.push(card = put('canvas', {id:'stamps'})); card.setAttribute('role', 'img'); card.setAttribute('aria-label', got.stamp + ' of ' + C.STAMPS + ' stars on the toy hunt card'); }
  const live = save.live(), bars = events.slice(0, prizes.length > 8 ? 0 : prizes.length > 2 ? 1 : 2).map(e => ({of:live.find(l => l.key === e.key), ...e, c:put('canvas', {className:'bar'})})).filter(b => b.of && b.of.prizes.at(-1)[0] > b.points-b.amount); for (const b of bars) { b.c.setAttribute('role', 'img'); b.c.setAttribute('aria-label', b.name + ': ' + workshopStage.plural(b.points, 'star')); parts.push(b.c); } const month = loot && live.find(l => l.key === loot.key), bag = month?.token ? put('canvas', {className:'bar'}) : null; if (bag) { bag.setAttribute('role', 'img'); bag.setAttribute('aria-label', '+' + loot.amount + ', now ' + loot.points + ' ' + month.token.many); parts.push(bag); } if (!saved) parts.push(put('p', {}, 'This result could not be saved.'));
  info(last ? 'You finished Toy Workshop!' : p.daily ? 'Daily puzzle solved!' : 'Level ' + p.n + ' complete!', went + (text2 && '\n' + text2), [[got.first && !last && !p.daily ? 'Next level' : 'World map', openMap, 'go'], ['Replay', game.restart]], true, {stars:got.stars, parts, exits:true, after:() => { if (stickers) workshopStickers.fill(stickers, prizes, {...opts, wait:lag}); if (card) workshopStickers.stampCard(card, got.stamp, {...opts, wait:lag+prizes.length*240+200}); bars.forEach((b, i) => workshopStickers.eventBar(b.c, b.of, b.points, b.amount, {...opts, wait:lag+prizes.length*240+500+i*300})); if (bag) workshopStickers.tokenBar(bag, month, loot.points, loot.amount, {...opts, wait:lag+prizes.length*240+500+bars.length*300}); }});
}
// Out of time: the hearts break, and then he pops up from behind the edge with something kind to say.
const BOWS = {wave:'joy', jump:'joy', cheer:'dance', giggle:'giggle', wink:'giggle', nod:'dance'};
function cheerUp([move, text, voice], wait) {
  const c = put('canvas', {width:300, height:330}), b = put('p', {}, text), row = put('div', {id:'pep'}, c, b), q = c.getContext('2d'), t0 = now()+wait; let said = false; say(text); b.setAttribute('role', 'status');
  const step = () => { if (!row.isConnected && now() > t0) return; const t = now()-t0, name = t > 420 && t < 2300 ? BOWS[move] : 'idle', list = workshopFrames[name], u = name === 'idle' ? (t/2600%1+1)%1 : (t-420)/1880, f = list[calm() ? 0 : Math.min(list.length-1, Math.floor(u*list.length))], rise = calm() ? 1 : workshopStage.spring(t/480), k = 1.06; q.clearRect(0, 0, 300, 330);
    if (t > 0 || calm()) { q.save(); q.translate(150, 322+(1-rise)*330); q.scale(-k, k); q.drawImage(D.images['bot_'+name], f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]); q.restore(); if (!said) { said = true; row.classList.add('on'); sfx(voice, {wait:.12}); } } if (!calm()) requestAnimationFrame(step); };
  requestAnimationFrame(step); return row;
}
// Out of time: a little more for coins or an hourglass, the bundles with their seconds, and a button to hold for a look at the board.
function expired(p, {seconds, price, buy, quit}) {
  const s = stock(), own = s.inventory.sand, look = put('button', {type:'button', id:'peek'}, 'Hold to see the board'), show = on => () => dialog.classList.toggle('peek', on);
  look.onpointerdown = e => { look.setPointerCapture?.(e.pointerId); show(true)(); }; look.onpointerup = look.onpointercancel = look.onlostpointercapture = look.onblur = show(false); look.oncontextmenu = e => e.preventDefault();
  look.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(true)(); } }; look.onkeyup = show(false);
  const offer = (name, holds, more, cost) => put('div', {className:'bundle'}, put('span', {}, put('b', {}, name), put('small', {}, holds)), put('em', {}, '+' + more + ' seconds'), put('i', {}, cost + ' · soon'));
  const add = put('button', {type:'button', id:'more-time', disabled:!own && s.coins < price}, own ? 'Use an hourglass: +' + seconds + ' seconds' : '+' + seconds + ' seconds · ' + price + ' coins'); add.onclick = () => { sfx('tap'); dialog.close(); if (!buy()) quit(); };
  info('Time’s up!', workshopStage.plural(p.engine.snapshot().length, 'block') + ' left.' + (own ? '' : ' You have ' + s.coins.toLocaleString('en-US') + ' coins.'),
    [['No thanks', quit]], true,
    {parts:[add, offer('Workshop Bundle', '500 coins, all hearts, 1 of each item', 30, '$3.99'), offer('Holiday Special', '1,000 coins, 1 hour of unlimited lives, items, 3 hints', 60, '$4.99'), look]});
}
function lost(p, {hearts, stamps}, title) {
  const near = p.blocksLeft <= Math.min(6, p.blocks*.4) ? 'Only ' + workshopStage.plural(p.blocksLeft, 'block') + ' left!\n' : ''; if (p.daily) return info(title, near + 'No hearts lost. Have another go!', [['Try again', game.restart, 'go'], ['World map', openMap]], true, {parts:[cheerUp(pep(), calm() ? 0 : 700)]});
  info(title, near + (hearts ? 'You lost a heart. ' + (hearts > 1 ? hearts + ' left.' : 'Only one left.') : 'That was your last heart.\nAll five come back at midnight.') + (stamps ? '\nOne star comes off your toy hunt card.' : ''), [hearts ? ['Try again', game.restart, 'go'] : ['Win a heart back', () => { openMap(); go('love'); }, 'go'], ['World map', openMap]], true, {hearts, parts:[cheerUp(hearts ? pep() : ['wave', 'You played your heart out! Love fills it right back up.', 'bot_love'], calm() ? 0 : 1500)]}); }
// Every morning brings all hearts back; before that, love does, whichever way it went.
function noHearts() { const q = save.puzzle(), free = q && !q.done; if (!save.family()) return store.noHearts(free ? () => playDaily() : null); info('Out of hearts', 'All five come back at midnight.\nLove wins them back sooner: something sweet you did for him, or he did for you.' + (free ? '\nToday’s puzzle needs no hearts.' : ''), [['Win a heart back', () => { if (screen !== 'map') openMap(); go('love'); }, 'go'], ...free ? [['Play today’s puzzle', () => { if (screen !== 'map') openMap(); playDaily(); }]] : [], ['Not now', () => { if (screen !== 'map') openMap(); }]], true, {hearts:0, quiet:true}); }

// ----- a message for him -----
// Suggested words she can change, a link that opens Messages with them, and a copy button where links to other apps are blocked. The game cannot see
// whether anything was sent and never says so. The words are kept only while the page reloads itself, never saved.
let draft = null;
function writeToHim(deed, done, words = deed.say[0]) {
  let k = Math.max(0, deed.say.indexOf(words)); const area = put('textarea', {id:'words', rows:4, value:words}), hint = put('p', {id:'words-hint'}, 'Make it yours, or send it as it is.'), link = put('a', {className:'go', target:'_blank', rel:'noopener'}, 'Open Messages'), sync = () => { draft = {id:deed.id, words:area.value}; link.href = 'sms:?&body=' + encodeURIComponent(area.value); };
  area.setAttribute('aria-label', 'Your message'); hint.setAttribute('role', 'status'); info(deed.text, '', [], false, {parts:[area, hint]}); const act = (label, fn) => { const b = put('button', {type:'button'}, label); b.onclick = fn; return b; }, close = fn => () => { dialog.close(); fn?.(); };
  const copy = act('Copy', () => { const ok = () => { hint.textContent = 'Copied. Paste it into a message to him.'; }, no = () => { area.focus(); area.select(); hint.textContent = 'Press and hold the words, then tap Copy.'; }; try { navigator.clipboard.writeText(area.value).then(ok, no); } catch { no(); } }), other = act('Another idea', () => { k = (k+1)%deed.say.length; area.value = deed.say[k]; sync(); sfx('tap'); });
  area.oninput = sync; link.onclick = () => { hint.textContent = 'If Messages did not open, tap Copy instead.'; }; sync(); $('dialog-actions').replaceChildren(link, put('div', {className:'pair'}, other, copy), act('I did it', close(() => { sfx('tap'); done(); })), act('Not now', close()));
}
// Where the page can be replaced while it is open, a message being written comes back with it.
function keepDraft() { const hot = globalThis.claude?.hot; hot?.snapshot?.(() => draft ? {draft} : {}); hot?.ready?.(data => { const was = data?.draft, deed = was && save.deeds('hers').find(d => d?.id === was.id && d.say); if (deed && typeof was.words === 'string' && screen === 'map') { go('love', 0); love.write(deed, was.words); } }); }
// A new game first asks who is playing. Everyone who has played before keeps the portrait they have.
// The opening page stays until she taps: a browser lets nothing be heard before a touch, and meanwhile the sounds are fetched behind it.
// An automated browser goes straight in, unless it asks for the page with #start.
function opening() {
  const sign = $('loading'), tap = $('start'), auto = navigator.webdriver && location.hash !== '#start', leave = () => { sign.classList.add('gone'); setTimeout(() => sign.remove(), 500); };
  if (auto) return leave();
  tap.hidden = false; sign.classList.add('ready'); tap.focus(); tap.onclick = () => { sound.wake(); leave(); checkIn(); dialog.addEventListener('close', () => setTimeout(checkIn, 450)); };
}
// The first time each day, she is taken straight to the calendar to claim the day's gift.
let asked = '';
function checkIn() {
  const day = new Date().toDateString(); if (screen !== 'map' || open() || F.prize || map.moving || party.busy) return;
  if (asked !== day && save.giftReady()) { asked = day; return store.calendar(); }
  // then, on a train's day, the train, once
  if (save.train() && trained() !== day) { try { localStorage.setItem('toy-workshop.train-seen', day); } catch { trainSeen = day; } store.train(); }
}
let trainSeen = '';
function trained() { try { return localStorage.getItem('toy-workshop.train-seen') ?? trainSeen; } catch { return trainSeen; } }
function whoPlays() {
  if (save.chosen() || stock().completedThrough) return; const A = workshopAvatar, row = put('div', {id:'who'}), faces = ['woman', 'man'].map(sex => { const c = put('canvas', {width:300, height:372}), b = put('button', {type:'button'}, c, sex === 'man' ? 'Man' : 'Woman'); b.onclick = () => { save.become(sex); sfx('dress'); dialog.close(); portrait.cheer(); }; row.append(b); return [c.getContext('2d'), save.look(sex === 'man'), sex]; });
  const step = () => { if (!row.isConnected) return; for (const [q, l, sex] of faces) { q.clearRect(0, 0, 300, 372); A.draw(q, l, 150, 188, 250, {now:now()+(sex === 'man' ? 1700 : 0), calm:calm(), mood:.8, cache:'pick'}); } requestAnimationFrame(step); };
  info('Who is playing?', 'Choose your portrait. You can dress it up, and change your mind at any time.', [], true, {parts:[row], after:() => { document.activeElement?.blur(); step(); }});
}
function status() { return unsaved ? 'Progress cannot be saved in this browser.' : globalThis.workshopOffline?.text ?? workshopFiles.status.text ?? 'Progress is saved on this device.'; }

// ---------- loop ----------
// Sixty pictures a second at most. Where nothing has been touched for a while and nothing is going on, half of that is plenty and spares the battery.
// A day that begins while the map is open is greeted there and then: midnight on New Year's Eve, or a phone that was left on overnight.
setInterval(() => { if (screen === 'map' && begun && !document.hidden && !dialog.open && !F.prize && !map.moving && !party.busy && save.holiday()) openMap(); }, 500);
let touched = 0, painted = 0; let cameAt = 0, cameOn = ''; setInterval(() => { D.trim(); if (screen !== cameOn) { cameOn = screen; cameAt = now(); } else if (cameAt && now()-cameAt > 1800) { cameAt = 0; D.settle(); } }, 900); for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'click']) addEventListener(e, () => { touched = now(); }, {capture:true, passive:true});
const quiet = () => now()-touched > 8000 && !F.prize && !party.busy && (screen === 'game' ? !game.lively : screen === 'map' ? !map.moving && shown === 1 : !['wheel', 'hunt', 'gift', 'shelf'].includes(screen));
function frame(t = now()) {
  requestAnimationFrame(frame); if (t-painted < (quiet() ? 30 : 10)) return; painted = t; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#06262b'; g.fillRect(0, 0, innerWidth, innerHeight); g.setTransform(dpr*scale, 0, 0, dpr*scale, dpr*offX, 0);
  if (screen === 'gift') map.draw(); current().draw(); if (F.prize) F.drawPrize(); if (screen !== 'game') F.dust(); follow();
}
Promise.all([D.load(workshopArt, k => { $('bar').style.width = 4+96*k+'%'; }), document.fonts?.load('800 40px Toy')]).then(() => { applySound(); layout(); openMap(); frame(); keepDraft(); whoPlays(); sound.wake(); opening(); document.body.dataset.ready = 'true'; dispatchEvent(new Event('workshop-ready')); setTimeout(workshopFiles.fill, 1500); })
  .catch(() => { const again = put('button', {type:'button'}, 'Try again'); again.onclick = () => location.reload(); $('loading-words').textContent = 'The workshop could not open.'; $('loading').append(again); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('loading') && (!navigator.webdriver || location.hash === '#start')) setTimeout(checkIn, 400); });
// Read-only hook for automated browser checks.
globalThis.workshopDebug = {get play() { return game.play; }, get screen() { return screen; }, get prize() { return F.prize; }, toClient:(col, row) => { const [x, y] = game.toStage(col, row); return [offX+x*scale, y*scale]; }, at:(x, y) => [offX+x*scale, y*scale], save:() => structuredClone(stock()), rules:() => save, go, map, party, game, arcade, bookcase, love, letters, shop, calendar, portrait, settings, atlas, sound, get shown() { return shown; }};
})();
