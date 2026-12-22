/* Progression, coins and tool stock on top of the versioned save. Pure; storage is injected. */
const workshopCampaign = (() => {
  const saves = typeof workshopSaves !== 'undefined' ? workshopSaves : require('../saves.js');
  const LAST = 100, GIFT = {coins:500, freeze:3, hammer:3, sand:3};
  const PRICE = {freeze:300, hammer:500, sand:400};
  const BONUS = 25;
  // Most moves that still earn three or two stars. Using any item costs one star; finishing always earns one.
  const limits = par => ({3:par + Math.ceil(par*.1), 2:par + Math.ceil(par*.35)});
  const rate = (moves, par, items = 0) => { const most = limits(par); return Math.max(1, (moves <= most[3] ? 3 : moves <= most[2] ? 2 : 1) - (items ? 1 : 0)); };
  const id = n => 'level-' + String(n).padStart(3,'0');
  function open(storage) {
    const api = saves.open(storage);
    // A brand-new save gets a starter kit, written once.
    function state() {
      let s = api.load().state;
      if (s.revision === 0) { s.coins = GIFT.coins; s.inventory = {freeze:GIFT.freeze, hammer:GIFT.hammer, sand:GIFT.sand}; s = api.commit(s); }
      return s;
    }
    const current = () => Math.min(LAST, state().completedThrough + 1);
    const unlocked = n => Number.isInteger(n) && n >= 1 && n <= LAST && n <= state().completedThrough + 1;
    const reward = n => n % 10 === 0 ? 150 : 50;
    // Only the next unfinished level advances and pays, in one commit, so nothing is awarded twice.
    // The bonus for par or better without items is also paid once per level, on any play.
    function win(n, moves, par = moves, items = 0) {
      if (!unlocked(n) || !Number.isSafeInteger(moves) || moves < 1) throw Error('Level is locked');
      const s = state(), key = id(n), first = n === s.completedThrough + 1, best = s.practiceBestMoves[key], stars = rate(moves, par, items);
      const perfect = moves <= par && !items, bonus = perfect && !s.perfect[key] ? BONUS : 0, coins = first ? reward(n) : 0;
      if (first) s.completedThrough = n;
      s.coins += coins + bonus;
      if (perfect) s.perfect = {...s.perfect, [key]:1};
      if (best === undefined || moves < best) s.practiceBestMoves = {...s.practiceBestMoves, [key]:moves};
      if (stars > (s.stars[key] ?? 0)) s.stars = {...s.stars, [key]:stars};
      api.commit(s);
      return {coins, bonus, first, stars, perfect};
    }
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
    function reset() { const s = state(); const d = saves.defaults(); api.commit({...d, revision:s.revision, coins:GIFT.coins, inventory:{freeze:GIFT.freeze,hammer:GIFT.hammer,sand:GIFT.sand}, settings:s.settings}); }
    return {state, current, unlocked, reward, win, spend, buy, setting, reset};
  }
  return {open, LAST, PRICE, GIFT, BONUS, id, rate, limits};
})();
if (typeof module !== 'undefined') module.exports = workshopCampaign;
