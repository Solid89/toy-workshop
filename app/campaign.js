/* Progression, stars, hearts, coins and tools on top of the versioned save, plus the map's extras: the daily gift,
   the prize wheel, the toy hunt and the bookshelf. Pure rules; storage, the date and the dice are injected.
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
  const GIFTS = [['coins',100],['freeze',1],['coins',150],['sand',1],['coins',200],['hammer',1],['coins',300]];
  // The wheel's slices in order round the rim, with how likely each is.
  const SLICES = [['coins',50,20],['freeze',1,12],['coins',100,15],['sand',1,12],['coins',25,17],['hammer',1,9],['coins',75,12],['coins',250,3]];
  // Each is worth one spin a day, on top of the free one.
  const GOALS = [{id:'wins', need:3, text:'Finish 3 levels'}, {id:'stars', need:2, text:'Keep all 3 stars twice'}, {id:'clears', need:40, text:'Clear 40 blocks'}];
  // The toy hunt hides exactly one chest's worth of toys: three cars, three more, and two buttons.
  const SQUARES = 16, CARS = 6, BUTTONS = 2;
  const SHELVES = [
    {id:'critters', name:'Clay Critters', reward:'hammer', items:[['duck','Duck'],['turtle','Turtle'],['bunny','Bunny'],['elephant','Elephant']]},
    {id:'rides', name:'Little Rides', reward:'freeze', items:[['rocket','Rocket'],['sailboat','Sailboat'],['train','Train'],['balloon','Balloon']]},
    {id:'treats', name:'Sweet Treats', reward:'sand', items:[['cupcake','Cupcake'],['donut','Donut'],['icecream','Ice cream'],['lollipop','Lollipop']]}];
  const SHELF_PRIZE = 3, SPARE_CHEST = 200;
  function layout(seed) {                                     // the same seed always hides the same toys
    let s = seed >>> 0 || 1; const roll = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
    const cells = [...Array(CARS).fill('car'), ...Array(BUTTONS).fill('button'), ...Array(SQUARES-CARS-BUTTONS).fill(null)];
    for (let i = cells.length-1; i > 0; i--) { const j = Math.floor(roll()*(i+1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    return cells;
  }
  const localDay = () => { const d = new Date(), two = v => String(v).padStart(2,'0'); return d.getFullYear() + '-' + two(d.getMonth()+1) + '-' + two(d.getDate()); };
  function open(storage, {today = localDay, random = Math.random} = {}) {
    const api = saves.open(storage), kit = s => { s.coins = GIFT.coins; s.inventory = {freeze:GIFT.freeze, hammer:GIFT.hammer, sand:GIFT.sand}; return s; };
    // A brand-new save gets a starter kit, written once.
    function state() { const s = api.load().state; return s.revision === 0 ? api.commit(kit(s)) : s; }
    const current = () => Math.min(LAST, state().completedThrough + 1);
    const unlocked = n => Number.isInteger(n) && n >= 1 && n <= LAST && n <= state().completedThrough + 1;
    const reward = n => n % 10 === 0 ? 150 : 50;
    const give = (s, kind, amount) => { if (kind === 'coins') s.coins += amount; else s.inventory[kind] += amount; };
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
      const plays = (first ? 1 : 0) + (stars === 3 && had < 3 ? 1 : 0); s.hunt.plays += plays;
      roll(s); let spins = 0; const gain = {wins:1, stars:stars === 3 ? 1 : 0, clears:cleared};
      for (const goal of GOALS) { const was = s.wheel[goal.id]; s.wheel[goal.id] = Math.min(goal.need, was + gain[goal.id]); if (was < goal.need && s.wheel[goal.id] === goal.need) spins++; }
      s.wheel.spins += spins; api.commit(s);
      return {coins, bonus, first, stars, plays, spins};
    }
    // Running out of time costs a heart.
    function lose() { const s = state(); if (s.hearts > 0) { s.hearts--; api.commit(s); } return s.hearts; }
    function refill() { const s = state(); s.hearts = HEARTS; api.commit(s); }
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
    function hunt() { let s = state(); if (!s.hunt.seed) { deal(s); s = api.commit(s); } const n = found(s.hunt); return {...s.hunt, cells:layout(s.hunt.seed), found:n, ready:n.car === CARS && n.button === BUTTONS}; }
    function scratch(i) {
      const h = hunt(); if (!Number.isInteger(i) || i < 0 || i >= SQUARES || h.open >> i & 1 || h.plays < 1 || h.ready) return null;
      const s = state(); s.hunt.plays--; s.hunt.open |= 1 << i; api.commit(s); return {toy:h.cells[i], ...hunt()};
    }
    const chestReady = () => { const h = state().hunt, n = h.seed ? found(h) : {}; return n.car === CARS && n.button === BUTTONS; };
    // Always a collectible that is not on the shelf yet, usually for the first shelf with gaps. A full set pays its item at once.
    function openChest() {
      if (!hunt().ready) return null; const s = state(), gaps = SHELVES.map(q => ({...q, left:q.items.filter(([k]) => !s.shelf[k])})).filter(q => q.left.length); let got;
      if (!gaps.length) { give(s, 'coins', SPARE_CHEST); got = {coins:SPARE_CHEST}; }
      else { const pool = random() < .7 ? gaps[0].left : gaps.flatMap(q => q.left), item = pool[Math.floor(random()*pool.length)][0], shelf = SHELVES.findIndex(q => q.items.some(([k]) => k === item));
        s.shelf = {...s.shelf, [item]:1}; got = {item, shelf, name:SHELVES[shelf].items.find(([k]) => k === item)[1]};
        if (SHELVES[shelf].items.every(([k]) => s.shelf[k])) { got.reward = [SHELVES[shelf].reward, SHELF_PRIZE]; give(s, ...got.reward); } }
      s.hunt.chests++; deal(s); api.commit(s); return got;
    }
    return {state, current, unlocked, reward, win, lose, refill, spend, buy, setting, reset, giftReady, nextGift, claimGift, wheel, wheelFresh, spin, hunt, scratch, chestReady, openChest};
  }
  return {open, LAST, PRICE, GIFT, BONUS, HEARTS, GIFTS, SLICES, GOALS, SHELVES, SHELF_PRIZE, SPARE_CHEST, CARS, BUTTONS, id, rate, layout};
})();
if (typeof module !== 'undefined') module.exports = workshopCampaign;
