/* Progress, stars, hearts, coins and tools on top of the versioned save, plus everything there is to win: toys for the bookcase,
   things for her portrait to wear, wheel spins, scratches, the treasure chest, timed events and good deeds. Pure rules; storage, the date and
   the dice are injected. Every change is one commit, made before anything is shown, so closing the page never loses or repeats a prize. */
const workshopCampaign = (() => {
  const node = typeof workshopSaves === 'undefined', saves = node ? require('../saves.js') : workshopSaves, events = node ? require('./events.js') : workshopEvents;
  const SHELVES = node ? require('./toys/shelves.json') : workshopToys, WARDROBE = node ? require('./avatar/avatar.json').names : workshopWardrobe.names;
  const LAST = 1000, SECTION = 10, WORLD = 50, GIFT = {coins:500, freeze:3, hammer:3, sand:3}, HEARTS = saves.HEARTS;
  const PRICE = {freeze:300, hammer:500, sand:400}, TOOLS = Object.keys(PRICE);
  const BONUS = 25;
  // Every level starts with three stars. Each item used costs one; the last only falls when time runs out.
  const rate = (items = 0) => Math.max(1, 3 - items);
  const id = n => 'level-' + String(n).padStart(3,'0'), worldOf = n => Math.ceil(n/WORLD), sectionOf = n => Math.ceil(n/SECTION), two = n => String(n).padStart(2,'0');
  // A week of gifts, then round again. The seventh is a toy.
  const GIFTS = [['coins',100],['freeze',1],['coins',150],['sand',1],['coins',200],['hammer',1],['toy',1]];
  // The wheel's slices in order round the rim, with how likely each is. A spin is only won by finishing a section, so every slice is worth it.
  const SLICES = [['coins',300,17],['toy',1,18],['freeze',2,14],['coins',500,10],['item',1,13],['hammer',2,12],['toy',3,4],['sand',2,12]];
  // The toy hunt hides exactly one chest's worth of toys: three cars, three more, and two buttons. A play scratches one square, and it takes
  // STAMPS new levels in a row with all three stars to win one: a lost star or a lost level empties the card.
  const SQUARES = 16, CARS = 6, BUTTONS = 2, STAMPS = 3, CHEST_TOYS = 4;
  // ----- toys -----
  const SHOP = SHELVES.filter(q => !q.kind), kindOf = k => SHELVES.filter(q => q.kind === k), SHELF_PRIZE = 3, SPARE = 200;   // SPARE: coins in place of a toy or a hat when she has them all
  const ORDER = 750;                                           // once half of an ordinary shelf is hers, its other toys can be ordered from the toymaker for coins
  const toyAt = new Map(SHELVES.flatMap((q, shelf) => q.items.map(([k, name], i) => [k, {id:k, name, shelf, i}]))), toy = k => toyAt.get(k);
  const reward = shelf => TOOLS[shelf%3];
  // ----- her wardrobe -----
  const FREE = ['body-tee-coral','body-tee-stripe','body-sweater','body-dungarees','ears-studs','face-round','scene-plain','frame-oak'];
  const WORLDS = ['Toy Workshop','Clockwork Atelier','Candy Kitchen','Gift-Wrap Hall','Parade Street','Paint Studio','Carousel Fairground','The Switchyard','Harbor Lights','Little Theater','Clock Tower','Lantern Forest','Rainbow Garden','Sail Loft','Key Vault','Nesting Dolls','Dinosaur Valley','Treasure Island','Cloud Castle','Toymaker’s Palace'];
  const NAMES = {...WARDROBE, 'scene-plain':'Plain wall', 'frame-oak':'Oak frame', ...Object.fromEntries(WORLDS.flatMap((w, i) => [['scene-w'+two(i+1), w], ['frame-w'+two(i+1), w + ' frame']]))};
  const FESTIVE = [...events.MONTHS, ...events.DAYS, ...events.PRIVATE].map(e => e.find(v => typeof v === 'string' && /^(hat|face|neck|ears|body)-/.test(v)));
  const PRIZES = Object.keys(WARDROBE).filter(k => !FREE.includes(k) && !FESTIVE.includes(k)), PORTRAIT = {skin:'3', hair:'bob', tint:'3', eyes:'1', body:'body-tee-coral', scene:'scene-plain', frame:'frame-oak'};
  function layout(seed) {                                     // the same seed always hides the same toys
    return shuffle([...Array(CARS).fill('car'), ...Array(BUTTONS).fill('button'), ...Array(SQUARES-CARS-BUTTONS).fill(null)], dice(seed));
  }
  // Love goes both ways, on the honor code: she taps when it has happened and is paid at once. Three cards are open for what she did for
  // him and three for what he did for her without being asked; a done card makes way for the next until the day's share is used up.
  // `say` offers words to text. The last card stands on its own and fills every heart.
  const DEEDS = {
    hers:[
      {pays:'heart', amount:1, daily:8, tasks:[
      {id:'text-why', text:'Tell him one reason you love him', say:['I was just thinking about why I love you. I always feel safe with you.','One of the many reasons I love you: nobody makes me laugh like you do.','You have such a good heart. It is one of the reasons I love you.']},
      {id:'text-thanks', text:'Thank him for something he does', say:['Thank you for everything you do for us. I see it, and I am so grateful.','I don’t say it enough: thank you for taking such good care of me.','Just a thank you for being you. My days are better because of you.']},
      {id:'text-memory', text:'Remind him of a favorite memory', say:['Remember our first date? I still smile when I think about it.','I was just thinking about the day we met. Best day ever.','What is your favorite memory of us? Mine keeps changing, we have so many.']},
      {id:'text-miss', text:'Let him know you miss him', say:['I miss you. Hurry home to me.','Thinking of you right now. I can’t wait to see you.','The house is too quiet without you.']},
      {id:'text-proud', text:'Tell him you are proud of him', say:['I am so proud of you. I hope you know that.','I see how hard you work, and I am proud to be your wife.','You inspire me. I am proud of the man you are.']},
      {id:'text-flirt', text:'Send him something flirty', say:['You looked really good today. Just saying.','I would marry you all over again.','I have a crush on you. Still.']},
      {id:'text-date', text:'Ask him out on a date', say:['Are you free this weekend? I would like to take my husband on a date.','You, me, dinner. What do you say?','Date night soon? You pick the food, I pick the movie.']},
      {id:'text-day', text:'Ask how his day is going', say:['How is your day going? I am thinking about you.','What was the best part of your day so far?','Anything I can do to make your day easier?']},
      {id:'hug', text:'Hug him for ten whole seconds'}, {id:'kiss', text:'Kiss him for no reason at all'}, {id:'eyes', text:'Look him in the eyes and say I love you'}, {id:'proud', text:'Tell him what you admire about him'}, {id:'mine', text:'Tell him he is still the one you would choose'}]},
      {pays:'coins', amount:100, daily:5, tasks:[{id:'compliment', text:'Give him a compliment out loud'}, {id:'listen', text:'Ask about his day and just listen'}, {id:'hand', text:'Hold his hand for a while'}, {id:'laugh', text:'Make him laugh'}, {id:'song', text:'Play him a song that makes you think of him'},
      {id:'photo', text:'Show him a photo of you two that you love'}, {id:'dream', text:'Ask him what he is looking forward to'}, {id:'cuddle', text:'Cuddle up with him on the couch'}, {id:'show', text:'Let him pick what you watch tonight'}, {id:'greet', text:'Meet him at the door with a smile'}]},
      {pays:'tool', amount:1, daily:3, tasks:[{id:'note', text:'Hide a love note where he will find it'}, {id:'drink', text:'Bring him his favorite drink'}, {id:'rub', text:'Give him a shoulder rub'}, {id:'snack', text:'Surprise him with a snack he loves'}, {id:'dance', text:'Dance with him for one whole song'},
      {id:'walk', text:'Go for a walk together'}, {id:'meal', text:'Make his favorite meal'}, {id:'list', text:'Write down three things you love about him and give it to him'}, {id:'brag', text:'Tell someone how great he is while he can hear it'}]}],
    his:[
      {pays:'heart', amount:1, daily:6, tasks:[{id:'he-love', text:'He told me he loves me'}, {id:'he-kiss', text:'He kissed me out of nowhere'}, {id:'he-hug', text:'He pulled me in for a hug'}, {id:'he-text', text:'He sent me a sweet message'}, {id:'he-miss', text:'He told me he missed me'}, {id:'he-hand', text:'He reached for my hand'}, {id:'he-dance', text:'He danced with me in the kitchen'}, {id:'he-proud', text:'He told me he is proud of me'}, {id:'he-look', text:'He looked at me that way'}]},
      {pays:'heart', amount:1, daily:6, tasks:[{id:'he-praise', text:'He gave me a compliment'}, {id:'he-pretty', text:'He told me I look beautiful'}, {id:'he-thanks', text:'He thanked me for something I do'}, {id:'he-laugh', text:'He made me laugh out loud'}, {id:'he-listen', text:'He asked about my day and really listened'}, {id:'he-brag', text:'He bragged about me to someone'}, {id:'he-memory', text:'He brought up a memory of us'}, {id:'he-photo', text:'He took a photo of us'}, {id:'he-notice', text:'He noticed something new about me'}]},
      {pays:'tool', amount:1, daily:3, tasks:[{id:'he-chore', text:'He did a chore I was dreading'}, {id:'he-treat', text:'He brought me something I love'}, {id:'he-cook', text:'He made me something to eat'}, {id:'he-rest', text:'He took care of things so I could rest'}, {id:'he-rub', text:'He gave me a massage'}, {id:'he-note', text:'He left me a little note'}, {id:'he-plan', text:'He planned something for us'}, {id:'he-fix', text:'He fixed something for me'}, {id:'he-coffee', text:'He brought me a drink just how I like it'}]}],
    mood:{id:'mood', pays:'hearts', text:'Tell him you’re in the mood tonight'}};
  const LOVE_TOY = 7, FULL_COINS = 50;                          // every seventh deed wins a toy for the love shelf; a heart that has no room pays coins instead
  const dice = seed => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; };
  const shuffle = (list, roll) => { const a = [...list]; for (let i = a.length-1; i > 0; i--) { const j = Math.floor(roll()*(i+1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // The day decides which deeds are offered and in what order.
  const offered = (day, side, row) => { const roll = dice([...day].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, (side === 'his' ? 40 : 0)+row+1)), d = DEEDS[side][row], tools = shuffle(TOOLS, roll); return shuffle(d.tasks, roll).slice(0, d.daily).map((t, i) => ({...t, side, pays:d.pays === 'tool' ? tools[i%3] : d.pays, amount:d.amount})); };
  const localDay = d => d.getFullYear() + '-' + two(d.getMonth()+1) + '-' + two(d.getDate());
  function open(storage, {clock = () => new Date(), today = () => localDay(clock()), random = Math.random} = {}) {
    const api = saves.open(storage), kit = s => { s.coins = GIFT.coins; s.inventory = {freeze:GIFT.freeze, hammer:GIFT.hammer, sand:GIFT.sand}; return s; };
    let shown = null;                                           // the last state read or written: what the screen draws from, many times a second
    const commit = s => shown = api.commit(s), pick = list => list[Math.floor(random()*list.length)];
    // A brand-new save gets a starter kit, written once. Every new day brings all hearts back and a fresh list of deeds.
    function state() { const s = api.load().state, day = today(), late = s.love.day !== day; if (s.revision === 0) kit(s); else if (!late) return s; if (late) { s.love = {...s.love, day, done:[]}; s.hearts = HEARTS; } return structuredClone(commit(s)); }
    // For drawing only: never change what it returns. forget() after another tab may have written.
    const peek = () => shown?.love.day === today() ? shown : shown = state(), forget = () => { shown = null; };
    const current = () => Math.min(LAST, peek().completedThrough + 1);
    const unlocked = n => Number.isInteger(n) && n >= 1 && n <= LAST && n <= peek().completedThrough + 1;
    const pay = n => n % SECTION === 0 ? 150 : 50;
    // ----- giving. Each returns what it gave as a list of prizes to show: {kind, ...} -----
    const plain = (s, kind, amount) => { if (kind === 'coins') s.coins += amount; else if (kind === 'heart') s.hearts = Math.min(HEARTS, s.hearts+amount); else s.inventory[kind] += amount; return [{kind, amount}]; };
    // A named toy. The one that fills its shelf also pays that shelf's tools.
    function giveToy(s, k) { if (s.shelf[k]) return plain(s, 'coins', SPARE); s.shelf = {...s.shelf, [k]:1}; s.fresh = {...s.fresh, [k]:1}; const t = toy(k), q = SHELVES[t.shelf], full = q.items.every(([i]) => s.shelf[i]); if (full) plain(s, reward(t.shelf), SHELF_PRIZE); return [{kind:'toy', id:k, name:t.name, shelf:t.shelf}, ...full ? [{kind:'shelf', shelf:t.shelf, name:q.name, reward:[reward(t.shelf), SHELF_PRIZE]}] : []]; }
    // A surprise toy comes from the first three shelves with gaps, so shelves fill up steadily. When there are none left it is coins.
    function anyToy(s) { const pool = SHOP.map(q => q.items.filter(([k]) => !s.shelf[k])).filter(q => q.length).slice(0, 3).flat(); return pool.length ? giveToy(s, pick(pool)[0]) : plain(s, 'coins', SPARE); }
    function giveItem(s, k) { if (s.closet[k] || !(k in NAMES)) return plain(s, 'coins', SPARE); s.closet = {...s.closet, [k]:1}; s.fresh = {...s.fresh, [k]:1}; return [{kind:'item', id:k, name:NAMES[k]}]; }
    function anyItem(s) { const pool = PRIZES.filter(k => !s.closet[k]); return pool.length ? giveItem(s, pick(pool)) : plain(s, 'coins', SPARE); }
    // Won, but not put away yet: toys for the bookcase, events first and then in the order of the shelves, and things to wear.
    function waiting() { const s = peek(), all = Object.keys(s.fresh), place = t => (SHELVES[t.shelf].kind === 'event' ? 0 : 1e6) + t.shelf*1000 + t.i; return {toys:all.filter(k => s.shelf[k] && toy(k)).sort((a, b) => place(toy(a))-place(toy(b))), items:all.filter(k => s.closet[k])}; }
    function put(k) { const s = state(); if (!s.fresh[k]) return false; s.fresh = {...s.fresh}; delete s.fresh[k]; commit(s); return true; }
    // Which of his cheering lines comes next: they go round, also from one day to the next.
    function pep() { const s = state(), n = s.pep; s.pep = n+1; commit(s); return n; }
    const mark = (s, k) => { if (s.marks[k]) return false; s.marks = {...s.marks, [k]:1}; return true; };
    const live = () => events.active(clock(), peek().days);
    // Stars won while an event is on count toward it; each rung is paid once, in the commit that reaches it.
    function cheer(s, stars) { return events.active(clock(), s.days).flatMap(e => { const was = s.events[e.key] ?? 0, now = was+stars; s.events = {...s.events, [e.key]:now}; return [{kind:'event', id:e.id, key:e.key, name:e.name, amount:stars, points:now}, ...e.prizes.filter(([need]) => was < need && need <= now).flatMap(([, kind, k]) => (kind === 'toy' ? giveToy : giveItem)(s, k)).map(p => ({...p, event:e.id}))]; }); }
    const all3 = (s, from, to) => { for (let n = from; n <= to; n++) if (s.stars[id(n)] !== 3) return false; return true; };
    // Only the next unfinished level advances and pays, in one commit, so nothing is awarded twice.
    // The bonus for finishing without items is also paid once per level, on any play. `gold`: coins from golden blocks sent home.
    function win(n, moves, items = 0, gold = 0) {
      if (!unlocked(n) || !Number.isSafeInteger(moves) || moves < 1) throw Error('Level is locked');
      const s = state(), key = id(n), first = n === s.completedThrough + 1, best = s.practiceBestMoves[key], stars = rate(items), had = s.stars[key] ?? 0, perfect = !items, prizes = [];
      const bonus = perfect && !s.perfect[key] ? BONUS : 0, coins = (first ? pay(n) : 0) + (had ? 0 : gold);
      if (first) s.completedThrough = n;
      s.coins += coins + bonus;
      if (perfect) s.perfect = {...s.perfect, [key]:1};
      if (best === undefined || moves < best) s.practiceBestMoves = {...s.practiceBestMoves, [key]:moves};
      if (stars > had) s.stars = {...s.stars, [key]:stars};
      // the toys that wait on the levels ending in 5 are hers once she has all three stars there
      if (toyLevel(n) && stars === 3 && mark(s, 'toy-'+n)) for (let i = 0; i < toysAt(n); i++) prizes.push(...anyToy(s));
      if (first && n % SECTION === 0) { s.wheel.spins++; prizes.push({kind:'spin', amount:1}, ...anyItem(s)); }
      if (first && n % WORLD === 0) { const w = worldOf(n); prizes.push(...giveToy(s, 'tr'+two(w)), ...giveItem(s, 'scene-w'+two(w)), ...giveItem(s, 'frame-w'+two(w))); }
      // a section, or a whole world, with every star
      const sec = sectionOf(n), w = worldOf(n); if (stars > had) { if (all3(s, sec*SECTION-SECTION+1, sec*SECTION) && mark(s, 'section-'+sec)) prizes.push({kind:'perfect', name:'section'}, ...anyToy(s)); if (all3(s, w*WORLD-WORLD+1, w*WORLD) && mark(s, 'world-'+w)) prizes.push({kind:'perfect', name:'world'}, ...[1,2,3,4,5].flatMap(() => anyToy(s))); }
      let stamp = null; if (first || s.completedThrough === LAST) { s.stamps = stars === 3 ? s.stamps+1 : 0; stamp = s.stamps; if (s.stamps === STAMPS) { s.stamps = 0; s.hunt.plays++; prizes.push({kind:'scratch', amount:1}); } }
      prizes.push(...cheer(s, first || stars > had ? stars : 1));
      commit(s); return {coins, bonus, first, stars, stamp, prizes, section:first && n % SECTION === 0, world:first && n % WORLD === 0};
    }
    // Running out of time costs a heart, and the stamp card.
    function lose() { const s = state(), stamps = s.stamps; if (s.hearts > 0 || stamps) { s.hearts = Math.max(0, s.hearts-1); s.stamps = 0; commit(s); } return {hearts:s.hearts, stamps}; }
    // The open deeds on each side, or null where today's share is done. `day` keeps the list steady while it is on screen.
    const deeds = side => { const s = peek(); return DEEDS[side].map((_, row) => offered(s.love.day, side, row).find(t => !s.love.done.includes(t.id)) ?? null); };
    function deed(k) {
      const t = [...deeds('hers'), ...deeds('his')].find(d => d?.id === k), s = state(); if (!t || s.love.done.includes(k)) return null;
      s.love.done.push(k); s.love.total++; const got = t.pays === 'heart' && s.hearts >= HEARTS ? plain(s, 'coins', FULL_COINS) : plain(s, t.pays, t.amount), gaps = kindOf('love')[0].items.filter(([i]) => !s.shelf[i]);
      if (s.love.total % LOVE_TOY === 0 && gaps.length) got.push(...giveToy(s, gaps[0][0])); commit(s); return got;
    }
    // Her one card that fills every heart, once a day, when there is room for them.
    const moodReady = () => { const s = peek(); return !s.love.done.includes('mood') && s.hearts < HEARTS; };
    function mood() { const s = state(); if (s.love.done.includes('mood') || s.hearts >= HEARTS) return null; const amount = HEARTS-s.hearts; s.hearts = HEARTS; s.love.done.push('mood'); s.love.total++; commit(s); return [{kind:'heart', amount}]; }
    function spend(tool) { const s = state(); if (!(tool in PRICE) || s.inventory[tool] < 1) return false; s.inventory[tool]--; commit(s); return true; }
    function buy(tool) { const s = state(); if (!(tool in PRICE) || s.coins < PRICE[tool]) return false; s.coins -= PRICE[tool]; s.inventory[tool]++; commit(s); return true; }
    function setting(name, value) { const s = state(); s.settings = {...s.settings, [name]:value}; commit(s); }
    function special(name, value) { const s = state(); if (!(name in s.days)) return false; s.days = {...s.days, [name]:value}; commit(s); return true; }
    function reset() { const s = state(); commit(kit({...saves.defaults(), revision:s.revision, settings:s.settings, days:s.days, look:s.look})); }

    // All of it as text, for another phone; and back again. This phone keeps its own sound and motion settings, and the save that was here stays
    // behind as the backup until the next change.
    const copy = () => JSON.stringify(state()), read = raw => saves.decode(raw);
    // For looking around: a save in which every level before `n` is as good as played, with something to spin, scratch and open. Not stored here.
    function visit(n) {
      const s = state(), row = v => Object.fromEntries(Array.from({length:n-1}, (_, i) => [id(i+1), v])), set = list => Object.fromEntries(list.map(k => [k, 1])), upTo = (k, make) => Array.from({length:Math.floor((n-1)/k)}, (_, i) => make(i+1)).flat();
      const some = list => list.slice(0, Math.ceil(list.length*(n-1)/LAST)).filter((_, i) => i%5 !== 4), ids = shelves => shelves.flatMap(q => q.items.map(([k]) => k));
      const toys = some(ids(SHOP)), limited = some(ids(kindOf('event'))), fresh = [...limited.slice(-1), ...toys.slice(-2), ...some(PRIZES).slice(-1)];   // a few still to put away
      return JSON.stringify({...s, fresh:set(fresh), completedThrough:n-1, stars:row(3), perfect:row(1), practiceBestMoves:row(20), hearts:HEARTS, coins:5000, stamps:0, wheel:{...s.wheel, spins:3}, hunt:{...s.hunt, open:0, plays:SQUARES},
        shelf:set([...some(ids(SHOP)), ...some(ids(SHELVES.filter(q => q.kind && q.kind !== 'trophy'))), ...upTo(WORLD, w => 'tr'+two(w))]), closet:set([...some(PRIZES), ...upTo(WORLD, w => ['scene-w'+two(w), 'frame-w'+two(w)])]),
        marks:set([...upTo(SECTION, i => 'section-'+i), ...upTo(WORLD, w => 'world-'+w), ...upTo(1, i => toyLevel(i) ? ['toy-'+i] : [])])});
    }
    function paste(raw) { const s = read(raw), here = state(); commit({...s, revision:here.revision, settings:here.settings}); }

    // ----- daily gift -----
    const giftReady = () => peek().daily.day !== today();
    const nextGift = () => GIFTS[peek().daily.count % GIFTS.length];
    function claimGift() { const s = state(); if (s.daily.day === today()) return null; const [kind, amount] = GIFTS[s.daily.count % GIFTS.length], got = kind === 'toy' ? anyToy(s) : plain(s, kind, amount); s.daily = {day:today(), count:s.daily.count+1}; commit(s); return got; }

    // ----- prize wheel -----
    const spins = () => peek().wheel.spins;
    function spin() {
      const s = state(); if (s.wheel.spins < 1) return null;
      let left = random()*SLICES.reduce((sum, x) => sum + x[2], 0), slice = 0; while (slice < SLICES.length-1 && (left -= SLICES[slice][2]) >= 0) slice++;
      const [kind, amount] = SLICES[slice]; s.wheel.spins--; const got = kind === 'toy' ? Array.from({length:amount}, () => anyToy(s)).flat() : kind === 'item' ? anyItem(s) : plain(s, kind, amount); commit(s); return {slice, got};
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
    // Four toys and something to wear.
    function openChest() { if (!hunt().ready) return null; const s = state(), got = [...Array.from({length:CHEST_TOYS}, () => anyToy(s)).flat(), ...anyItem(s)]; s.hunt.chests++; deal(s); commit(s); return got; }

    // Ordering a missing toy: half of its shelf has to be won first, so a shelf is started with prizes and finished with coins.
    const orderable = k => { const t = toy(k), q = t && SHELVES[t.shelf], s = peek(); return Boolean(q) && !q.kind && !s.shelf[k] && q.items.filter(([i]) => !s.shelf[i]).length <= q.items.length/2; };
    function order(k) { const s = state(); if (!orderable(k) || s.coins < ORDER) return null; s.coins -= ORDER; const got = giveToy(s, k); commit(s); return got; }

    // ----- her portrait -----
    const owns = k => FREE.includes(k) || Boolean(peek().closet[k]), look = () => ({...PORTRAIT, ...peek().look});
    function wear(slot, k) { if (k && /^(hat|face|neck|ears|body|scene|frame)$/.test(slot) && !(k.startsWith(slot+'-') && owns(k))) return false; if (k && slot === 'pal' && !peek().shelf[k]) return false; const s = state(); s.look = {...s.look, [slot]:k ?? ''}; if (slot !== 'pal' && s.fresh[k]) { s.fresh = {...s.fresh}; delete s.fresh[k]; } commit(s); return true; }
    return {state, peek, forget, clock, current, unlocked, pay, win, lose, deeds, deed, mood, moodReady, spend, buy, setting, special, reset, copy, read, visit, paste, giftReady, nextGift, claimGift, spins, spin, hunt, scratch, chestReady, openChest, orderable, order, live, coming:() => events.next(clock(), peek().days), owns, look, wear, waiting, put, pep};
  }
  // Every fifth level hides toys, and the farther up the road, the more of them.
  const toyLevel = n => n % 5 === 0 && n % SECTION !== 0, toysAt = n => worldOf(n) <= 5 ? 1 : worldOf(n) <= 12 ? 2 : 3;
  return {open, LAST, SECTION, WORLD, WORLDS, PRICE, GIFT, BONUS, HEARTS, GIFTS, SLICES, SHELVES, SHOP, SHELF_PRIZE, SPARE, ORDER, CARS, BUTTONS, STAMPS, CHEST_TOYS, DEEDS, LOVE_TOY, FULL_COINS, FREE, PRIZES, FESTIVE, NAMES, PORTRAIT, id, rate, layout, toy, reward, toyLevel, toysAt, worldOf, sectionOf};
})();
if (typeof module !== 'undefined') module.exports = workshopCampaign;
