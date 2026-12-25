/* Progress, stars, hearts, coins and tools on top of the versioned save, plus everything there is to win: toys for the bookcase,
   things for her portrait to wear, wheel spins, scratches, the treasure chest, timed events and good deeds. Pure rules; storage, the date and
   the dice are injected. Every change is one commit, made before anything is shown, so closing the page never loses or repeats a prize. */
const workshopCampaign = (() => {
  const node = typeof workshopSaves === 'undefined', saves = node ? require('../saves.js') : workshopSaves, events = node ? require('./events.js') : workshopEvents;
  const SHELVES = node ? require('./toys/shelves.json') : workshopToys, CLOTHES = node ? require('./avatar/avatar.json') : workshopWardrobe, WARDROBE = CLOTHES.names;
  const LAST = 1000, SECTION = 10, WORLD = 50, GIFT = {coins:500, freeze:3, hammer:3, sand:3}, HEARTS = saves.HEARTS;
  const PRICE = {freeze:300, hammer:500, sand:400}, TOOLS = Object.keys(PRICE), HINT = 600;   // the lightbulb is bought like a tool but is never a prize of the rounds
  const BONUS = 25;
  // Every level starts with three stars. Each item used costs one; the last only falls when time runs out.
  const rate = (items = 0) => Math.max(1, 3 - items);
  const id = n => 'level-' + String(n).padStart(3,'0'), worldOf = n => Math.ceil(n/WORLD), sectionOf = n => Math.ceil(n/SECTION), two = n => String(n).padStart(2,'0');
  // Ordinary toys are earned: three in every treasure chest, three for a whole world with every star, now and then one on the wheel. All the small
  // rewards along the way are scratches for the toy hunt, which is what leads to the chest.
  // A week of gifts, then round again.
  const GIFTS = [['coins',100],['scratch',1],['freeze',1],['coins',200],['sand',1],['hammer',1],['scratch',2]];
  // The wheel's slices in order round the rim, with how likely each is. The kind of prize won last is only a third as likely on the next spin. A spin is only won by finishing a section, so every slice is worth it.
  const SLICES = [['coins',300,16],['scratch',1,25],['freeze',2,13],['toy',1,6],['item',1,12],['hammer',2,11],['scratch',3,7],['sand',2,10]];
  // The toy hunt hides exactly one chest's worth of toys: three cars, three more, and two buttons. A play scratches one square, and STAMPS stars on
  // the hunt card win one: a new level with all three stars adds a star, a lost star or a lost level takes one off.
  const SQUARES = 16, CARS = 6, BUTTONS = 2, STAMPS = 3, CHEST_PRIZES = 1;
  // ----- toys -----
  const SHOP = SHELVES.filter(q => !q.kind), kindOf = k => SHELVES.filter(q => q.kind === k), SHELF_PRIZE = 3, SPARE = 200;   // SPARE: coins in place of a toy or a hat when she has them all
  const LOTS = [['scratch', 1], ['coins', 200], ['tool', 1], ['coins', 200]];   // what every LOT of an event's tokens wins, in turn
  // Four outfits a day in the shop, by what they are; the daily puzzle and what it pays.
  const TAGS = {ears:600, face:800, neck:800, hat:1200, body:1800}, GOODS = 4, PUZZLE_FROM = 30, PUZZLE = 100, PUZZLE_BIG = 5, CLEAN = 1, WORLD_TOYS = 3, RULES = 'goals-2';   // CLEAN: squares for a section with every star. RULES marks a save that is on the harder event goals
  // Losing the same level over and over quietly adds time: ten seconds for every third loss, thirty at most.
  const HELP = 3, MORE = 10, MOST = 30;
  const ORDER = 750;                                           // once half of an ordinary shelf is hers, its other toys can be ordered from the toymaker for coins
  const toyAt = new Map(SHELVES.flatMap((q, shelf) => q.items.map(([k, name], i) => [k, {id:k, name, shelf, i}]))), toy = k => toyAt.get(k);
  const reward = shelf => TOOLS[shelf%3];
  // ----- the wardrobe -----
  // The portrait is a woman or a man. Some things are only for one of them; each keeps a look of their own, so changing over loses nothing.
  const HERS = new Set(CLOTHES.women), HIS = new Set(CLOTHES.men), fits = (k, man) => !(man ? HERS : HIS).has(k);
  const FREE = ['body-tee-coral','body-tee-stripe','body-sweater','body-dungarees','body-tee-navy','ears-studs','face-round','scene-plain','frame-oak', ...CLOTHES.men.filter(k => k.startsWith('beard-'))];
  const WORLDS = ['Toy Workshop','Clockwork Atelier','Candy Kitchen','Gift-Wrap Hall','Parade Street','Paint Studio','Carousel Fairground','The Switchyard','Harbor Lights','Little Theater','Clock Tower','Lantern Forest','Rainbow Garden','Sail Loft','Key Vault','Nesting Dolls','Dinosaur Valley','Treasure Island','Cloud Castle','Toymaker’s Palace'];
  const NAMES = {...WARDROBE, 'scene-plain':'Plain wall', 'frame-oak':'Oak frame', ...Object.fromEntries(WORLDS.flatMap((w, i) => [['scene-w'+two(i+1), w], ['frame-w'+two(i+1), w + ' frame']]))};
  const FESTIVE = [...[...events.MONTHS, ...events.DAYS, ...events.PRIVATE].map(e => e.find(v => typeof v === 'string' && /^(hat|face|neck|ears|body)-/.test(v))), ...Object.values(events.HIS)];
  const PRIZES = Object.keys(WARDROBE).filter(k => !FREE.includes(k) && !FESTIVE.includes(k)), PORTRAIT = {skin:'3', hair:'bob', tint:'3', eyes:'1', body:'body-tee-coral', scene:'scene-plain', frame:'frame-oak'};
  const MAN = {...PORTRAIT, hair:'mshort', body:'body-tee-navy'}, OWN = ['hair', 'body', 'hat', 'face', 'neck', 'ears', 'beard'], slotOf = (slot, man) => man && OWN.includes(slot) ? 'm-'+slot : slot, isMan = s => s.look.sex === 'man';   // his own things are kept as m-hat and so on
  function layout(seed) {                                     // the same seed always hides the same toys
    return shuffle([...Array(CARS).fill('car'), ...Array(BUTTONS).fill('button'), ...Array(SQUARES-CARS-BUTTONS).fill(null)], dice(seed));
  }
  // Love goes both ways, on the honor code: she taps when it has happened and is paid at once. Three cards are open for what she did for
  // him and three for what he did for her without being asked; a done card makes way for the next until the day's share is used up.
  // `say` offers words to text. The last card stands on its own and fills every heart.
  const LOVE = node ? require('./deeds.js') : workshopDeeds, row = (pays, amount, daily, tasks) => ({pays, amount, daily, tasks});
  const DEEDS = {hers:[row('heart', 1, 8, LOVE.hers[0]), row('coins', 100, 5, LOVE.hers[1]), row('tool', 1, 3, LOVE.hers[2])], his:[row('heart', 1, 6, LOVE.his[0]), row('heart', 1, 6, LOVE.his[1]), row('tool', 1, 3, LOVE.his[2])],
    mood:{id:'mood', pays:'hearts', text:'Tell him you’re in the mood tonight'}};
  const LOVE_TOY = 20, FULL_COINS = 50;                         // every twentieth deed wins a toy for the love shelf; a heart that has no room pays coins instead
  const dice = seed => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; };
  const shuffle = (list, roll) => { const a = [...list]; for (let i = a.length-1; i > 0; i--) { const j = Math.floor(roll()*(i+1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const localDay = d => d.getFullYear() + '-' + two(d.getMonth()+1) + '-' + two(d.getDate());
  // Three challenges a day, one out of each row: [what is counted, how many, what it says]. All three done wins one item.
  const DARES = [[['wins', 3, 'Win 3 new levels'], ['wins', 5, 'Win 5 new levels']],
    [['stars', 7, 'Earn 7 stars on new levels'], ['stars', 12, 'Earn 12 stars on new levels'], ['full', 2, 'Win 2 levels with all three stars']],
    [['clean', 1, 'Win a new level without using items'], ['clean', 3, 'Win 3 new levels without using items']]];
  // The calendar: [visits in the month, what it wins, how many]. And what hearts cost in coins.
  const MILES = [[5,'coins',200], [10,'hammer',1], [15,'tools',1], [20,'scratch',2], [31,'toy',1]], REFILL = 900;
  // The family's word, kept only as a fingerprint.
  const FAMILY = '8c75bd4a', print = w => { let h = 2166136261; for (const c of String(w).toLowerCase().replace(/[^a-z0-9]/g, '')) h = Math.imul(h^c.charCodeAt(0), 16777619) >>> 0; return h.toString(16); };
  // The five places along the track, coins at both ends; the arrow is fastest over the middle one.
  const WINDFALL = [['coins', 150], ['freeze', 1], ['hammer', 1], ['sand', 1], ['coins', 150]];
  // The train's cars in order [kind, how many] ('tool' changes from train to train), the wins that open the first two, and what each train is called.
  const CARSET = [['coins', 100], ['tool', 1], ['coins', 2500], ['coins', 150], ['hint', 1], ['unlimited', 15], ['freeze', 1], ['hammer', 1]], WINS = [1, 3], ALL = ['hammer', 'freeze', 'sand', 'hint'];
  const TRAINS = ['Cocoa Express', 'Button Line', 'Lantern Limited', 'Gingerbread Flyer', 'Marble Mail', 'Ribbon Runner', 'Clockwork Comet', 'Teddy Bear Special', 'Sugarplum Shuttle', 'Copper Kettle Local', 'Kite String Express', 'Moonbeam Freight'];
  const daresOf = day => { const n = Math.round(Date.parse(day+'T00:00:00Z')/864e5); return DARES.map((row, i) => row[(n+i)%row.length]); };
  function open(storage, {clock = () => new Date(), today = () => localDay(clock()), random = Math.random, puzzles = typeof workshopCampaignData === 'undefined' ? [] : workshopCampaignData.daily.needs} = {}) {
    const api = saves.open(storage), kit = s => { s.coins = GIFT.coins; s.inventory = {freeze:GIFT.freeze, hammer:GIFT.hammer, sand:GIFT.sand, hint:3}; return raise(s); };
    // Once for every save, also one brought in from an older code: event stars and tokens move to the harder goals without losing a prize.
    const raise = s => { if (s.marks[RULES]) return s; const each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, n]) => [k, f(k, n)])); s.events = each(s.events, events.climbed); s.tokens = each(s.tokens, (_, n) => events.carried(n)); s.marks = {...s.marks, [RULES]:1}; return s; };
    let shown = null;                                           // the last state read or written: what the screen draws from, many times a second
    // For what is only looked at, today's puzzle and the shop: a phone without room to save can still show them.
    const keep = s => { try { return commit(s); } catch { return s; } };
    const commit = s => shown = api.commit(s), pick = list => list[Math.floor(random()*list.length)];
    // A brand-new save gets a starter kit, written once. Every new day brings all hearts back and a fresh list of deeds.
    function state() { const s = api.load().state, day = today(), late = s.love.day !== day; if (s.revision === 0) kit(s); else if (!s.marks[RULES]) raise(s); else if (!late) return s; if (late) { s.love = {...s.love, day, done:[], at:s.love.day ? s.love.at.map((n, i) => spent(s.love.done, i) ? n : turn(n)) : s.love.at}; s.hearts = HEARTS; } return structuredClone(commit(s)); }
    // For drawing only: never change what it returns. forget() after another tab may have written.
    const peek = () => shown?.love.day === today() ? shown : shown = state(), forget = () => { shown = null; };
    const current = () => Math.min(LAST, peek().completedThrough + 1);
    const unlocked = n => Number.isInteger(n) && n >= 1 && n <= LAST && n <= peek().completedThrough + 1;
    const pay = n => n % SECTION === 0 ? 150 : hard(n) ? 100 : 50;
    // ----- giving. Each returns what it gave as a list of prizes to show: {kind, ...} -----
    const plain = (s, kind, amount) => { if (kind === 'coins') s.coins += amount; else if (kind === 'heart') s.hearts = Math.min(HEARTS, s.hearts+amount); else if (kind === 'scratch') s.hunt.plays += amount; else s.inventory[kind] += amount; return [{kind, amount}]; };
    // A named toy. The one that fills its shelf also pays that shelf's tools.
    function giveToy(s, k) { if (s.shelf[k]) return plain(s, 'coins', SPARE); s.shelf = {...s.shelf, [k]:1}; s.fresh = {...s.fresh, [k]:1}; const t = toy(k), q = SHELVES[t.shelf], full = q.items.every(([i]) => s.shelf[i]); if (full) plain(s, reward(t.shelf), SHELF_PRIZE); return [{kind:'toy', id:k, name:t.name, shelf:t.shelf}, ...full ? [{kind:'shelf', shelf:t.shelf, name:q.name, reward:[reward(t.shelf), SHELF_PRIZE]}] : []]; }
    // A surprise toy comes from the first three shelves with gaps, so shelves fill up steadily. When there are none left it is coins.
    function anyToy(s) { const pool = SHOP.map(q => q.items.filter(([k]) => !s.shelf[k])).filter(q => q.length).slice(0, 3).flat(); return pool.length ? giveToy(s, pick(pool)[0]) : plain(s, 'coins', SPARE); }
    function giveItem(s, k) { if (s.closet[k] || !(k in NAMES)) return plain(s, 'coins', SPARE); s.closet = {...s.closet, [k]:1}; s.fresh = {...s.fresh, [k]:1}; return [{kind:'item', id:k, name:NAMES[k]}]; }
    function anyItem(s) { const pool = PRIZES.filter(k => !s.closet[k] && fits(k, isMan(s))); return pool.length ? giveItem(s, pick(pool)) : plain(s, 'coins', SPARE); }
    // Won, but not put away yet: toys for the bookcase, events first and then in the order of the shelves, and things to wear.
    function waiting() { const s = peek(), all = Object.keys(s.fresh), place = t => (SHELVES[t.shelf].kind === 'event' ? 0 : 1e6) + t.shelf*1000 + t.i; return {toys:all.filter(k => s.shelf[k] && toy(k)).sort((a, b) => place(toy(a))-place(toy(b))), items:all.filter(k => s.closet[k] && fits(k, isMan(s)))}; }
    function put(k) { const s = state(); if (!s.fresh[k]) return false; s.fresh = {...s.fresh}; delete s.fresh[k]; commit(s); return true; }
    // Which of his cheering lines comes next: they go round, also from one day to the next.
    function pep() { const s = state(), n = s.pep; s.pep = n+1; commit(s); return n; }
    const mark = (s, k) => { if (s.marks[k]) return false; s.marks = {...s.marks, [k]:1}; return true; };
    const live = () => events.active(clock(), peek().days, isMan(peek()));
    // Stars go to the events in turn: the first takes what it still needs, the rest goes on to the next, and the month comes last. Each rung is paid once, in the commit that reaches it.
    // An event is whole once its last prize is won. `running` are the ones with something left to win; `unfeted` the whole ones still waiting for their party.
    const top = e => e.prizes.at(-1)[0], whole = e => (peek().events[e.key] ?? 0) >= top(e), running = () => { const all = live(); return [...all.filter(e => !whole(e)), ...all.filter(e => whole(e) && e.token)]; },   // a month goes on for its tokens
      unfeted = () => live().filter(e => whole(e) && !peek().feted[e.key]);
    const fete = key => { const s = state(); s.feted = {...s.feted, [key]:1}; commit(s); };
    function cheer(s, stars) { return events.active(clock(), s.days, isMan(s)).flatMap((e, i, all) => { const was = s.events[e.key] ?? 0, take = i === all.length-1 ? stars : Math.min(stars, Math.max(0, top(e)-was)), now = was+take; if (!take) return []; stars -= take; s.events = {...s.events, [e.key]:now}; return [{kind:'event', id:e.id, key:e.key, name:e.name, amount:take, points:now, whole:was < top(e) && now >= top(e)}, ...e.prizes.filter(([need]) => was < need && need <= now).flatMap(([, kind, k]) => (kind === 'toy' ? giveToy : giveItem)(s, k)).map(p => ({...p, event:e.id}))]; }); }
    // What the workshop greets her with today, once: on the day of a holiday itself, her birthday or the anniversary.
    const holiday = () => events.greetings(clock(), peek().days, isMan(peek())).find(e => !peek().feted['day-'+e.key]) ?? null, greet = key => fete('day-'+key);
    // The month's tokens carried home on the blocks, one for one.
    function gather(s, n) {
      const on = events.active(clock(), s.days, isMan(s)), e = on.find(q => q.token); if (!e || n < 1) return []; const was = s.tokens[e.key] ?? 0, now = was+n, got = [{kind:'token', i:e.token.i, id:e.id, key:e.key, amount:n, points:now}]; s.tokens = {...s.tokens, [e.key]:now}; s.tree = {key:e.key, canes:(s.tree.key === e.key ? s.tree.canes : 0)+n};
      for (let k = Math.floor(was/events.LOT); k < Math.floor(now/events.LOT); k++) { const [kind, many] = LOTS[k%LOTS.length]; got.push(...plain(s, kind === 'tool' ? TOOLS[Math.floor(k/LOTS.length)%3] : kind, many)); }
      if (now >= events.GOLDEN && !s.shelf[e.token.toy]) got.push(...giveToy(s, e.token.toy).map(p => ({...p, event:e.id}))); return got;
    }
    // Squares won in different ways at once are shown as one prize.
    const heap = list => { const all = list.filter(p => p.kind === 'scratch'), n = all.reduce((sum, p) => sum+p.amount, 0); return all.length < 2 ? list : list.filter(p => p.kind !== 'scratch' || p === all[0]).map(p => p === all[0] ? {...p, amount:n} : p); };
    const all3 = (s, from, to) => { for (let n = from; n <= to; n++) if (s.stars[id(n)] !== 3) return false; return true; };
    // Only the next unfinished level advances and pays, in one commit, so nothing is awarded twice.
    // The bonus for finishing without items is also paid once per level, on any play. `gold`: coins from golden blocks sent home.
    // `found`: tokens on the blocks sent home; a level already won gives one at most.
    function win(n, moves, items = 0, gold = 0, found = 0) {
      if (!unlocked(n) || !Number.isSafeInteger(moves) || moves < 1) throw Error('Level is locked');
      const s = state(), key = id(n), first = n === s.completedThrough + 1, best = s.practiceBestMoves[key], stars = rate(items), had = s.stars[key] ?? 0, perfect = !items, prizes = [];
      const bonus = perfect && !s.perfect[key] ? BONUS : 0, coins = (first ? pay(n) : 0) + (had ? 0 : gold);
      if (first) { s.completedThrough = n; s.stuck = {n:0, count:0}; }
      s.coins += coins + bonus;
      if (perfect) s.perfect = {...s.perfect, [key]:1};
      if (best === undefined || moves < best) s.practiceBestMoves = {...s.practiceBestMoves, [key]:moves};
      if (stars > had) s.stars = {...s.stars, [key]:stars};
      // the square that waits on a level ending in 5 is hers once she has all three stars there (the mark's name is from when they were toys)
      if (squareLevel(n) && stars === 3 && mark(s, 'toy-'+n)) prizes.push(...plain(s, 'scratch', 1));
      if (first && n % SECTION === 0) { s.wheel.spins++; prizes.push({kind:'spin', amount:1}, ...anyItem(s)); }
      if (first && n % WORLD === 0) { const w = worldOf(n); prizes.push(...giveToy(s, 'tr'+two(w)), ...giveItem(s, 'scene-w'+two(w)), ...giveItem(s, 'frame-w'+two(w))); }
      // a section, or a whole world, with every star
      const sec = sectionOf(n), w = worldOf(n); if (stars > had) { if (all3(s, sec*SECTION-SECTION+1, sec*SECTION) && mark(s, 'section-'+sec)) prizes.push({kind:'perfect', name:'section'}, ...plain(s, 'scratch', CLEAN)); if (all3(s, w*WORLD-WORLD+1, w*WORLD) && mark(s, 'world-'+w)) prizes.push({kind:'perfect', name:'world'}, ...Array.from({length:WORLD_TOYS}, () => anyToy(s)).flat()); }
      let stamp = null; if (first || s.completedThrough === LAST) { s.stamps = stars === 3 ? s.stamps+1 : Math.max(0, s.stamps-1); stamp = s.stamps; if (s.stamps === STAMPS) { s.stamps = 0; prizes.push(...plain(s, 'scratch', 1)); } }
      prizes.push(...dared(s, {stars, items, fresh:first, better:had < 3 || s.completedThrough >= LAST}));
      haul(s);
      prizes.push(...cheer(s, first || stars > had ? stars : 1), ...gather(s, Math.min(first || s.completedThrough === LAST ? 5 : 1, found)));
      commit(s); return {coins, bonus, first, stars, stamp, prizes:heap(prizes), section:first && n % SECTION === 0, world:first && n % WORLD === 0};
    }
    // Running out of time costs a heart, and one star off the hunt card. `n`: the level it happened on, when it was the clock.
    function lose(n = 0) { const s = state(), stamps = s.stamps; if (s.unlimited <= clock().getTime()) s.hearts = Math.max(0, s.hearts-1); s.stamps = Math.max(0, stamps-1); if (n && n === s.completedThrough+1) s.stuck = {n, count:s.stuck.n === n ? s.stuck.count+1 : 1}; commit(s); return {hearts:s.hearts, stamps}; }
    const help = n => { const q = peek().stuck; return q.n === n ? Math.min(MOST, Math.floor(q.count/HELP)*MORE) : 0; };

    // ----- the train: it stands in the station every other day, with a car of its own to unlock -----
    const standing = () => Math.round(Date.parse(today()+'T00:00:00Z')/864e5)%2 === 0;
    const riding = s => s.train.key === today() ? s.train : {key:today(), wins:0, got:0, paid:0};
    function haul(s) { if (standing()) s.train = {...riding(s), wins:riding(s).wins+1}; }
    // Cars 0 and 1 open with wins; car 2 is for money; the five behind it open once car 2 is bought.
    function train() {
      if (!standing()) return null; const s = peek(), mine = riding(s), day = Math.round(Date.parse(today()+'T00:00:00Z')/864e5)/2, at = new Date(clock()), ends = new Date(at.getFullYear(), at.getMonth(), at.getDate()+1);
      const cars = CARSET.map(([kind, amount], i) => { const k = kind === 'tool' ? ALL[day%ALL.length] : kind, need = WINS[i] ?? 0, open = i < 2 ? mine.wins >= need : i === 2 ? true : Boolean(mine.paid);
        return {kind:k, amount, need, price:i === 2 ? '$1.99' : null, open, got:Boolean(mine.got & 1 << i)}; });
      return {name:TRAINS[day%TRAINS.length], wins:Math.min(mine.wins, WINS[1]), of:WINS[1], cars, ends, ready:cars.some((q, i) => i !== 2 && q.open && !q.got)};
    }
    function claimCar(i) { const q = train()?.cars[i]; if (!q || q.price || !q.open || q.got) return null; const s = state(), mine = riding(s); s.train = {...mine, got:mine.got | 1 << i}; const got = grant(s, q.kind, q.amount); commit(s); return got; }
    // Coins, hearts and items, and also minutes in which no heart is spent.
    const grant = (s, kind, amount) => { if (kind !== 'unlimited') return plain(s, kind, amount); s.unlimited = Math.max(s.unlimited, clock().getTime())+amount*6e4; s.hearts = HEARTS; return [{kind, amount}]; };
    const unlimited = () => Math.max(0, peek().unlimited-clock().getTime());
    // More time on the clock: an hourglass she has, or one bought on the spot with coins.
    function buyTime() { const s = state(); if (s.inventory.sand > 0) s.inventory.sand--; else if (s.coins >= PRICE.sand) s.coins -= PRICE.sand; else return false; commit(s); return true; }

    // ----- the daily challenges -----
    function dares() { const s = peek(), day = today(), mine = s.dare.day === day ? s.dare : {a:0, b:0, c:0, paid:0}; const list = daresOf(day).map(([, goal, text], i) => ({text, goal, done:Math.min(goal, mine['abc'[i]])})); return {paid:mine.paid, ready:!mine.paid && list.every(q => q.done >= q.goal), list}; }
    // All three done: the prize is whatever the arrow is stopped on. Watching an ad pays the same again, once.
    let won = null;
    function claimDare(i) { const s = state(), prize = WINDFALL[i]; if (!prize || !dares().ready) return null; s.dare = {...s.dare, paid:1}; const got = plain(s, ...prize); won = {day:today(), prize}; commit(s); return got; }
    function doubleDare() { if (!won || won.day !== today()) return false; const s = state(); plain(s, ...won.prize); won = null; commit(s); return true; }
    // Only new levels count (and the day's puzzle), except for three stars, which can also be won on a level that had one or two.
    // Once every level is won, replays count. The round that completes today's three brings an item.
    function dared(s, {stars, items, fresh, better}) {
      const day = today(), now = s.dare.day === day ? {...s.dare} : {day, a:0, b:0, c:0, paid:0}, list = daresOf(day), counts = fresh || s.completedThrough >= LAST, add = {wins:counts ? 1 : 0, stars:counts ? stars : 0, full:stars === 3 && better ? 1 : 0, clean:counts && !items ? 1 : 0};
      list.forEach(([kind, goal], i) => { const k = 'abc'[i]; now[k] = Math.min(goal, now[k]+add[kind]); }); s.dare = now;
      return [];
    }
    // ----- the daily puzzle: a board of its own every day, only with kinds of blocks she has met. Trying costs nothing; solving it pays once. -----
    function puzzle() {
      let s = peek(); if (!puzzles.length || s.completedThrough < PUZZLE_FROM) return null;
      if (s.puzzle.day !== today()) { s = state(); const all = puzzles.length; let k = 0; while (k < all && puzzles[(s.puzzle.at+k)%all] > s.completedThrough) k++; const id = (s.puzzle.at+k%all)%all; s.puzzle = {...s.puzzle, day:today(), id, at:(id+1)%all, done:0}; s = keep(s); }
      return {...s.puzzle};
    }
    function winPuzzle(moves, items = 0, found = 0) {
      const q = puzzle(); if (!q || !Number.isSafeInteger(moves) || moves < 1) throw Error('No puzzle today'); const stars = rate(items); if (q.done) return {coins:0, bonus:0, first:false, stars, stamp:null, prizes:[], total:q.total};
      const s = state(), prizes = []; s.puzzle = {...s.puzzle, done:1, total:s.puzzle.total+1}; s.coins += PUZZLE; prizes.push(...plain(s, 'scratch', s.puzzle.total%PUZZLE_BIG ? 1 : 2)); haul(s); prizes.push(...dared(s, {stars, items, fresh:true, better:true}), ...cheer(s, stars), ...gather(s, Math.min(5, found))); commit(s); return {coins:PUZZLE, bonus:0, first:true, stars, stamp:null, prizes:heap(prizes), total:s.puzzle.total};
    }

    // ----- the shop: a few outfits a day, never the ones only an event brings -----
    const tag = k => TAGS[k.split('-')[0]] ?? 0;
    function goods() {
      let s = peek(); const day = today(), his = +isMan(s); if (s.shop.day !== day || s.shop.his !== his) { s = state(); const pool = PRIZES.filter(k => tag(k) && !s.closet[k] && fits(k, isMan(s))); s.shop = {day, his, list:shuffle(pool, dice(+day.replaceAll('-', '')*2+his)).slice(0, GOODS)}; s = keep(s); }
      return s.shop.list.map(k => ({id:k, name:NAMES[k], price:tag(k), sold:Boolean(s.closet[k])}));
    }
    function buyItem(k) { const q = goods().find(q => q.id === k), s = state(); if (!q || q.sold || s.coins < q.price) return null; s.coins -= q.price; const got = giveItem(s, k); commit(s); return got; }
    // The open deeds on each side, or null where today's share is done. `at` is how far each of the six lists has been walked; it moves on with
    // every deed, every "another idea" and every new day, so a task only returns once its whole list has gone by.
    const AT = {hers:0, his:3}, turn = n => (n+1)%1e6, spent = (done, k) => { const d = [...DEEDS.hers, ...DEEDS.his][k]; return d.tasks.filter(t => done.includes(t.id)).length >= d.daily; };
    const deeds = side => { const {done, at} = peek().love; return DEEDS[side].map((d, i) => { const k = AT[side]+i; if (spent(done, k)) return null; let n = at[k]; while (done.includes(d.tasks[n%d.tasks.length].id)) n++; return {...d.tasks[n%d.tasks.length], side, row:i, pays:d.pays === 'tool' ? TOOLS[n%3] : d.pays, amount:d.amount}; }); };
    const step = (s, d) => { const k = AT[d.side]+d.row; s.love.at = s.love.at.map((n, i) => i === k ? turn(n) : n); };
    const another = k => { const d = [...deeds('hers'), ...deeds('his')].find(d => d?.id === k); if (!d) return false; const s = state(); step(s, d); commit(s); return true; };
    function deed(k) {
      const t = [...deeds('hers'), ...deeds('his')].find(d => d?.id === k), s = state(); if (!t || s.love.done.includes(k)) return null;
      s.love.done.push(k); s.love.total++; step(s, t); const got = t.pays === 'heart' && s.hearts >= HEARTS ? plain(s, 'coins', FULL_COINS) : plain(s, t.pays, t.amount), gaps = kindOf('love')[0].items.filter(([i]) => !s.shelf[i]);
      if (s.love.total % LOVE_TOY === 0 && gaps.length) got.push(...giveToy(s, gaps[0][0])); commit(s); return got;
    }
    // Her one card that fills every heart, once a day, when there is room for them.
    const moodReady = () => { const s = peek(); return !s.love.done.includes('mood') && s.hearts < HEARTS; };
    function mood() { const s = state(); if (s.love.done.includes('mood') || s.hearts >= HEARTS) return null; const amount = HEARTS-s.hearts; s.hearts = HEARTS; s.love.done.push('mood'); s.love.total++; commit(s); return [{kind:'heart', amount}]; }
    function spend(tool) { const s = state(); if (!(tool in PRICE || tool === 'hint') || s.inventory[tool] < 1) return false; s.inventory[tool]--; commit(s); return true; }
    function buy(tool) { const s = state(), price = tool === 'hint' ? HINT : PRICE[tool]; if (!price || s.coins < price) return false; s.coins -= price; s.inventory[tool]++; commit(s); return true; }
    function setting(name, value) { const s = state(); s.settings = {...s.settings, [name]:value}; commit(s); }
    function special(name, value) { const s = state(); if (!(name in s.days)) return false; s.days = {...s.days, [name]:value}; commit(s); return true; }
    function reset() { const s = state(); commit(kit({...saves.defaults(), revision:s.revision, settings:s.settings, days:s.days, look:s.look, ...s.marks.family ? {marks:{family:1}} : {}})); }

    // All of it as text, for another phone; and back again. This phone keeps its own sound and motion settings, and the save that was here stays
    // behind as the backup until the next change.
    const copy = () => JSON.stringify(state()), read = raw => saves.decode(raw);
    // For looking around: a save in which every level before `n` is as good as played, with something to spin, scratch and open. Not stored here.
    function visit(n) {
      const s = state(), row = v => Object.fromEntries(Array.from({length:n-1}, (_, i) => [id(i+1), v])), set = list => Object.fromEntries(list.map(k => [k, 1])), upTo = (k, make) => Array.from({length:Math.floor((n-1)/k)}, (_, i) => make(i+1)).flat();
      const some = list => list.slice(0, Math.ceil(list.length*(n-1)/LAST)).filter((_, i) => i%5 !== 4), ids = shelves => shelves.flatMap(q => q.items.map(([k]) => k));
      const toys = some(ids(SHOP)), limited = some(ids(kindOf('event'))), fresh = [...limited.slice(-1), ...toys.slice(-2), ...some(PRIZES.filter(k => fits(k, isMan(s)))).slice(-1)];   // a few still to put away
      return JSON.stringify({...s, fresh:set(fresh), completedThrough:n-1, stars:row(3), perfect:row(1), practiceBestMoves:row(20), hearts:HEARTS, coins:5000, stamps:0, wheel:{...s.wheel, spins:3}, hunt:{...s.hunt, open:0, plays:SQUARES},
        shelf:set([...some(ids(SHOP)), ...some(ids(SHELVES.filter(q => q.kind && q.kind !== 'trophy'))), ...upTo(WORLD, w => 'tr'+two(w))]), closet:set([...some(PRIZES.filter(k => fits(k, false))), ...some(PRIZES.filter(k => fits(k, true))), ...upTo(WORLD, w => ['scene-w'+two(w), 'frame-w'+two(w)])]),
        marks:set([RULES, ...upTo(SECTION, i => 'section-'+i), ...upTo(WORLD, w => 'world-'+w), ...upTo(1, i => squareLevel(i) ? ['toy-'+i] : [])])});
    }
    function paste(raw) { const s = read(raw), here = state(); commit(raise({...structuredClone(s), revision:here.revision, settings:here.settings})); }

    // ----- daily gift -----
    const giftReady = () => peek().daily.day !== today();
    const nextGift = () => GIFTS[peek().daily.count % GIFTS.length];
    function claimGift() { const s = state(); if (s.daily.day === today()) return null; const [kind, amount] = GIFTS[s.daily.count % GIFTS.length], got = kind === 'toy' ? anyToy(s) : plain(s, kind, amount); s.daily = {day:today(), count:s.daily.count+1}; came(s); got.push(...reached(s)); commit(s); return got; }

    // ----- the calendar of the month: every day she comes by is kept, and enough of them win something -----
    const visits = seen => seen.toString(2).split('1').length-1;
    function came(s) { const month = today().slice(0, 7), bit = 2**(+today().slice(8)-1); if (s.cal.month !== month) s.cal = {...s.cal, month, seen:0, won:0}; if (s.cal.seen & bit) return false; s.cal = {...s.cal, seen:s.cal.seen+bit}; return true; }
    // The last prize is for every day of the month, however many days that month has.
    const miles = () => { const [y, m] = today().split('-').map(Number), all = new Date(y, m, 0).getDate(); return MILES.map((q, i) => i === MILES.length-1 ? [all, q[1], q[2]] : q); };
    // A missed day is one before today without a visit; watching an ad brings back the latest of them.
    const missed = (seen, day) => { for (let d = day-1; d > 0; d--) if (!(seen & 2**(d-1))) return d; return 0; };
    function makeUp() { const s = state(); came(s); const d = missed(s.cal.seen, +today().slice(8)); if (!d) return null; s.cal = {...s.cal, seen:s.cal.seen+2**(d-1)}; const got = reached(s); commit(s); return {day:d, got}; }
    const reached = s => miles().flatMap(([days, kind, amount], i) => { if (visits(s.cal.seen) < days || s.cal.won & 1 << i) return []; s.cal = {...s.cal, won:s.cal.won | 1 << i}; return kind === 'toy' ? anyToy(s) : kind === 'tools' ? TOOLS.flatMap(t => plain(s, t, amount)) : plain(s, kind, amount); });
    function checkIn() { const s = state(); if (!came(s)) return false; commit(s); return true; }
    function month() { const s = peek(), now = s.cal.month === today().slice(0, 7), seen = now ? s.cal.seen : 0, won = now ? s.cal.won : 0;
      return {day:+today().slice(8), seen, visits:visits(seen), ready:giftReady(), missed:missed(seen, +today().slice(8)), miles:miles().map(([days, kind, amount], i) => ({days, kind, amount, won:Boolean(won & 1 << i)}))}; }

    // ----- the family's word opens the love notes; who has used them keeps them -----
    const family = () => { const s = peek(); return Boolean(s.marks.family) || s.love.total > 0 || s.love.done.length > 0; };
    function redeem(word) { if (print(word) !== FAMILY) return false; const s = state(); s.marks = {...s.marks, family:1}; commit(s); return true; }
    function refill() { const s = state(); if (s.hearts >= HEARTS || s.coins < REFILL) return false; s.coins -= REFILL; s.hearts = HEARTS; commit(s); return true; }
    // Whether today's one offer is still to be shown; asking uses it up.
    function offer() { const s = state(); if (s.cal.offered === today()) return false; s.cal = {...s.cal, offered:today()}; commit(s); return true; }
    // The bonus pile: a copy of every token carried home this month, and what it would win.
    // `lots` is what the pile would win if it were added now, `next` the prize after the tokens already held.
    function tree() { const s = peek(), e = events.active(clock(), s.days, isMan(s)).find(q => q.token); if (!e) return null; const canes = s.tree.key === e.key ? s.tree.canes : 0, have = s.tokens[e.key] ?? 0, lots = [];
      const prize = k => { const [kind, amount] = LOTS[k%LOTS.length]; return {kind:kind === 'tool' ? TOOLS[Math.floor(k/LOTS.length)%3] : kind, amount}; };
      for (let k = Math.floor(have/events.LOT); k < Math.floor((have+canes)/events.LOT); k++) lots.push(prize(k));
      return {e, canes, have, lots, next:prize(Math.floor(have/events.LOT)), at:have%events.LOT, of:events.LOT, golden:have < events.GOLDEN && have+canes >= events.GOLDEN && !s.shelf[e.token.toy], need:events.LOT-have%events.LOT}; }

    // ----- prize wheel -----
    const spins = () => peek().wheel.spins;
    // What each slice holds for the next spin, chosen beforehand so the wheel can show the very toys and clothes it pays. It stays the same until something is won.
    function slices(s = peek()) {
      const roll = dice(s.hunt.seed ^ (Object.keys(s.shelf).length+1)*7919 ^ (Object.keys(s.closet).length+1)*104729 ^ s.completedThrough*31), any = list => list[Math.floor(roll()*list.length)], used = {}, spare = {kind:'coins', amount:SPARE};
      const nextToy = () => { const pool = SHOP.map(q => q.items.filter(([k]) => !s.shelf[k] && !used[k])).filter(q => q.length).slice(0, 3).flat(); if (!pool.length) return spare; const k = any(pool)[0]; used[k] = 1; return {kind:'toy', id:k}; };
      const wearable = PRIZES.filter(k => !s.closet[k] && fits(k, isMan(s)));
      return SLICES.map(([kind, amount]) => kind === 'toy' ? Array.from({length:amount}, nextToy) : kind === 'item' ? [wearable.length ? {kind, id:any(wearable)} : spare] : [{kind, amount}]);
    }
    const WON = ['coins', 'toy', 'item', 'freeze', 'hammer', 'sand', 'scratch'];
    function odds(s = peek(), faces = slices(s)) { const last = WON[s.wheel.last-1]; return SLICES.map((q, i) => faces[i][0].kind === last ? q[2]/3 : q[2]); }
    function spin() {
      const s = state(); if (s.wheel.spins < 1) return null;
      const faces = slices(s), chance = odds(s, faces); let left = random()*chance.reduce((sum, x) => sum + x, 0), slice = 0; while (slice < SLICES.length-1 && (left -= chance[slice]) >= 0) slice++;
      s.wheel.spins--; s.wheel.last = WON.indexOf(faces[slice][0].kind)+1; const got = faces[slice].flatMap(p => p.kind === 'toy' ? giveToy(s, p.id) : p.kind === 'item' ? giveItem(s, p.id) : plain(s, p.kind, p.amount)); commit(s); return {slice, got, faces};
    }

    // ----- toy hunt -----
    const deal = s => { s.hunt = {...s.hunt, seed:1 + Math.floor(random()*0xfffffffe), open:0}; };
    const found = h => layout(h.seed).reduce((n, thing, i) => { if (thing && h.open >> i & 1) n[thing]++; return n; }, {car:0, button:0});
    function hunt() { let s = peek(); if (!s.hunt.seed) { s = state(); deal(s); s = commit(s); } const n = found(s.hunt); return {...s.hunt, stamps:s.stamps, cells:layout(s.hunt.seed), found:n, ready:n.car === CARS && n.button === BUTTONS}; }
    function scratch(i) {
      const h = hunt(); if (!Number.isInteger(i) || i < 0 || i >= SQUARES || h.open >> i & 1 || h.plays < 1 || h.ready) return null;
      const s = state(); s.hunt.plays--; s.hunt.open |= 1 << i; commit(s); return {toy:h.cells[i], ...hunt()};
    }
    const chestReady = () => { const h = peek().hunt, n = h.seed ? found(h) : {}; return n.car === CARS && n.button === BUTTONS; };
    // Three toys and something to wear.
    function openChest() { if (!hunt().ready) return null; const s = state(), got = s.hunt.chests%2 ? anyItem(s) : anyToy(s); s.hunt.chests++; deal(s); commit(s); return got; }

    // Ordering a missing toy: half of its shelf has to be won first, so a shelf is started with prizes and finished with coins.
    const orderable = k => { const t = toy(k), q = t && SHELVES[t.shelf], s = peek(); return Boolean(q) && !q.kind && !s.shelf[k] && q.items.filter(([i]) => !s.shelf[i]).length <= q.items.length/2; };
    function order(k) { const s = state(); if (!orderable(k) || s.coins < ORDER) return null; s.coins -= ORDER; const got = giveToy(s, k); commit(s); return got; }

    // ----- the portrait -----
    const owns = k => FREE.includes(k) || Boolean(peek().closet[k]), man = () => isMan(peek()), chosen = () => Boolean(peek().look.sex);
    function look(his = man()) { const l = peek().look, out = {...(his ? MAN : PORTRAIT), sex:his ? 'man' : 'woman'}; for (const k of ['skin', 'tint', 'eyes', 'pal', 'scene', 'frame', ...OWN]) { const v = l[slotOf(k, his)]; if (v !== undefined) out[k] = v; } if (!his) delete out.beard; return out; }
    function become(sex) { const s = state(); s.look = {...s.look, sex:sex === 'man' ? 'man' : 'woman'}; commit(s); }
    function wear(slot, k) { if (k && /^(hat|face|neck|ears|body|beard|scene|frame)$/.test(slot) && !(k.startsWith(slot+'-') && owns(k) && fits(k, man()))) return false; if (k && slot === 'pal' && !peek().shelf[k]) return false; const s = state(); s.look = {...s.look, [slotOf(slot, isMan(s))]:k ?? ''}; if (slot !== 'pal' && s.fresh[k]) { s.fresh = {...s.fresh}; delete s.fresh[k]; } commit(s); return true; }
    return {state, peek, forget, clock, current, unlocked, pay, win, lose, deeds, deed, another, mood, moodReady, spend, buy, setting, special, reset, copy, read, visit, paste, giftReady, nextGift, claimGift, spins, slices, odds, spin, hunt, scratch, chestReady, openChest, orderable, order, live, running, unfeted, fete, coming:() => events.next(clock(), peek().days, isMan(peek())), owns, look, man, chosen, become, wear, waiting, put, pep, help, puzzle, winPuzzle, dares, claimDare, doubleDare, train, claimCar, unlimited, buyTime, checkIn, makeUp, month, family, redeem, refill, offer, tree, goods, buyItem, holiday, greet};
  }
  // The seventh level of every section is a hard one, from the second world's second section on: marked on the map, and it pays double.
  const hard = n => n > 60 && n % SECTION === 7;
  // Every fifth level hides a square for the toy hunt.
  const squareLevel = n => n % 5 === 0 && n % SECTION !== 0;
  const lot = k => { const [kind] = LOTS[(k-1)%LOTS.length]; return {scratch:'a scratch', coins:LOTS[(k-1)%LOTS.length][1] + ' coins', tool:'a tool'}[kind]; };   // the k-th prize of a month's tokens, in words
  return {open, lot, LAST, SECTION, WORLD, WORLDS, PRICE, GIFT, BONUS, HEARTS, GIFTS, SLICES, SHELVES, SHOP, SHELF_PRIZE, SPARE, ORDER, CARS, BUTTONS, STAMPS, CHEST_PRIZES, DEEDS, LOVE_TOY, FULL_COINS, FREE, PRIZES, FESTIVE, NAMES, PORTRAIT, MAN, fits, id, rate, layout, toy, reward, squareLevel, hard, worldOf, sectionOf, LOTS, TAGS, GOODS, PUZZLE_FROM, PUZZLE, PUZZLE_BIG, CLEAN, WORLD_TOYS, RULES, DARES, WINDFALL, MILES, REFILL, HINT, CARSET, TRAINS};
})();
if (typeof module !== 'undefined') module.exports = workshopCampaign;
