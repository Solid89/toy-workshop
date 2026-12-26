/* Turns the campaign files into the short lines the game carries. Every line is read back and compared before it is accepted.
   node tools/pack-levels.cjs prints them, one level a line. */
const fs = require('node:fs'), path = require('node:path'), a = require('node:assert/strict'), {isDeepStrictEqual} = require('node:util'), L = require('../app/levels.js');
const R = require('../app/route.js'), clock = require('./clock.cjs');
const back = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])), COLOR = back(L.COLORS), SIDE = back(L.SIDES), MOVE = back(L.MOVES), KEY = back(L.KEYS);
function encode({level:l, par, intro}) {
  const piece = p => COLOR[p.color] + L.SHAPES.indexOf(p.shape).toString(36) + p.column + p.row + (p.movement ? 'M'+MOVE[p.movement] : '') + (p.thaw ? 'T'+p.thaw : '') + (p.crate ? 'C' : '') + (p.driver ? 'D' : '') + (p.screwed ? 'S' : '') + (p.keyId ? 'K'+KEY[p.keyId] : '') + (p.lockId ? 'L'+KEY[p.lockId] : '')
    + (p.inner ? 'I'+COLOR[p.inner] : '') + (p.core ? 'X'+COLOR[p.core] : '') + (p.gold ? 'G' : '') + (p.bonus ? 'B'+p.bonus : '') + (p.wrap ? 'W'+p.wrap : '') + (p.order ? 'O'+p.order : '') + (p.raw ? 'R' : '') + (p.turns ? 'U' : '') + (p.lifted ? 'Y' : '') + (p.fuse ? 'F'+p.fuse : '') + (p.alarm ? 'A'+p.alarm : '') + (p.tied ? 'E'+p.tied.slice(1) : '');
  const gate = g => COLOR[g.color] + SIDE[g.side] + g.start + g.span + (g.opens ? 'O'+g.opens : '') + (g.swap ? 'S'+COLOR[g.swap] : '') + (g.lockId ? 'L'+KEY[g.lockId] : '') + (g.rests ? 'R' : '');
  const board = [...(l.news ? ['J'+l.news] : []), ...(l.holes ?? []).map(c => 'H'+c.join('')), ...(l.lift ? ['U'+l.lift.column+l.lift.row+l.lift.width+l.lift.height] : []), ...(l.crates ?? []).map(c => 'C'+c.column+c.row+c.width+c.height+c.open), ...(l.posts ?? []).map(p => 'P'+p.join('')), ...(l.pots ?? []).map(p => 'Q'+p.column+p.row+COLOR[p.color]), ...(l.button ? ['N'+l.button.column+l.button.row] : []), ...(l.barriers ?? []).map(p => 'F'+p.join('')), ...(l.ratchets ?? []).map(r => 'V'+r.column+r.row+MOVE[r.way]), ...(l.dark ? ['Z'] : []), ...(l.misty ? ['Y'] : [])];
  const line = [intro ?? '', par, ''+l.columns+l.rows, l.countdownSeconds, l.gates.map(gate).join(' '), l.pieces.map(piece).join(' '), board.join(' ')].join('|');
  if (!isDeepStrictEqual(L.decode(line, l.number), {level:l, par, intro:intro ?? null})) throw Error('level ' + l.number + ' does not survive packing'); return line;
}
// A level with later mechanics added (tools/enrich.cjs) stands in for the stored board.
const EXTRAS = path.join(__dirname, '../content/extras'), CAMPAIGN = path.join(__dirname, '../content/campaign');
const read = (dir, f) => { const more = path.join(EXTRAS, f), extra = path.resolve(dir) === path.resolve(CAMPAIGN) && fs.existsSync(more), e = JSON.parse(fs.readFileSync(extra ? more : path.join(dir, f), 'utf8')); if (extra && e.news) e.level.news = e.news; if (path.resolve(dir) === path.resolve(CAMPAIGN)) { const t = e.level.countdownSeconds = clock.tight(e.level.number, e); for (const p of e.level.pieces) if (p.fuse > t-5) p.fuse = t-5; } return e; };
const pack = (dir = path.join(__dirname, '../content/campaign')) => fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort((x, y) => parseInt(x)-parseInt(y)).map((f, i) => { const e = read(dir, f); a.equal(e.level.number, i+1, 'levels must run without a gap'); return encode(e); });
// The daily puzzles, with the level each has to wait for.
const DAILY = path.join(__dirname, '../content/daily'), daily = () => ({lines:pack(DAILY), needs:fs.readdirSync(DAILY).filter(f => /^\d+\.json$/.test(f)).sort((x, y) => parseInt(x)-parseInt(y)).map(f => JSON.parse(fs.readFileSync(path.join(DAILY, f), 'utf8')).needs)});
// The solved way through each board, for the lightbulb.
const routes = (dir = CAMPAIGN) => fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort((x, y) => parseInt(x)-parseInt(y)).map(f => R.write(read(dir, f)));
module.exports = {encode, pack, daily, read, routes};
if (require.main === module) process.stdout.write(process.argv[2] === 'daily' ? JSON.stringify(daily()) : process.argv[2] === 'routes' ? JSON.stringify({lines:routes(), daily:routes(DAILY)}) : pack().join('\n'));
