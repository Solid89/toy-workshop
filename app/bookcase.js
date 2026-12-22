/* The bookcase: one tall piece of furniture with a compartment for every category, two shelves of six toys each. Three tabs: ordinary toys,
   limited editions from events, and treasures (love and trophies). Only what is on screen is drawn, however tall the case grows. */
const workshopBookcase = (() => {
  const T = workshopStage, S = workshopSheets, {clamp, soft, spring} = T, TABS = ['Toys', 'Limited editions', 'Treasures'], UNIT = 466, TOP = 187, FOOT = 131, ROW = [176, 389], PLATE = 437, SIZE = 166;
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, refresh, F, go} = env, img = D.images, scroll = T.scroller(now, calm);
    // Categories cut into compartments of twelve.
    const units = [C.SHELVES.filter(q => !q.kind), C.SHELVES.filter(q => q.kind === 'event'), C.SHELVES.filter(q => q.kind === 'love' || q.kind === 'trophy')].map(list => list.flatMap(q => { const n = Math.ceil(q.items.length/12); return Array.from({length:n}, (_, i) => ({q, shelf:C.SHELVES.indexOf(q), items:q.items.slice(i*12, i*12+12), part:n > 1 ? ' ' + (i+1) + ' of ' + n : ''})); }));
    const TOTAL = C.SHELVES.reduce((n, q) => n+q.items.length, 0); let tab = 0, arrivals = [], landing = null, look = null, placed = -1, knob = null, t0 = 0, owned = {of:null, n:0};
    const Y0 = () => F.extra()*.2+250, spot = (u, i) => [52+920/12*(2*(i%6)+1), TOP+u*UNIT+ROW[i < 6 ? 0 : 1]], view = () => H()-Y0(), have = () => save().peek().shelf;
    const count = () => { const s = have(); if (owned.of !== s) owned = {of:s, n:Object.keys(s).length}; return owned.n; };
    function show(i) { tab = i; placed = -1; scroll.max = TOP+units[i].length*UNIT+FOOT-view()+40; scroll.pos = 0; refresh(); }
    // `fresh`: toys just won. The case opens at the first of them and they drop into place one by one.
    function enter(_, fresh) { t0 = now(); look = knob = null; F.clear(); if (fresh?.length) arrivals.push(...fresh); const s = have(), list = arrivals.filter((k, i) => s[k] && arrivals.indexOf(k) === i); arrivals = []; let at = null; for (const k of list) { at ??= find(k); } show(at?.tab ?? 0); landing = list.length ? {list, t0:now()+700, said:new Set()} : null; if (at) scroll.pos = at.u*UNIT+TOP-160; for (const u of units[tab].slice(0, 3)) S.want(u.q.id); }
    const find = k => { for (const [t, list] of units.entries()) for (const [u, unit] of list.entries()) if (unit.items.some(([id]) => id === k)) return {tab:t, u}; return null; };
    const lift = id => { if (!landing) return null; const i = landing.list.indexOf(id); return i < 0 ? null : now()-landing.t0-i*420; };
    // The back boards catch some light, so the outlines of toys still missing stand out against them.
    const lamplight = (q, y, h) => { q.globalCompositeOperation = 'screen'; q.fillStyle = 'rgba(168,104,52,.34)'; q.fillRect(52, y, 920, h); q.globalCompositeOperation = 'source-over'; };
    function draw() {
      F.backdrop('#7a4a22'); scroll.step(); const y0 = Y0(), s = have(), list = units[tab], first = Math.max(0, Math.floor((scroll.pos-TOP)/UNIT)), last = Math.min(list.length-1, Math.floor((scroll.pos+view()-TOP)/UNIT)), t = now();
      g.save(); g.beginPath(); g.rect(-600, y0, 2224, view()+20); g.clip(); g.translate(0, y0-scroll.pos);
      const tall = TOP+list.length*UNIT; F.shadowed('casetop', [0,0,1024,TOP], q => { q.drawImage(img.case_top, 0, 0, 1024, TOP); q.shadowColor = 'transparent'; q.drawImage(img.case_unit, 66, 4, 1168, 40, 52, TOP-34, 920, 35); lamplight(q, TOP-34, 35); }, 20, 4); D.text(g, count() + ' of ' + TOTAL + ' toys', 512, 66, 36, '#ffe2a0');
      for (let u = first; u <= last; u++) { const unit = list[u], y = TOP+u*UNIT; D.baked1(g, 'caseunit', [0,0,1024,UNIT+2], q => { q.drawImage(img.case_unit, 0, 0, 1024, UNIT+2); lamplight(q, 0, 203); lamplight(q, 221, 195); }, 0, y-1); if (!u) { const v = g.createLinearGradient(0, TOP-34, 0, TOP+70); v.addColorStop(0, 'rgba(16,6,2,.62)'); v.addColorStop(1, 'rgba(16,6,2,0)'); g.fillStyle = v; g.fillRect(52, TOP-34, 920, 104); } S.want(unit.q.id); let n = 0;
        unit.items.forEach(([id], i) => { const [x, floor] = spot(u, i), own = s[id], at = own ? lift(id) : null; if (own && !(at !== null && at < 520)) n++;
          D.baked(g, 'toyshade', [-84,-20,168,40], z => { const v = z.createRadialGradient(0, 0, 4, 0, 0, 80); v.addColorStop(0, 'rgba(0,0,0,.62)'); v.addColorStop(1, 'rgba(0,0,0,0)'); z.scale(1, .22); z.fillStyle = v; z.fillRect(-84, -90, 168, 180); }, x, floor-5);
          if (!own) return void S.toy(g, id, x, floor-SIZE/2, SIZE*.94, 'rgba(18,7,2,.60)');
          let dy = 0, sx = 1, sy = 1; if (at !== null) { if (at < 0) return; if (at < 520) dy = -(1-(at/520)**2)*900; else { const v = (at-520)/500, b = Math.exp(-v*5)*Math.cos(v*16)*.16; sx = 1+b; sy = 1-b; if (!landing.said.has(id)) { landing.said.add(id); sfx('shelve', {rate:1+.05*landing.said.size}); F.sprinkle(x, floor-60+y0-scroll.pos, 26, 560); if (landing.said.size === landing.list.length) later = now()+900; } } }
          g.save(); g.translate(x, floor); g.scale(sx, sy); S.toy(g, id, 0, dy-SIZE/2, SIZE); g.restore(); });
        const all = unit.q.items.every(([k]) => s[k] && !(lift(k) !== null && lift(k) < 520)), done = unit.q.items.filter(([k]) => s[k]).length; F.ink(unit.q.name + unit.part, 226, y+PLATE, F.wrap(unit.q.name + unit.part, 31, 430).length > 1 ? 25 : 31, '#4a2707', 'left'); if (all) F.tick(796, y+PLATE, 19); else { F.ink(done + '/' + unit.q.items.length, unit.q.kind ? 806 : 706, y+PLATE, 30, '#6d3f10', 'right'); if (!unit.q.kind) { F.fit(T.TOOL[C.reward(unit.shelf)][0], 744, y+PLATE-1, 44); F.ink('×' + C.SHELF_PRIZE, 770, y+PLATE, 27, '#6d3f10', 'left'); } } }
      if (last === list.length-1) g.drawImage(img.case_foot, 0, tall-1, 1024, FOOT); g.restore();
      const fade = g.createLinearGradient(0, y0-6, 0, y0+34); fade.addColorStop(0, 'rgba(24,12,4,.75)'); fade.addColorStop(1, 'rgba(24,12,4,0)'); if (scroll.pos > 4) { g.fillStyle = fade; g.fillRect(0, y0-6, 1024, 40); }
      F.header('Bookcase'); F.tabs(TABS, tab, F.extra()*.2+188); if (scroll.max > UNIT*2) drawKnob(y0, list, first);
      if (scroll.still && first !== placed && !F.prize) { placed = first; refresh(); }
      if (later && t > later) { later = 0; landing = null; } if (look) drawLook();
    }
    let later = 0;
    // A brass knob on a rail for long journeys; while it is held it names the category it passes.
    const rail = y0 => [y0+90, H()-150];
    function drawKnob(y0, list, first) {
      const [a, b] = rail(y0), y = a+(b-a)*clamp(scroll.pos/scroll.max); g.fillStyle = 'rgba(20,8,2,.55)'; D.round(g, 1000, a-20, 12, b-a+40, 6); g.fill(); F.shadowed('knob', [-26,-38,52,76], q => { const v = q.createLinearGradient(-24, 0, 24, 0); v.addColorStop(0, '#fff0b8'); v.addColorStop(.4, '#dba243'); v.addColorStop(1, '#7a4c14'); q.fillStyle = v; D.round(q, -22, -34, 44, 68, 18); q.fill(); q.shadowColor = 'transparent'; q.strokeStyle = 'rgba(90,50,10,.7)'; q.lineWidth = 4; for (const d of [-12, 0, 12]) { q.beginPath(); q.moveTo(-10, d); q.lineTo(10, d); q.stroke(); } }, 10, 5, 1000, y);
      if (knob) { const name = list[Math.min(list.length-1, Math.max(0, Math.round((scroll.pos-TOP+240)/UNIT)))].q.name; g.font = `800 38px ${D.FONT}`; const w = g.measureText(name).width+60; g.fillStyle = '#fffaf0'; D.round(g, 950-w, y-36, w, 72, 30); g.fill(); g.strokeStyle = '#1b4a4d'; g.lineWidth = 4; g.stroke(); F.ink(name, 950-w/2, y+2, 38, '#12393c'); }
    }
    // ----- one toy up close -----
    function hint(q, id) {
      if (q.kind === 'love') return 'Every seventh love note wins one of these.'; if (q.kind === 'trophy') { const w = +id.slice(2); return 'Finish every level of ' + C.WORLDS[w-1] + ' to win this trophy.'; }
      if (q.kind === 'event') { const at = new Date(), e = workshopEvents.all(at, save().peek().days).filter(e => e.end > at && e.prizes.some(p => p[2] === id)).sort((a, b) => a.start-b.start)[0]; const months = 'January February March April May June July August September October November December'.split(' '), private_ = {'ev-birthday':'your birthday', 'ev-anniversary':'your anniversary'}[q.id]; if (e && e.start <= at) return 'Limited edition! Win it now in ' + e.name + '.'; if (private_) return 'Limited edition. It comes around ' + private_ + '. Set the date in the settings.'; const i = workshopEvents.MONTHS.findIndex(m => m[2].includes(id)), d = workshopEvents.DAYS.find(m => m[3] === id); return 'Limited edition. It comes back ' + (i >= 0 ? 'in ' + months[i] : 'for ' + d?.[1]) + '.'; }
      return 'Win toys from treasure chests, the wheel, and the levels on the map that have a toy waiting.';
    }
    function tap(q, id, word) { const own = have()[id]; look = {q, id, word, own, t0:now()}; sfx(own ? 'hop' : 'open'); refresh(); }
    const LY = () => H()*.42;
    function drawLook() {
      const t = now()-look.t0, k = calm() ? 1 : spring(t/520), cy = LY(), {q, id, word, own} = look; F.dim(.84*soft(t/180)); if (own) F.rays(512, cy, 620, soft(t/400)); g.save(); g.translate(512, cy); g.scale(k, k); if (own && !calm()) g.rotate(Math.sin(now()/700)*.04); S.toy(g, id, 0, 0, 620, own ? null : 'rgba(255,226,170,.30)'); g.restore(); if (!own) D.text(g, '?', 512, cy+10, 190, 'rgba(255,240,205,.92)');
      F.fitText(own ? word : 'Not found yet', 512, cy+376, 72, 900, '#ffd65c'); if (own) F.fitText(q.name, 512, cy+446, 38, 900); else F.wrap(hint(q, id), 36, 820).forEach((line, i) => D.text(g, line, 512, cy+446+i*46, 36));
      if (!own && save().orderable(id)) F.plate('Order for ' + C.ORDER.toLocaleString('en-US') + ' coins', 512, cy+640, 640, save().peek().coins >= C.ORDER, F.pulse()); else F.teal('Back to the bookcase', 512, cy+650, 480);
    }
    function order() { const got = save().order(look.id); if (!got) return sfx('bump'); const id = look.id; look = null; sfx('buy'); F.award(got, 'Special delivery!', () => { landing = {list:[id], t0:now()+150, said:new Set()}; }); }
    function place() {
      if (look) { const cy = LY(); if (!look.own && save().orderable(look.id)) button('Order ' + look.word + ' for ' + C.ORDER + ' coins', 192, cy+545, 640, 190, order); button('Close', -20, 0, 1064, H(), () => { look = null; sfx('close'); refresh(); }).style.zIndex = -1; return; }
      const y = F.extra()*.2, strip = env.strip(Y0()), list = units[tab]; button('Back to world map', 64, 16+y, 108, 108, () => { sfx('close'); go('map'); }); F.tabButtons(TABS, y+188, show);
      const first = Math.max(0, Math.floor((scroll.pos-TOP)/UNIT)); placed = first; const s = have(); for (let u = first; u <= Math.min(list.length-1, first+Math.ceil(view()/UNIT)); u++) list[u].items.forEach(([id, word], i) => { const [x, floor] = spot(u, i); strip.append(button(s[id] ? word : 'Not found yet', x-74, Y0()+floor-172, 148, 184, () => tap(list[u].q, id, word))); });
    }
    function down(x, y) { if (look || F.prize || y < Y0()-6) return; if (x > 962 && scroll.max > UNIT*2) { knob = true; move(x, y); return; } scroll.down(y); }
    function move(x, y) { if (knob) { const [a, b] = rail(Y0()); scroll.pos = clamp((y-a)/(b-a))*scroll.max; } else scroll.move(y); }
    function up() { if (knob) { knob = null; placed = -1; } scroll.up(); }
    return {enter, place, draw, down, move, up, scroll, wheel:d => scroll.nudge(d), arrive:ids => arrivals.push(...ids), get state() { return {tab, look:look?.id ?? null, landing:Boolean(landing), units:units[tab].length}; }};
  }
  return {create};
})();
