/* Love notes: what she did for him and what he did for her without being asked. On the honor code: she taps when it has happened. */
const workshopLove = (() => {
  const T = workshopStage, {clamp, soft, spring} = T, SIDES = ['hers', 'his'];
  function create(env) {
    const {g, D, C, now, calm, sfx, save, button, H, refresh, F, go, write} = env, img = D.images, TABS = ['I did for him', 'He did for me', 'From him']; let side = 0, dealt = [], drawn = '', t0 = 0;
    const e = () => F.extra(), HY = () => e()*.22+200, TAB = () => HY()+148+e()*.03, CARD = () => 232+e()*.06, CY = i => TAB()+60+e()*.03+i*(CARD()+18+e()*.02), MOOD = () => CY(3)+4+e()*.02, MH = 178;
    const deeds = () => save().deeds(SIDES[side]), wide = d => d?.say && !side;
    const untilMidnight = () => { const d = new Date(), end = new Date(d.getFullYear(), d.getMonth(), d.getDate()+1), m = Math.max(1, Math.ceil((end-d)/6e4)), h = Math.floor(m/60); return (h ? h + ' h ' : '') + m%60 + ' min'; };
    const choices = d => !d ? [] : [...wide(d) ? [['Write it', 402, 264, () => compose(d)]] : [], [side ? 'He did it!' : 'I did it', wide(d) ? 690 : 560, wide(d) ? 292 : 400, () => did(d)]];
    const swap = d => { if (save().another(d.id)) sfx('hop'); };      // a task that does not fit goes to the back of the line
    const compose = (d, words) => write(d, () => did(d), words);
    function did(d) { const got = save().deed(d.id); if (!got) return sfx('bump'); sfx('love'); F.sprinkle(512, H()*.42, 40, 800, ['#ff8a84','#ffd65c','#fff3c4']); F.award(got, side ? 'He loves you!' : 'That was sweet!', null, got[0].kind === 'coins' && d.pays === 'heart' ? {note:'Your hearts were full, so here are coins instead.'} : {}); }
    function mood() { const got = save().mood(); if (!got) return sfx('bump'); sfx('kiss'); F.sprinkle(512, H()*.44, 70, 1000, ['#ff5a78','#ff8a84','#ffd65c','#fff3c4']); F.award(got, 'All your hearts are back!', null, {note:'Have a lovely evening, you two.'}); }
    function enter(_, tab) { t0 = now(); dealt = []; drawn = ''; F.clear(); if (tab !== undefined) side = tab; }
    const again = (x, y) => D.baked(g, 'again', [-42,-42,84,84], q => { q.scale(1.22, 1.22); q.fillStyle = 'rgba(140,90,52,.18)'; q.beginPath(); q.arc(0, 0, 29, 0, 7); q.fill(); q.strokeStyle = q.fillStyle = '#8c5a34'; q.lineWidth = 5; q.lineCap = 'round'; for (const a of [0, Math.PI]) { q.save(); q.rotate(a); q.beginPath(); q.arc(0, 0, 15, -2.75, -.55); q.stroke(); q.beginPath(); q.moveTo(19, -1); q.lineTo(5, -6); q.lineTo(17, -17); q.fill(); q.restore(); } }, x, y);
    function draw() {
      F.backdrop('#b3245c'); F.header('Love Notes'); const s = save().peek(), n = s.hearts, t = now(), hy = HY(), list = deeds(), full = n >= C.HEARTS, card = CARD(), size = 1+e()/4000;
      const beat = calm() ? 0 : .05*Math.max(0, Math.sin(t/240))*(t%2400 < 760 ? 1 : 0); for (let i = 0; i < C.HEARTS; i++) workshopHearts.heart(g, img, 512+(i-(C.HEARTS-1)/2)*128, hy, 112*(i < n ? 1+beat : 1), i >= n);
      F.fitText(full ? 'All your hearts are full' : 'All five hearts come back in ' + untilMidnight(), 512, hy+84, 33, 900, '#ffd65c'); F.tabs(TABS, side, TAB());
      list.forEach((d, i) => { const id = d?.id ?? '-', was = dealt[i]; if (!was || was.id !== id) dealt[i] = {id, t0:t+(was ? 0 : i*110)}; const k = calm() ? 1 : spring(clamp((t-dealt[i].t0)/650)), y = CY(i), mid = card/2;
        g.save(); g.translate(512+(1-k)*(side ? -1100 : 1100), y+mid); g.rotate((1-k)*.12); g.translate(-512, -mid);
        F.shadowed('note'+i+side+Math.round(card), [52,0,920,card], q => { q.fillStyle = '#8c5a34'; D.round(q, 52, 0, 920, card, 30); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, 0, 0, card); v.addColorStop(0, '#fff6e2'); v.addColorStop(1, '#efd9b0'); q.fillStyle = v; D.round(q, 55, 2, 914, card-8, 28); q.fill(); q.save(); q.clip(); q.fillStyle = (side ? ['#9ec9f0','#a8dcc4','#ffcf70'] : ['#ff9f96','#ffcf70','#8fd9b6'])[i]; q.globalAlpha = .5; q.fillRect(55, 0, 186, card); q.globalAlpha = 1; q.strokeStyle = 'rgba(140,90,40,.35)'; q.lineWidth = 3; q.setLineDash([12, 10]); q.beginPath(); q.moveTo(241, 0); q.lineTo(241, card); q.stroke(); q.restore(); }, 18, 9);
        if (d) { g.save(); g.shadowColor = 'rgba(80,30,0,.4)'; g.shadowBlur = 10; g.shadowOffsetY = 6; F.picture({kind:d.pays, amount:d.amount}, 148, mid-22, 136); g.restore(); F.ink('+' + d.amount, 148, card-38, 42); const lines = F.wrap(d.text, 39, 680), top = (card-104)/2-(lines.length-1)*22+4; lines.forEach((line, j) => F.ink(line, 606, top+j*45, 39)); for (const [word, x, w] of choices(d)) (word === 'Write it' ? F.teal : F.plate)(word, x, card-62, w); again(900, card-62); }
        else { F.tick(148, mid, 46); F.ink('All done for today', 606, mid-22, 40); F.ink('New ideas tomorrow', 606, mid+28, 32); } g.restore(); });
      // the card that fills every heart
      const y = MOOD(), ready = save().moodReady(), done = s.love.done.includes('mood'); g.save(); g.translate(0, y); F.shadowed('rosecard', [52,0,920,MH], q => { q.fillStyle = '#4d0c22'; D.round(q, 52, 0, 920, MH, 30); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(52, 0, 972, MH); v.addColorStop(0, '#b01c46'); v.addColorStop(.55, '#8a1238'); v.addColorStop(1, '#5e0b2a'); q.fillStyle = v; D.round(q, 55, 2, 914, MH-8, 28); q.fill(); q.strokeStyle = 'rgba(255,205,140,.75)'; q.lineWidth = 3; D.round(q, 66, 13, 892, MH-30, 20); q.stroke(); }, 18, 9);
      workshopSheets.toy(g, 'rosejar', 146, MH/2-8, 158); F.fitText(C.DEEDS.mood.text, 590, 46, 38, 700, '#fff0dc'); if (ready) { for (let i = 0; i < C.HEARTS; i++) workshopHearts.heart(g, img, 268+i*48, 116, 42, false); F.plate('I told him', 756, 114, 330, true, F.pulse()); } else F.fitText(done ? 'Told him today. Enjoy your evening.' : 'Fills every heart at once. You have them all now.', 590, 112, 31, 700, '#ffd9b0'); g.restore();
      // every seventh note wins a keepsake for the bookcase
      const Y = y+MH+44+e()*.03, step = s.love.total%C.LOVE_TOY, left = C.SHELVES.find(q => q.kind === 'love').items.some(([k]) => !s.shelf[k]); if (left) { for (let i = 0; i < C.LOVE_TOY; i++) i === C.LOVE_TOY-1 ? workshopSheets.toy(g, 'heartbox', 274+i*76, Y-6, 84) : workshopHearts.heart(g, img, 274+i*76, Y, 46, i >= step); F.fitText('Every seventh love note wins a keepsake', 512, Y+54, 28, 900, '#ffd9d9'); }
      const key = [side, n, done, ...list.map(d => d?.id)].join(); if (key !== drawn) { drawn = key; if (!F.prize) refresh(); }
    }
    function place() {
      button('Back to world map', 64, 16+e()*.2, 108, 108, () => { sfx('close'); go('map'); }); F.tabButtons(TABS, TAB(), i => { if (i > 1) return go('letters'); side = i; dealt = []; refresh(); }); const card = CARD();
      deeds().forEach((d, i) => { for (const [word, x, w, act] of choices(d)) button(word + ': ' + d.text, x-w/2, CY(i)+card-116, w, 112, () => { sfx('tap'); act(); }); if (d) button('Another idea instead of: ' + d.text, 848, CY(i)+card-112, 104, 100, () => swap(d)); }); if (save().moodReady()) button('I told him: ' + C.DEEDS.mood.text, 580, MOOD()+58, 360, 114, mood);
    }
    return {enter, place, draw, write:compose, get state() { return {side, deeds:deeds().map(d => d?.id ?? null)}; }};
  }
  return {create};
})();
