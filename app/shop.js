/* The outfit shop: four things to wear, others every day, paid for with coins. A touch tries one on; the plate below buys it. */
const workshopShop = (() => {
  const T = workshopStage, A = workshopAvatar, {spring, clamp} = T, CW = 452, CH = 292, W = 336;
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, refresh, F, go} = env; let on = 0, back = 'portrait', t0 = 0, tried = -1e9, drawn = '';
    const slot = id => id.split('-')[0], list = () => save().goods(), e = () => F.extra(), PH = W*A.ratio, PY = () => e()*.2+160+PH/2+e()*.05, GY = () => PY()+PH/2+146+e()*.05, gap = () => 24+e()*.03, at = i => [512+(i%2 ? 1 : -1)*(CW+24)/2, GY()+CH/2+Math.floor(i/2)*(CH+gap())], BY = () => GY()+2*CH+gap()+84+e()*.1;
    function enter(_, from) { back = from === 'map' ? 'map' : 'portrait'; t0 = now(); F.clear(); const i = list().findIndex(q => !q.sold); on = Math.max(0, i); }
    const midnight = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()+1)-d; };
    function draw() {
      const goods = list(), q = goods[on = Math.min(on, goods.length-1)], t = now(), coins = save().peek().coins; F.backdrop('#1f6b57'); const look = q ? {...save().look(), [slot(q.id)]:q.id} : save().look();
      D.baked(g, 'shoplight', [-430,-330,860,660], z => { const v = z.createRadialGradient(0, 0, 60, 0, 0, 420); v.addColorStop(0, 'rgba(255,236,180,.5)'); v.addColorStop(1, 'rgba(255,220,140,0)'); z.fillStyle = v; z.fillRect(-430, -330, 860, 660); }, 512, PY());
      const hop = calm() ? 0 : Math.sin(clamp((t-tried)/420)*Math.PI)*14; A.draw(g, look, 512, PY()-hop, W, {now:t, calm:calm(), mood:t-tried < 1500 ? 1 : .5, look:0, cache:'shop'});
      F.fitText(q ? q.name : 'Everything here is yours already', 512, PY()+PH/2+62, 42, 900, '#ffd65c'); F.fitText('New things in ' + workshopEvents.left(midnight()), 512, PY()+PH/2+108, 30, 900, '#cfe9dc');
      goods.forEach((q, i) => { const [x, y] = at(i), mine = i === on, k = calm() ? 1 : spring((t-t0-i*90)/520); if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k);
        F.shadowed('stall'+mine, [-CW/2,-CH/2,CW,CH], z => { z.fillStyle = mine ? '#ffd65c' : '#8d5c1c'; D.round(z, -CW/2, -CH/2, CW, CH, 34); z.fill(); z.shadowColor = 'transparent'; const v = z.createRadialGradient(0, -30, 10, 0, 0, CW*.6); v.addColorStop(0, '#37837a'); v.addColorStop(1, '#0a3b36'); z.fillStyle = v; const b = mine ? 10 : 6; D.round(z, -CW/2+b, -CH/2+b, CW-2*b, CH-2*b, 28); z.fill(); }, 14, 8);
        const s = slot(q.id); A.item(g, q.id, 0, -40, s === 'ears' ? 140 : s === 'body' ? 184 : 176, null, look); F.fitText(q.name, 0, 74, 31, CW-60, '#fff8e6'); if (q.sold) { F.tick(-52, 114, 17); F.fitText('Yours', 14, 115, 29, 160, '#bff0c4'); } else { F.fit('coins', -56, 113, 38); D.text(g, String(q.price), 14, 115, 33, coins >= q.price ? '#ffd65c' : '#ff9f8a'); } g.restore(); });
      if (q) { const short = q.price-coins; F.plate(q.sold ? 'It is in your wardrobe' : short > 0 ? short.toLocaleString('en-US') + ' coins to go' : 'Buy it', 512, BY(), 480, !q.sold && short <= 0, !q.sold && short <= 0 ? F.pulse() : 0); }
      F.header('Outfit Shop'); const key = goods.map(q => q.id+q.sold).join(); if (key !== drawn) { drawn = key; if (!F.prize) refresh(); }
    }
    function buy() { const q = list()[on]; if (!q || q.sold) return sfx('bump'); const got = save().buyItem(q.id); if (!got) return sfx('bump'); sfx('buy'); F.award([].concat(got), 'It is yours!', () => go('portrait')); }
    function place() {
      button('Back', 64, 16+e()*.2, 108, 108, () => { sfx('close'); go(back); }); const goods = list(), q = goods[on]; goods.forEach((q, i) => { const [x, y] = at(i); button('Try on ' + q.name + (q.sold ? ', yours' : ', ' + q.price + ' coins'), x-CW/2, y-CH/2, CW, CH, () => { on = i; tried = now(); sfx('dress'); refresh(); }); }); if (q && !q.sold) button('Buy ' + q.name + ' for ' + q.price + ' coins', 272, BY()-72, 480, 144, buy);
    }
    return {enter, place, draw, get state() { return {goods:list(), on}; }};
  }
  return {create};
})();
