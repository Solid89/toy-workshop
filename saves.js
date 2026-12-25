// Local campaign persistence. Practice records never unlock campaign levels; tool spending is explicit.
const workshopSaves = (() => {
  const key = 'toy-workshop.save';
  const backup = key + '.backup';
  const HEARTS = 5;
  const defaults = () => ({version:1, revision:0, completedThrough:0, coins:0, inventory:{freeze:0,hammer:0,sand:0,hint:3}, settings:{motion:'system',sound:true,haptics:true,music:true,loud:8,tune:6,symbols:false},practiceBestMoves:{},stars:{},perfect:{},
    hearts:HEARTS,daily:{day:'',count:0},wheel:{day:'',spins:0,wins:0,stars:0,clears:0,last:0},hunt:{seed:0,open:0,plays:0,chests:0,left:0,single:1},shelf:{},love:{day:'',done:[],total:0,at:[0,0,0,0,0,0]},
    stamps:0,marks:{},closet:{},fresh:{},feted:{},pep:0,look:{},events:{},days:{birthday:'',anniversary:''},
    stuck:{n:0,count:0},tokens:{},shop:{day:'',his:0,list:[]},puzzle:{day:'',id:0,at:0,total:0,done:0},dare:{day:'',a:0,b:0,c:0,paid:0},cal:{month:'',seen:0,won:0,offered:''},tree:{key:'',canes:0},unlimited:0,train:{key:'',wins:0,got:0,paid:0}});
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  function decode(raw) {
    if (raw == null) return null;
    let s = JSON.parse(raw);
    if (s.version === 0) s = {...defaults(), revision:s.revision ?? 0, completedThrough:s.completedThrough, coins:s.coins, inventory:s.inventory, settings:{...defaults().settings,...s.settings}};
    if (s.version !== 1 || !integer(s.revision) || !integer(s.completedThrough) || !integer(s.coins) || !['freeze','hammer','sand'].every(k=>integer(s.inventory?.[k])) || !['system','reduced','full'].includes(s.settings?.motion) || typeof s.settings.sound !== 'boolean' || typeof s.settings.haptics !== 'boolean') throw Error('Unsupported or invalid save');
    // Additive version-1 field: older valid saves omit practiceBestMoves.
    const practice=s.practiceBestMoves === undefined ? {} : s.practiceBestMoves;
    if (!practice || typeof practice!=='object' || Array.isArray(practice) ||
        !Object.entries(practice).every(([id,moves])=>/^[a-z][a-z0-9-]*$/.test(id)&&integer(moves)&&moves>0)) throw Error('Invalid practice progress');
    // Additive too: stars earned per level (1-3), and levels cleared at par without items (1).
    const tally=(value,most)=>{const t=value===undefined?{}:value;
      if(!t||typeof t!=='object'||Array.isArray(t)||!Object.entries(t).every(([id,n])=>/^[a-z][a-z0-9-]*$/.test(id)&&integer(n)&&n>0&&n<=most))throw Error('Invalid star progress');return {...t};};
    // Additive: hearts, the daily gift, the prize wheel, the toy hunt (16 squares as bits) and the bookshelf.
    // Scratches: `plays` counts single squares now (`single` marks that). A play used to be four squares with the rest of the last one in
    // `left`, and before that they were handed out freely; both are counted over into single squares. `love` lists today's good deeds.
    // `wheel.last` is the kind of prize the wheel paid last (0: none yet). `stamps` is the card that earns a scratch, `marks` the once-only prizes, `closet` and `look` the avatar's things,
    // `fresh` the toys and clothes she has not put away yet, `pep` how many times the robot has cheered her on, `events` the points
    // won in each timed event, `feted` the finished ones that had their party, `love.at` how far the six lists of deeds have been walked, `days` her birthday and the anniversary as MM-DD.
    const bad=()=>{throw Error('Invalid workshop rewards');},day=v=>v===''||/^\d{4}-\d{2}-\d{2}$/.test(v)?v:bad();
    const counts=(value,start,limits={})=>{const o=value===undefined?start:value;if(!o||typeof o!=='object'||Array.isArray(o))bad();
      return Object.fromEntries(Object.keys(start).map(k=>[k,k==='day'?day(o.day):integer(o[k])&&o[k]<=(limits[k]??Number.MAX_SAFE_INTEGER)?o[k]:bad()]));};
    const deeds=v=>{if(v===undefined)return none.love;if(!v||typeof v!=='object'||!Array.isArray(v.done)||v.done.length>99||new Set(v.done).size!==v.done.length||!v.done.every(d=>typeof d==='string'&&/^[a-z][a-z0-9-]{0,30}$/.test(d)))bad();return {day:day(v.day),done:[...v.done],total:v.total===undefined?0:integer(v.total)?v.total:bad(),at:v.at===undefined?[...none.love.at]:Array.isArray(v.at)&&v.at.length===6&&v.at.every(n=>integer(n)&&n<=1e6)?[...v.at]:bad()};};
    const hunted=v=>{const old=v===undefined||(v&&typeof v==='object'&&v.left===undefined),four=!old&&v.single===undefined,h=counts(old||four?{...none.hunt,...v,single:1}:v,none.hunt,{seed:0xffffffff,open:0xffff,left:3,single:1});return old?{...h,plays:4*Math.floor(s.completedThrough/5)}:four?{...h,plays:h.plays*4+h.left,left:0}:h;};
    const words=(v,ok)=>{if(v===undefined)return {};if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length>40||!Object.entries(v).every(([k,w])=>/^[a-z][a-z0-9-]{0,30}$/.test(k)&&typeof w==='string'&&ok.test(w)))bad();return {...v};};
    const special=v=>{const d={...none.days,...words(v,/^(\d{2}-\d{2})?$/)};return {birthday:d.birthday,anniversary:d.anniversary};};
    // `stuck` counts the losses in a row on her next level, `tokens` what she has collected in each month's event, `shop` the outfits on sale today,
    // `puzzle` today's daily puzzle: which one, where the next is looked for, how many she has solved, and whether today's is done.
    const goods=v=>{if(v===undefined)return {...none.shop,list:[]};if(!v||typeof v!=='object'||!Array.isArray(v.list)||v.list.length>8||!v.list.every(k=>typeof k==='string'&&/^[a-z][a-z0-9-]{0,40}$/.test(k))||!integer(v.his)||v.his>1)bad();return {day:day(v.day),his:v.his,list:[...v.list]};};
    // Additive: the month's visits as bits, the calendar rewards already paid, the day the last offer was shown, and the bonus pile of tokens.
    const month=v=>{if(v===undefined)return {...none.cal};if(!v||typeof v!=='object'||!/^(\d{4}-\d{2})?$/.test(v.month)||!integer(v.seen)||v.seen>0x7fffffff||!integer(v.won)||v.won>31)bad();return {month:v.month,seen:v.seen,won:v.won,offered:day(v.offered)};};
    const stash=v=>{if(v===undefined)return {...none.tree};if(!v||typeof v!=='object'||!/^([a-z]{3}-\d{4})?$/.test(v.key)||!integer(v.canes)||v.canes>999999)bad();return {key:v.key,canes:v.canes};};
    // Additive: until when hearts are not spent, and the train of the day: wins while it stands, the cars emptied, and whether the pay car was bought.
    const train=v=>{if(v===undefined)return {...none.train};if(!v||typeof v!=='object'||!/^(\d{4}-\d{2}-\d{2})?$/.test(v.key)||!integer(v.wins)||!integer(v.got)||v.got>255||!integer(v.paid)||v.paid>1)bad();return {key:v.key,wins:v.wins,got:v.got,paid:v.paid};};
    const none=defaults(),hearts=s.hearts===undefined?HEARTS:integer(s.hearts)&&s.hearts<=HEARTS?s.hearts:bad();
    const extras={hearts,daily:counts(s.daily,none.daily),wheel:counts(s.wheel===undefined?undefined:{last:0,...s.wheel},none.wheel,{last:7}),hunt:hunted(s.hunt),shelf:tally(s.shelf,1),love:deeds(s.love),
      stamps:s.stamps===undefined?0:integer(s.stamps)&&s.stamps<3?s.stamps:bad(),marks:tally(s.marks,1),closet:tally(s.closet,1),fresh:tally(s.fresh,1),feted:tally(s.feted,1),pep:s.pep===undefined?0:integer(s.pep)?s.pep:bad(),look:words(s.look,/^[a-z0-9#-]{0,40}$/),events:tally(s.events,99999),days:special(s.days),
      stuck:counts(s.stuck,none.stuck),tokens:tally(s.tokens,999999),shop:goods(s.shop),puzzle:counts(s.puzzle,none.puzzle,{done:1}),dare:counts(s.dare,none.dare,{paid:1}),cal:month(s.cal),tree:stash(s.tree),unlimited:s.unlimited===undefined?0:integer(s.unlimited)?s.unlimited:bad(),train:train(s.train)};
    const dial=(v,d)=>v===undefined?d:integer(v)&&v<=10?v:bad(),set=s.settings,flag=(v,d)=>v===undefined?d:typeof v==='boolean'?v:bad(),on=flag(set.music,true);
    return {version:1,revision:s.revision,completedThrough:s.completedThrough,coins:s.coins,inventory:{freeze:s.inventory.freeze,hammer:s.inventory.hammer,sand:s.inventory.sand,hint:s.inventory.hint===undefined?3:integer(s.inventory.hint)?s.inventory.hint:bad()},settings:{motion:s.settings.motion,sound:s.settings.sound,haptics:s.settings.haptics,music:on,loud:dial(set.loud,none.settings.loud),tune:dial(set.tune,none.settings.tune),symbols:flag(set.symbols,false)},practiceBestMoves:Object.fromEntries(Object.entries(practice)),stars:tally(s.stars,3),perfect:tally(s.perfect,1),...extras};
  }
  function open(storage) {
    // What was read or written last, with the very text it stands for: as long as the store still holds that text, nothing is read apart again.
    let last=null;
    function inspect() {
      const raw = [storage.getItem(key),storage.getItem(backup)];
      if(last&&raw[0]===last.raw[0]&&raw[1]===last.raw[1]) return {state:structuredClone(last.state), recovered:false};
      last=null;
      // Never overwrite a newer schema, even if an older backup exists.
      for (const r of raw) { if(r !== null) { let v; try {v=JSON.parse(r)?.version;} catch {} if(Number.isInteger(v)&&v>1) throw Error('Save requires newer game'); } }
      const valid = raw.map(r=>{try{return decode(r);}catch{return null;}});
      const best = valid.filter(Boolean).sort((a,b)=>b.revision-a.revision)[0];
      if (!best && raw.some(r=>r!==null)) throw Error('No recoverable save');
      if(best&&best===valid[0]) last={raw,state:structuredClone(best)};
      return {state:best ?? defaults(), recovered:!!best && best!==valid[0]};
    }
    function commit(next) {
      const current=inspect().state;
      if(next.revision!==current.revision) throw Error('Stale save revision');
      const candidate=decode(JSON.stringify({...next,version:1,revision:current.revision+1}));
      const before=last?last.raw[0]:JSON.stringify(current),after=JSON.stringify(candidate);last=null;
      storage.setItem(backup,before);
      storage.setItem(key,after);
      last={raw:[after,before],state:structuredClone(candidate)};
      return candidate;
    }
    return {load:inspect,commit};
  }
  function recordPracticeWin(api, levelId, round) {
    if(typeof levelId!=='string'||! /^[a-z][a-z0-9-]*$/.test(levelId)||round?.state!=='won'||!integer(round.moves)||round.moves===0) throw Error('Only a completed practice round can be recorded');
    const current=api.load().state;
    const previous=Object.hasOwn(current.practiceBestMoves,levelId)?current.practiceBestMoves[levelId]:null;
    if(previous!==null&&previous<=round.moves)return current;
    current.practiceBestMoves={...current.practiceBestMoves,[levelId]:round.moves};
    return api.commit(current);
  }
  // Load the newest saved balance,
  // preserve all other fields, and spend exactly one via the revision-checked API.
  function consumeFreeze(api) {
    const current=api.load().state;
    if(current.inventory.freeze===0)return null;
    current.inventory.freeze--;
    return api.commit(current);
  }
  function consumeHammer(api){
    const current=api.load().state;
    if(current.inventory.hammer===0)return null;
    current.inventory.hammer--;
    return api.commit(current);
  }
  function consumeSand(api){
    const current=api.load().state;
    if(current.inventory.sand===0)return null;
    current.inventory.sand--;
    return api.commit(current);
  }
  return {open,decode,defaults,HEARTS,recordPracticeWin,consumeFreeze,consumeHammer,consumeSand};
})();
if(typeof module !== 'undefined') module.exports=workshopSaves;
