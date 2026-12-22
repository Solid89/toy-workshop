const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const C=require('../app/campaign.js'),{shapes}=require('../tools/generate.cjs'),{verifyReplay}=require('../tools/replay.cjs'),geometry=require('../geometry.js');
const entries=Array.from({length:100},(_,i)=>JSON.parse(fs.readFileSync(`content/campaign/${String(i+1).padStart(3,'0')}.json`)));
const mem=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};

test('100 levels, two worlds, every one solvable without tools by its stored replay',()=>{
  a.equal(entries.length,100);
  entries.forEach((e,i)=>{const L=e.level;a.equal(L.number,i+1);a.equal(L.world,i<50?'toy-workshop':'clockwork-atelier');
    a.ok(L.columns<=9&&L.rows<=9);a.equal(e.par,e.drags.length);a.equal(e.drags.reduce((x,y)=>x+y),e.replay.moves.length);
    let k=0;for(const n of e.drags)a.equal(new Set(e.replay.moves.slice(k,k+=n).map(m=>m.pieceId)).size,1); // one block per drag
    a.ok(L.countdownSeconds>=45);
    const r=verifyReplay(L,shapes,e.replay);a.equal(r.ok,true,`level ${i+1}: ${r.reason}`);});
});
test('every exit is exactly as long as the largest block of its color needs',()=>{
  const size=(p,side)=>{const r=shapes[p.shape].rows;return side==='left'||side==='right'?r.length:r[0].length;};
  for(const {level:L} of entries){
    for(const g of L.gates){const users=L.pieces.filter(p=>p.color===g.color||p.inner===g.color);a.ok(users.length,`level ${L.number}: ${g.color} exit has a block`);
      a.equal(g.span,Math.max(...users.map(p=>size(p,g.side))),`level ${L.number}: ${g.color} exit on the ${g.side}`);}
    for(const c of new Set(L.pieces.flatMap(p=>[p.color,p.inner]).filter(Boolean)))a.ok(L.gates.some(g=>g.color===c),`level ${L.number}: ${c} has an exit`);
  }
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
  a.deepEqual(c.win(1,9),{coins:50,first:true});a.deepEqual(c.win(1,9),{coins:0,first:false});c.win(1,7);
  const again=C.open(s);a.equal(again.state().coins,C.GIFT.coins+50);a.equal(again.current(),2);a.equal(again.state().practiceBestMoves['level-001'],7);
});
test('50 to 51 opens the second world and level 100 ends the campaign',()=>{
  const c=C.open(mem());for(let n=1;n<=100;n++){a.equal(c.unlocked(n),true);c.win(n,10);if(n<100)a.equal(c.current(),n+1);}
  a.equal(c.current(),100);a.equal(c.state().completedThrough,100);
});
test('tools: no spending below zero, buying needs coins, reset keeps settings',()=>{
  const c=C.open(mem());for(let i=0;i<3;i++)a.equal(c.spend('hammer'),true);a.equal(c.spend('hammer'),false);
  a.equal(c.buy('hammer'),true);a.equal(c.state().coins,0);a.equal(c.buy('hammer'),false);
  c.setting('sound',false);c.win(1,6);c.reset();a.equal(c.state().completedThrough,0);a.equal(c.state().settings.sound,false);a.equal(c.state().inventory.hammer,3);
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
