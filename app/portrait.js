/* Her profile picture: a small one on the map where the lamp used to be, and the dressing room behind it. Looks (skin, hair, eyes) are free;
   clothes, accessories, backdrops and frames are won. Whatever she taps is worn at once and saved. */
const workshopPortrait = (() => {
  const T = workshopStage, A = workshopAvatar, S = workshopSheets, {soft, spring, clamp} = T;
  const TABS = [['hat','Hats'],['body','Clothes'],['face','Glasses'],['neck','Neck'],['ears','Earrings'],['pal','Friend'],['me','Me'],['scene','Backdrop'],['frame','Frame']], CAN_BE_NONE = new Set(['hat','face','neck','ears','pal']);
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, refresh, F, go} = env, scroll = T.scroller(now, calm); let tab = 0, t0 = 0, cheer = -1e9, name = '', placed = -1, hint = null;
    const look = () => save().look(), extra = () => F.extra();

    // ----- on the map -----
    const SPOT = () => [122, 150+extra()*.2, 150];
    function badge() { const [x, y, w] = SPOT(), l = look(), t = now(), fresh = save().waiting().items.length; g.save(); A.draw(g, l, x, y, w, {now:t, calm:calm(), mood:t-cheer < 1600 ? 1 : .45, cache:'map'}); if (fresh) D.badge(g, x+w*.56, y-w*.62, fresh); g.restore(); }
    const placeBadge = () => { const [x, y, w] = SPOT(), h = w*A.ratio; button('Your portrait: dress up' + (save().waiting().items.length ? ', ' + save().waiting().items.length + ' new' : ''), x-w/2-14, y-h/2-14, w+28, h+28, () => { sfx('curtain'); go('portrait'); }); };

    // ----- the dressing room -----
    const W = 372, PH = W*A.ratio, PY = () => extra()*.2+168+PH/2, GRID = () => PY()+PH/2+64+156, COLS = 4, CELL = 236, top = () => GRID()+86, view = () => H()-top();
    const things = slot => slot === 'pal' ? Object.keys(save().peek().shelf).reverse() : slot === 'me' ? [] : Object.keys(C.NAMES).filter(k => k.startsWith(slot+'-'));
    let list = [];
    function fill() { const slot = TABS[tab][0], own = k => slot === 'pal' || save().owns(k), all = things(slot); list = [...CAN_BE_NONE.has(slot) ? [null] : [], ...all.filter(own), ...all.filter(k => !own(k))]; scroll.max = slot === 'me' ? 0 : Math.ceil(list.length/COLS)*(CELL+16)+40-view(); scroll.pos = 0; placed = -1; hint = null; }
    function enter() { t0 = now(); name = ''; F.clear(); fill(); unpack.start(); }
    // Something new to wear is held up first; dragged onto her picture it is put on, or it goes into the wardrobe for another day.
    const unpack = workshopUnpack.create(env, {list:() => save().waiting().items, goal:() => ({x:512, y:PY(), size:W*.62}), reach:1.7, paint:(k, x, y, s) => { D.baked(g, 'clotheslight', [-170,-170,340,340], z => { const v = z.createRadialGradient(0, 0, 20, 0, 0, 168); v.addColorStop(0, 'rgba(255,238,200,.62)'); v.addColorStop(.55, 'rgba(255,228,170,.34)'); v.addColorStop(1, 'rgba(255,220,150,0)'); z.fillStyle = v; z.fillRect(-170, -170, 340, 340); }, x, y); F.picture({kind:'item', id:k}, x, y, s); }, name:k => C.NAMES[k], title:k => C.FESTIVE.includes(k) ? 'Limited edition from an event!' : /^(scene|frame)/.test(k) ? 'New for your portrait!' : 'Something new to wear!', hint:'Drag it onto your portrait.', used:() => Object.keys(save().peek().closet).length > save().waiting().items.length, aside:'Into the wardrobe',
      aim:k => { tab = Math.max(0, TABS.findIndex(x => x[0] === k.split('-')[0])); fill(); }, put:k => { tab = Math.max(0, TABS.findIndex(x => x[0] === k.split('-')[0])); save().wear(k.split('-')[0], k); fill(); }, landed:k => { cheer = now(); name = C.NAMES[k]; sfx('dress'); const y = PY(); F.sprinkle(512-W*.4, y, 14, 520); F.sprinkle(512+W*.4, y, 14, 520); }, setAside:k => { save().put(k); fill(); if (save().waiting().items.length) unpack.start(); }});
    const cellAt = i => [34+(i%COLS)*(CELL+4)+CELL/2, Math.floor(i/COLS)*(CELL+16)+CELL/2+8];
    function wear(k) { const slot = TABS[tab][0]; if (k && slot !== 'pal' && !save().owns(k)) { hint = {k, t0:now()}; sfx('bump'); return; } if (!save().wear(slot, k)) return sfx('bump'); cheer = now(); name = k ? slot === 'pal' ? C.toy(k).name : C.NAMES[k] : ''; hint = null; sfx(k ? 'dress' : 'tap'); if (k) { const y = PY(); F.sprinkle(512-W*.4, y, 9, 420); F.sprinkle(512+W*.4, y, 9, 420); } refresh(); }
    const how = k => { const w = +(/w(\d+)$/.exec(k)?.[1] ?? 0); if (w) return 'Finish ' + C.WORLDS[w-1]; if (C.FESTIVE.includes(k)) return 'A special event prize'; return 'Win it from chests, the wheel or every tenth level'; };
    function draw() {
      F.backdrop('#7a3580'); scroll.step(); const l = look(), t = now(), y = PY(), slot = TABS[tab][0], mood = t-cheer < 1500 ? 1 : .5, hop = calm() ? 0 : Math.sin(clamp((t-cheer)/420)*Math.PI)*16;
      D.baked(g, 'spotlight', [-430,-330,860,660], q => { const v = q.createRadialGradient(0, 0, 60, 0, 0, 420); v.addColorStop(0, 'rgba(255,226,170,.55)'); v.addColorStop(1, 'rgba(255,200,120,0)'); q.fillStyle = v; q.fillRect(-430, -330, 860, 660); }, 512, y);
      A.draw(g, l, 512, y-hop, W, {now:t, calm:calm(), mood, look:0, cache:'big'}); if (name) F.fitText(name, 512, y+PH/2+54, 38, 640, '#ffd65c');
      // tabs in two rows: what she wears, and everything round it
      TABS.forEach(([k, word], i) => { const [x, ty, w] = tabAt(i), on = i === tab; F.shadowed('ptab'+Math.round(w)+on, [-w/2,-34,w,68], q => { q.fillStyle = on ? '#ffd88a' : '#7a4c14'; D.round(q, -w/2, -34, w, 68, 24); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, -34, 0, 34); v.addColorStop(0, on ? '#f39a1d' : '#0f5557'); v.addColorStop(1, on ? '#c25d00' : '#062e32'); q.fillStyle = v; D.round(q, -w/2+5, -30, w-10, 59, 20); q.fill(); }, 8, 5, x, ty); F.fitText(word, x, ty, 33, w-30, on ? '#fff8e6' : '#cfe3dc'); });
      const Y = top(); if (slot === 'me') drawMe(l, Y); else {
        g.save(); g.beginPath(); g.rect(0, Y-12, 1024, view()+14); g.clip(); const first = Math.max(0, Math.floor(scroll.pos/(CELL+16))*COLS), last = Math.min(list.length, first+Math.ceil(view()/(CELL+16)+2)*COLS), worn = l[slot] || null;
        for (let i = first; i < last; i++) { const [x, cy] = cellAt(i), k = list[i], own = !k || slot === 'pal' || save().owns(k), on = k === worn, yy = Y+cy-scroll.pos;
          F.shadowed('cell'+on+own, [-CELL/2,-CELL/2,CELL,CELL], q => { q.fillStyle = on ? '#ffd65c' : '#8d5c1c'; D.round(q, -CELL/2, -CELL/2, CELL, CELL, 34); q.fill(); q.shadowColor = 'transparent'; const v = q.createRadialGradient(0, -20, 10, 0, 0, CELL*.7); v.addColorStop(0, own ? '#2b6f70' : '#143a3d'); v.addColorStop(1, own ? '#0a3539' : '#08262a'); q.fillStyle = v; const b = on ? 10 : 6; D.round(q, -CELL/2+b, -CELL/2+b, CELL-2*b, CELL-2*b, 28); q.fill(); }, 10, 6, x, yy);
          if (!k) { g.save(); g.strokeStyle = 'rgba(255,240,210,.6)'; g.lineWidth = 9; g.beginPath(); g.arc(x, yy, 44, 0, 7); g.moveTo(x-31, yy+31); g.lineTo(x+31, yy-31); g.stroke(); g.restore(); } else if (slot === 'pal') S.toy(g, k, x, yy, 190); else A.item(g, k, x, yy, slot === 'body' ? 196 : slot === 'ears' ? 130 : 172, own ? null : 'rgba(255,236,200,.22)', l);
          if (!own) lock(x+CELL*.33, yy+CELL*.31); if (on) F.tick(x+CELL*.35, yy-CELL*.35, 23); if (hint?.k === k && k && now()-hint.t0 < 2600) F.bubble(how(k), x, yy-CELL*.2, calm() ? 1 : spring((now()-hint.t0)/420), {size:31, wide:360}); }
        g.restore(); if (slot === 'pal' && list.length < 2) F.fitText('Any toy you win can come along', 512, Y+CELL+90, 36, 860); const row = Math.floor(scroll.pos/(CELL+16)); if (scroll.still && row !== placed && !F.prize) { placed = row; refresh(); }
      }
      F.header('Dress Up', false); unpack.draw();
    }
    const lock = (x, y) => D.baked(g, 'smalllock', [-24,-30,48,60], q => { q.strokeStyle = '#e8c27c'; q.lineWidth = 6; q.beginPath(); q.arc(0, -6, 11, Math.PI, 0); q.stroke(); q.fillStyle = '#d09a42'; D.round(q, -18, -6, 36, 28, 7); q.fill(); q.fillStyle = '#5a3510'; q.beginPath(); q.arc(0, 6, 4.5, 0, 7); q.fill(); q.fillRect(-2, 6, 4, 9); }, x, y);
    const tabAt = i => { const up = i < 5, n = up ? 5 : 4, w = up ? 186 : 186, k = up ? i : i-5, y = GRID()-156+(up ? 48 : 128); return [512+(k-(n-1)/2)*(w+8), y, w]; };
    // Skin, hair colour, eyes as paint pots; hair styles as pictures of herself.
    const MECELL = 178;
    const rows = Y => { const pots = (slot, map, y, r) => { const keys = Object.keys(map), step = Math.min(96, 880/keys.length); return keys.map((k, i) => ({slot, k, x:512+(i-(keys.length-1)/2)*step, y, r, color:map[k]})); }; return [...pots('skin', A.SKIN, Y+62, 34), ...pots('tint', A.TINT, Y+162, 30), ...pots('eyes', A.EYES, Y+260, 30)]; };
    const styles = Y => A.HAIR.map((k, i) => ({slot:'hair', k, x:512+(i%5-2)*(MECELL+12), y:Y+318+MECELL/2+Math.floor(i/5)*(MECELL+10)}));
    function drawMe(l, Y) {
      for (const p of rows(Y)) { const on = l[p.slot] === p.k; g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.shadowOffsetY = 5; g.fillStyle = on ? '#ffd65c' : '#f6e8cf'; g.beginPath(); g.arc(p.x, p.y, p.r+(on ? 9 : 5), 0, 7); g.fill(); g.restore(); const v = g.createRadialGradient(p.x-p.r*.35, p.y-p.r*.4, 2, p.x, p.y, p.r); v.addColorStop(0, D.mix(p.color, '#ffffff', .5)); v.addColorStop(.5, p.color); v.addColorStop(1, D.mix(p.color, '#000000', .25)); g.fillStyle = v; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); if (p.slot === 'eyes') { g.fillStyle = '#140c08'; g.beginPath(); g.arc(p.x, p.y, p.r*.45, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x-p.r*.2, p.y-p.r*.25, p.r*.18, 0, 7); g.fill(); } }
      const room = H()-Y-318, k = Math.min(1, (room-20)/(3*(MECELL+10))); g.save(); g.translate(512, Y+318); g.scale(k, k); g.translate(-512, -Y-318); for (const p of styles(Y)) { const on = l.hair === p.k; F.shadowed('hcell'+on, [-MECELL/2,-MECELL/2,MECELL,MECELL], q => { q.fillStyle = on ? '#ffd65c' : '#8d5c1c'; D.round(q, -MECELL/2, -MECELL/2, MECELL, MECELL, 30); q.fill(); q.shadowColor = 'transparent'; q.fillStyle = '#1c5557'; const b = on ? 9 : 5; D.round(q, -MECELL/2+b, -MECELL/2+b, MECELL-2*b, MECELL-2*b, 25); q.fill(); }, 8, 5, p.x, p.y); A.item(g, 'hair-'+p.k, p.x, p.y, 142, null, l); } g.restore();
    }
    function pick(p) { save().wear(p.slot, p.k); cheer = now(); name = ''; sfx('tap'); refresh(); }
    function place() {
      button('Back to world map', 64, 16+extra()*.2, 108, 108, () => { sfx('close'); go('map'); }); if (unpack.on) return unpack.place(); TABS.forEach(([, word], i) => { const [x, y, w] = tabAt(i); button(word, x-w/2, y-38, w, 76, () => { tab = i; sfx('press'); fill(); refresh(); }); });
      const [slot] = TABS[tab], Y = top(), l = look(); if (slot === 'me') { const words = {skin:'Skin', tint:'Hair color', eyes:'Eye color'}, room = H()-Y-318, k = Math.min(1, (room-20)/(3*(MECELL+10))); for (const p of rows(Y)) button(words[p.slot] + ' ' + p.k + (l[p.slot] === p.k ? ', chosen' : ''), p.x-38, p.y-46, 76, 92, () => pick(p)); for (const p of styles(Y)) button('Hair: ' + p.k + (l.hair === p.k ? ', chosen' : ''), 512+(p.x-512-MECELL/2)*k, Y+318+(p.y-Y-318-MECELL/2)*k, MECELL*k, MECELL*k, () => pick(p)); return; }
      const strip = env.strip(top()-12), row = Math.floor(scroll.pos/(CELL+16)); placed = row; for (let i = row*COLS; i < Math.min(list.length, (row+Math.ceil(view()/(CELL+16))+1)*COLS); i++) { const [x, y] = cellAt(i), k = list[i], word = !k ? 'Nothing' : slot === 'pal' ? C.toy(k).name : C.NAMES[k] + (save().owns(k) ? '' : ', not won yet'); strip.append(button(word, x-CELL/2, Y+y-CELL/2, CELL, CELL, () => wear(k))); }
    }
    return {enter, place, draw, badge, placeBadge, spot:SPOT, cheer:() => { cheer = now(); }, scroll, down:(x, y, e) => { if (unpack.on) return unpack.down(x, y, e); if (y > top()-10) scroll.down(y); }, move:(x, y, e) => unpack.on ? unpack.move(x, y, e) : scroll.move(y), up:e => { if (unpack.on) unpack.up(e); scroll.up(); }, wheel:d => unpack.on || scroll.nudge(d), get state() { return {tab:TABS[tab][0], items:list.length, look:look(), unpack:unpack.state}; }};
  }
  return {create};
})();
