/* The daily gift, the prize wheel and the toy hunt with its treasure chest, and the icons on the map that lead to every screen. */
const workshopArcade = (() => {
  const T = workshopStage, S = workshopSheets, {clamp, out, soft, spring, TAU, card, foil} = T;
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, refresh, go, F} = env, img = D.images, {fit, extra, plate, header, backdrop, sprinkle, dim, rays, shadowed, pulse, fitText} = F;
    let name = null, t0 = 0, spin = null, angle = 0, scratch = null, flying = [], chest = null, covers = new Map(), faces = null, stale = false, popped = -1e9, quarter = null, hold = null, slide = [], lastT = 0, shook = -1e9, lifted = -1e9;
    const age = () => now()-t0;

    // ----- icons on the map -----
    // Left: her portrait (portrait.js), love, a wheel only while she has a spin to use, and the gift until it is opened. Right: what is on, the toy hunt, the bookcase.
    const ICONS = () => {
      const s = save().peek(), y = extra()*.2+(extra() > 200 ? 330 : 300), events = save().running(), event = events[0], toys = save().waiting().toys.length, left = save().family() ? [{id:'love', label:'Love notes: win back hearts', ready:s.hearts < 1}] : [], right = [];
      if (save().spins()) left.push({id:'wheel', label:'Prize wheel', n:save().spins(), hot:true}); const month = save().month(); left.push({id:'gift', label:'Calendar, '+month.visits+' visits this month', hot:month.ready, n:month.ready ? 1 : 0});
      const dare = save().dares(), done = dare.list.map(q => q.done >= q.goal), met = done.filter(Boolean).length; left.push({id:'dare', label:'Daily challenges, '+met+' of 3 done', met, ticks:done, ready:dare.ready}); left.push({id:'store', label:'Workshop store'});
      const train = save().train(); if (train) right.push({id:'train', label:train.name+', '+train.wins+' of '+train.of+' wins', part:train.wins/train.of, ready:train.ready}); if (event || retired) right.push({id:'event', label:events.map(e => e.name).join(' and ') || retired.e.name, events}); right.push({id:'hunt', label:'Toy hunt', n:s.hunt.plays, ready:save().chestReady(), stamps:s.stamps}, {id:'shelf', label:'Bookcase', n:toys, hot:toys > 0}); const day = save().puzzle(); if (day) right.push({id:'daily', label:day.done ? 'Daily puzzle, solved' : 'Daily puzzle', done:day.done, ready:!day.done});
      left.forEach((c, i) => { c.x = 94; c.y = y+(extra() > 200 ? 150 : 110)+i*(left.length > 4 ? 174 : 206); }); right.forEach((c, i) => { c.x = 930; c.y = y+i*(right.length > 4 ? 174 : 206); }); const out = env.apart(), all = [...left, ...right];
      if (out) { left.forEach((c, i) => { c.x = 94-out; c.y = (left.length > 4 ? 330 : 460)+i*(left.length > 4 ? 225 : 270); }); right.forEach((c, i) => { c.x = 930+out; c.y = 300+i*(right.length > 4 ? 225 : 270); }); } for (const c of all) c.k = out ? 1.3 : 1; return all;   // a wide screen: out beside the track, and larger
    };
    // Everything that is on lies fanned out like a hand of cards: what ends first on top, the rest peeking out behind it. `retired` is the card
    // of an event just finished: it is stamped, lifts off and spins away, and what lay behind it moves up.
    let retired = null; const LEAVE = 1700; function retire(e) { if (calm()) return; retired = {e, t0:now()}; sfx('stamp', {wait:.35}); sfx('rush', {wait:.95}); refresh(); }
    let guests = [];                                             // stickers on their way from the winner screen to their icons
    const HOME = {spin:'wheel', scratch:'hunt', toy:'shelf', shelf:'shelf', event:'event', token:'event', coins:'purse', item:'portrait'};
    function fly(list) { if (!calm()) guests = list.filter(p => HOME[p.kind]).slice(0, 7).map((p, i, all) => ({p, t0:now()+260+i*170, from:[512+(i-(all.length-1)/2)*118, H()*.46+(i%2)*40]})); }
    // A little engine with a car behind it, and how far the wins have come.
    function trainIcon(part) {
      const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; D.round(g, x, y, w, h, r); g.fill(); };
      box(-58, 18, 118, 7, 3, '#8a6a3a'); box(-56, -20, 46, 36, 8, '#2f8f8a'); box(-4, -12, 50, 28, 8, '#c8452f'); box(-4, -38, 26, 34, 6, '#e0573c'); box(2, -31, 14, 12, 3, '#ffe9a8'); box(30, -28, 12, 18, 3, '#e8b84a');
      for (const x of [-46, -20, 6, 34]) { g.fillStyle = '#e8b84a'; g.beginPath(); g.arc(x, 17, 9, 0, TAU); g.fill(); g.fillStyle = '#3a240f'; g.beginPath(); g.arc(x, 17, 3.5, 0, TAU); g.fill(); }
      box(-52, 38, 104, 15, 7, '#06282a'); if (part > 0) box(-49, 41, 98*Math.min(1, part), 9, 4, '#ffc93d');
    }
    function drawIcons() {
      const t = now(), list = ICONS(), bump = {}; for (const q of guests) if (t > q.t0+820 && t < q.t0+1150) bump[HOME[q.p.kind]] = Math.sin((t-q.t0-820)/330*Math.PI);
      for (const [i, c] of list.entries()) {
        const live = c.hot || c.ready || c.n > 0, beat = calm() || !live ? 0 : Math.max(0, Math.sin(((t+i*900)%3600)/3600*TAU*3))*((t+i*900)%3600 < 1200 ? 1 : 0); g.save(); g.translate(c.x, c.y); const up = c.k*(1+.22*(bump[c.id] ?? 0)); g.scale(up, up);
        if (c.hot && !calm()) rays(0, 0, 150, .5); shadowed('tray', [-82,-82,164,164], q => q.drawImage(img.tile, -82, -82, 164, 164), 12, 7);
        if (c.id === 'event') groove(c.events);
        g.save(); g.translate(0, -4-beat*7); g.rotate(beat*.07*Math.sin(t/45));
        if (c.id === 'gift') { fit('gift', 0, -6, 112); } else if (c.id === 'store') stall(); else if (c.id === 'train') trainIcon(c.part); else if (c.id === 'wheel') { g.save(); g.rotate(calm() ? 0 : t/2600); fit('wheel', 0, 0, 122); g.restore(); fit('pointer', 0, -58, 40); } else if (c.id === 'shelf') shelfIcon(); else if (c.id === 'love') { fit('heart', -16, 8, 88); g.save(); g.rotate(.2); fit('heart', 24, -22, 58); g.restore(); } else if (c.id === 'event') { g.scale(.84, .84); eventIcon(c.events); } else if (c.id === 'daily') dailyIcon(c.done); else if (c.id === 'dare') dareIcon(c.met, c.ticks); else card(g, img, 118);
        g.restore(); if (c.id === 'hunt') for (let k = 0; k < C.STAMPS; k++) stamp((k-1)*34, 52, 13, k < c.stamps);
        if (c.id === 'event') countdown(c.events);
        const bx = c.x < 512 ? 68 : -68; if (c.ready) D.badge(g, bx, -66, '!'); else if (c.n) D.badge(g, bx, -66, Math.min(99, c.n)); g.restore();
      }
      guests = guests.filter(q => { const k = (t-q.t0)/820; if (k < 0) return true; if (k >= 1) { if (!q.home) { q.home = true; sfx('sticker'); } return k < 1.5; } const to = HOME[q.p.kind], icon = list.find(c => c.id === to), [x1, y1] = icon ? [icon.x, icon.y] : to === 'purse' ? [820, 64+extra()*.2] : env.portrait.spot(), e = soft(k), x = q.from[0]+(x1-q.from[0])*e, y = q.from[1]+(y1-q.from[1])*e-190*Math.sin(Math.PI*k); g.save(); g.translate(x, y); g.rotate(Math.sin(k*Math.PI)*.4); g.scale(1-.45*e, 1-.45*e); g.drawImage(workshopStickers.make(q.p, save()), -85, -85, 170, 170); g.restore(); return true; });
    }
    // The time an event has left, pressed into its square: a groove cut in the leather, with a bright bar lying in it that runs down.
    // The empty part of the groove is the same leather, only deeper. The groove goes under the cards, the figure over them.
    const RIM = 65, TURN = 28, ROUND = 8*(RIM-TURN)+TAU*TURN;   // the groove starts at the bottom, under the oval with the time left
    const timeOf = e => { const left = Math.max(0, e.end-Date.now()); return {word:workshopEvents.short(left), soon:left < 864e5}; };
    // The one that ends soonest: its time is what the oval says.
    const soonest = events => events.reduce((a, b) => b.end < a.end ? b : a);
    // One line for each event that is on, all measured by the same length, so more time left is always a longer line. The longest lies
    // underneath and the shorter ones over it. With two or more they start beside the oval, where even a short one shows: gold for the month, pink for a big day.
    function groove(events) {
      if (retired || !events[0]) return; const now = Date.now(), list = [...events].sort((a, b) => b.end-a.end), most = list[0].end-list[0].start, inset = list.length > 1 ? 42 : 0;
      const lines = list.map(e => { const left = Math.max(0, e.end-now); return {step:Math.round(clamp(left/most)*200)/200, glow:left < 864e5 ? '#f03a30' : list.length > 1 && e.kind !== 'month' ? '#ff4fa3' : '#ffbc2b'}; });
      // drawn once for each step they run down, not on every frame
      D.baked(g, ['rim', inset, ...lines.flatMap(l => [l.step, l.glow])].join(), [-82, -82, 164, 164], q => {
        const lay = (from, long, w, c, dy=0) => { q.beginPath(); for (let d = 0; d < long; d += 2) q.lineTo(...onRim(from+d)); q.lineTo(...onRim(from+long)); q.save(); q.translate(0, dy); q.lineWidth = w; q.strokeStyle = c; q.stroke(); q.restore(); };
        q.save(); q.lineCap = 'round'; q.lineJoin = 'round';
        for (const [w, c, dy] of [[14, 'rgba(120,205,205,.3)', 1.8], [14, 'rgba(0,0,0,.55)', -1.4], [12, '#062428', 0], [8, 'rgba(40,110,112,.35)', 1.4]]) lay(0, ROUND, w, c, dy);
        // solid strokes only: dashes and blurred shadows come out broken and soft on an iPhone
        for (const {step, glow} of lines) { const long = Math.max(1, step*(ROUND-2*inset)); q.globalAlpha = .22; lay(inset, long, 12, glow); q.globalAlpha = 1; lay(inset, long, 9, glow); lay(inset, long, 2.5, 'rgba(255,255,255,.5)'); }
        q.restore();
      });
    }
    // The point a given way along the groove, from the bottom middle round by the left.
    function onRim(d) {
      const side = RIM-TURN, arc = TAU*TURN/4, parts = [[side, t => [-t, RIM]], ...[[-1, 1, .25], [-1, -1, .5], [1, -1, .75], [1, 1, 0]].flatMap(([x, y, a], k) => [[arc, t => { const r = TAU*a+t/TURN; return [x*side+TURN*Math.cos(r), y*side+TURN*Math.sin(r)]; }],
        k < 3 ? [2*side, t => [[-RIM, side-t], [t-side, -RIM], [RIM, t-side]][k]] : [side, t => [side-t, RIM]]])];
      for (const [long, at] of parts) { if (d <= long) return at(d); d -= long; }
      return [0, RIM];
    }
    function countdown(events) {
      if (retired || !events[0]) { if (!events[0]) F.tick(0, 80, 26); return; }
      const {word, soon} = timeOf(soonest(events));
      D.baked(g, ['timeleft', word, soon].join(), [-70, 50, 140, 52], q => {
        q.font = `800 29px ${D.FONT}`; const w = Math.max(82, q.measureText(word).width+34);
        q.fillStyle = '#8a4f1d'; D.round(q, -w/2, 54, w, 40, 20); q.fill(); q.lineWidth = 3; q.strokeStyle = soon ? '#ff8a70' : '#ffd88a'; q.stroke(); D.text(q, word, 0, 75, 29);
      });
    }
    // A page of the calendar with a block on it.
    function dailyIcon(done) { D.baked(g, 'dailyicon', [-62,-64,124,130], q => { q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 10; q.shadowOffsetY = 5; q.fillStyle = '#fffaf0'; D.round(q, -50, -52, 100, 104, 14); q.fill(); q.shadowColor = 'transparent'; q.save(); D.round(q, -50, -52, 100, 104, 14); q.clip(); q.fillStyle = '#d8342b'; q.fillRect(-50, -52, 100, 26); q.restore(); q.strokeStyle = '#d9e2e6'; q.lineWidth = 6; q.lineCap = 'round'; for (const x of [-26, 26]) { q.beginPath(); q.moveTo(x, -60); q.lineTo(x, -44); q.stroke(); } const b = D.block([[0,0],[0,1],[1,1]], 'purple', 34); q.drawImage(b.c, -34-b.M, -20-b.M); }); if (done) F.tick(34, 36, 20); }
    const pill = (q, word) => { q.fillStyle = '#8a4f1d'; D.round(q, -41, 54, 82, 40, 20); q.fill(); q.lineWidth = 3; q.strokeStyle = '#ffd88a'; q.stroke(); D.text(q, word, 0, 75, 29); };
    // A market stall under a striped awning, with coins on the counter.
    function stall() { D.baked(g, 'stallicon', [-66,-66,132,132], q => { q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 10; q.shadowOffsetY = 5; q.fillStyle = '#8a5a24'; D.round(q, -44, -16, 88, 66, 8); q.fill(); q.shadowColor = 'transparent'; q.fillStyle = '#3a2410'; D.round(q, -36, -16, 72, 34, 4); q.fill(); q.fillStyle = '#c99a48'; D.round(q, -50, 16, 100, 14, 5); q.fill();
      for (let i = 0; i < 5; i++) { q.fillStyle = i%2 ? '#fff3dc' : '#d8342b'; q.beginPath(); q.moveTo(-40+i*16, -50); q.lineTo(-24+i*16, -50); q.lineTo(-30+(i+1)*20-10, -18); q.arc(-40+i*20+0, -18, 10, 0, Math.PI); q.closePath(); q.fill(); }
      const c = img.coins, k = 46/c.width; q.drawImage(c, -23, -12, 46, c.height*k); }); }
    // A list on a clipboard, ticked off as they are met, with how many are done under it.
    // `seen` is what she has been shown today; anything met since then waits a moment on the map and then ticks itself.
    let seen = null, drawn = 0; const TICK = 1500;
    function dareIcon(met, done) {
      const t = now(), day = new Date().toDateString(); if (!seen || seen.day !== day) seen = {day, at:done.map(d => d ? -Infinity : null)};
      // the squares are away while the robot travels, and a pop-up covers them: a tick that has not finished waits and starts over
      const hidden = t-drawn > 200 || env.map.booked || document.getElementById('dialog').open, last = drawn; drawn = t; if (hidden) seen.at = seen.at.map(a => a !== null && last-a < TICK ? t+700 : a);
      done.forEach((d, i) => { if (!d) seen.at[i] = null; else if (seen.at[i] === null) { seen.at[i] = calm() ? -Infinity : t+700; } });
      done.forEach((d, i) => { if (d && seen.at[i] > t && seen.at[i]-t <= 50 && !hidden) sfx('stamp', {wait:.05}); });
      const shown = done.map((d, i) => d && t-seen.at[i] >= TICK), y = i => -27+i*26;
      D.baked(g, 'dareicon'+met+shown.map(Number).join(''), [-70,-66,140,166], q => {
        q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 10; q.shadowOffsetY = 5; q.fillStyle = '#8a5a24'; D.round(q, -44, -50, 88, 106, 13); q.fill(); q.shadowColor = 'transparent'; q.fillStyle = '#f6e6c2'; D.round(q, -37, -42, 74, 91, 8); q.fill();
        q.fillStyle = '#c99a48'; D.round(q, -22, -60, 44, 22, 8); q.fill(); q.strokeStyle = '#6b4a20'; q.lineWidth = 3; q.stroke();
        for (let i = 0; i < 3; i++) { q.fillStyle = '#fffaf0'; D.round(q, -28, y(i), 19, 19, 5); q.fill(); q.strokeStyle = '#6b4a20'; q.lineWidth = 2.5; q.stroke(); if (shown[i]) tick(q, y(i), 1, 1);
          q.fillStyle = '#8a6a3a'; D.round(q, -1, y(i)+7, 28, 6, 3); q.fill(); }
        q.fillStyle = '#8a4f1d'; D.round(q, -41, 54, 82, 40, 20); q.fill(); q.lineWidth = 3; q.strokeStyle = '#ffd88a'; q.stroke(); D.text(q, met+'/3', 0, 75, 29);
      });
      done.forEach((d, i) => { const ms = t-seen.at[i]; if (!d || ms < 0 || ms >= TICK) return;
        const pop = clamp(ms/300), ring = clamp((ms-450)/700), k = pop+.9*Math.sin(Math.PI*clamp(ms/650)); g.save(); g.translate(-18.5, y(i)+9.5); g.scale(k, k); g.translate(18.5, -y(i)-9.5); tick(g, y(i), 1, clamp((ms-280)/300)); g.restore();
        if (ring > 0 && ring < 1) { g.save(); g.translate(-18.5, y(i)+9.5); g.globalAlpha = 1-ring; g.strokeStyle = '#ffe27a'; g.lineWidth = 5*(1-ring)+1; g.beginPath(); g.arc(0, 0, 12+34*ring, 0, TAU); g.stroke(); g.fillStyle = '#fff3c0';
          for (let n = 0; n < 6; n++) { const r = n*TAU/6+.3, far = 16+40*ring; g.beginPath(); g.arc(far*Math.cos(r), far*Math.sin(r), 4*(1-ring)+1, 0, TAU); g.fill(); } g.restore(); }
      });
    }
    // The green box and as much of its check mark as has been drawn.
    function tick(q, y, fill, drawn) { q.save(); q.globalAlpha = fill; q.fillStyle = '#2f9e4f'; D.round(q, -28, y, 19, 19, 5); q.fill(); q.strokeStyle = '#6b4a20'; q.lineWidth = 2.5; q.stroke();
      if (drawn > 0) { q.strokeStyle = '#fff'; q.lineWidth = 3.5; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); q.moveTo(-24, y+10); const a = clamp(drawn/.4), b = clamp((drawn-.4)/.6); q.lineTo(-24+4*a, y+10+4*a); if (b > 0) q.lineTo(-20+7*b, y+14-9*b); q.stroke(); } q.restore(); }
    // What opens when it is tapped: each with a bar if it takes more than one, and the prizes. With all three done, the prize is played for.
    const PICS = ['coins', 'freezeIcon', 'hammer', 'sand', 'coins'], SAY = ['150 coins', 'a freeze', 'a hammer', 'an hourglass', '150 coins'];
    const make = (tag, cls, ...kids) => { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e; };
    // The five prizes on their track with the arrow over them: at `at` (0 to 1), or wherever `at()` says while it runs.
    function track(at, chosen = -1) {
      const c = make('canvas', 'windfall'); c.width = 900; c.height = 300; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Prizes: 150 coins, freeze, hammer, hourglass, 150 coins'); const q = c.getContext('2d');
      const paint = () => { const x = 30+(typeof at === 'function' ? at() : at)*840; q.clearRect(0, 0, 900, 300);
        q.fillStyle = '#3a240f'; D.round(q, 24, 100, 852, 22, 11); q.fill(); q.strokeStyle = '#c99a48'; q.lineWidth = 5; q.stroke();
        PICS.forEach((n, i) => { const L = 30+i*168; q.fillStyle = i === chosen ? '#ffd65c' : '#fbefd2'; D.round(q, L+6, 140, 156, 150, 24); q.fill(); const im = D.images[n], k = 118/Math.max(im.width, im.height); q.drawImage(im, L+84-im.width*k/2, 215-im.height*k/2, im.width*k, im.height*k); });
        q.fillStyle = '#ff9a1f'; q.strokeStyle = '#fff2c4'; q.lineWidth = 6; q.lineJoin = 'round'; q.beginPath(); [[-16, 14], [16, 14], [16, 74], [38, 74], [0, 132], [-38, 74], [-16, 74]].forEach(([a, b], i) => q[i ? 'lineTo' : 'moveTo'](x+a, b)); q.closePath(); q.fill(); q.stroke(); };
      paint(); c.paint = paint; return c;
    }
    function showDares() {
      const {list, paid, ready} = save().dares(), at = new Date(), rest = new Date(at.getFullYear(), at.getMonth(), at.getDate()+1)-at, el = make;
      const rows = list.map(q => { const full = q.done >= q.goal, what = el('div', 'what', el('b', '', q.text));
        if (q.goal > 1) { const fill = el('i', ''); fill.style.width = q.done/q.goal*100+'%'; const bar = el('div', 'track', fill); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuenow', q.done); bar.setAttribute('aria-valuemax', q.goal); bar.setAttribute('aria-label', q.text); what.append(el('div', 'meter', bar, el('span', '', q.done+'/'+q.goal))); }
        const mark = el('span', full ? 'mark done' : 'mark', full ? '✓' : ''); if (full) mark.setAttribute('aria-label', 'Done'); return el('div', 'dare', what, mark); });
      // Back and forth, easing in and out at both ends, so it is quickest over the middle.
      const t0 = performance.now(), sweep = calm() ? 1600 : 900; let spot = 0; const run = ready ? () => spot = (1-Math.cos(Math.PI*(performance.now()-t0)/sweep))/2 : 0;
      const slots = track(ready ? () => spot : .5, -1); if (!ready) slots.classList.add('idle');
      env.info('Daily Challenges', 'New ones in ' + workshopEvents.left(rest), ready ? [['Stop', () => stop(spot), 'go']] : [[paid ? 'Close' : 'Keep playing', () => {}, 'go']], false, {parts:[...rows, el('div', 'dare-prize', el('b', '', ready ? 'All three done. Stop the arrow on your prize!' : paid ? 'Today’s prize is claimed.' : 'Finish all three to play for a prize'), slots)]});
      if (run) { let shown = false; const step = () => { if (slots.isConnected) { shown = true; run(); slots.paint(); } else if (shown) return; requestAnimationFrame(step); }; requestAnimationFrame(step); }
    }
    function stop(spot) {
      const i = Math.min(4, Math.floor(spot*5)); if (!save().claimDare(i)) return; sfx('coin'); refresh();
      const result = (title, line, actions) => env.info(title, line, actions, false, {parts:[make('div', 'dare-prize', track(spot, i))]});
      const offer = () => result('You won ' + SAY[i] + '!', 'Watch a short ad to double it.', [['Watch an ad to double it', ad, 'go'], ['Keep it', () => {}]]);
      // Leaving the ad early keeps the single prize.
      const ad = () => env.ad(() => { if (save().doubleDare()) { sfx('coin'); refresh(); result('Doubled!', 'You got ' + SAY[i] + ', twice over.', [['Done', () => {}, 'go']]); } }, offer);
      offer();
    }
    function shelfIcon() { D.baked(g, 'caseicon', [-64,-62,128,124], q => { q.drawImage(img.case_top, 0, 0, img.case_top.width, img.case_top.height, -58, -60, 116, 21); q.drawImage(img.case_unit, 0, 0, img.case_unit.width, img.case_unit.height*.86, -58, -40, 116, 92); q.fillStyle = '#4c2a17'; q.fillRect(-58, 50, 116, 8); }); for (const [id, x, y, s] of [['duck',-28,-19,40],['rocket',8,-21,44],['cupcake',36,-18,36],['teddybrown',-20,25,44],['redracer',24,29,46]]) S.toy(g, id, x, y, s); }
    function eventCard(e) { const t = e.prizes.find(p => p[1] === 'toy')?.[2], [dark, light] = e.colors; shadowed('eventcard'+e.key, [-52,-60,104,118], q => { q.fillStyle = light; D.round(q, -52, -60, 104, 118, 18); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, -56, 0, 54); v.addColorStop(0, D.mix(dark, '#ffffff', .22)); v.addColorStop(1, D.mix(dark, '#000000', .15)); q.fillStyle = v; D.round(q, -46, -54, 92, 106, 13); q.fill(); }, 8, 4); if (t) S.toy(g, t, 0, -2, 94); }
    function eventIcon(events) {
      const u = retired ? (now()-retired.t0)/LEAVE : 1; if (u >= 1 && retired) { retired = null; refresh(); } const list = retired ? [retired.e, ...events] : events, up = retired ? soft(clamp((u-.55)/.4)) : 1, n = list.length;
      // where card i of a fan lies: [x, y, turn, size]. While the top card leaves, the others slide from place i to place i-1.
      const spot = (i, n) => n < 2 ? [0, -2, 0, 1.06] : [-15+i*(44/(n-1)), 5-i*(12/(n-1)), -.14+i*(.44/(n-1)), .9];
      for (let i = n-1; i >= 0; i--) { const e = list[i]; g.save(); if (retired && !i) { const k = clamp((u-.55)/.45), [x, y, turn, z] = spot(0, n); g.translate(x-300*k, y-420*k*k-60*Math.sin(Math.PI*k)); g.rotate(turn-3.2*k); g.scale(z*(1+.35*k), z*(1+.35*k)); g.globalAlpha *= 1-clamp((k-.6)/.4); eventCard(e); if (u > .2) { const s = 1+1.2*(1-clamp((u-.2)/.12)); g.scale(s, s); F.tick(0, 6, 34); } }
        else { const a = spot(i, n), b = retired ? spot(i-1, n-1) : a, [x, y, turn, z] = a.map((v, k) => v+(b[k]-v)*up); g.translate(x, y); g.rotate(turn); g.scale(z, z); eventCard(e); } g.restore(); }
    }
    function stamp(x, y, r, on) { if (on) workshopStars.star(g, x, y, r*1.05); else { g.save(); g.fillStyle = 'rgba(3,24,28,.85)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,214,130,.65)'; g.setLineDash([5, 4]); g.stroke(); g.restore(); } }
    const placeIcons = () => { for (const c of ICONS()) button(c.label + (c.n ? ', ' + c.n : '') + (c.events?.[0] && !retired ? ', ' + workshopEvents.short(Math.min(...c.events.map(e => e.end))-Date.now()) + ' left' : ''), c.x-90*c.k, c.y-90*c.k, 180*c.k, 196*c.k, () => { sfx('open'); c.id === 'daily' ? env.daily() : c.id === 'train' ? env.store.train() : c.id === 'dare' ? showDares() : c.id === 'gift' ? env.store.calendar() : c.id === 'store' ? env.store.store() : go(c.id); }); };

    // ----- daily gift: the map stays behind it -----
    let gift = {};
    function drawGift() {
      const t = age(), cy = H()*.47, land = spring(t/520), wait = clamp((t-560)/640), shake = wait < 1 ? Math.sin(t/28)*.05*wait : 0, open = clamp((t-1200)/520); if (F.prize) return; dim(.72*soft(t/240)); if (t > 1240 && gift.got) { const got = gift.got; gift.got = null; sprinkle(512, cy-90, 46, 900, ['#ffa13d','#27a5a0','#fbefd2','#ffd65c']); const day = (save().peek().daily.count-1)%7+1; F.award(got, 'Today’s gift', () => { go('map'); fly(got); }, {note:day < 7 ? 'Day ' + day + ' of 7. Two scratches wait on day 7.' : 'Day 7 of 7. See you tomorrow!'}); return; }
      if (!gift.popped && t > 1200) { gift.popped = true; sfx('gift'); } g.save(); g.translate(512, cy-(1-land)*560); g.rotate(shake); g.scale(1.25, 1.25);
      if (open <= 0) fit('gift', 0, 0, 380); else { g.globalAlpha = 1-soft((t-1500)/300); g.drawImage(img.gift_box, -146, -46, 292, 292*img.gift_box.height/img.gift_box.width); g.save(); g.translate(open*190, -90-420*open+260*open*open); g.rotate(open*1.5); fit('gift_lid', 0, 0, 340); g.restore(); } g.restore();
    }

    // ----- prize wheel: a spin is won by finishing a section of ten levels -----
    const WY = () => extra()*.5+590, SLICE = TAU/8;
    function startSpin() { if (spin || F.prize) return; const r = save().spin(); if (!r) { sfx('bump'); return; } faces = r.faces; stale = true; const from = angle, aim = r.slice*SLICE+(Math.random()-.5)*SLICE*.62, turns = 5+Math.floor(Math.random()*2); let to = aim; while (to < from+turns*TAU) to += TAU;
      spin = {got:r.got, from, to, t0:now(), dur:calm() ? 1 : 5200, peg:Math.floor(from/SLICE+.5)}; sfx('whirl'); sfx('drumroll', {gain:.5, wait:2.4}); refresh(); }
    // A slice shows exactly what it pays. The pictures change only once a prize has been collected, with a little pop.
    function slice(list) { const n = list.length, at = n === 1 ? [[0,0,1]] : [[-52,-42,.64],[52,-42,.64],[0,44,.64]]; list.forEach((p, i) => { const [x, y, k] = at[i]; if (p.kind === 'toy') S.toy(g, p.id, x, y, 146*k); else F.picture(p, x, y, (p.kind === 'coins' ? 124 : p.kind === 'item' ? 140 : 136)*k); if (p.amount > 1) D.text(g, p.kind === 'coins' ? String(p.amount) : '×'+p.amount, x+(p.kind === 'coins' ? 0 : 44), y+(p.kind === 'coins' ? 78 : 56), p.kind === 'coins' ? 48*k : 42); }); }
    function wheelFaces() { if (!faces || stale && !spin && !F.prize) { if (faces) popped = now(); faces = save().slices(); stale = false; } return faces; }
    function drawWheel() {
      backdrop('#5d2a86'); header('Prize Wheel'); const cy = WY(), spins = save().spins(); let kick = 0;
      if (spin) { const k = clamp((now()-spin.t0)/spin.dur), e = 1-(1-k)**3.4; angle = spin.from+(spin.to-spin.from)*e; const peg = Math.floor(angle/SLICE+.5), phase = (angle/SLICE+.5)%1, speed = (1-k)**2.4; if (peg !== spin.peg) { spin.peg = peg; sfx('peg', {rate:.94+.12*speed}); } kick = -.5*Math.max(0, 1-phase*3.2)*Math.min(1, speed*4+.25); if (k >= 1) { const got = spin.got; spin = null; angle %= TAU; sprinkle(512, cy-330, 60, 1000, T.PARTY); F.award(got, 'You won!'); } }
      D.baked1(g, 'wheelshade'+Math.round(cy), [0,cy-512,1024,1024], q => { const v = q.createRadialGradient(512, cy+26, 330, 512, cy+26, 470); v.addColorStop(0, 'rgba(0,0,0,.75)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(0, cy-512, 1024, 1024); });
      g.save(); g.translate(512, cy); g.rotate(angle); fit('wheel', 0, 0, 824); const pop = calm() ? 1 : T.spring(Math.min(1, (now()-popped)/420)); wheelFaces().forEach((list, i) => { g.save(); g.rotate(-i*SLICE); g.translate(0, -236); g.scale(pop, pop); slice(list); g.restore(); }); g.restore();
      // gloss that stays put while the wheel turns, and lamps that chase
      D.baked(g, 'gloss', [-360,-360,720,720], q => { q.beginPath(); q.arc(0, 0, 350, 0, 7); q.clip(); const v = q.createLinearGradient(-200, -350, 120, 200); v.addColorStop(0, 'rgba(255,255,255,.22)'); v.addColorStop(.42, 'rgba(255,255,255,.05)'); v.addColorStop(.5, 'rgba(255,255,255,0)'); q.fillStyle = v; q.fillRect(-360, -360, 720, 720); }, 512, cy);
      g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const on = calm() ? .5 : spin ? (Math.floor(now()/90)+i)%4 === 0 ? 1 : .15 : .35+.35*Math.sin(now()/500+i*Math.PI); const a = (i+.5)*TAU/16+angle, x = 512+Math.cos(a)*379, y = cy+Math.sin(a)*379; g.globalAlpha = on; D.baked(g, 'lampglow', [-34,-34,68,68], q => { const v = q.createRadialGradient(0, 0, 3, 0, 0, 33); v.addColorStop(0, 'rgba(255,232,160,.95)'); v.addColorStop(1, 'rgba(255,190,90,0)'); q.fillStyle = v; q.fillRect(-34, -34, 68, 68); }, x, y); } g.restore();
      g.save(); g.translate(512, cy-424); g.rotate(kick); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 9; fit('pointer', 0, 46, 150); g.restore();
      const by = cy+526; plate(spin ? 'Good luck!' : spins ? 'Spin' : 'No spins left', 512, by, 500, Boolean(spins || spin), spins && !spin ? pulse() : 0); if (spins && !spin) D.badge(g, 738, by-58, spins);
      // how far it is to the next spin: the ten levels of this section
      const done = save().peek().completedThrough, step = done%C.SECTION, end = (Math.floor(done/C.SECTION)+1)*C.SECTION, y = by+152; if (done < C.LAST) { F.fitText('Finish level ' + end + ' to win a spin', 512, y-14, 40, 900, '#ffd65c'); for (let i = 0; i < C.SECTION; i++) { const x = 512+(i-4.5)*82; g.fillStyle = 'rgba(2,20,24,.8)'; g.beginPath(); g.arc(x, y+58, 30, 0, 7); g.fill(); if (i < step) F.tick(x, y+58, 26); else if (i === 9) fit('wheel', x, y+58, 62); else D.text(g, String(end-9+i), x, y+59, 25, '#8fb4ae'); } }
    }

    // ----- toy hunt: a quarter for every square -----
    // The quarters lie below the board as one smeared stack, the top one leftmost. She drags the top one to a square, or starts right on the square and
    // the quarter comes to her finger. A square is hers, and the quarter spent, once she scratches there; carrying a quarter across the board opens nothing.
    const Z = 172, BY = () => extra()*.5+868-78*Math.max(0, 1-extra()/300), cellXY = i => [512-2*Z+(i%4)*Z, BY()-2*Z+(i>>2)*Z], cellAt = (x, y) => { const [x0, y0] = cellXY(0), a = Math.floor((x-x0)/Z), b = Math.floor((y-y0)/Z); return a < 0 || b < 0 || a > 3 || b > 3 ? -1 : b*4+a; };
    const cover = i => { let c = covers.get(i); if (!c) { c = D.canvas(Z*2, Z*2); const q = c.getContext('2d'); q.scale(2, 2); foil(q, 7, 7, Z-14, 18, i+1); covers.set(i, c); } return c; };
    const QUARTER = 152, AIR = () => Math.min(40, extra()*.08), FACES = 12, EDGE = 29, GRID = 16, ENOUGH = .8, PY = () => BY()+2*Z+126+AIR(), HAND = [30, -44];   // HAND: where the quarter's middle is, seen from the fingertip that scratches with its edge
    const shut = i => i >= 0 && !(save().hunt().open >> i & 1);
    // How many lie in the stack: the one in her hand is out of it, also before it is spent.
    const pile = () => Math.max(0, save().hunt().plays-(quarter && !quarter.spent ? 1 : 0)), room = n => n > 1 ? Math.min(74, 620/(n-1)) : 0, spot = (k, n) => 467+(n-1)*room(n)/2-k*room(n);
    function face(q, f, x, y, size, turn = 0, lift = 0) { q.save(); q.translate(x, y); q.rotate(turn); const k = size/QUARTER; q.scale(k, k); F.shadowed('quarter'+f+(lift ? 'up' : ''), [-QUARTER/2,-QUARTER/2,QUARTER,QUARTER], p => p.drawImage(img.quarters, f%4*256, Math.floor(f/4)*256, 256, 256, -QUARTER/2, -QUARTER/2, QUARTER, QUARTER), lift ? 26 : 9, lift ? 20 : 4); q.restore(); }
    function take(x, y) { const k = save().hunt().plays-1; quarter = {k, x:slide[k] ?? spot(k, k+1), y:PY(), size:QUARTER, turn:0, spent:false, to:[x, y]}; sfx('coin', {rate:.94+Math.random()*.12}); }
    // The square is committed with the first scratch, so nothing is lost if she leaves halfway.
    function begin(i, x, y) { if (!quarter) { if (!save().hunt().plays) return false; take(x, y); } const r = save().scratch(i); if (!r) { quarter = null; return false; } quarter.spent = true; scratch = {i, toy:r.toy, ready:r.ready, done:new Set(), at:[x, y], moved:0, auto:null, end:null, noise:0}; cover(i); refresh(); return true; }
    function rub(x, y) { const s = scratch, [cx, cy] = cellXY(s.i), q = cover(s.i).getContext('2d'); q.save(); q.globalCompositeOperation = 'destination-out'; q.lineCap = 'round'; q.lineWidth = EDGE*2; q.beginPath(); q.moveTo(s.at[0]-cx, s.at[1]-cy); q.lineTo(x-cx, y-cy); q.stroke(); q.restore();
      const d = Math.hypot(x-s.at[0], y-s.at[1]), cell = (Z-14)/GRID; s.moved += d; const n = Math.max(1, Math.ceil(d/12)); for (let k = 1; k <= n; k++) { const X = s.at[0]+(x-s.at[0])*k/n-cx, Y = s.at[1]+(y-s.at[1])*k/n-cy; for (let a = 0; a < GRID; a++) for (let b = 0; b < GRID; b++) if (Math.hypot(7+(a+.5)*cell-X, 7+(b+.5)*cell-Y) < EDGE) s.done.add(a*GRID+b); }
      if (d > 3 && cellAt(x, y) === s.i) sprinkle(x, y, 2, 190, ['#f6d083','#b87a28']);
      if (d > 2 && now()-s.noise > 330) { s.noise = now(); sfx('scrape', {rate:.92+Math.random()*.16}); } s.at = [x, y]; if (s.done.size >= ENOUGH*GRID*GRID && !s.end) uncover(); }
    // Enough of it is off: the rest fades by itself.
    function uncover() { const s = scratch; if (s.end) return; s.end = now(); s.auto = null; const [x, y] = cellXY(s.i); sfx(s.toy ? 'found' : 'nothing'); if (s.toy) sprinkle(x+Z/2, y+Z/2, 22, 620); quarter.gone = now(); }
    function drawQuarters(h, t) {
      const n = pile(), dt = Math.min(60, t-lastT), ease = calm() ? 1 : 1-Math.exp(-dt/95); lastT = t; slide.length = Math.min(slide.length, n); const y = PY();
      if (!n) D.baked(g, 'noquarter', [-76,-76,152,152], q => { q.strokeStyle = 'rgba(214,226,224,.4)'; q.lineWidth = 5; q.setLineDash([13, 11]); q.beginPath(); q.arc(0, 0, 66, 0, 7); q.stroke(); }, 467, y);
      const lift = calm() || !n || quarter || h.ready ? 0 : Math.max(0, Math.sin((t%3400)/3400*TAU*2.5))*((t%3400) < 680 ? 9 : 0);
      for (let k = 0; k < n; k++) { slide[k] = slide[k] === undefined ? spot(k ? k-1 : 0, n) : slide[k]+(spot(k, n)-slide[k])*ease; face(g, k%FACES, slide[k], y+Math.sin(k*2.4)*3-(k === n-1 ? lift : 0), QUARTER); }
      D.text(g, String(n), (n ? slide[0] : 467)+130, y+4, 92, n ? '#fbefd2' : '#ffb25c');
    }
    // The quarter out of the stack: in her hand, resting on a square that is half done, on its way back, or used up.
    function drawQuarter(t, dt) {
      const q = quarter; if (!q) return; const ease = k => calm() ? 1 : 1-Math.exp(-dt/k);
      if (q.gone) { const u = (t-q.gone)/340; if (u >= 1) { quarter = null; return; } g.save(); g.globalAlpha = 1-u; face(g, q.k%FACES, q.x+26*u, q.y-70*u, q.size*(1-.25*u), q.turn+.5*u, 1); g.restore(); return; }
      const s = scratch, home = q.back; if (s && !hold) q.to = s.auto ? [...s.at] : [clamp(s.at[0], cellXY(s.i)[0]+34, cellXY(s.i)[0]+Z-34), clamp(s.at[1], cellXY(s.i)[1]+44, cellXY(s.i)[1]+Z-20)]; const [tx, ty] = home ? [spot(q.k, q.k+1), PY()] : [q.to[0]+HAND[0], q.to[1]+HAND[1]], x0 = q.x; q.x += (tx-q.x)*ease(home ? 70 : 38); q.y += (ty-q.y)*ease(home ? 70 : 38); q.size += ((home ? QUARTER : 130)-q.size)*ease(70);
      q.turn += (clamp((q.x-x0)*.022, -.32, .32)-q.turn)*ease(60); if (home && Math.hypot(tx-q.x, ty-q.y) < 5) { slide[q.k] = q.x; quarter = null; sfx('coin'); refresh(); return face(g, q.k%FACES, tx, ty, QUARTER); }
      const wag = t-shook < 420 && !calm() ? Math.sin((t-shook)/28)*.16*(1-(t-shook)/420) : 0; face(g, q.k%FACES, q.x, q.y, q.size, q.turn+wag, hold || home ? 1 : 0);
    }
    function drawHunt() {
      backdrop('#125a86'); header('Toy Hunt'); const h = save().hunt(), board = {s:Z, w:4*Z, h:4*Z, x:512-2*Z, y:BY()-2*Z, columns:4, rows:4}, s = scratch, t = now(); D.frame(g, board, false);
      if (s?.auto) { const k = clamp((t-s.auto)/560), [cx, cy] = cellXY(s.i), zig = k*7, row = Math.floor(zig), f = zig-row; rub(cx+22+(Z-44)*(row%2 ? 1-f : f), cy+22+(Z-44)*k); if (k >= 1 && !s.end) uncover(); }
      for (let i = 0; i < 16; i++) { const [x, y] = cellXY(i), open = h.open >> i & 1, live = s?.i === i;
        D.baked(g, 'well', [0,0,Z,Z], q => { q.fillStyle = '#03191c'; D.round(q, 6, 6, Z-12, Z-12, 20); q.fill(); const v = q.createLinearGradient(0, 0, 0, Z); v.addColorStop(0, '#0a3436'); v.addColorStop(1, '#125054'); q.fillStyle = v; D.round(q, 10, 13, Z-20, Z-21, 17); q.fill(); }, x, y);
        if (open) { const toy = h.cells[i], pop = live && s.end ? spring((t-s.end)/480) : 1; if (toy) { g.save(); g.translate(x+Z/2, y+Z/2+2); g.scale(live && !s.end ? 1 : .85+.15*pop, live && !s.end ? 1 : .85+.15*pop); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 6; fit('toy_'+toy, 0, 0, 136); g.restore(); }
          else D.baked(g, 'bare', [0,0,Z,Z], q => { q.strokeStyle = 'rgba(143,217,182,.22)'; q.lineWidth = 7; q.lineCap = 'round'; q.beginPath(); for (let k = 0; k < 40; k++) { const a = k*.33, r = 3+k*.95; q.lineTo(Z/2+Math.cos(a)*r, Z/2+Math.sin(a)*r); } q.stroke(); }, x, y); }
        if (!open || live) { g.save(); if (live && s.end) g.globalAlpha = 1-clamp((t-s.end)/420); if (!open && h.plays && !h.ready && !calm()) { const w = Math.max(0, Math.sin(t/420-(i%4+(i>>2))*.7)-.86)*22; g.translate(0, -w); } g.drawImage(open ? cover(i) : D.memo('foil'+i%5, () => { const c = D.canvas(Z*2, Z*2), q = c.getContext('2d'); q.scale(2, 2); foil(q, 7, 7, Z-14, 18, i%5+1); return c; }), x, y, Z, Z); g.restore(); } }
      if (hold?.carry && shut(hold.over)) { const [x, y] = cellXY(hold.over); g.save(); g.strokeStyle = '#ffe49a'; g.lineWidth = 7; g.shadowColor = 'rgba(255,214,110,.9)'; g.shadowBlur = 18; D.round(g, x+5, y+5, Z-10, Z-10, 20); g.stroke(); g.restore(); }
      if (s?.end && t-s.end > 460) { const [x, y] = cellXY(s.i); if (s.toy) flying.push({toy:s.toy, from:[x+Z/2, y+Z/2], n:h.found[s.toy]-1, t0:t}); covers.delete(s.i); scratch = null; hold = null; refresh(); }
      tray(h, t); const was = flying.length; flying = flying.filter(f => { const k = clamp((t-f.t0)/640), [x1, y1] = slot(f.toy, f.n), e = soft(k), x = f.from[0]+(x1-f.from[0])*e, y = f.from[1]+(y1-f.from[1])*e-170*Math.sin(Math.PI*k); g.save(); g.translate(x, y); g.rotate(Math.sin(k*Math.PI)*.5); fit('toy_'+f.toy, 0, 0, 136-52*e); g.restore(); if (k >= 1) { sfx('shelve'); sprinkle(x1, y1, 12, 380); } return k < 1; }); if (was && !flying.length) refresh();
      const y = BY()+2*Z+138, dt = Math.min(60, t-lastT), full = h.ready && !scratch && !flying.length;
      if (full) plate('Open the chest!', 512, y+12, 560, true, pulse()); else {
        drawQuarters(h, t); const down = 46+2*AIR(); g.save(); g.translate(0, down);
        // the stamp card: three new levels in a row with every star
        shadowed('stampcard', [232,y+24,560,158], q => { q.fillStyle = '#8c5a34'; D.round(q, 232, y+24, 560, 158, 26); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, y+24, 0, y+182); v.addColorStop(0, '#fff6e2'); v.addColorStop(1, '#efd9b0'); q.fillStyle = v; D.round(q, 235, y+26, 554, 150, 24); q.fill(); for (let i = 0; i < 3; i++) { q.strokeStyle = 'rgba(140,90,40,.55)'; q.lineWidth = 4; q.setLineDash([9, 7]); q.beginPath(); q.arc(316+i*104, y+101, 40, 0, 7); q.stroke(); } }, 14, 8);
        for (let i = 0; i < C.STAMPS; i++) if (i < h.stamps) workshopStars.star(g, 316+i*104, y+101, 40, {tilt:(i-1)*.14}); face(g, 0, 690, y+101, 122); F.ink('=', 602, y+98, 60);
        if (y+246+down < H()) F.fitText('Three new levels with all three stars win a quarter', 512, y+222, 34, 900, '#ffd65c'); if (y+284+down < H()) D.text(g, 'A lost star or a lost level takes one off the card.', 512, y+264, 28, '#a9c9c4'); g.restore(); }
      drawQuarter(t, dt);
    }
    // The tray counts toward the chest: three cars, three more, and two buttons. The chest on it is the one that opens.
    const TY = () => extra()*.36+268, slot = (toy, n) => toy === 'car' ? [108+n*80+(n > 2 ? 30 : 0), TY()] : [640+n*80, TY()], SEAT = () => [874, TY()-6, 172];
    function tray(h, t) {
      const y = TY(), late = toy => flying.filter(f => f.toy === toy).length + (scratch?.toy === toy ? 1 : 0), have = chest ? {car:6, button:2} : {car:h.found.car-late('car'), button:h.found.button-late('button')};
      shadowed('tray2'+Math.round(y), [44,y-84,936,168], q => { q.fillStyle = '#8d5c1c'; D.round(q, 44, y-84, 936, 168, 40); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, y-80, 0, y+80); v.addColorStop(0, '#0d4b4d'); v.addColorStop(1, '#06292c'); q.fillStyle = v; D.round(q, 49, y-79, 926, 156, 36); q.fill(); for (const [x, w] of [[64,250],[334,250],[596,170]]) { q.fillStyle = '#03191c'; D.round(q, x, y-58, w, 116, 26); q.fill(); q.strokeStyle = 'rgba(255,255,255,.08)'; q.lineWidth = 2; q.stroke(); } });
      for (const toy of ['car', 'button']) for (let n = 0; n < (toy === 'car' ? C.CARS : C.BUTTONS); n++) { const [x, yy] = slot(toy, n); if (n < have[toy]) fit('toy_'+toy, x, yy, 84); else D.baked(g, 'ghost'+toy, [-46,-46,92,92], q => { fit('toy_'+toy, 0, 0, 78, q); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(160,205,200,.26)'; q.fillRect(-46, -46, 92, 92); }, x, yy); }
      for (const [x, ok] of [[302, have.car >= 3], [572, have.car >= 6], [754, have.button >= 2]]) if (ok) F.tick(x, y-54, 22);
      if (chest) return; const ready = h.ready && !flying.length && !scratch, [x, yy, w] = SEAT(); g.save(); g.translate(x, yy); if (ready && !calm()) { rays(0, 0, 170, .8); g.rotate(Math.sin(t/60)*.05*Math.max(0, Math.sin(t/300))); } lid(0, 0, 16, w); g.restore();
    }
    const chestSize = w => w*(img.chest.height/3)/(img.chest.width/3);
    function lid(k, x, y, w) { const i = Math.round(clamp(k)*8), c = img.chest, cw = c.width/3, ch = c.height/3, h = w*ch/cw; g.drawImage(c, (i%3)*cw, Math.floor(i/3)*ch, cw, ch, x-w/2, y-h*.70, w, h); }

    // ----- the chest: it lifts off the tray, grows, lands in the middle and opens -----
    const FLY = 760, SHAKE = 1500, OPEN = 2150;
    function openChest() { if (chest || scratch || flying.length || !save().hunt().ready) return sfx('bump'); const got = save().openChest(); if (!got) return; chest = {got, t0:now(), from:SEAT()}; covers.clear(); sfx('swish'); refresh(); }
    function drawChest() {
      const c = chest, t = calm() ? now()-c.t0+OPEN : now()-c.t0, k = soft(t/FLY), sink = soft((t-OPEN+200)/500), cy = H()*(.56+.30*sink), [x0, y0, w0] = c.from, w = w0+(640-100*sink-w0)*k, x = x0+(512-x0)*k, y = y0+16+(cy-y0-16)*k-150*Math.sin(Math.PI*clamp(t/FLY)), shake = t > FLY && t < SHAKE ? Math.sin(t/24)*.045*soft((t-FLY)/300) : 0, open = soft((t-SHAKE)/560);
      const paint = () => { if (open > 0) rays(512, cy-chestSize(w)*.3, 560, open*.9); g.save(); g.translate(x, y); g.rotate(shake); const land = t > FLY && t < FLY+260 ? Math.sin((t-FLY)/260*Math.PI)*.09 : 0, sq = t > SHAKE && t < SHAKE+400 ? Math.sin((t-SHAKE)/400*Math.PI)*.06 : 0; g.scale(1+land+sq, 1-land-sq); lid(open, 0, 0, w); g.restore(); };
      if (F.prize) { F.prize.under = paint; return; } dim(.8*soft(t/400)); paint();
      if (t > FLY && !c.landed) { c.landed = true; sfx('land'); sprinkle(512, cy+20, 20, 500, ['#c98f4a','#8a5a2a']); } if (t > SHAKE-60 && !c.creak) { c.creak = true; sfx('chest'); } if (open >= 1 && !c.said) { c.said = true; sprinkle(512, cy-120, 80, 1300, ['#ffd65c','#fff3c4','#ff9d2e','#8fd9b6']); }
      if (t > OPEN && !c.shown) { c.shown = true; F.award(c.got, 'Treasure!', () => { chest = null; const toys = c.got.filter(p => p.kind === 'toy'), on = () => go(toys.length ? 'shelf' : 'hunt'); env.letters.give('note', on) || toys.length && on(); }, {from:[512, H()*.80], under:paint}); }
    }

    // ----- switching, buttons and fingers -----
    function enter(to) { name = to; t0 = now(); chest = spin = scratch = faces = null; stale = false; popped = -1e9; flying = []; quarter = hold = null; F.clear(); if (to === 'gift') { gift = {got:save().claimGift()}; if (!gift.got) return go('map'); } if (to === 'hunt') { covers.clear(); const n = save().hunt().plays; slide = Array(n).fill(spot(0, n)); } }
    function place() {
      if (chest || name === 'gift') return; const y = extra()*.2; button('Back to world map', 64, 16+y, 108, 108, () => { sfx('close'); go('map'); });
      if (name === 'wheel' && !spin) { const n = save().spins(); button(n ? 'Spin the wheel, ' + n + ' left' : 'No spins left', 262, WY()+450, 500, 152, startSpin); }
      if (name === 'hunt') { const h = save().hunt(), full = h.ready && !scratch && !flying.length, [x, yy] = SEAT(); button(full ? 'Open the treasure chest' : 'Treasure chest, still locked', x-94, yy-96, 188, 176, openChest); if (full) button('Open the chest', 232, BY()+2*Z+66, 560, 168, openChest); else { const n = pile(), left = spot(n-1, n); if (n) button('Quarters: ' + n, left-QUARTER/2, PY()-QUARTER/2, spot(0, n)-left+QUARTER, QUARTER, () => { if (now()-lifted > 400) { shook = now(); sfx('coin'); } }); for (let i = 0; i < 16; i++) { const [cx, cy] = cellXY(i), open = h.open >> i & 1; button('Square ' + (i+1) + (open ? h.cells[i] ? ': ' + h.cells[i] : ': empty' : ''), cx+4, cy+4, Z-8, Z-8, () => { if (now()-lifted > 400) tap(i); }); } } }
    }
    // A click with no finger before it: a keyboard or a screen reader. The quarter does the scratching by itself, as it does for a plain tap.
    function tap(i) { if (scratch ? scratch.i !== i || scratch.auto || scratch.end : flying.length || quarter) return; const [x, y] = cellXY(i); if (scratch || begin(i, x+22, y+22)) auto(); else if (shut(i)) sfx('bump'); }
    const auto = () => { const s = scratch, [x, y] = cellXY(s.i); s.at = [x+22, y+22]; if (calm()) uncover(); else s.auto = now(); };
    function down(x, y, e) {
      if (name !== 'hunt' || F.prize || chest || hold || scratch?.auto || scratch?.end) return; const i = cellAt(x, y), n = pile(), id = e?.pointerId, onPile = n && Math.abs(y-PY()) < QUARTER*.62 && x > spot(n-1, n)-QUARTER*.62 && x < spot(0, n)+QUARTER*.62;
      if (scratch) { if (i === scratch.i || Math.hypot(x-quarter.x, y-quarter.y) < quarter.size/2) { hold = {id, x, y, far:0}; quarter.to = [x, y]; scratch.at = [x, y]; } else if (onPile || shut(i)) { shook = now(); sfx('bump'); } return; }   // one square at a time: the quarter on it shakes
      if (quarter && !quarter.back) return; if (save().hunt().ready) return;
      if (onPile) { quarter = null; take(x, y); hold = {id, x, y, far:0, carry:true, over:-1, path:[]}; return; }
      if (!shut(i)) return; quarter = null; if (begin(i, x, y)) { hold = {id, x, y, far:0}; rub(x, y); } else sfx('bump');
    }
    // Carried over a square, the quarter starts on it when she rubs: back and forth, or a good way around. Passing straight over is only passing.
    function carry(x, y) {
      const c = hold, i = cellAt(x, y); if (i !== c.over) { c.over = i; c.path = []; c.len = 0; c.top = 0; } if (!shut(i)) return; const p = c.path, last = p.at(-1), from = p[0]; p.push([x, y]); if (!last) return; c.len += Math.hypot(x-last[0], y-last[1]);
      const off = Math.hypot(x-from[0], y-from[1]); c.top = Math.max(c.top, off); if (c.top-off > 20 || c.len > Z*1.5) start(i, p);
    }
    function start(i, path) { const [x, y] = path[0]; if (!begin(i, x, y)) return; hold.carry = false; for (const [a, b] of path) if (!scratch.end) rub(a, b); }
    function move(x, y, e) { if (!hold || e?.pointerId !== hold.id || !quarter) return; hold.far += Math.hypot(x-hold.x, y-hold.y); hold.x = x; hold.y = y; quarter.to = [x, y]; if (hold.carry) carry(x, y); else if (scratch && !scratch.end) rub(x, y); }
    function up(e) {
      const c = hold; lifted = now(); if (!c || e && e.pointerId !== c.id) return; hold = null; if (e?.type === 'pointercancel' && c.carry) c.over = -1;
      if (!c.carry) { if (scratch && !scratch.end && c.far < 14 && e?.type !== 'pointercancel') auto(); return; }   // lifted halfway: the square waits as it is
      if (shut(c.over) && c.far > 14 && c.path.length) { hold = c; start(c.over, c.path); hold = null; } else if (quarter) quarter.back = true;      // laid down on a square, or let go beside the board
    }
    function draw() { if (name === 'gift') drawGift(); else if (name === 'wheel') drawWheel(); else drawHunt(); if (chest) drawChest(); }
    return {enter, place, draw, drawIcons, placeIcons, fly, retire, icons:ICONS, down, move, up, get state() { return {name, spinning:Boolean(spin), faces, scratching:scratch?.i ?? null, off:scratch ? scratch.done.size/GRID/GRID : null, quarter:quarter && {k:quarter.k, x:quarter.x, y:quarter.y}, pile:name === 'hunt' ? pile() : null, stack:[spot(pile()-1, pile()), PY()], flying:flying.length, chest:Boolean(chest), guests:guests.length, retired:retired?.e.id ?? null}; }, cell:cellXY, S:Z};
  }
  return {create};
})();
