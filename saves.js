// Local campaign persistence. No preview actions award progress or spend tools.
const workshopSaves = (() => {
  const key = 'toy-workshop.save';
  const backup = key + '.backup';
  const defaults = () => ({version:1, revision:0, completedThrough:0, coins:0, inventory:{freeze:0,hammer:0,sand:0}, settings:{motion:'system',sound:true,haptics:true}});
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  function decode(raw) {
    if (raw == null) return null;
    let s = JSON.parse(raw);
    if (s.version === 0) s = {...defaults(), revision:s.revision ?? 0, completedThrough:s.completedThrough, coins:s.coins, inventory:s.inventory, settings:{...defaults().settings,...s.settings}};
    if (s.version !== 1 || !integer(s.revision) || !integer(s.completedThrough) || !integer(s.coins) || !['freeze','hammer','sand'].every(k=>integer(s.inventory?.[k])) || !['system','reduced','full'].includes(s.settings?.motion) || typeof s.settings.sound !== 'boolean' || typeof s.settings.haptics !== 'boolean') throw Error('Unsupported or invalid save');
    return {version:1,revision:s.revision,completedThrough:s.completedThrough,coins:s.coins,inventory:{freeze:s.inventory.freeze,hammer:s.inventory.hammer,sand:s.inventory.sand},settings:{motion:s.settings.motion,sound:s.settings.sound,haptics:s.settings.haptics}};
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
  return {open,defaults};
})();
if(typeof module !== 'undefined') module.exports=workshopSaves;
