/* Progression, coins and tool stock on top of the versioned save. Pure; storage is injected. */
const workshopCampaign = (() => {
  const saves = typeof workshopSaves !== 'undefined' ? workshopSaves : require('../saves.js');
  const LAST = 100, GIFT = {coins:500, freeze:3, hammer:3, sand:3};
  const PRICE = {freeze:300, hammer:500, sand:400};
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
    function win(n, moves) {
      if (!unlocked(n) || !Number.isSafeInteger(moves) || moves < 1) throw Error('Level is locked');
      const s = state(), first = n === s.completedThrough + 1, best = s.practiceBestMoves[id(n)];
      if (first) { s.completedThrough = n; s.coins += reward(n); }
      if (best === undefined || moves < best) s.practiceBestMoves = {...s.practiceBestMoves, [id(n)]:moves};
      else if (!first) return {coins:0, first:false};
      api.commit(s);
      return {coins:first ? reward(n) : 0, first};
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
  return {open, LAST, PRICE, GIFT, id};
})();
if (typeof module !== 'undefined') module.exports = workshopCampaign;
