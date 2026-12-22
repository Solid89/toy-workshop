// Local campaign persistence. Practice records never unlock campaign levels; tool spending is explicit.
const workshopSaves = (() => {
  const key = 'toy-workshop.save';
  const backup = key + '.backup';
  const HEARTS = 5;
  const defaults = () => ({version:1, revision:0, completedThrough:0, coins:0, inventory:{freeze:0,hammer:0,sand:0}, settings:{motion:'system',sound:true,haptics:true},practiceBestMoves:{},stars:{},perfect:{},
    hearts:HEARTS,daily:{day:'',count:0},wheel:{day:'',spins:0,wins:0,stars:0,clears:0},hunt:{seed:0,open:0,plays:0,chests:0,left:0},shelf:{},love:{day:'',done:[]}});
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
    // `left` counts the squares still to scratch from the last play. Saves without it come from before plays became scarce (or before
    // the hunt), so their plays are counted again: one for every fifth level finished. `love` lists today's good deeds.
    const bad=()=>{throw Error('Invalid workshop rewards');},day=v=>v===''||/^\d{4}-\d{2}-\d{2}$/.test(v)?v:bad();
    const counts=(value,start,limits={})=>{const o=value===undefined?start:value;if(!o||typeof o!=='object'||Array.isArray(o))bad();
      return Object.fromEntries(Object.keys(start).map(k=>[k,k==='day'?day(o.day):integer(o[k])&&o[k]<=(limits[k]??Number.MAX_SAFE_INTEGER)?o[k]:bad()]));};
    const deeds=v=>{if(v===undefined)return none.love;if(!v||typeof v!=='object'||!Array.isArray(v.done)||v.done.length>99||new Set(v.done).size!==v.done.length||!v.done.every(d=>typeof d==='string'&&/^[a-z][a-z0-9-]{0,30}$/.test(d)))bad();return {day:day(v.day),done:[...v.done]};};
    const hunted=v=>{const old=v===undefined||(v&&typeof v==='object'&&v.left===undefined),h=counts(old?{...none.hunt,...v}:v,none.hunt,{seed:0xffffffff,open:0xffff,left:3});return old?{...h,plays:Math.floor(s.completedThrough/5)}:h;};
    const none=defaults(),hearts=s.hearts===undefined?HEARTS:integer(s.hearts)&&s.hearts<=HEARTS?s.hearts:bad();
    const extras={hearts,daily:counts(s.daily,none.daily),wheel:counts(s.wheel,none.wheel),hunt:hunted(s.hunt),shelf:tally(s.shelf,1),love:deeds(s.love)};
    return {version:1,revision:s.revision,completedThrough:s.completedThrough,coins:s.coins,inventory:{freeze:s.inventory.freeze,hammer:s.inventory.hammer,sand:s.inventory.sand},settings:{motion:s.settings.motion,sound:s.settings.sound,haptics:s.settings.haptics},practiceBestMoves:Object.fromEntries(Object.entries(practice)),stars:tally(s.stars,3),perfect:tally(s.perfect,1),...extras};
  }
  function open(storage) {
    function inspect() {
      const raw = [storage.getItem(key),storage.getItem(backup)];
      // Never overwrite a newer schema, even if an older backup exists.
      for (const r of raw) { if(r !== null) { let v; try {v=JSON.parse(r)?.version;} catch {} if(Number.isInteger(v)&&v>1) throw Error('Save requires newer game'); } }
      const valid = raw.map(r=>{try{return decode(r);}catch{return null;}});
      const best = valid.filter(Boolean).sort((a,b)=>b.revision-a.revision)[0];
      if (!best && raw.some(r=>r!==null)) throw Error('No recoverable save');
      return {state:best ?? defaults(), recovered:!!best && best!==valid[0]};
    }
    function commit(next) {
      const current=inspect().state;
      if(next.revision!==current.revision) throw Error('Stale save revision');
      const candidate=decode(JSON.stringify({...next,version:1,revision:current.revision+1}));
      storage.setItem(backup,JSON.stringify(current));
      storage.setItem(key,JSON.stringify(candidate));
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
  return {open,defaults,HEARTS,recordPracticeWin,consumeFreeze,consumeHammer,consumeSand};
})();
if(typeof module !== 'undefined') module.exports=workshopSaves;
