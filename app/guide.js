/* Every kind of block and exit: what it is called, what to do with it, and a little scene that shows it. A kind is introduced on the level
   where it first appears and can be looked up in the guide from then on. */
const workshopGuide = (() => {
  const T = workshopStage, D = workshopDraw, X = workshopFittings, {clamp, soft, spring} = T, GOLD = 25;
  const KINDS = [
    ['move',1,'Blocks and exits','Drag a block anywhere there is room, and take it to the exit of its color. Clear the board before time runs out.'],
    ['arrows',5,'Arrow blocks','They only slide the way their arrows point.'],
    ['ice',9,'Frozen blocks','The number shows how many blocks must leave before the ice melts.'],
    ['shutter',14,'Closed exits','This exit opens once that many blocks have left through the others.'],
    ['crate',20,'Crates','A crate falls open after that many blocks have left.'],
    ['screw',26,'Screws','Screwed blocks stay put until the screwdriver of their color leaves.'],
    ['keys',51,'Keys and locks','Send the key block out, and the lock springs open.'],
    ['shell',61,'Blocks in blocks','The first exit takes off the outside. What is left needs its own exit.'],
    ['posts',101,'Posts','A post is bolted to the bench. Go around it.'],
    ['bonus',126,'Clock blocks','Send one out and win the seconds on its clock.'],
    ['wrap',151,'Wrapped blocks','You can move a wrapped block, but it can’t leave until that many others have.'],
    ['order',201,'Parade blocks','They leave in order, lowest number first. The golden number is next.'],
    ['paint',251,'Bare wood','Drag it into a paint pot. It takes that color and can leave by that exit.'],
    ['turns',301,'Turning blocks','Tap one and it makes a quarter turn, if there is room.'],
    ['button',351,'Button and bars','Slide any block onto the button and the bars sink away for good.'],
    ['ratchet',401,'One-way squares','Blocks can only cross them the way the arrows point.'],
    ['swap',451,'Two-color exits','This exit keeps changing color. The dial shows what comes next, and when.'],
    ['alarm',501,'Alarm blocks','The clock counts your moves. Get the block out before it reaches zero, or the level is lost.'],
    ['dark',551,'Lights out','The lantern follows your finger, and each exit has a small glow of its own.'],
    ['rainbow',601,'Rainbow blocks','They can leave by an exit of any color.'],
    ['tied',651,'Tied blocks','Two blocks on one rope move together until one of them leaves.'],
    ['padlock',701,'Padlocked exits','The padlock opens when its key block has left through another exit.'],
    ['dolls',751,'Nesting dolls','Three colors, one inside the other. Every exit takes off one.'],
    ['bigcrate',801,'Big crates','A big crate hides several blocks at once.'],
    ['gold',851,'Golden blocks','Every golden block you send out pays ' + GOLD + ' coins when you win.'],
    ['misty',901,'Steamed-up exits','Steam hides the exits. Wipe it away with your finger.']].map(([id, level, name, text]) => ({id, level, name, text}));
  const byId = new Map(KINDS.map(k => [k.id, k])), at = n => KINDS.find(k => k.level === n) ?? null, known = n => KINDS.filter(k => k.level <= n);

  // ----- the little scenes: a bench of five by two squares, and four and a half seconds to make the point -----
  const S = 64, LOOP = 4600, B = {x:0, y:0, s:S, w:5*S, h:2*S, columns:5, rows:2}, k = (t, a, b) => soft((t-a)/(b-a)), gate = (id, color, side, start, span = 1) => ({id, color, side, start, span});
  const block = (g, p, x, y, st = {}) => { const q = {id:'x', column:0, row:0, ...p}; D.piece(g, q, workshopGeometry.occupiedCells(q, workshopCampaignData.shapes), S, x*S, y*S, st); };
  const G = {rr:gate('a','red','right',0), br:gate('b','blue','right',1), gr:gate('c','green','right',1), bl:gate('d','blue','left',1), yl:gate('e','yellow','left',0), rl:gate('f','red','left',0), gl:gate('h','green','left',1)};
  const R = {color:'red', shape:'h2'}, away = (g, t, a, b, color = 'green', y = 1, st) => { if (t < b) block(g, {color, shape:'o'}, 3+3.2*k(t, a, b), y, st); };
  const finger = (g, x, y, t, a) => { const u = (t-a)/.5; if (u < -.5 || u > 1) return; g.save(); g.globalAlpha = u < 0 ? 1+u*2 : 1-u; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x*S, y*S, 14+34*Math.max(0, u), 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x*S, y*S, 13, 0, 7); g.fill(); g.restore(); };
  // Each: the exits, what lies under the blocks, the blocks, and what goes on top. t runs in seconds.
  const SCENES = {
    move:{gates:[G.rr, G.bl], blocks(g, t) { if (t < 2) block(g, R, 5.4*k(t, .5, 1.9), 0); if (t < 3.8) block(g, {color:'blue', shape:'h2'}, 3-5.4*k(t, 2.2, 3.6), 1); }},
    // red bumps into green, which has to slide down out of its way before red can leave: no block ever passes through another
    arrows:{gates:[G.rr], blocks(g, t) { block(g, {...R, movement:'horizontal'}, k(t, .4, 1)-k(t, 1.2, 1.6)+5.4*k(t, 2.7, 4), 0); block(g, {color:'green', shape:'o', movement:'vertical'}, 3, k(t, 1.8, 2.4)); }},
    ice:{gates:[G.rl, G.gr], blocks(g, t) { const left = t < 1.2 ? 2 : t < 2.4 ? 1 : 0; if (t < 1.3) away(g, t, .5, 1.2); else away(g, t, 1.6, 2.4); if (t < 1.3) block(g, {color:'green', shape:'o'}, 2, 1); block(g, R, .5-3.4*k(t, 2.9, 4), 0, {thaw:left}); }},
    shutter:{gates:[G.rr, G.gr], blocks(g, t) { away(g, t, .5, 1.4); block(g, R, .6+5*k(t, 2.4, 3.7), 0); }, top(g, t) { const open = k(t, 1.4, 2); D.shutter(g, G.rr, B, open < .02 ? 1 : 0, open); }},
    crate:{gates:[G.bl, G.gr], blocks(g, t) { away(g, t, .5, 1.4); if (t > 1.4) block(g, {color:'blue', shape:'h2'}, .05-2.9*k(t, 2.6, 3.8), 1); }, top(g, t) { const c = {column:0, row:0, width:2, height:2}; if (t < 1.4) D.crate(g, B, {...c, left:1}); else if (t < 2.1) D.crateBreak(g, B, c, (t-1.4)/.7); }},
    screw:{gates:[G.rr], blocks(g, t) { if (t < 1.7) block(g, {color:'red', shape:'o', driver:true}, 3+3.2*k(t, .6, 1.6), 0); block(g, {...R, screwed:true}, .5+5.2*k(t, 2.5, 3.9), 0, {screwed:t < 1.8}); }},
    keys:{gates:[G.rl, G.gr], blocks(g, t) { if (t < 1.7) block(g, {color:'green', shape:'o', keyId:'k'}, 3+3.2*k(t, .6, 1.6), 1); block(g, {...R, lockId:'k'}, .5-3.4*k(t, 2.5, 3.8), 0, {locked:t < 1.8}); }},
    shell:{gates:[G.rr, G.bl], blocks(g, t) { if (t < 1.7) block(g, {color:'red', shape:'h2', inner:'blue'}, 3*k(t, .5, 1.5), 0); else block(g, {color:'blue', shape:'h2'}, 3-5.6*k(t, 2.6, 4), k(t, 1.9, 2.4)); }},
    posts:{gates:[G.rr], under:g => X.post(g, S, 2*S, 0), blocks(g, t) { const u = k(t, .5, 1), v = k(t, 1.1, 2), w = k(t, 2.1, 2.6); block(g, {color:'red', shape:'o'}, .5+3*v+2.2*k(t, 2.7, 3.5), u-w); }},
    bonus:{gates:[G.rr], blocks(g, t) { block(g, {...R, bonus:8}, .8+4.8*k(t, .7, 2), 0); }, top(g, t) { const u = clamp((t-2)/1.6); if (u > 0 && u < 1) { g.globalAlpha = Math.min(1, 3*(1-u)); D.text(g, '+8 seconds', 2.5*S, 1.35*S-u*34, 44, '#ffd65c'); g.globalAlpha = 1; } }},
    wrap:{gates:[G.rl, G.gr], blocks(g, t) { away(g, t, .5, 1.4); block(g, R, .8+.5*Math.sin(clamp(t/1.4)*Math.PI)-3.6*k(t, 2.4, 3.8), 0, {wrap:t < 1.4 ? 1 : 0}); }},
    order:{gates:[G.rr, G.gr], blocks(g, t) { if (t < 2) block(g, {color:'green', shape:'h2', order:1}, .8+4.8*k(t, .6, 1.8), 1, {next:true}); block(g, {...R, order:2}, .8+4.8*k(t, 2.4, 3.7), 0, {next:t > 1.8}); }},
    paint:{gates:[G.gr], under:(g, t) => X.pot(g, S, 2*S, S, 'green', t*1000), blocks(g, t) { const u = k(t, .5, 1.5), done = t > 1.5; block(g, done ? {color:'green', shape:'o'} : {color:'wood', shape:'o', raw:true}, 2*u+3.4*k(t, 2.4, 3.6), 1); }, top(g, t) { if (t > 1.5 && t < 2.1) X.splash(g, S, 2*S, S, 'green', (t-1.5)/.6); }},
    turns:{gates:[G.rr], blocks(g, t) { const u = k(t, 1, 1.35); if (t < 1.35) { g.save(); g.translate(1*S, .5*S+.5*S); g.rotate(u*Math.PI/2); g.translate(-1*S, -1*S); block(g, {color:'red', shape:'v2', turns:true}, .5, 0); g.restore(); } else block(g, {color:'red', shape:'h2', turns:true}, .03+5.4*k(t, 2.4, 3.7), .5-.5*k(t, 1.6, 2.2)); }, top(g, t) { finger(g, 1, 1, t, .9); }},
    button:{gates:[G.rr], under(g, t) { X.button(g, S, S, S, t > 1.4 ? 1 : 0); const d = k(t, 1.4, 1.9); X.barrier(g, S, 3*S, 0, d, 'y'); X.barrier(g, S, 3*S, S, d, 'y'); }, blocks(g, t) { block(g, {color:'green', shape:'o'}, k(t, .5, 1.4), 1); block(g, {color:'red', shape:'o'}, 1.6+3.8*k(t, 2.3, 3.6), 0); }},
    ratchet:{gates:[G.rr], under(g, t) { X.ratchet(g, S, 2*S, 0, 'right', t*1000); X.ratchet(g, S, 2*S, S, 'right', t*1000); }, blocks(g, t) { block(g, {color:'red', shape:'o'}, .3+5.2*k(t, .6, 2.2), 0); if (t > .2) block(g, {color:'green', shape:'o'}, 3.4-.4*Math.abs(Math.sin(clamp((t-2.4)/1.4)*Math.PI*2)), 1); }},
    swap:{gates:t => [{...G.rr, color:t%4.6 < 2.3 ? 'blue' : 'red'}], blocks(g, t) { block(g, R, .8+2*k(t, .6, 1.4)+3*k(t, 2.6, 3.6), 0); }, top(g, t) { const f = t%4.6, blue = f < 2.3; X.turner(g, G.rr, B, blue ? 'blue' : 'red', blue ? 'red' : 'blue', 1-(f%2.3)/2.3, t*1000); }},
    alarm:{gates:[G.rr], blocks(g, t) { const n = t < 1 ? 3 : t < 2 ? 2 : 1; block(g, {color:'green', shape:'o'}, 3.2, 1-k(t, .6, 1)*0); block(g, {...R, alarm:3}, .5+.8*k(t, 1.5, 2)+4.4*k(t, 2.7, 3.7), 0, {alarm:n}); }, top(g, t) { finger(g, 3.7, 1.5, t, .7); }},
    dark:{gates:[G.rr, G.bl], blocks(g, t) { block(g, R, .4+5.2*k(t, 1, 3), 0); block(g, {color:'blue', shape:'o'}, 1.5, 1); }, top(g, t) { const x = 1.4+5.2*k(t, 1, 3); X.dark(g, B, [Math.min(4.6, x)*S, .5*S], [G.rr, G.bl], t*1000, gt => gt.color); }},
    rainbow:{gates:[G.yl, G.gr], blocks(g, t) { if (t < 2.1) block(g, {color:'rainbow', shape:'h2'}, 1.5-4*k(t, .7, 2), 0); else block(g, {color:'rainbow', shape:'h2'}, .6+5*k(t, 2.7, 4), 1); }},
    tied:{gates:[G.rr], blocks(g, t) { const d = 2.6*k(t, .6, 1.7), e = 2.4*k(t, 2.2, 3.1), one = 1.4+d, two = .4+d*.98; block(g, {color:'green', shape:'o', tied:'r'}, two, 1); block(g, {color:'red', shape:'o', tied:'r'}, one+e, 0); if (t < 2.5) X.rope(g, S, [(one+.5)*S, .5*S], [(two+.5)*S, 1.5*S], 0); }},
    padlock:{gates:[G.rr, G.gr], blocks(g, t) { if (t < 1.6) block(g, {color:'green', shape:'o', keyId:'k'}, 2.6+3.4*k(t, .5, 1.5), 1); block(g, R, .5+5.2*k(t, 2.5, 3.9), 0); }, top(g, t) { const o = k(t, 1.6, 2.2); if (o < 1) X.padlock(g, G.rr, B, o); }},
    dolls:{gates:[G.rr, G.bl, {...G.gr, side:'top', start:2, span:1}], blocks(g, t) { if (t < 1.4) block(g, {color:'red', shape:'o', inner:'blue', core:'green'}, 1.5+2.5*k(t, .4, 1.2), 0); else if (t < 2.9) block(g, {color:'blue', shape:'o', inner:'green'}, 4-4*k(t, 1.6, 2.7), k(t, 1.5, 2)); else block(g, {color:'green', shape:'o'}, 2*k(t, 3, 3.5), 1-2.6*k(t, 3.5, 4.4)); }},
    bigcrate:{gates:[G.rl, G.gr], blocks(g, t) { away(g, t, .5, 1.4); if (t > 1.4) { block(g, R, .05-2.9*k(t, 2.8, 4), 0); block(g, {color:'blue', shape:'h3'}, 0, 1); } }, top(g, t) { const c = {column:0, row:0, width:3, height:2}; if (t < 1.4) D.crate(g, B, {...c, left:1}); else if (t < 2.1) D.crateBreak(g, B, c, (t-1.4)/.7); }},
    gold:{gates:[G.rr], blocks(g, t) { block(g, {...R, gold:true}, .8+4.8*k(t, .7, 2), 0); }, top(g, t) { const u = clamp((t-2)/1.6); if (u > 0 && u < 1) { g.globalAlpha = Math.min(1, 3*(1-u)); D.text(g, '+' + GOLD + ' coins', 2.5*S, 1.35*S-u*34, 44, '#ffd65c'); g.globalAlpha = 1; } }},
    misty:{gates:[G.rr, G.gr, G.bl], blocks(g, t) { block(g, R, .8, 0); }, top(g, t) { const seen = new Map([['a', t > 1.2 ? 1e4+1200 : -1e9], ['c', t > 1.8 ? 1e4+1800 : -1e9]]); X.mist(g, B, [G.rr, G.gr, G.bl], 1e4+t*1000, seen); if (t > .7 && t < 2.3) finger(g, 5.1, .2+1.3*k(t, 1, 1.9), t, t-.05); }}};
  // The scene in a box `w` wide with its middle at (x, y).
  const BOX = [560, 250];
  function scene(g, id, x, y, w, now, calm) {
    const s = SCENES[id], t = calm ? 1.1 : now%LOOP/1000, z = w/BOX[0], gates = typeof s.gates === 'function' ? s.gates(t) : s.gates; g.save(); g.translate(x, y); g.scale(z, z); g.translate(-B.w/2, -B.h/2); D.frame(g, B, false); const tile = D.tile(S, false); for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) g.drawImage(tile, a*S, b*S); s.under?.(g, t);
    for (const gt of gates) D.gateFloor(g, gt, B, {dim:false, pull:0}); g.save(); D.openings(g, gates, B); g.clip(); s.blocks(g, t); g.restore(); for (const gt of gates) D.gateLip(g, gt, B, {dim:false, pull:0}); s.top?.(g, t); g.restore();
  }
  // In a dialog: the scene plays on a canvas of its own until the dialog closes.
  let show = null;
  function start(canvas, id, {calm = false} = {}) { stop(); const s = show = {}, dpr = Math.min(3, devicePixelRatio || 1), w = canvas.clientWidth || 300, h = canvas.clientHeight || 134, t0 = performance.now(), g = canvas.getContext('2d'); canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); const step = () => { if (show !== s) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); scene(g, id, w/2, h/2, Math.min(w, h*BOX[0]/BOX[1]), performance.now()-t0, calm); requestAnimationFrame(step); }; step(); }
  function stop() { show = null; }

  // ----- the guide: every kind she has met, and a few words about hearts, stars and prizes -----
  function create(env) {
    const {save, button, H, F, sfx, now, calm, go, C} = env, g = env.g, scroll = T.scroller(now, calm), HIGH = 356, Y0 = () => F.extra()*.2+196; let back = 'map';
    const RH = 186, RULES = () => [['Stars', 'Every level starts with three. Each item you use costs one, and running out of time costs the last.'], ['Hearts', 'Losing a level, or leaving it half played, costs a heart. All five come back every morning, or sooner with love.'], ['Starting over', 'Restart puts every block back, but the clock keeps running.'], ['Wheel spins', 'One for every ten levels you finish.'], ['Toy hunt', 'Win a new level with every star and the card gets one; a lost star or level takes one off. Three scratch a square. Scratch cards beside the track give more. Six cars and two buttons open the chest.'], ['Toys', 'Three in every treasure chest, three for a whole world with every star, and limited ones from events.'], ['Hard levels', 'From level 61 on, one in every ten is a hard one. It says so on the map and pays double coins.'], ['On the blocks', 'Every month something hides on the blocks. Send them home for prizes, and for a golden toy at 600. The shining one counts three while half the time is left.'], ['Daily puzzle', 'A new one every day from level 31 on. It never costs a heart, pays 100 coins and a scratch, and two for every fifth one.'], ['Outfit shop', 'Four things to wear, others every day. Tap your coins on the map.']];
    const list = () => known(save().current());
    function enter(_, from) { back = from ?? 'map'; scroll.pos = 0; F.clear(); }
    function card(y, h) { F.shadowed('guide'+Math.round(h), [40,0,944,h], q => { q.fillStyle = '#8c5a34'; D.round(q, 40, 0, 944, h, 32); q.fill(); q.shadowColor = 'transparent'; const v = q.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#fff6e2'); v.addColorStop(1, '#efd9b0'); q.fillStyle = v; D.round(q, 43, 2, 938, h-8, 30); q.fill(); }, 18, 9, 0, y); }
    function draw() {
      F.backdrop('#1d7a5c'); scroll.step(); const kinds = list(), rules = RULES(), y0 = Y0(), view = H()-y0, top = 30+rules.length*RH; scroll.max = top+kinds.length*(HIGH+22)+60-view; g.save(); g.beginPath(); g.rect(-2600, y0-20, 6224, view+30); g.clip(); g.translate(0, y0-scroll.pos);
      rules.forEach(([name, text], i) => { const y = 10+i*RH; if (y-scroll.pos > view || y-scroll.pos < -RH-10) return; card(y, RH-16); F.ink(name, 84, y+RH/2-9, 36, '#a3400a', 'left'); F.wrap(text, 30, 600).forEach((line, j, all) => F.ink(line, 330, y+RH/2-9+(j-(all.length-1)/2)*37, 30, '#4a2208', 'left')); });
      kinds.forEach((kind, i) => { const y = top+i*(HIGH+22); if (y-scroll.pos > view || y-scroll.pos < -HIGH-20) return; card(y, HIGH); scene(g, kind.id, 300, y+HIGH/2-4, 470, now(), calm()); F.fitText(kind.name, 566, y+76, 42, 380, '#a3400a', 'left'); F.wrap(kind.text, 32, 380).forEach((line, j) => F.ink(line, 566, y+134+j*41, 32, '#4a2208', 'left')); }); g.restore(); F.header('How to Play', false);
    }
    const place = () => button('Back', 64, 16+F.extra()*.2, 108, 108, () => { sfx('close'); go(back); });
    return {enter, draw, place, scroll, down:(x, y) => scroll.down(y), move:(x, y) => scroll.move(y), up:() => scroll.up(), wheel:d => scroll.nudge(d), get state() { return {kinds:list().length}; }};
  }
  return {create, KINDS, kind:id => byId.get(id), at, known, scene, start, stop, GOLD, LOOP};
})();
