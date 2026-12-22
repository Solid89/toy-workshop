/* Progression, stars, hearts, coins and tools on top of the versioned save, plus the map's extras: the daily gift,
   the prize wheel, the toy hunt, the bookshelf and the good deeds. Pure rules; storage, the date and the dice are injected.
   Every change is one commit, made before anything is shown, so closing the page never loses or repeats a prize. */
const workshopCampaign = (() => {
  const saves = typeof workshopSaves !== 'undefined' ? workshopSaves : require('../saves.js');
  const LAST = 100, GIFT = {coins:500, freeze:3, hammer:3, sand:3}, HEARTS = saves.HEARTS;
  const PRICE = {freeze:300, hammer:500, sand:400};
  const BONUS = 25;
  // Every level starts with three stars. Each item used costs one; the last only falls when time runs out.
  const rate = (items = 0) => Math.max(1, 3 - items);
  const id = n => 'level-' + String(n).padStart(3,'0');
  // A week of gifts, then round again.
  const GIFTS = [['coins',100],['freeze',1],['coins',150],['sand',1],['coins',200],['hammer',1],['play',1]];
  // The wheel's slices in order round the rim, with how likely each is.
  const SLICES = [['coins',50,20],['freeze',1,12],['coins',100,15],['sand',1,12],['coins',25,17],['hammer',1,9],['play',1,5],['coins',250,3]];
  // Each is worth one spin a day, on top of the free one.
  const GOALS = [{id:'wins', need:3, text:'Finish 3 levels'}, {id:'stars', need:2, text:'Keep all 3 stars twice'}, {id:'clears', need:40, text:'Clear 40 blocks'}];
  // The toy hunt hides exactly one chest's worth of toys: three cars, three more, and two buttons.
  // Plays are scarce: one for every fifth level, now and then one from the wheel or the week's last gift. Each scratches four squares.
  const SQUARES = 16, CARS = 6, BUTTONS = 2, PLAY_EVERY = 5, SCRATCHES = 4;
  const SHELVES = [
    {id:'critters', name:'Clay Critters', reward:'hammer', items:[['duck','Duck'],['turtle','Turtle'],['bunny','Bunny'],['elephant','Elephant']]},
    {id:'rides', name:'Little Rides', reward:'freeze', items:[['rocket','Rocket'],['sailboat','Sailboat'],['train','Train'],['balloon','Balloon']]},
    {id:'treats', name:'Sweet Treats', reward:'sand', items:[['cupcake','Cupcake'],['donut','Donut'],['icecream','Ice cream'],['lollipop','Lollipop']]}];
  const SHELF_PRIZE = 3, SPARE_CHEST = 200;
  function layout(seed) {                                     // the same seed always hides the same toys
    return shuffle([...Array(CARS).fill('car'), ...Array(BUTTONS).fill('button'), ...Array(SQUARES-CARS-BUTTONS).fill(null)], dice(seed));
  }
  // Good deeds for her husband, on the honor code: she taps when it is done and is paid at once. Three cards are open at a time, one
  // paying hearts, one coins, one a tool; a done card makes way for the next until the day's share is used up. `say` offers words to text.
  const DEEDS = [
    {pays:'heart', amount:1, daily:10, tasks:[
      {id:'text-why', text:'Tell him one reason you love him', say:['I was just thinking about why I love you. I always feel safe with you.','One of the many reasons I love you: nobody makes me laugh like you do.','You have such a good heart. It is one of the reasons I love you.']},
      {id:'text-thanks', text:'Thank him for something he does', say:['Thank you for everything you do for us. I see it, and I am so grateful.','I don’t say it enough: thank you for taking such good care of me.','Just a thank you for being you. My days are better because of you.']},
      {id:'text-memory', text:'Remind him of a favorite memory', say:['Remember our first date? I still smile when I think about it.','I was just thinking about the day we met. Best day ever.','What is your favorite memory of us? Mine keeps changing, we have so many.']},
      {id:'text-miss', text:'Let him know you miss him', say:['I miss you. Hurry home to me.','Thinking of you right now. I can’t wait to see you.','The house is too quiet without you.']},
      {id:'text-proud', text:'Tell him you are proud of him', say:['I am so proud of you. I hope you know that.','I see how hard you work, and I am proud to be your wife.','You inspire me. I am proud of the man you are.']},
      {id:'text-flirt', text:'Send him something flirty', say:['You looked really good today. Just saying.','I would marry you all over again.','I have a crush on you. Still.']},
      {id:'text-date', text:'Ask him out on a date', say:['Are you free this weekend? I would like to take my husband on a date.','You, me, dinner. What do you say?','Date night soon? You pick the food, I pick the movie.']},
      {id:'text-day', text:'Ask how his day is going', say:['How is your day going? I am thinking about you.','What was the best part of your day so far?','Anything I can do to make your day easier?']},
      {id:'hug', text:'Hug him for ten whole seconds'}, {id:'kiss', text:'Kiss him for no reason at all'}, {id:'eyes', text:'Look him in the eyes and say I love you'}, {id:'proud', text:'Tell him what you admire about him'}]},
    {pays:'coins', amount:100, daily:5, tasks:[
      {id:'compliment', text:'Give him a compliment out loud'}, {id:'listen', text:'Ask about his day and just listen'}, {id:'hand', text:'Hold his hand for a while'}, {id:'laugh', text:'Make him laugh'}, {id:'song', text:'Play him a song that makes you think of him'},
      {id:'photo', text:'Show him a photo of you two that you love'}, {id:'dream', text:'Ask him what he is looking forward to'}, {id:'cuddle', text:'Cuddle up with him on the couch'}, {id:'show', text:'Let him pick what you watch tonight'}, {id:'greet', text:'Meet him at the door with a smile'}]},
    {pays:'tool', amount:1, daily:3, tasks:[
      {id:'note', text:'Hide a love note where he will find it'}, {id:'drink', text:'Bring him his favorite drink'}, {id:'rub', text:'Give him a shoulder rub'}, {id:'snack', text:'Surprise him with a snack he loves'}, {id:'dance', text:'Dance with him for one whole song'},
      {id:'walk', text:'Go for a walk together'}, {id:'meal', text:'Make his favorite meal'}, {id:'list', text:'Write down three things you love about him and give it to him'}, {id:'brag', text:'Tell someone how great he is while he can hear it'}]}];
  const dice = seed => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; };
  const shuffle = (list, roll) => { const a = [...list]; for (let i = a.length-1; i > 0; i--) { const j = Math.floor(roll()*(i+1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // The day decides which deeds are offered and in what order.
  const offered = (day, row) => { const roll = dice([...day].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, row+1)), d = DEEDS[row], tools = shuffle(['freeze','sand','hammer'], roll); return shuffle(d.tasks, roll).slice(0, d.daily).map((t, i) => ({...t, pays:d.pays === 'tool' ? tools[i%3] : d.pays, amount:d.amount})); };
  const localDay = () => { const d = new Date(), two = v => String(v).padStart(2,'0'); return d.getFullYear() + '-' + two(d.getMonth()+1) + '-' + two(d.getDate()); };
  function open(storage, {today = localDay, random = Math.random} = {}) {
    const api = saves.open(storage), kit = s => { s.coins = GIFT.coins; s.inventory = {freeze:GIFT.freeze, hammer:GIFT.hammer, sand:GIFT.sand}; return s; };
    // A brand-new save gets a starter kit, written once. Every new day brings all hearts back and a fresh list of deeds.
    function state() { const s = api.load().state, day = today(), late = s.love.day !== day; if (s.revision === 0) kit(s); else if (!late) return s; if (late) { s.love = {day, done:[]}; s.hearts = HEARTS; } return api.commit(s); }
    const current = () => Math.min(LAST, state().completedThrough + 1);
    const unlocked = n => Number.isInteger(n) && n >= 1 && n <= LAST && n <= state().completedThrough + 1;
    const reward = n => n % 10 === 0 ? 150 : 50;
    const give = (s, kind, amount) => { if (kind === 'coins') s.coins += amount; else if (kind === 'play') s.hunt.plays += amount; else if (kind === 'heart') s.hearts = Math.min(HEARTS, s.hearts+amount); else s.inventory[kind] += amount; };
    // A new day brings a free spin and fresh goals.
    const roll = s => { const day = today(); if (s.wheel.day === day) return false; s.wheel = {day, spins:s.wheel.spins+1, wins:0, stars:0, clears:0}; return true; };
    // Only the next unfinished level advances and pays, in one commit, so nothing is awarded twice.
    // The bonus for finishing without items is also paid once per level, on any play.
    function win(n, moves, items = 0, cleared = 0) {
      if (!unlocked(n) || !Number.isSafeInteger(moves) || moves < 1) throw Error('Level is locked');
      const s = state(), key = id(n), first = n === s.completedThrough + 1, best = s.practiceBestMoves[key], stars = rate(items), had = s.stars[key] ?? 0;
      const perfect = !items, bonus = perfect && !s.perfect[key] ? BONUS : 0, coins = first ? reward(n) : 0;
      if (first) s.completedThrough = n;
      s.coins += coins + bonus;
      if (perfect) s.perfect = {...s.perfect, [key]:1};
      if (best === undefined || moves < best) s.practiceBestMoves = {...s.practiceBestMoves, [key]:moves};
      if (stars > had) s.stars = {...s.stars, [key]:stars};
      const plays = first && n % PLAY_EVERY === 0 ? 1 : 0; s.hunt.plays += plays;
      roll(s); let spins = 0; const gain = {wins:1, stars:stars === 3 ? 1 : 0, clears:cleared};
      for (const goal of GOALS) { const was = s.wheel[goal.id]; s.wheel[goal.id] = Math.min(goal.need, was + gain[goal.id]); if (was < goal.need && s.wheel[goal.id] === goal.need) spins++; }
      s.wheel.spins += spins; api.commit(s);
      return {coins, bonus, first, stars, plays, spins};
    }
    // Running out of time costs a heart.
    function lose() { const s = state(); if (s.hearts > 0) { s.hearts--; api.commit(s); } return s.hearts; }
    // The three open deeds, or null where today's share is done. A deed for a heart waits while all hearts are there.
    const deeds = () => { const s = state(); return DEEDS.map((_, row) => offered(s.love.day, row).find(t => !s.love.done.includes(t.id)) ?? null); };
    function deed(id) { const t = deeds().find(d => d?.id === id), s = state(); if (!t || (t.pays === 'heart' && s.hearts >= HEARTS)) return null; s.love.done.push(id); give(s, t.pays, t.amount); api.commit(s); return [t.pays, t.amount]; }
    function spend(tool) {
      const s = state();
      if (!(tool in PRICE) || s.inventory[tool] < 1) return false;
      s.inventory[tool]--; api.commit(s); return true;
    }
    function buy(tool) {
      const s = state();
      if (!(tool in PRICE) || s.coins < PRICE[tool]) return false;
      s.coins -= PRICE[tool]; s.inventory[tool]++; api.commit(s); return true;
    }
    function setting(name, value) { const s = state(); s.settings = {...s.settings, [name]:value}; api.commit(s); }
    function reset() { const s = state(); api.commit(kit({...saves.defaults(), revision:s.revision, settings:s.settings})); }

    // ----- daily gift -----
    const giftReady = () => state().daily.day !== today();
    const nextGift = () => GIFTS[state().daily.count % GIFTS.length];
    function claimGift() { const s = state(); if (s.daily.day === today()) return null; const gift = GIFTS[s.daily.count % GIFTS.length]; give(s, ...gift); s.daily = {day:today(), count:s.daily.count+1}; api.commit(s); return gift; }

    // ----- prize wheel -----
    function wheel() { let s = state(); if (roll(s)) s = api.commit(s); return s.wheel; }
    function spin() {
      const s = state(); roll(s); if (s.wheel.spins < 1) return null;
      let left = random()*SLICES.reduce((sum, x) => sum + x[2], 0), i = 0; while (i < SLICES.length-1 && (left -= SLICES[i][2]) >= 0) i++;
      s.wheel.spins--; give(s, SLICES[i][0], SLICES[i][1]); api.commit(s); return i;
    }

    const wheelFresh = () => state().wheel.day !== today();     // a free spin waits, though the day has not been opened yet

    // ----- toy hunt -----
    const deal = s => { s.hunt = {...s.hunt, seed:1 + Math.floor(random()*0xfffffffe), open:0}; };
    const found = h => layout(h.seed).reduce((n, toy, i) => { if (toy && h.open >> i & 1) n[toy]++; return n; }, {car:0, button:0});
    function hunt() { let s = state(); if (!s.hunt.seed) { deal(s); s = api.commit(s); } const n = found(s.hunt); return {...s.hunt, scratches:s.hunt.plays*SCRATCHES+s.hunt.left, cells:layout(s.hunt.seed), found:n, ready:n.car === CARS && n.button === BUTTONS}; }
    function scratch(i) {
      const h = hunt(); if (!Number.isInteger(i) || i < 0 || i >= SQUARES || h.open >> i & 1 || h.scratches < 1 || h.ready) return null;
      const s = state(); if (!s.hunt.left) { s.hunt.plays--; s.hunt.left = SCRATCHES; } s.hunt.left--; s.hunt.open |= 1 << i; api.commit(s); return {toy:h.cells[i], ...hunt()};
    }
    const chestReady = () => { const h = state().hunt, n = h.seed ? found(h) : {}; return n.car === CARS && n.button === BUTTONS; };
    // Always a collectible that is not on the shelf yet, for the first shelf with gaps, so each new one brings that shelf's prize closer. A full set pays its item at once.
    function openChest() {
      if (!hunt().ready) return null; const s = state(), gaps = SHELVES.map(q => ({...q, left:q.items.filter(([k]) => !s.shelf[k])})).filter(q => q.left.length); let got;
      if (!gaps.length) { give(s, 'coins', SPARE_CHEST); got = {coins:SPARE_CHEST}; }
      else { const pool = gaps[0].left, item = pool[Math.floor(random()*pool.length)][0], shelf = SHELVES.findIndex(q => q.items.some(([k]) => k === item));
        s.shelf = {...s.shelf, [item]:1}; got = {item, shelf, name:SHELVES[shelf].items.find(([k]) => k === item)[1]};
        if (SHELVES[shelf].items.every(([k]) => s.shelf[k])) { got.reward = [SHELVES[shelf].reward, SHELF_PRIZE]; give(s, ...got.reward); } }
      s.hunt.chests++; deal(s); api.commit(s); return got;
    }
    return {state, current, unlocked, reward, win, lose, deeds, deed, spend, buy, setting, reset, giftReady, nextGift, claimGift, wheel, wheelFresh, spin, hunt, scratch, chestReady, openChest};
  }
  return {open, LAST, PRICE, GIFT, BONUS, HEARTS, GIFTS, SLICES, GOALS, SHELVES, SHELF_PRIZE, SPARE_CHEST, CARS, BUTTONS, PLAY_EVERY, SCRATCHES, DEEDS, id, rate, layout};
})();
if (typeof module !== 'undefined') module.exports = workshopCampaign;
