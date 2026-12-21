const {test}=require('node:test'); const assert=require('node:assert/strict'); const saves=require('../saves.js');
function store(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};}
const key='toy-workshop.save';
test('round trip and separate device',()=>{const a=store(), b=store();const api=saves.open(a);let s=api.load().state;s.coins=12;s.completedThrough=50;s.inventory.freeze=4;s.settings.sound=false;s=api.commit(s);assert.deepEqual(saves.open(a).load().state,s);assert.equal(saves.open(b).load().state.completedThrough,0);});
test('migration',()=>{const a=store();a.setItem(key,JSON.stringify({version:0,completedThrough:3,coins:9,inventory:{freeze:1,hammer:2,sand:3}}));const api=saves.open(a);assert.equal(api.load().state.version,1);assert.equal(api.commit(api.load().state).coins,9);});
test('interrupted primary write retains last committed state',()=>{const a=store(),api=saves.open(a);let s=api.load().state;s.coins=8;s=api.commit(s);const write=a.setItem;a.setItem=(k,v)=>{if(k===key)throw Error('quota');write(k,v);};s.coins=9;assert.throws(()=>api.commit(s));assert.equal(api.load().state.coins,8);});
test('corrupt primary recovers backup',()=>{const a=store(),api=saves.open(a);let s=api.load().state;s.coins=8;s=api.commit(s);s.coins=9;api.commit(s);a.setItem(key,'{');assert.equal(api.load().state.coins,8);assert.equal(api.load().recovered,true);});
test('future version and corrupt pair protected',()=>{const a=store(),api=saves.open(a);a.setItem(key,'{"version":2}');assert.throws(()=>api.load());a.setItem(key,'{');assert.throws(()=>api.load());});
test('stale and invalid writes rejected',()=>{const a=store(),api=saves.open(a);const s=api.load().state;api.commit(s);assert.throws(()=>api.commit(s));const t=api.load().state;t.coins=-1;assert.throws(()=>api.commit(t));});
test('practice: legacy version 1 loads without the optional field',()=>{const s=store(),old=saves.defaults();delete old.practiceBestMoves;s.setItem(key,JSON.stringify(old));assert.deepEqual(saves.open(s).load().state.practiceBestMoves,{});});
test('practice: best improves only on wins; no unlock or coins spent',()=>{const api=saves.open(store());let s=api.load().state;s.completedThrough=1;s.coins=25;s.inventory.freeze=2;api.commit(s);s=saves.recordPracticeWin(api,'workshop-003',{state:'won',moves:9});assert.equal(s.practiceBestMoves['workshop-003'],9);assert.equal(s.completedThrough,1);assert.equal(s.coins,25);assert.equal(s.inventory.freeze,2);const rev=s.revision;assert.equal(saves.recordPracticeWin(api,'workshop-003',{state:'won',moves:12}).revision,rev);assert.equal(saves.recordPracticeWin(api,'workshop-003',{state:'won',moves:8}).practiceBestMoves['workshop-003'],8);assert.throws(()=>saves.recordPracticeWin(api,'workshop-003',{state:'failed',moves:1}));});
test('practice: invalid property and future version remain protected',()=>{const s=store(),api=saves.open(s),bad=saves.defaults();bad.practiceBestMoves={'workshop-003':0};assert.throws(()=>api.commit(bad));s.setItem(key,'{"version":2}');assert.throws(()=>saves.recordPracticeWin(api,'workshop-003',{state:'won',moves:9}));assert.equal(s.getItem(key),'{"version":2}');});

test('freeze inventory: deduct one from latest revision, preserve other fields, no writes at zero',()=>{
 const storage=store(),api=saves.open(storage);let s=api.load().state;s.inventory={freeze:2,hammer:8,sand:3};s.coins=20;s.completedThrough=4;s.practiceBestMoves={'workshop-003':9};s.settings.sound=false;s=api.commit(s);
 let next=saves.consumeFreeze(api);assert.deepEqual(next,{...s,revision:s.revision+1,inventory:{...s.inventory,freeze:1}});
 next=saves.consumeFreeze(saves.open(storage));assert.equal(next.inventory.freeze,0);
 const before=[...storage.m];assert.equal(saves.consumeFreeze(api),null);assert.deepEqual([...storage.m],before);
});
test('freeze inventory: primary write failure and unsupported save do not spend',()=>{
 const storage=store(),api=saves.open(storage);let s=api.load().state;s.inventory.freeze=1;api.commit(s);
 const write=storage.setItem;storage.setItem=(k,v)=>{if(k===key)throw Error('quota');write(k,v);};
 assert.throws(()=>saves.consumeFreeze(api));assert.equal(api.load().state.inventory.freeze,1);
 storage.setItem=write;storage.setItem(key,'{"version":2}');assert.throws(()=>saves.consumeFreeze(api));assert.equal(storage.getItem(key),'{"version":2}');
});
test('hammer inventory: exactly one latest stock, no writes at zero, failed primary write preserves stock',()=>{
 const storage=store(),api=saves.open(storage);let s=api.load().state;s.inventory={freeze:2,hammer:2,sand:3};s.coins=20;s.practiceBestMoves={'workshop-003':9};s=api.commit(s);
 let next=saves.consumeHammer(api);assert.deepEqual(next,{...s,revision:s.revision+1,inventory:{...s.inventory,hammer:1}});
 const write=storage.setItem;storage.setItem=(k,v)=>{if(k===key)throw Error('quota');write(k,v);};assert.throws(()=>saves.consumeHammer(api));assert.equal(api.load().state.inventory.hammer,1);
 storage.setItem=write;next=saves.consumeHammer(api);assert.equal(next.inventory.hammer,0);const before=[...storage.m];assert.equal(saves.consumeHammer(api),null);assert.deepEqual([...storage.m],before);
});
test('sand inventory: latest revision consumes one, preserves other fields, zero or failed write never spends',()=>{
 const storage=store(),api=saves.open(storage);let s=api.load().state;s.inventory={freeze:2,hammer:8,sand:2};s.coins=20;s.completedThrough=4;s.practiceBestMoves={'workshop-003':9};s=api.commit(s);
 let next=saves.consumeSand(api);assert.deepEqual(next,{...s,revision:s.revision+1,inventory:{...s.inventory,sand:1}});
 const write=storage.setItem;storage.setItem=(k,v)=>{if(k===key)throw Error('quota');write(k,v);};assert.throws(()=>saves.consumeSand(api));assert.equal(api.load().state.inventory.sand,1);
 storage.setItem=write;next=saves.consumeSand(api);assert.equal(next.inventory.sand,0);const before=[...storage.m];assert.equal(saves.consumeSand(api),null);assert.deepEqual([...storage.m],before);
});
