/* How long each level's clock runs: a brisk pace for the drags its solution needs, a little thought for every block that must first
   be moved aside, and some grace on the first three levels. The pace allows for more searching as boards fill up.
   Tuned on one report: level 5 (11 drags) solved in under 20 seconds. `node tools/clock.cjs` writes the result into every level file. */
const pace = n => 1.6 + 1.1*Math.min(1, Math.max(0, n-5)/45);
const seconds = (n, drags, aside) => Math.max(30, Math.ceil((4 + drags*pace(n) + 3*aside + ([15,8,3][n-1] ?? 0))/5)*5);
module.exports = {pace, seconds};
if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '../content/campaign');
  for (let n = 1; n <= 100; n++) {
    const file = path.join(dir, String(n).padStart(3,'0') + '.json'), text = fs.readFileSync(file, 'utf8'), e = JSON.parse(text), was = e.level.countdownSeconds, now = seconds(n, e.drags.length, e.shift);
    fs.writeFileSync(file, text.replace(/"countdownSeconds":\d+/, `"countdownSeconds":${now}`)); if (n <= 10 || n%10 === 0 || n === 51) console.log(`level ${n}: ${was}s -> ${now}s for ${e.drags.length} drags`);
  }
}
