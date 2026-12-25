/* The workshop's control board: flip switches for sound, music and vibration, two little railways for loudness, a lever for motion, tear-off
   calendars for her special days, and the way to start over, safely under a cover. The robot has an opinion on everything. */
const workshopSettings = (() => {
  const T = workshopStage, {clamp, soft, spring, TAU} = T, MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'], DAYS = [31,29,31,30,31,30,31,31,30,31,30,31];
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, refresh, F, go, map, info} = env, img = D.images; let back = 'map', flips = {}, drag = null, act = null, word = null, lifted = 0, t0 = 0;
    const set = () => save().peek().settings, e = () => F.extra(), top = () => e()*.2+148, Y = v => top()+v*(H()-top()-26)/1362;
    const SW = [['sound','Sounds',158],['music','Music',388],['haptics','Buzz',618],['symbols','Symbols',848]], RAIL = [['loud','Sounds',420],['tune','Music',548]], X0 = 330, X1 = 880, LEVER = [['reduced','Gentle'],['system','Like my device'],['full','Lively']], LINKS = [['How to play',186,'guide'],['Every world',448,'atlas'],['Back up',710]], backup = workshopBackup.create(env), PAGES = [['birthday','My birthday',188],['anniversary','Our anniversary',468]];
    // What he says and does.
    const react = (name, text, voice) => { act = {name, t0:now()}; word = {text, t0:now()}; if (voice) sfx(voice); };
    function enter(_, from) { if (from) back = from; t0 = now(); flips = {}; act = word = null; lifted = 0; F.clear(); }
    const change = (name, value) => { save().setting(name, value); env.tune(); };
    function flip(name) { const on = !set()[name]; change(name, on); flips[name] = now(); sfx('press'); if (name === 'sound') on ? react('joy', 'Beep boop! I’m back!', 'bot_yay') : react('giggle', 'My lips are sealed.'); else if (name === 'music') on ? react('dance', 'I love this song!', 'bot_dance') : react('giggle', 'I’ll hum to myself then.', 'bot_hum'); else if (name === 'symbols') on ? react('joy', 'A sign for every color!', 'bot_yay') : react('giggle', 'Plain and simple.', 'bot_think'); else { if (on) navigator.vibrate?.(40); on ? react('giggle', 'Bzzz! That tickles!', 'bot_tickle') : react('joy', 'No more buzzing.', 'bot_think'); } refresh(); }
    const LINES = {0:'Shhh… quiet as a sock.', 3:'Nice and gentle.', 6:'Just right.', 9:'Now we’re talking!', 10:'WHAT? I CAN’T HEAR YOU!'};
    function volume(name, v) { v = Math.round(clamp(v, 0, 10)); if (v === set()[name]) return; change(name, v); sfx('tick', {rate:.8+.05*v}); }
    const said = name => { const v = set()[name], line = LINES[v] ?? LINES[v < 3 ? 3 : v < 9 ? 6 : 9]; react(v > 8 ? 'dance' : 'giggle', line, v ? 'bot_hey' : null); if (name === 'loud') sfx('note'); };
    function motion(v) { change('motion', v); flips.motion = now(); sfx('press'); react(v === 'full' ? 'dance' : 'giggle', {reduced:'Easy does it.', system:'Whatever your device likes.', full:'Wheeee!'}[v], 'bot_go'); refresh(); }
    // ----- drawing -----
    function board() {
      const y = top()-10, h = H()-y+40; F.shadowed('console'+Math.round(h), [26,0,972,h], q => { const i = img.ui_board, k = i.width/972; q.drawImage(i, 0, 0, i.width, Math.min(i.height, h*k), 26, 0, 972, Math.min(i.height/k, h)); }, 24, 12, 0, y);
    }
    const well = (key, y, h) => D.baked(g, 'inlay'+key, [76, -8, 872, h+16], q => q.drawImage(img['ui_'+key], 76, -8, 872, h+16), 0, y);
    function switchArt(x, y, on, k) {                            // k: 0 down, 1 up; five pictures of the lever on its way
      const i = img.ui_flip, w = i.width/5, n = Math.round(clamp(k, 0, 1)*4); D.baked(g, 'flip'+n, [-104,-130,208,272], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 22; q.shadowOffsetY = 14; q.drawImage(i, n*w, 0, w, i.height, -86, -112, 172, 224); }, x, y);
    }
    function lamp(x, y, on) { if (on) D.baked(g, 'bulbglow', [-70,-70,140,140], q => { const v = q.createRadialGradient(0, 0, 6, 0, 0, 68); v.addColorStop(0, 'rgba(170,255,140,.6)'); v.addColorStop(1, 'rgba(120,240,90,0)'); q.fillStyle = v; q.fillRect(-70, -70, 140, 140); }, x, y); const i = img.ui_bulb, w = i.width/2; g.drawImage(i, on ? w : 0, 0, w, i.height, x-32, y-32, 64, 64); }
    function railway([name, label, v], i) {
      const y = Y(v), value = set()[name], on = set()[i ? 'music' : 'sound'], x = X0+(X1-X0)*value/10; g.save(); if (!on) g.globalAlpha = .45; well('rail', y-52, 106); F.fitText(label, 204, y+2, 36, 190, '#ffd65c');
      D.baked(g, 'volrail', [X0-60,-30,X1-X0+120,70], q => { for (let k = X0-36; k <= X1+36; k += 29) { q.fillStyle = '#5d3318'; D.round(q, k-8, -20, 16, 44, 3); q.fill(); q.fillStyle = '#a5663a'; D.round(q, k-7, -20, 13, 40, 3); q.fill(); } for (const o of [-10, 12]) { q.fillStyle = '#3b2107'; q.fillRect(X0-52, o-3, X1-X0+104, 8); q.fillStyle = '#d9a441'; q.fillRect(X0-52, o-4, X1-X0+104, 5); q.fillStyle = '#ffeab0'; q.fillRect(X0-52, o-4, X1-X0+104, 1.6); } }, 0, y+16);
      map.cart(x, y+22, x-X0, .62); if (value && !calm() && on) for (let k = 0; k < Math.ceil(value/3); k++) { const u = (now()/900+k*.37)%1; g.globalAlpha = .8*(1-u); D.text(g, k%2 ? '♪' : '♫', x-10+k*16+8*Math.sin(u*7), y-42-u*44, 30, '#fff3c4'); } g.restore(); D.text(g, String(value), x, y+7, 30, '#fff8e6');
    }
    function lever() {
      const y = Y(690), at = LEVER.findIndex(l => l[0] === set().motion), k = calm() ? 1 : spring((now()-(flips.motion ?? -1e9))/460), was = flips.from ?? at, x = 512+((was+(at-was)*k)-1)*292; if (k >= 1) flips.from = at; well('slot', y-74, 148); F.fitText('Motion', 512, y-46, 32, 300, '#ffd65c');
      D.baked(g, 'slotbar', [180,-20,664,40], q => { q.fillStyle = '#150d07'; D.round(q, 196, -11, 632, 22, 11); q.fill(); q.strokeStyle = 'rgba(217,164,65,.8)'; q.lineWidth = 3; q.stroke(); for (const a of [220, 512, 804]) { q.fillStyle = '#d9a441'; q.beginPath(); q.arc(a, 0, 7, 0, 7); q.fill(); } }, 0, y+2); D.baked(g, 'leverknob', [-46,-46,92,100], q => { q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 12; q.shadowOffsetY = 8; q.drawImage(img.ui_knob, -38, -38, 76, 76); }, x, y+2); LEVER.forEach(([, word], i) => F.fitText(word, 220+i*292, y+52, 28, 270, i === at ? '#fff8e6' : '#8fb4ae'));
    }
    function page([key, title, x]) {
      const y = Y(928), date = save().peek().days[key], [m, d] = date ? date.split('-').map(Number) : []; D.baked(g, 'calpage', [-126,-140,252,290], q => { q.save(); q.shadowColor = 'rgba(0,0,0,.55)'; q.shadowBlur = 22; q.shadowOffsetY = 13; q.fillStyle = '#e8d9b8'; D.round(q, -110, -116, 220, 240, 18); q.fill(); q.restore(); q.fillStyle = '#fffaf0'; D.round(q, -110, -120, 220, 238, 18); q.fill(); q.save(); D.round(q, -110, -120, 220, 238, 18); q.clip(); const v = q.createLinearGradient(0, -120, 0, -52); v.addColorStop(0, '#f0584c'); v.addColorStop(1, '#b5201b'); q.fillStyle = v; q.fillRect(-110, -120, 220, 66); q.restore(); for (const a of [-58, 58]) { q.fillStyle = '#5a120d'; q.beginPath(); q.arc(a, -102, 9, 0, 7); q.fill(); q.strokeStyle = '#d9e2e6'; q.lineWidth = 7; q.lineCap = 'round'; q.beginPath(); q.moveTo(a, -102); q.lineTo(a, -132); q.stroke(); } q.strokeStyle = 'rgba(120,80,30,.25)'; q.lineWidth = 2; for (const a of [106, 111]) { q.beginPath(); q.moveTo(-100, a); q.lineTo(100, a); q.stroke(); } }, x, y);
      if (date) { F.fitText(MONTHS[m-1].toUpperCase(), x, y-76, 31, 190, '#fff'); F.ink(String(d), x, y+30, 118, '#4a2208'); } else { F.fitText('TAP TO SET', x, y-76, 29, 190, '#fff'); F.ink('?', x, y+30, 118, '#c9b48c'); } F.fitText(title, x, y+152, 32, 270, '#ffe9bd');
    }
    function draw() {
      F.backdrop('#12667a'); board(); const s = set(), t = now(); SW.forEach(([name, label, x]) => { const y = Y(176), k = clamp(calm() ? 1 : spring((t-(flips[name] ?? -1e9))/420), 0, 1.2), on = s[name]; lamp(x+98, y-74, on); switchArt(x, y, on, on ? k : 1-k); F.fitText(label, x, y+134, 38, 210, on ? '#ffe9bd' : '#b99b74'); }); RAIL.forEach(railway); lever(); PAGES.forEach(page);
      // the robot, with his opinion
      const ry = Y(1062), rx = 806, len = {joy:1350, giggle:1300, dance:2300}[act?.name], u = act ? (t-act.t0)/len : 0; if (act && u >= 1) act = null; const idle = calm() ? 0 : (t/4400)%1; act ? map.bot(act.name, calm() ? .4 : u, rx, ry, true, 1.02) : map.bot('idle', idle, rx, ry, true, 1.02); if (word && t-word.t0 < 2600) F.bubble(word.text, rx, ry-236, calm() ? 1 : t-word.t0 > 2440 ? (2600-t+word.t0)/160 : spring((t-word.t0)/420), {size:31, wide:300, side:-1});
      LINKS.forEach(([label, x]) => F.teal(label, x, Y(1168), 250)); cover(Y(1168));
      F.fitText(env.status(), 512, Y(1326), 27, 860, '#ffe2b0'); F.teal(save().family() ? 'Family ✓' : 'Enter a code', 512, Y(1250), 250); F.header('Settings', false);
    }
    // Start over sits under a striped lid; the first tap only lifts it.
    function cover(y) { const x = 900, k = calm() ? +(lifted > 0) : lifted ? soft((now()-lifted)/260) : 0; D.baked(g, 'redbutton', [-70,-66,140,146], q => { q.shadowColor = 'rgba(0,0,0,.55)'; q.shadowBlur = 16; q.shadowOffsetY = 9; q.drawImage(img.ui_push, -62, -60, 124, 120); }, x, y); if (k < 1) { g.save(); g.translate(x, y-52); g.scale(1, 1-k*.94); g.drawImage(img.ui_lid, -62, -8, 124, 120); g.restore(); } D.text(g, 'Start over', x, y+80, 25, '#ffb7a6'); }
    function startOver() { if (!lifted) { lifted = now(); sfx('swish'); react('giggle', 'Careful! That erases everything!', 'bot_uhoh'); return refresh(); } info('Start all over?', 'Levels, coins, toys, clothes and tools go back to the beginning. This can’t be undone.', [['Keep everything', () => { lifted = 0; }, 'go'], ['Erase and start over', () => { save().reset(); env.anew(); }]]); }
    // ----- the family's word -----
    function code() {
      const input = document.createElement('input'); input.type = 'text'; input.setAttribute('aria-label', 'Code'); input.autocapitalize = 'off'; input.autocomplete = 'off'; input.spellcheck = false; input.style.cssText = 'width:100%;box-sizing:border-box;font:800 20px Toy,sans-serif;text-align:center;padding:10px;border-radius:12px;border:2px solid #c99a48';
      info('Enter a code', 'A family code opens something more.', [['Open', () => { if (save().redeem(input.value)) { sfx('stamp'); react('joy', 'Love notes are open!', 'bot_love'); } else { sfx('bump'); react('giggle', 'That one doesn’t fit.', 'bot_uhoh'); } refresh(); }, 'go'], ['Not now', () => {}]], false, {parts:[input]});
    }
    // ----- choosing a day -----
    function pick([key, title]) {
      const days = save().peek().days, [m, d] = days[key] ? days[key].split('-').map(Number) : [1, 1], done = () => { save().special(key, String(month.value).padStart(2, '0') + '-' + String(Math.min(DAYS[month.value-1], day.value)).padStart(2, '0')); sfx('stamp'); react('joy', key === 'birthday' ? 'Cake! Will there be cake?' : 'Aww. I’ll help you celebrate.', 'bot_love'); refresh(); };
      info(title, 'A celebration with limited edition toys starts around this day every year.', [['Save', done, 'go'], ...days[key] ? [['Clear it', () => { save().special(key, ''); refresh(); }]] : [], ['Not now', () => {}]]); const make = (label, list, value) => { const s = document.createElement('select'); s.setAttribute('aria-label', label); list.forEach(([v, t]) => s.append(new Option(t, v, false, v === value))); return s; }, row = document.createElement('div'); row.className = 'pick';
      const month = make('Month', MONTHS.map((t, i) => [i+1, t]), m), day = make('Day', Array.from({length:31}, (_, i) => [i+1, String(i+1)]), d), trim = () => { [...day.options].forEach((o, i) => { o.disabled = o.hidden = i >= DAYS[month.value-1]; }); if (+day.value > DAYS[month.value-1]) day.value = DAYS[month.value-1]; }; month.onchange = trim; trim(); row.append(month, day); document.getElementById('extras').append(row);
    }
    // ----- fingers and buttons -----
    const leave = () => { sfx('close'); go(back); };
    function place() {
      button('Back', 64, 16+e()*.2, 108, 108, leave); const s = set(); for (const [name, label, x] of SW) { const b = button(label, x-86, Y(176)-110, 172, 270, () => flip(name)); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(s[name])); }
      RAIL.forEach(([name, label, v]) => { const r = env.range(label + ' volume', s[name], 0, 10, X0-40, Y(v)-46, X1-X0+80, 92); r.oninput = () => { volume(name, +r.value); said(name); }; }); LEVER.forEach(([v, word], i) => { const b = button('Motion: ' + word, 220+i*292-146, Y(690)-66, 292, 142, () => motion(v)); b.setAttribute('aria-pressed', String(s.motion === v)); });
      PAGES.forEach(p => button(p[1], p[2]-120, Y(928)-140, 240, 316, () => { sfx('tap'); pick(p); })); if (!save().family()) button('Enter a code', 387, Y(1250)-44, 250, 88, () => { sfx('tap'); code(); }); button('The robot', 716, Y(1062)-240, 180, 250, () => react(...[['joy','You found me!','bot_wow'],['giggle','Hee hee! Not the buttons!','bot_giggle'],['dance','Watch this!','bot_dance']][Math.floor(now()/700)%3])); LINKS.forEach(([label, x, to]) => button(label, x-125, Y(1168)-50, 250, 100, () => { sfx('open'); to ? go(to, 'settings') : backup.show(); })); button(lifted ? 'Start over' : 'Lift the cover', 840, Y(1168)-60, 120, 150, startOver);
    }
    const near = (x, y) => RAIL.find(([, , v]) => Math.abs(y-Y(v)) < 56 && x > X0-50 && x < X1+50);
    function down(x, y) { drag = near(x, y)?.[0] ?? null; if (drag) move(x, y); } function move(x) { if (drag) volume(drag, (x-X0)/(X1-X0)*10); } function up() { if (!drag) return; const name = drag; drag = null; said(name); refresh(); }
    return {enter, draw, place, down, move, up, get state() { return {...set(), back, lifted:Boolean(lifted)}; }};
  }
  return {create};
})();

/* Every world on one long shelf of pictures: how many stars she has there, and a tap to travel straight to it. */
const workshopAtlas = (() => {
  const T = workshopStage, W = workshopWorlds, S = workshopSheets, {spring} = T, CW = 452, CH = 372;
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, F, go, map} = env, scroll = T.scroller(now, calm), Y0 = () => F.extra()*.2+190; let back = 'map', counts = null, placed = -1, bump = null;
    const reached = w => save().peek().completedThrough >= (w-1)*C.WORLD, spot = i => [272+(i%2)*480, 20+Math.floor(i/2)*(CH+26)+CH/2];
    function enter(_, from) { back = from ?? 'map'; const all = save().peek().stars; counts = W.WORLDS.map(() => 0); for (const k in all) counts[C.worldOf(+k.slice(6))-1] += all[k]; F.clear(); placed = -1; scroll.max = 1e9; scroll.pos = Math.max(0, Math.floor((C.worldOf(save().current())-1)/2-.6)*(CH+26)); }
    function draw() {
      F.backdrop('#46359a'); scroll.step(); const y0 = Y0(), view = H()-y0, t = now(); scroll.max = 10*(CH+26)+50-view; g.save(); g.beginPath(); g.rect(-2600, y0-24, 6224, view+30); g.clip(); g.translate(0, y0-scroll.pos);
      W.WORLDS.forEach((w, i) => { const [x, y] = spot(i); if (y-scroll.pos < -CH || y-scroll.pos > view+CH) return; const open = reached(w.n), here = C.worldOf(save().current()) === w.n, im = S.scene(w.n), sx = x-CW/2+24, sy = y-CH/2+22, sw = CW-48, sh = 258, shake = bump?.i === i && t-bump.t0 < 400 ? Math.sin((t-bump.t0)/24)*8*(1-(t-bump.t0)/400) : 0; g.save(); g.translate(shake, 0);
        F.shadowed('atlas'+w.n+here, [-CW/2,-CH/2,CW,CH], q => { q.fillStyle = here ? '#ffd65c' : D.mix(w.wood[0], '#000000', .2); D.round(q, -CW/2, -CH/2, CW, CH, 36); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, -CH/2, 0, CH/2); v.addColorStop(0, w.wood[2]); v.addColorStop(.5, w.wood[1]); v.addColorStop(1, D.mix(w.wood[1], '#000000', .3)); q.fillStyle = v; const b = here ? 8 : 4; D.round(q, -CW/2+b, -CH/2+b, CW-2*b, CH-2*b, 32); q.fill(); q.strokeStyle = w.metal[1]; q.lineWidth = 5; D.round(q, -CW/2+19, -CH/2+17, CW-38, 268, 20); q.stroke(); q.fillStyle = 'rgba(18,10,22,.66)'; D.round(q, -CW/2+19, 101, CW-38, 74, 18); q.fill(); }, 18, 10, x, y);
        g.save(); D.round(g, sx, sy, sw, sh, 16); g.clip(); if (im) { const k = Math.max(sw/im.width, sh/im.height); g.drawImage(im, x-im.width*k/2, sy+sh/2-im.height*k/2, im.width*k, im.height*k); } else { g.fillStyle = w.cloth[0]; g.fillRect(sx, sy, sw, sh); } if (!open) { g.fillStyle = 'rgba(6,10,26,.80)'; g.fillRect(sx, sy, sw, sh); } g.restore();
        if (!open) { const l = D.images.lock, h = 100; g.drawImage(l, x-h*l.width/l.height/2, sy+sh/2-h/2, h*l.width/l.height, h); } g.fillStyle = 'rgba(8,14,34,.62)'; g.beginPath(); g.arc(sx+38, sy+38, 27, 0, 7); g.fill(); D.text(g, String(w.n), sx+38, sy+40, 34, '#fff8e6', 800, 'center'); F.fitText(w.name, x, y+CH/2-64, 34, CW-60, '#fff8e6'); if (open) { workshopStars.star(g, x-62, y+CH/2-29, 14); D.text(g, counts[i] + '/150', x+12, y+CH/2-27, 27, '#ffd65c'); } else F.fitText('After level ' + (w.n-1)*C.WORLD, x, y+CH/2-27, 26, CW-60, '#e8d5b4'); g.restore(); });
      g.restore(); F.header('Every World', false); const row = Math.floor(scroll.pos/(CH+26)); if (scroll.still && row !== placed) { placed = row; env.refresh(); }
    }
    function place() { const strip = env.strip(Y0()-20); placed = Math.floor(scroll.pos/(CH+26)); W.WORLDS.forEach((w, i) => { const [x, y] = spot(i), row = Math.floor(i/2); if (row < placed || row > placed+6) return; strip.append(button((reached(w.n) ? '' : 'Locked: ') + 'World ' + w.n + ', ' + w.name, x-CW/2, Y0()+y-CH/2, CW, CH, () => { if (!reached(w.n)) { bump = {i, t0:now()}; return sfx('bump'); } sfx('whistle'); const n = C.worldOf(save().current()) === w.n ? save().current() : (w.n-1)*C.WORLD+1; env.home(() => map.goTo(n, 900)); })); }); button('Back', 64, 16+F.extra()*.2, 108, 108, () => { sfx('close'); go(back); }); }
    return {enter, draw, place, scroll, down:(x, y) => scroll.down(y), move:(x, y) => scroll.move(y), up:() => scroll.up(), wheel:d => scroll.nudge(d), get state() { return {counts}; }};
  }
  return {create};
})();
