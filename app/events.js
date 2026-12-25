/* The calendar: one event for every month, a short one for every big day, and two private ones, her birthday and the anniversary.
   Pure rules. Only one event is on at a time, and an event's toys can only be won while it lasts. */
const workshopEvents = (() => {
  const two = v => String(v).padStart(2, '0'), at = (y, m, d) => new Date(y, m-1, d), plus = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate()+n);
  const nth = (y, m, weekday, n) => { const first = at(y, m, 1).getDay(); return at(y, m, 1+(weekday-first+7)%7+7*(n-1)); };
  const last = (y, m, weekday) => { const end = new Date(y, m, 0); return plus(end, -((end.getDay()-weekday+7)%7)); };
  // The first evening of Hanukkah, in days after November 20, for 2025 to 2065; the Hebrew calendar repeats itself every 19 years, near enough for after that.
  const KISLEV = [24,14,34,22,11,30,19,7,26,16,35,23,12,31,21,9,27,17,36,24,13,33,22,9,29,19,8,25,15,35,24,12,31,20,9,27,17,36,25,13,32], lights = y => { let i = y-2025; while (i >= KISLEV.length) i -= 19; while (i < 0) i += 19; return at(y, 11, 20+KISLEV[i]); };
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
  // What the blocks carry while a month's event is on: one, many. Each one counts as one. LOT of them win a prize, again and again; GOLDEN win the golden one for the bookcase, once.
  const TOKENS = {jan:['snowflake','snowflakes'], feb:['heart','paper hearts'], mar:['clover','clovers'], apr:['egg','eggs'], may:['blossom','blossoms'], jun:['seashell','seashells'], jul:['star','sparkler stars'], aug:['pineapple','pineapples'], sep:['acorn','acorns'], oct:['pumpkin','pumpkins'], nov:['leaf','leaves'], dec:['candy cane','candy canes']}, LOT = 20, GOLDEN = 360;
  // The stars each prize takes. Ten new levels bring about 28: a month's last prize is some two weeks of that, a big day's last one three to four days.
  const STEPS = [40, 100, 180, 280, 400], SHORT = [45, 90], OURS = [30, 65, 105, 150];
  // Until December 24, 2026 they were far easier. What was won under those goals keeps its place on the new ladder: the same prizes won, and as far toward the next.
  const EASY = {STEPS:[8, 20, 36, 56, 80], SHORT:[12, 24], OURS:[6, 14, 24, 36], GOLDEN:200};
  const climbed = (key, n) => { const id = key.slice(0, key.lastIndexOf('-')), kind = MONTHS.some(m => m[0] === id) ? 'STEPS' : DAYS.some(d => d[0] === id) ? 'SHORT' : 'OURS', was = [0, ...EASY[kind]], now = [0, ...{STEPS, SHORT, OURS}[kind]], k = was.findLastIndex(v => v <= n); return k === was.length-1 ? now[k]+n-was[k] : now[k]+Math.floor((n-was[k])/(was[k+1]-was[k])*(now[k+1]-now[k])); };
  const carried = n => Math.round(n*GOLDEN/EASY.GOLDEN);
  // The big days: from and to, the toy, something to wear.
  const DAYS = [
    ['newyear','New Year’s Eve',y => [at(y, 12, 29), at(y+1, 1, 3)],'midnightclock','face-stars',['#1d2f6f','#ffe08a'],'Three, two, one…'],
    ['mlk','Martin Luther King Jr. Day',y => { const d = nth(y, 1, 1, 3); return [plus(d, -3), plus(d, 2)]; },'peacedove','neck-dove',['#2b5f8f','#ffe9b8'],'A dream big enough for everyone.'],
    ['valentine','Valentine’s Day',y => [at(y, 2, 11), at(y, 2, 16)],'heartballoonride','ears-heartdrops',['#c21f45','#ffd9e2'],'A ride for two.'],
    ['presidents','Presidents’ Day',y => { const d = nth(y, 2, 1, 3); return [plus(d, -3), plus(d, 2)]; },'abebear','hat-tricorn',['#273c75','#f3e3c0'],'Hats off to this one.'],
    ['patrick','St. Patrick’s Day',y => [at(y, 3, 14), at(y, 3, 19)],'goldclover','ears-gems',['#157a3d','#fff0a0'],'Everyone is a little lucky today.'],
    ['easter','Easter',y => { const e = easter(y); return [plus(e, -4), plus(e, 2)]; },'jewelegg','hat-candy',['#8759c9','#fff3b0'],'One very special egg is hidden here.'],
    ['mothers','Mother’s Day',y => { const d = nth(y, 5, 0, 2); return [plus(d, -4), plus(d, 2)]; },'mamabear','neck-locket',['#d05a86','#fdebd8'],'For the ones who hold us.'],
    ['memorial','Memorial Day',y => { const d = last(y, 5, 1); return [plus(d, -3), plus(d, 2)]; },'poppywreath','neck-poppy',['#23395d','#f6dcd6'],'We remember, and we say thank you.'],
    ['juneteenth','Juneteenth',y => [at(y, 6, 16), at(y, 6, 21)],'jubileestar','neck-jubilee',['#a61e2d','#e9f0ff'],'A bright star for freedom.'],
    ['fathers','Father’s Day',y => { const d = nth(y, 6, 0, 3); return [plus(d, -4), plus(d, 2)]; },'papabear','neck-rosette',['#1f5d6b','#ffe3b0'],'For the ones who fix everything.'],
    ['july4','Fourth of July',y => [at(y, 7, 1), at(y, 7, 6)],'skyshow','face-shades',['#1f3f95','#ffd9d9'],'Look up!'],
    ['labor','Labor Day',y => { const d = nth(y, 9, 1, 1); return [plus(d, -3), plus(d, 2)]; },'handybear','neck-tape',['#b55a12','#fff0b8'],'Tools down, feet up.'],
    ['columbus','Columbus Day',y => { const d = nth(y, 10, 1, 2); return [plus(d, -3), plus(d, 2)]; },'tallship','neck-spyglass',['#1d5c86','#fbe7c0'],'There is a whole world out there.'],
    ['halloween','Halloween',y => [at(y, 10, 27), at(y, 11, 2)],'hauntedhouse','face-mask',['#3d1f5e','#ff9f3a'],'Trick or treat?'],
    ['veterans','Veterans Day',y => [at(y, 11, 9), at(y, 11, 14)],'servicebear','hat-service',['#3f5233','#f4e6bd'],'Thank you to everyone who served.'],
    ['thanksgiving','Thanksgiving',y => { const d = nth(y, 11, 4, 4); return [plus(d, -4), plus(d, 3)]; },'feasttable','body-apron',['#94421a','#ffe2ad'],'There is always room for one more.'],
    ['hanukkah','Hanukkah',y => { const d = lights(y); return [d, plus(d, 9)]; },'menorah','neck-dreidel',['#1f4fa3','#fff0b0'],'One more light every night.'],
    ['christmas','Christmas Week',y => [at(y, 12, 19), at(y, 12, 27)],'stockingkitten','body-xmas',['#14623b','#ffd9d0'],'Something is wriggling in that stocking.']];
  const PRIVATE = [
    ['birthday','Birthday Week',['birthdaybear','gifttower','pinata'],'hat-party',['#c93a86','#fff0b0'],'This one is all about you.'],
    ['anniversary','Anniversary Week',['toastglasses','ringdoves','weddingbears'],'hat-veil',['#a8323f','#fff3dc'],'Here’s to the two of you.']];
  // The day itself: what it is called, when it is, the greeting that opens over the map that day, a line under it, and what fills the air: fireworks,
  // petals, or tokens of the months by number. A quiet one has no cheering and nobody dances.
  const GREET = {
    newyear:['New Year’s Day', y => at(y+1, 1, 1), 'Happy New Year!', 'A brand-new year of little adventures starts today.', 'fireworks'],
    mlk:['Martin Luther King Jr. Day', y => nth(y, 1, 1, 3), 'A day for dreamers', 'Today we remember Dr. King, and a dream big enough for everyone.', [6], true],
    valentine:['Valentine’s Day', y => at(y, 2, 14), 'Happy Valentine’s Day!', 'You are somebody’s favorite person. Guess whose!', [1]],
    presidents:['Presidents’ Day', y => nth(y, 2, 1, 3), 'Happy Presidents’ Day!', 'Hats off! The tall ones especially.', [6]],
    patrick:['St. Patrick’s Day', y => at(y, 3, 17), 'Happy St. Patrick’s Day!', 'May your pockets be heavy and your blocks slide easy.', [2]],
    easter:['Easter Sunday', easter, 'Happy Easter!', 'Someone with long ears was here this morning.', [3, 4]],
    mothers:['Mother’s Day', y => nth(y, 5, 0, 2), 'Happy Mother’s Day!', 'Today is for the ones who love us best.', [4, 1]],
    memorial:['Memorial Day', y => last(y, 5, 1), 'Memorial Day', 'Today we remember those who gave everything.', 'petals', true],
    juneteenth:['Juneteenth', y => at(y, 6, 19), 'Happy Juneteenth!', 'Today we celebrate freedom.', 'fireworks'],
    fathers:['Father’s Day', y => nth(y, 6, 0, 3), 'Happy Father’s Day!', 'For the ones who fix things, carry things and know the way.', [1, 6]],
    july4:['Fourth of July', y => at(y, 7, 4), 'Happy Fourth of July!', 'Look up! The sky is putting on a show.', 'fireworks'],
    labor:['Labor Day', y => nth(y, 9, 1, 1), 'Happy Labor Day!', 'Even robots put their wrenches down today.', [6, 7]],
    columbus:['Columbus Day', y => nth(y, 10, 1, 2), 'Hello, explorer!', 'Every big trip starts with one little step.', [5, 6]],
    halloween:['Halloween', y => at(y, 10, 31), 'Happy Halloween!', 'Trick or treat? The robot says treat.', [9]],
    veterans:['Veterans Day', y => at(y, 11, 11), 'Thank you, veterans', 'Today we thank everyone who served.', [6], true],
    thanksgiving:['Thanksgiving Day', y => nth(y, 11, 4, 4), 'Happy Thanksgiving!', 'So much to be thankful for. You, for a start.', [10, 8]],
    hanukkah:['The first night of Hanukkah', lights, 'Happy Hanukkah!', 'One more light every night.', [6, 0]],
    christmas:['Christmas Day', y => at(y, 12, 25), 'Merry Christmas!', 'The robot has been up since four.', [0, 11]],
    birthday:['Her birthday', null, 'Happy birthday!', 'Today the whole workshop is all about you.', 'fireworks'],
    anniversary:['Your anniversary', null, 'Happy anniversary!', 'Here’s to the two of you, and to every year so far.', [1, 4]]};
  // When a day comes around in the round of year `y`; null for a private one that has not been set.
  function on(id, y, days = {}) { const [, when] = GREET[id]; if (when) return when(y); if (!/^\d{2}-\d{2}$/.test(days[id] ?? '')) return null; const [m, d] = days[id].split('-').map(Number); return at(y, m, d); }
  // The first time a day comes after the moment `from`, or is still going on then.
  function nextTime(id, from, days) { for (const y of [-1, 0, 1, 2]) { const d = GREET[id] && on(id, from.getFullYear()+y, days); if (d && plus(d, 1) > from) return d; } return null; }
  // Every day that can still be looked forward to, the nearest first: [id, title, date].
  const upcoming = (now, days) => Object.keys(GREET).map(id => [id, GREET[id][0], nextTime(id, now, days)]).filter(q => q[2]).sort((a, b) => a[2]-b[2]);
  // Whatever is celebrated on the very day of `now`: the events of today that have a greeting.
  const greetings = (now, days, man) => current(now, days, man).filter(e => GREET[e.id]).map(e => ({...e, on:on(e.id, +e.key.slice(-4), days)})).filter(e => e.on.toDateString() === now.toDateString()).map(e => { const [title, , hello, line, air, quiet = false] = GREET[e.id]; return {...e, title, hello, line, air, quiet}; });
  // What a man's portrait wins where hers wins something that is only for her.
  const HIS = {'hat-earmuffs':'hat-trapper', 'face-hearts':'neck-lovetie', 'hat-bunnyears':'hat-duckcap', 'hat-flowers':'hat-boater', 'hat-witchhat':'hat-pumpkin', 'hat-leaves':'hat-pilgrim', 'ears-heartdrops':'body-velvet',
    'ears-gems':'body-luckyvest', 'hat-candy':'neck-eggtie', 'neck-locket':'neck-carnation', 'face-mask':'face-phantom', 'hat-veil':'body-groom'};
  const make = (id, year, name, start, end, prizes, colors, text, kind, shelf) => ({id, key:id+'-'+year, name, start:start.getTime(), end:end.getTime(), prizes, colors, text, kind, shelf});
  const rungs = (steps, toys, item) => [...toys.map(t => ['toy', t]), ['item', item]].map((p, i) => [steps[i], ...p]);
  // Every event that touches the days around `now`; `days` holds the two private dates as MM-DD.
  // The screens ask many times a second, so the answer is kept until the month, the dates or the portrait change. Nobody may alter it.
  let kept = '', keptList = [];
  function all(now, days = {}, man = false) {
    const y = now.getFullYear(), key = [y, now.getMonth(), now.getTimezoneOffset(), days.birthday, days.anniversary, man].join(), list = []; if (key === kept) return keptList;
    for (const m of [0, 1]) { const d = new Date(y, now.getMonth()+m, 1), [id, name, toys, item, colors, text] = MONTHS[d.getMonth()]; list.push(make(id, d.getFullYear(), name, d, new Date(d.getFullYear(), d.getMonth()+1, 1), rungs(STEPS, toys, item), colors, text, 'month', 'ev-'+id)); list.at(-1).token = {i:d.getMonth(), one:TOKENS[id][0], many:TOKENS[id][1], toy:'gold-'+id}; }
    for (const year of [y-1, y, y+1]) {
      for (const [id, name, when, toy, item, colors, text] of DAYS) { const [a, b] = when(year); list.push(make(id, year, name, a, b, rungs(SHORT, [toy], item), colors, text, 'day', 'ev-days')); }
      for (const [id, name, toys, item, colors, text] of PRIVATE) { if (!/^\d{2}-\d{2}$/.test(days[id] ?? '')) continue; const [m, d] = days[id].split('-').map(Number), on = at(year, m, d); list.push(make(id, year, name, plus(on, -3), plus(on, 4), rungs(OURS, toys, item), colors, text, 'ours', 'ev-'+id)); }
    }
    if (man) for (const e of list) e.prizes = e.prizes.map(([n, kind, k]) => [n, kind, HIS[k] ?? k]);
    kept = key; return keptList = list;
  }
  const rank = {ours:0, day:1, month:2};
  const current = (now, days, man) => all(now, days, man).filter(e => e.start <= now.getTime() && now.getTime() < e.end).sort((a, b) => rank[a.kind]-rank[b.kind] || a.start-b.start || a.end-b.end);
  // Events never overlap: one is on at a time. Her days come before a big day, a big day before the month; of two alike, the one already going
  // finishes first. The month waits, keeping what was won, and its time left is shown only up to the next pause.
  // `done` marks events that are finished with and step aside early, so that the one that was waiting can go on.
  function active(now, days, man, done = () => false) {
    const e = current(now, days, man).find(q => !done(q)); if (!e) return [];
    const cut = Math.min(e.end, ...all(now, days, man).filter(o => rank[o.kind] < rank[e.kind] && o.start > now.getTime()).map(o => o.start)); return [cut < e.end ? {...e, end:cut} : e];
  }
  // The next one to look forward to, within three weeks.
  const next = (now, days, man) => all(now, days, man).filter(e => e.start > now.getTime() && e.start-now.getTime() < 21*864e5).sort((a, b) => a.start-b.start || rank[a.kind]-rank[b.kind])[0] ?? null;
  // How long is left, in the largest units that matter.
  function left(ms) { const s = Math.max(0, Math.floor(ms/1000)), d = Math.floor(s/86400), h = Math.floor(s%86400/3600), m = Math.floor(s%3600/60); return d > 1 ? d + ' days' : d === 1 ? '1 day ' + h + 'h' : h > 0 ? h + 'h ' + m + 'm' : m > 0 ? m + 'm ' + two(s%60) + 's' : s + 's'; }
  const short = ms => { const h = ms/36e5; return h >= 24 ? Math.floor(h/24) + 'd' : h >= 1 ? Math.floor(h) + 'h' : Math.max(1, Math.floor(h*60)) + 'm'; };
  return {GREET, on, nextTime, upcoming, greetings, all, active, next, left, short, easter, MONTHS, DAYS, PRIVATE, HIS, STEPS, SHORT, OURS, TOKENS, LOT, GOLDEN, EASY, climbed, carried};
})();
if (typeof module !== 'undefined') module.exports = workshopEvents;
