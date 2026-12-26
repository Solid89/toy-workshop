/* How long each level's clock runs: a brisk pace for the drags its solution needs, a little thought for every block that must first
   be moved aside, and some grace on the first three levels. The pace allows for more searching as boards fill up.
   Tuned on one report: level 5 (11 drags) solved in under 20 seconds. `node tools/clock.cjs` writes the result into every level file. */
// Later worlds run a shade quicker, the last level of a section quicker again. A bonus block's seconds are partly taken off the start,
// and a board in the dark or with its exits in the mist gets longer.
// From level 61 on the first, fifth and eighth of a section run easy, and the seventh, the hard one, runs quick.
const mood = n => n <= 60 ? 1 : [1, 5, 8].includes(n%10) ? 1.15 : n%10 === 7 ? .9 : 1;
const pace = n => 1.6 + 1.1*Math.min(1, Math.max(0, n-5)/45) - .35*Math.max(0, n-100)/900;
function seconds(n, drags, aside, level = {}) {
  const gate = n%10 === 0, bonus = (level.pieces ?? []).reduce((s, p) => s + (p.bonus ?? 0), 0), slow = level.dark ? 1.25 : level.misty ? 1.12 : 1;
  return Math.max(30, Math.ceil((4 + drags*pace(n)*(gate ? .92 : 1)*slow*mood(n) + 3*aside + ([15,8,3][n-1] ?? 0) - bonus*.6)/5)*5);
}
// From level 15 the clock is tight enough to make a tool worth having: a steady pace and little time to think.
function tight(n, e) {
  if (n < 15 || e.crowd) return e.level.countdownSeconds;
  const l = e.level, each = n < 20 ? 1.75 : n < 30 ? 1.55 : 1.4, slow = l.dark ? 1.25 : l.misty ? 1.12 : 1, drags = (e.drags ?? e.replay.moves).length;
  return Math.min(l.countdownSeconds, Math.max(20, Math.ceil((3 + drags*each*slow*Math.max(.95, mood(n)) + 1.5*(e.shift ?? 0))*1)));
}
module.exports = {pace, mood, seconds, tight};
if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '../content/campaign');
  for (let n = 1; n <= 1000; n++) {
    const file = path.join(dir, String(n).padStart(3,'0') + '.json'); if (!fs.existsSync(file)) break; const text = fs.readFileSync(file, 'utf8'), e = JSON.parse(text), was = e.level.countdownSeconds, now = seconds(n, e.drags.length, e.shift, e.level);
    fs.writeFileSync(file, text.replace(/"countdownSeconds":\d+/, `"countdownSeconds":${now}`)); if (n <= 10 || n%50 === 0) console.log(`level ${n}: ${was}s -> ${now}s for ${e.drags.length} drags`);
  }
}
