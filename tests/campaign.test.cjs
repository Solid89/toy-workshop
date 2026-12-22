const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const clock=require('../tools/clock.cjs');const C=require('../app/campaign.js'),{shapes,beside}=require('../tools/generate.cjs'),{verifyReplay}=require('../tools/replay.cjs'),geometry=require('../geometry.js');
const entries=Array.from({length:100},(_,i)=>JSON.parse(fs.readFileSync(`content/campaign/${String(i+1).padStart(3,'0')}.json`)));
const mem=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};

test('100 levels, two worlds, every one solvable without tools by its stored replay',()=>{
  a.equal(entries.length,100);
  entries.forEach((e,i)=>{const L=e.level;a.equal(L.number,i+1);a.equal(L.world,i<50?'toy-workshop':'clockwork-atelier');
    a.ok(L.columns<=9&&L.rows<=9);a.equal(e.par,e.drags.length);a.equal(e.drags.reduce((x,y)=>x+y),e.replay.moves.length);
    let k=0;for(const n of e.drags)a.equal(new Set(e.replay.moves.slice(k,k+=n).map(m=>m.pieceId)).size,1); // one block per drag
    a.equal(L.countdownSeconds,clock.seconds(i+1,e.drags.length,e.shift),`level ${i+1} clock`);
    const r=verifyReplay(L,shapes,e.replay);a.equal(r.ok,true,`level ${i+1}: ${r.reason}`);});
});
test('clocks are tight: level 5 allows 30 seconds, later levels never less time per drag than the easy ones, and no level is long',()=>{
  const pace=e=>e.level.countdownSeconds/e.drags.length,mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  a.equal(entries[4].level.countdownSeconds,30);for(const e of entries){a.ok(e.level.countdownSeconds>=30&&e.level.countdownSeconds<=110,`level ${e.level.number}`);a.ok(pace(e)>=2.2&&pace(e)<=4.6,`level ${e.level.number}: ${pace(e).toFixed(1)} s a drag`);}
  a.ok(mean(entries.slice(4,15).map(pace))<mean(entries.slice(80).map(pace)));
});
test('every exit is exactly as long as the largest block of its color needs',()=>{
  const size=(p,side)=>{const r=shapes[p.shape].rows;return side==='left'||side==='right'?r.length:r[0].length;};
  for(const {level:L} of entries){
    for(const g of L.gates){const users=L.pieces.filter(p=>p.color===g.color||p.inner===g.color);a.ok(users.length,`level ${L.number}: ${g.color} exit has a block`);
      a.equal(g.span,Math.max(...users.map(p=>size(p,g.side))),`level ${L.number}: ${g.color} exit on the ${g.side}`);}
    for(const c of new Set(L.pieces.flatMap(p=>[p.color,p.inner]).filter(Boolean)))a.ok(L.gates.some(g=>g.color===c),`level ${L.number}: ${c} has an exit`);
  }
});
test('at most five colors, one exit each, and no block starts beside its own exit',()=>{
  const five=['blue','green','purple','red','yellow'];
  for(const {level:L} of entries){
    const used=new Set(L.pieces.flatMap(p=>[p.color,p.inner]).filter(Boolean));for(const c of used)a.ok(five.includes(c),`level ${L.number}: ${c}`);
    a.equal(new Set(L.gates.map(g=>g.color)).size,L.gates.length,`level ${L.number}: one exit per color`);
    for(const p of L.pieces)for(const g of L.gates)a.ok(!beside(L,p,g),`level ${L.number}: ${p.id} starts beside its exit`);
  }
});
test('every special block and shuttered exits appear, each explained the first time',()=>{
  const intro={arrows:e=>e.level.pieces.some(p=>p.movement),ice:e=>e.level.pieces.some(p=>p.thaw),shutter:e=>e.level.gates.some(g=>g.opens),crate:e=>e.level.crates?.length,screw:e=>e.level.pieces.some(p=>p.screwed),keys:e=>e.level.pieces.some(p=>p.keyId),shell:e=>e.level.pieces.some(p=>p.inner)};
  for(const [name,has] of Object.entries(intro)){const at=entries.findIndex(e=>e.intro===name);a.ok(at>=0,name);a.ok(has(entries[at]),`${name} is on the board that explains it`);a.equal(entries.findIndex(e=>has(e)),at,`${name} is not seen before it is explained`);}
  a.ok(entries.filter(intro.shutter).length>=12);
});
test('a level starts with three stars; each item costs one and the last stays until time runs out',()=>{
  a.deepEqual([0,1,2,3,9].map(C.rate),[3,2,1,1,1]);
});
test('the bonus is for using no items, is paid once, and the best stars are kept',()=>{
  const s=mem(),c=C.open(s);let r=c.win(1,80,1);a.deepEqual([r.stars,r.bonus,r.coins],[2,0,50]);
  r=c.win(1,80);a.deepEqual([r.stars,r.bonus,r.coins],[3,C.BONUS,0]);r=c.win(1,7);a.equal(r.bonus,0);c.win(1,30,2);
  const kept=C.open(s).state();a.equal(kept.stars['level-001'],3);a.equal(kept.coins,C.GIFT.coins+50+C.BONUS);
});
test('progress saved before stars existed carries over',()=>{
  const s=mem();s.setItem('toy-workshop.save',JSON.stringify({version:1,revision:9,completedThrough:12,coins:900,inventory:{freeze:1,hammer:2,sand:3},settings:{motion:'system',sound:true,haptics:true},practiceBestMoves:{'level-001':9}}));
  const c=C.open(s);a.equal(c.current(),13);a.equal(c.state().coins,900);a.deepEqual(c.state().stars,{});a.equal(c.win(13,20,1).stars,2);a.deepEqual(C.open(s).state().stars,{'level-013':2});
});
test('no board repeats, including recolours',()=>{
  const seen=new Set(entries.map(e=>e.level.columns+'x'+e.level.rows+':'+e.level.pieces.map(p=>[p.shape,p.column,p.row]).sort().join(';')));
  a.equal(seen.size,100);
});
test('difficulty rises through each world: more drags, more blocks and more blocks to move aside',()=>{
  const avg=(f,t,k)=>entries.slice(f,t).reduce((s,e)=>s+k(e),0)/(t-f);
  for(const k of [e=>e.par,e=>e.level.pieces.length,e=>e.shift])for(const [w,x,y,z] of [[0,10,25,50],[51,65,80,100]]){a.ok(avg(w,x,k)<avg(x,y,k));a.ok(avg(x,y,k)<avg(y,z,k));}
  for(const e of entries.slice(8))a.ok(e.shift>=1,`level ${e.level.number} needs planning, not just the right order`);
});
test('levels unlock in order and each reward is paid once',()=>{
  const s=mem(),c=C.open(s);a.equal(c.current(),1);a.equal(c.unlocked(2),false);a.throws(()=>c.win(2,5));
  a.equal(c.state().coins,C.GIFT.coins);
  a.deepEqual(c.win(1,12,2),{coins:50,bonus:0,first:true,stars:1,plays:0,spins:0});a.deepEqual(c.win(1,12,2),{coins:0,bonus:0,first:false,stars:1,plays:0,spins:0});c.win(1,7,1);
  const again=C.open(s);a.equal(again.state().coins,C.GIFT.coins+50);a.equal(again.current(),2);a.equal(again.state().practiceBestMoves['level-001'],7);
});
test('50 to 51 opens the second world and level 100 ends the campaign',()=>{
  const c=C.open(mem());for(let n=1;n<=100;n++){a.equal(c.unlocked(n),true);c.win(n,10);if(n<100)a.equal(c.current(),n+1);}
  a.equal(c.current(),100);a.equal(c.state().completedThrough,100);
});
test('tools: no spending below zero, buying needs coins, reset keeps settings',()=>{
  const c=C.open(mem());for(let i=0;i<3;i++)a.equal(c.spend('hammer'),true);a.equal(c.spend('hammer'),false);
  a.equal(c.buy('hammer'),true);a.equal(c.state().coins,0);a.equal(c.buy('hammer'),false);
  c.setting('sound',false);c.win(1,6);c.lose();c.reset();a.equal(c.state().completedThrough,0);a.equal(c.state().hearts,C.HEARTS);a.equal(c.state().hunt.plays,0);a.equal(c.state().settings.sound,false);a.equal(c.state().inventory.hammer,3);
});
test('a damaged primary save falls back to the backup',()=>{
  const s=mem(),c=C.open(s);c.win(1,8);c.win(2,8);s.setItem('toy-workshop.save','{broken');a.ok(C.open(s).state().completedThrough>=1);
});
test('Level 51 keeps the screenshot layout: keyed blue bar and locked purple elbow',()=>{
  const L=entries[50].level,key=L.pieces.find(p=>p.keyId),lock=L.pieces.find(p=>p.lockId);
  a.equal(key.color,'blue');a.equal(lock.color,'purple');a.equal(L.pieces.length,15);geometry.create(L,shapes);
});
test('built game is self-contained',()=>{
  for(const f of ['dist/index.html','dist/offline/index.html']){const h=fs.readFileSync(f,'utf8');a.ok(!/(src|href)="https?:/.test(h),f);a.ok(h.includes('level-100'));}
});
