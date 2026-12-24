/* The calendar: one event for every month, a short one for every big day, and two private ones, her birthday and the anniversary.
   Pure rules. Stars won on any level while an event is on count toward its prizes, and its toys can only be won while it lasts. */
const workshopEvents = (() => {
  const two = v => String(v).padStart(2, '0'), at = (y, m, d) => new Date(y, m-1, d), plus = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate()+n);
  const nth = (y, m, weekday, n) => { const first = at(y, m, 1).getDay(); return at(y, m, 1+(weekday-first+7)%7+7*(n-1)); };
  function easter(y) { const a = y%19, b = Math.floor(y/100), c = y%100, d = Math.floor(b/4), e = b%4, f = Math.floor((b+8)/25), g = Math.floor((b-f+1)/3), h = (19*a+b-d-g+15)%30, i = Math.floor(c/4), k = c%4, l = (32+2*e+2*i-h-k)%7, m = Math.floor((a+11*h+22*l)/451), n = h+l-7*m+114; return at(y, Math.floor(n/31), n%31+1); }
  // id, name, its four toys, what she can wear at the end, two colours, a line about it
  const MONTHS = [
    ['jan','Winter Wonderland',['snowglobe','hotcocoa','skipenguin','mittens'],'hat-earmuffs',['#2f7fb8','#cfeaf6'],'Snow is falling on the workshop.'],
    ['feb','Sweetheart Season',['cupidbear','lovebug','lovepotion','heartballoons'],'face-hearts',['#c62e58','#ffd0dc'],'Love is in the air, and on the workbench.'],
    ['mar','Luck of the Toymaker',['leprechaun','potofgold','luckypig','shamrock'],'hat-lucky',['#1f8a4a','#ffe08a'],'There is gold at the end of this one.'],
    ['apr','Spring Fling',['easterbunny','paintedegg','hatchling','rainduck'],'hat-bunnyears',['#7a5cc4','#d9f2c8'],'Everything is hatching.'],
    ['may','Blossom Festival',['flowerbear','nestlings','maypole','strawberrycart'],'hat-flowers',['#d0467e','#fbe3ec'],'The garden has come to the workshop.'],
    ['jun','Splash Party',['flamingofloat','coolcrab','lemonadestand','surfpup'],'face-snorkel',['#1897b5','#fff0a8'],'Summer is here. Bring a towel.'],
    ['jul','Star-Spangled Fair',['fireworkrocket','sambear','libertybell','goldeagle'],'hat-samhat',['#27489c','#f5e9dc'],'Stars, stripes and sparklers.'],
    ['aug','Island Luau',['tikitotem','ukulele','hulabear','volcano'],'neck-lei',['#d8622a','#fbe2a0'],'Aloha from the workshop.'],
    ['sep','Harvest Fair',['haywagon','applebasket','leaffox','pumpkincrow'],'hat-strawhat',['#b4631c','#f8dfa0'],'The barn doors are open.'],
    ['oct','Spooky Season',['jackolantern','trickghost','mummybear','witchbrew'],'hat-witchhat',['#5c2f86','#ffb347'],'Something giggles under the workbench.'],
    ['nov','Thankful Table',['pilgrimturkey','cornucopia','pumpkinpie','paradeballoon'],'hat-leaves',['#a1461c','#f6d9a6'],'So much to be grateful for.'],
    ['dec','Christmas Workshop',['santa','xmastree','nutcracker','santasleigh'],'hat-santahat',['#b3222c','#e9f5df'],'The busiest month in the workshop.']];
  // What the blocks carry while a month's event is on: one, many. LOT of them win a prize, again and again; GOLDEN win the golden one for the bookcase, once.
  const TOKENS = {jan:['snowflake','snowflakes'], feb:['heart','paper hearts'], mar:['clover','clovers'], apr:['egg','eggs'], may:['blossom','blossoms'], jun:['seashell','seashells'], jul:['star','sparkler stars'], aug:['pineapple','pineapples'], sep:['acorn','acorns'], oct:['pumpkin','pumpkins'], nov:['leaf','leaves'], dec:['candy cane','candy canes']}, LOT = 30, GOLDEN = 600;
  // The stars each prize takes. Ten new levels bring about 28: a month's last prize is some two weeks of that, a big day's last one three to four days.
  const STEPS = [40, 100, 180, 280, 400], SHORT = [45, 90], OURS = [30, 65, 105, 150];
  // Until December 24, 2026 they were far easier. What was won under those goals keeps its place on the new ladder: the same prizes won, and as far toward the next.
  const EASY = {STEPS:[8, 20, 36, 56, 80], SHORT:[12, 24], OURS:[6, 14, 24, 36], GOLDEN:200};
  const climbed = (key, n) => { const id = key.slice(0, key.lastIndexOf('-')), kind = MONTHS.some(m => m[0] === id) ? 'STEPS' : DAYS.some(d => d[0] === id) ? 'SHORT' : 'OURS', was = [0, ...EASY[kind]], now = [0, ...{STEPS, SHORT, OURS}[kind]], k = was.findLastIndex(v => v <= n); return k === was.length-1 ? now[k]+n-was[k] : now[k]+Math.floor((n-was[k])/(was[k+1]-was[k])*(now[k+1]-now[k])); };
  const carried = n => n*GOLDEN/EASY.GOLDEN;
  // The big days: from and to, the toy, something to wear.
  const DAYS = [
    ['newyear','New Year’s Eve',y => [at(y, 12, 29), at(y+1, 1, 3)],'midnightclock','face-stars',['#1d2f6f','#ffe08a'],'Three, two, one…'],
    ['valentine','Valentine’s Day',y => [at(y, 2, 11), at(y, 2, 16)],'heartballoonride','ears-heartdrops',['#c21f45','#ffd9e2'],'A ride for two.'],
    ['patrick','St. Patrick’s Day',y => [at(y, 3, 14), at(y, 3, 19)],'goldclover','ears-gems',['#157a3d','#fff0a0'],'Everyone is a little lucky today.'],
    ['easter','Easter',y => { const e = easter(y); return [plus(e, -4), plus(e, 2)]; },'jewelegg','hat-candy',['#8759c9','#fff3b0'],'One very special egg is hidden here.'],
    ['mothers','Mother’s Day',y => { const d = nth(y, 5, 0, 2); return [plus(d, -4), plus(d, 2)]; },'mamabear','neck-locket',['#d05a86','#fdebd8'],'For the ones who hold us.'],
    ['july4','Fourth of July',y => [at(y, 7, 1), at(y, 7, 6)],'skyshow','face-shades',['#1f3f95','#ffd9d9'],'Look up!'],
    ['halloween','Halloween',y => [at(y, 10, 27), at(y, 11, 2)],'hauntedhouse','face-mask',['#3d1f5e','#ff9f3a'],'Trick or treat?'],
    ['thanksgiving','Thanksgiving',y => { const d = nth(y, 11, 4, 4); return [plus(d, -4), plus(d, 3)]; },'feasttable','body-apron',['#94421a','#ffe2ad'],'There is always room for one more.'],
    ['christmas','Christmas Week',y => [at(y, 12, 19), at(y, 12, 27)],'stockingkitten','body-xmas',['#14623b','#ffd9d0'],'Something is wriggling in that stocking.']];
  const PRIVATE = [
    ['birthday','Birthday Week',['birthdaybear','gifttower','pinata'],'hat-party',['#c93a86','#fff0b0'],'This one is all about you.'],
    ['anniversary','Anniversary Week',['toastglasses','ringdoves','weddingbears'],'hat-veil',['#a8323f','#fff3dc'],'Here’s to the two of you.']];
  // What a man's portrait wins where hers wins something that is only for her.
  const HIS = {'hat-earmuffs':'hat-trapper', 'face-hearts':'neck-lovetie', 'hat-bunnyears':'hat-duckcap', 'hat-flowers':'hat-boater', 'hat-witchhat':'hat-pumpkin', 'hat-leaves':'hat-pilgrim', 'ears-heartdrops':'body-velvet',
    'ears-gems':'body-luckyvest', 'hat-candy':'neck-eggtie', 'neck-locket':'neck-carnation', 'face-mask':'face-phantom', 'hat-veil':'body-groom'};
  const make = (id, year, name, start, end, prizes, colors, text, kind, shelf) => ({id, key:id+'-'+year, name, start:start.getTime(), end:end.getTime(), prizes, colors, text, kind, shelf});
  const rungs = (steps, toys, item) => [...toys.map(t => ['toy', t]), ['item', item]].map((p, i) => [steps[i], ...p]);
  // Every event that touches the days around `now`; `days` holds the two private dates as MM-DD.
  function all(now, days = {}, man = false) {
    const y = now.getFullYear(), list = [];
    for (const m of [0, 1]) { const d = new Date(y, now.getMonth()+m, 1), [id, name, toys, item, colors, text] = MONTHS[d.getMonth()]; list.push(make(id, d.getFullYear(), name, d, new Date(d.getFullYear(), d.getMonth()+1, 1), rungs(STEPS, toys, item), colors, text, 'month', 'ev-'+id)); list.at(-1).token = {i:d.getMonth(), one:TOKENS[id][0], many:TOKENS[id][1], toy:'gold-'+id}; }
    for (const year of [y-1, y, y+1]) {
      for (const [id, name, when, toy, item, colors, text] of DAYS) { const [a, b] = when(year); list.push(make(id, year, name, a, b, rungs(SHORT, [toy], item), colors, text, 'day', 'ev-days')); }
      for (const [id, name, toys, item, colors, text] of PRIVATE) { if (!/^\d{2}-\d{2}$/.test(days[id] ?? '')) continue; const [m, d] = days[id].split('-').map(Number), on = at(year, m, d); list.push(make(id, year, name, plus(on, -3), plus(on, 4), rungs(OURS, toys, item), colors, text, 'ours', 'ev-'+id)); }
    }
    if (man) for (const e of list) e.prizes = e.prizes.map(([n, kind, k]) => [n, kind, HIS[k] ?? k]);
    return list;
  }
  const rank = {ours:0, day:1, month:2};
  const active = (now, days, man) => all(now, days, man).filter(e => e.start <= now.getTime() && now.getTime() < e.end).sort((a, b) => a.end-b.end || rank[a.kind]-rank[b.kind]);     // the one that ends first comes first
  // The next one to look forward to, within three weeks.
  const next = (now, days, man) => all(now, days, man).filter(e => e.start > now.getTime() && e.start-now.getTime() < 21*864e5).sort((a, b) => a.start-b.start || rank[a.kind]-rank[b.kind])[0] ?? null;
  // How long is left, in the largest units that matter.
  function left(ms) { const s = Math.max(0, Math.floor(ms/1000)), d = Math.floor(s/86400), h = Math.floor(s%86400/3600), m = Math.floor(s%3600/60); return d > 1 ? d + ' days' : d === 1 ? '1 day ' + h + 'h' : h > 0 ? h + 'h ' + m + 'm' : m > 0 ? m + 'm ' + two(s%60) + 's' : s + 's'; }
  const short = ms => { const h = ms/36e5; return h >= 24 ? Math.floor(h/24) + 'd' : h >= 1 ? Math.floor(h) + 'h' : Math.max(1, Math.floor(h*60)) + 'm'; };
  return {all, active, next, left, short, easter, MONTHS, DAYS, PRIVATE, HIS, STEPS, SHORT, OURS, TOKENS, LOT, GOLDEN, EASY, climbed, carried};
})();
if (typeof module !== 'undefined') module.exports = workshopEvents;
