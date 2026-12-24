// Progress, stars, coins and tools. The thousand levels are checked in levels.test.cjs, everything there is to win in rewards.test.cjs.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),C=require('../app/campaign.js');
const mem=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};

test('a level starts with three stars; each item costs one and the last stays until time runs out',()=>{
  a.deepEqual([0,1,2,3,9].map(C.rate),[3,2,1,1,1]);
});
test('the bonus is for using no items, is paid once, and the best stars are kept',()=>{
  const s=mem(),c=C.open(s);let r=c.win(1,80,1);a.deepEqual([r.stars,r.bonus,r.coins],[2,0,50]);
  r=c.win(1,80);a.deepEqual([r.stars,r.bonus,r.coins],[3,C.BONUS,0]);r=c.win(1,7);a.equal(r.bonus,0);c.win(1,30,2);
  const kept=C.open(s).state();a.equal(kept.stars['level-001'],3);a.equal(kept.coins,C.GIFT.coins+50+C.BONUS);
});
test('golden blocks pay on the first win only',()=>{
  const c=C.open(mem());a.equal(c.win(1,9,0,40).coins,90);a.equal(c.win(1,9,0,40).coins,0);
});
test('progress saved before stars existed carries over',()=>{
  const s=mem();s.setItem('toy-workshop.save',JSON.stringify({version:1,revision:9,completedThrough:12,coins:900,inventory:{freeze:1,hammer:2,sand:3},settings:{motion:'system',sound:true,haptics:true},practiceBestMoves:{'level-001':9}}));
  const c=C.open(s);a.equal(c.current(),13);a.equal(c.state().coins,900);a.deepEqual(c.state().stars,{});a.equal(c.win(13,20,1).stars,2);a.deepEqual(C.open(s).state().stars,{'level-013':2});
});
test('levels unlock in order and each reward is paid once',()=>{
  const s=mem(),c=C.open(s);a.equal(c.current(),1);a.equal(c.unlocked(2),false);a.throws(()=>c.win(2,5));a.equal(c.state().coins,C.GIFT.coins);
  const one=c.win(1,12,2),two=c.win(1,12,2);a.deepEqual([one.coins,one.bonus,one.first,one.stars],[50,0,true,1]);a.deepEqual([two.coins,two.bonus,two.first,two.stars],[0,0,false,1]);c.win(1,7,1);
  const again=C.open(s);a.equal(again.state().coins,C.GIFT.coins+50);a.equal(again.current(),2);a.equal(again.state().practiceBestMoves['level-001'],7);
});
test('all thousand levels can be won one after another; every tenth ends a section, every fiftieth a world, and the last one ends the journey',()=>{
  const s=mem(),c=C.open(s);for(let n=1;n<=C.LAST;n++){if(n<C.LAST)a.equal(c.unlocked(n+1),false);const r=c.win(n,10,1);a.equal(r.section,n%10===0);a.equal(r.world,n%50===0);a.equal(r.coins,n%10===0?150:C.hard(n)?100:50);if(n<C.LAST)a.equal(c.current(),n+1);}
  a.equal(C.LAST,1000);a.equal(c.current(),1000);a.equal(c.state().completedThrough,1000);a.equal(c.unlocked(1001),false);a.equal(C.open(s).state().completedThrough,1000);a.ok([...s.m.values()].join('').length<200000,'the save stays small');
});
test('tools: no spending below zero, buying needs coins, starting over keeps the settings, her days and her portrait',()=>{
  const c=C.open(mem());for(let i=0;i<3;i++)a.equal(c.spend('hammer'),true);a.equal(c.spend('hammer'),false);
  a.equal(c.buy('hammer'),true);a.equal(c.state().coins,0);a.equal(c.buy('hammer'),false);
  c.setting('sound',false);c.special('birthday','07-04');c.wear('hair','bun');c.win(1,6);c.lose();c.reset();const s=c.state();
  a.equal(s.completedThrough,0);a.equal(s.hearts,C.HEARTS);a.equal(s.hunt.plays,0);a.equal(s.inventory.hammer,3);a.equal(s.settings.sound,false);a.equal(s.days.birthday,'07-04');a.equal(c.look().hair,'bun');
});
test('a damaged primary save falls back to the backup',()=>{
  const s=mem(),c=C.open(s);c.win(1,8);c.win(2,8);s.setItem('toy-workshop.save','{broken');a.ok(C.open(s).state().completedThrough>=1);
});
test('the built game asks nothing of the internet',()=>{
  for(const f of ['dist/index.html','dist/offline/index.html']){const h=fs.readFileSync(path.join(__dirname,'..',f),'utf8');a.ok(!/(src|href)=["']?https?:/.test(h),f);a.ok(!/(fetch|import|XMLHttpRequest|WebSocket)\(["'`]https?:/.test(h),f);a.ok(!/url\(["']?https?:/.test(h),f);}
});
test('progress can be copied out and pasted into another phone, which keeps its own settings; anything else is refused',()=>{
  const from=C.open(mem());for(let n=1;n<=12;n++)from.win(n,20+n,n%3?0:1);from.spin();from.setting('loud',9);const raw=from.copy(),store=mem(),to=C.open(store);to.win(1,30);to.setting('loud',2);to.paste(raw);
  const bare=s=>({...s,revision:0,settings:0});a.deepEqual(bare(to.state()),bare(from.state()));a.equal(to.state().settings.loud,2);a.deepEqual(bare(C.open(store).state()),bare(from.state()));a.equal(to.win(13,9).first,true);
  const before=to.copy();for(const bad of ['','{}','[]','null',raw.slice(0,-5),raw.replace('"coins":','"coins":-'),raw.replace('"version":1','"version":2'),JSON.stringify({...JSON.parse(raw),hearts:9})])a.throws(()=>to.paste(bad),undefined,bad.slice(0,30));a.equal(to.copy(),before);
});
test('the pass for looking around opens every level before the one asked for, and pays nothing twice',()=>{
  for(const n of [1,2,50,51,500,1000]){
    const c=C.open(mem());c.paste(c.visit(n));const s=c.state();a.equal(c.current(),n);a.equal(s.completedThrough,n-1);a.ok(c.unlocked(n)&&!c.unlocked(n+1));a.equal(c.spins(),3);a.equal(s.hearts,C.HEARTS);
    if(n>15)for(const k of [5,10,15]){const r=c.win(k,20);a.deepEqual([r.coins,r.bonus,r.prizes.filter(p=>p.kind!=='event')],[0,0,[]],`level ${k} on the way to ${n}`);}
    const r=c.win(n,20),kinds=r.prizes.map(p=>p.kind);a.equal(r.first,true);if(n%50===0)a.ok(kinds.includes('spin')&&kinds.filter(k=>k==='perfect').length===2&&c.state().shelf['tr'+String(n/50).padStart(2,'0')]);
  }
  const c=C.open(mem());c.paste(c.visit(1000));const s=c.state();a.ok(Object.keys(s.shelf).length>480&&Object.keys(s.shelf).length<720);for(let k=0;k<16&&!c.hunt().ready;k++)c.scratch(k);a.ok(c.hunt().ready);a.equal(c.openChest().filter(p=>p.kind!=='shelf').length,4);   // a toy that fills its shelf adds the shelf's own reward
});
