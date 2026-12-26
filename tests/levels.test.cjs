// What must be true of all thousand levels.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const clock=require('../tools/clock.cjs'),{shapes,beside}=require('../tools/generate.cjs'),{verifyReplay}=require('../tools/replay.cjs'),geometry=require('../geometry.js'),P=require('../app/levels.js'),{pack,read}=require('../tools/pack-levels.cjs');
const dir=path.join(__dirname,'../content/campaign/'),E=Array.from({length:1000},(_,i)=>JSON.parse(fs.readFileSync(dir+String(i+1).padStart(3,'0')+'.json')));
const at=e=>'level '+e.level.number,mean=l=>l.reduce((x,y)=>x+y,0)/l.length,world=w=>E.slice(w*50-50,w*50),pace=e=>e.level.countdownSeconds/e.drags.length;

test('a thousand levels in twenty worlds, every one solved without tools by its stored solution',()=>{
  a.equal(fs.readdirSync(dir).filter(f=>f.endsWith('.json')).length,1000);
  E.forEach((e,i)=>{const L=e.level;a.equal(L.number,i+1);a.equal(L.world,'world-'+Math.ceil((i+1)/50));a.ok(L.columns<=9&&L.rows<=9);a.equal(e.par,e.drags.length);a.equal(e.drags.reduce((x,y)=>x+y),e.replay.moves.length);
    let k=0;for(const n of e.drags)a.equal(new Set(e.replay.moves.slice(k,k+=n).map(m=>m.pieceId)).size,1);   // one block per drag
    const r=verifyReplay(L,shapes,e.replay);a.equal(r.ok,true,`${at(e)}: ${r.reason}`);});
});
test('clocks are tight: 30 seconds on level 5, never more than about two minutes, and less time per drag for the last level of a section',()=>{
  a.equal(E[4].level.countdownSeconds,30);
  for(const e of E.filter(e=>!e.crowd)){const s=e.level.countdownSeconds;a.equal(s,clock.seconds(e.level.number,e.drags.length,e.shift,e.level),at(e));a.ok(s>=30&&s<=125,at(e));a.ok(pace(e)>=2.2&&pace(e)<=4.6,`${at(e)}: ${pace(e).toFixed(1)} s a drag`);}
  const spare=e=>(e.level.countdownSeconds-3*e.shift)/e.drags.length,gates=E.filter(e=>e.level.number>10&&e.level.number%10===0),rest=E.filter(e=>e.level.number>10&&e.level.number%10);a.ok(mean(gates.map(spare))<mean(rest.map(spare)));
});
test('no board repeats, not even in other colors',()=>{ a.equal(new Set(E.map(e=>e.level.columns+'x'+e.level.rows+':'+e.level.pieces.map(p=>[p.shape,p.column,p.row]).sort().join(';'))).size,1000); });
test('every exit is as long as the largest block that must use it, and no longer',()=>{
  const size=(p,side)=>{const r=shapes[p.shape].rows;return side==='left'||side==='right'?r.length:r[0].length;};
  for(const e of E){const L=e.level;for(const g of L.gates){const mine=[g.color,g.swap].filter(Boolean),any=L.pieces.filter(p=>mine.some(c=>p.color===c||p.inner===c||p.core===c)),free=L.pieces.filter(p=>p.raw||p.color==='rainbow'),most=l=>Math.max(0,...l.map(p=>size(p,g.side)));
      a.ok(any.length||free.length,`${at(e)}: someone needs the ${g.color} exit`);if(L.pieces.some(p=>p.turns))a.ok(g.span<=Math.max(...[...any,...free].map(p=>Math.max(size(p,'left'),size(p,'top')))),`${at(e)}: ${g.color}`);else{a.ok(g.span>=most(any),`${at(e)}: ${g.color}`);a.ok(g.span<=Math.max(most(any),most(free)),`${at(e)}: ${g.color} exit is wider than any block that uses it`);}}
    for(const c of new Set(L.pieces.flatMap(p=>[p.color,p.inner,p.core]).filter(c=>c&&c!=='wood'&&c!=='rainbow')))a.ok(L.gates.some(g=>g.color===c||g.swap===c),`${at(e)}: ${c} has an exit`);}
});
test('at most five colors, one exit each, and next to no block starts beside its own exit',()=>{
  const five=['blue','green','purple','red','yellow'];let near=0;   // the crowded boards are black and white
  for(const e of E){const L=e.level;for(const c of new Set(L.pieces.flatMap(p=>[p.color,p.inner,p.core]).filter(Boolean)))a.ok([...five,'wood','rainbow',...e.crowd?['black','white']:[]].includes(c),`${at(e)}: ${c}`);a.equal(new Set(L.gates.map(g=>g.color)).size,L.gates.length,at(e));
    const n=L.pieces.filter(p=>L.gates.some(g=>beside(L,p,g))).length;if(L.number<=100)a.equal(n,0,at(e));near+=n;}
  a.ok(near<=20,near+' blocks');
});
const HAS={arrows:e=>e.level.pieces.some(p=>p.movement),ice:e=>e.level.pieces.some(p=>p.thaw),shutter:e=>e.level.gates.some(g=>g.opens),crate:e=>e.level.crates?.length,screw:e=>e.level.pieces.some(p=>p.screwed),keys:e=>e.level.pieces.some(p=>p.keyId&&p.keyId),shell:e=>e.level.pieces.some(p=>p.inner),
  posts:e=>e.level.posts?.length,bonus:e=>e.level.pieces.some(p=>p.bonus),wrap:e=>e.level.pieces.some(p=>p.wrap),order:e=>e.level.pieces.some(p=>p.order),paint:e=>e.level.pieces.some(p=>p.raw),turns:e=>e.level.pieces.some(p=>p.turns),button:e=>e.level.button,ratchet:e=>e.level.ratchets?.length,swap:e=>e.level.gates.some(g=>g.swap),
  alarm:e=>e.level.pieces.some(p=>p.alarm),dark:e=>e.level.dark,rainbow:e=>e.level.pieces.some(p=>p.color==='rainbow'),tied:e=>e.level.pieces.some(p=>p.tied),padlock:e=>e.level.gates.some(g=>g.lockId),dolls:e=>e.level.pieces.some(p=>p.core),bigcrate:e=>e.level.crates?.some(c=>c.width*c.height>=12),gold:e=>e.level.pieces.some(p=>p.gold),misty:e=>e.level.misty};
test('something new keeps coming: 25 ideas, each explained on the board where it first appears, and none for the last time',()=>{
  const intros=E.filter(e=>e.intro);a.equal(intros.length,25);a.deepEqual(new Set(intros.map(e=>e.intro)),new Set(Object.keys(HAS)));
  for(const [name,has] of Object.entries(HAS)){const n=E.findIndex(e=>e.intro===name);a.ok(has(E[n]),`${name} is on the board that explains it`);if(name!=='bigcrate')a.equal(E.findIndex(e=>has(e)),n,`${name} is not seen before it is explained`);a.ok(E.filter(has).length>=20,`${name}: ${E.filter(has).length} levels`);}
  for(let w=3;w<=19;w++)a.ok(intros.some(e=>Math.ceil(e.level.number/50)===w),`world ${w} brings something new`);
});
test('it gets harder: each world climbs from its first section to its last, and later worlds ask more than early ones',()=>{
  for(let w=1;w<=20;w++){const l=world(w).filter(e=>!e.crowd);a.ok(mean(l.slice(0,10).map(e=>e.par))<mean(l.slice(-10).map(e=>e.par)),`world ${w}`);a.ok(l.at(-1).par>mean(l.map(e=>e.par)),`world ${w} ends on a hard one`);}
  const strain=e=>e.par+e.shift*2;a.ok(mean(world(1).filter(e=>!e.crowd).map(strain))<mean(world(2).filter(e=>!e.crowd).map(strain)));a.ok(mean(E.slice(50,300).filter(e=>!e.crowd).map(strain))<mean(E.slice(750).filter(e=>!e.crowd).map(strain)));for(const e of E.slice(8).filter(e=>!e.crowd))a.ok(e.shift>=1,`${at(e)} needs planning, not just the right order`);
});
test('the game carries the same thousand, and every packed line unfolds into its level again',()=>{
  const lines=pack(dir);a.equal(lines.length,1000);E.forEach((e,i)=>a.deepEqual(JSON.parse(JSON.stringify(P.decode(lines[i],i+1).level)),read(dir,String(i+1).padStart(3,'0')+'.json').level,at(e)));
  const built=path.join(__dirname,'../dist/index.html');if(fs.existsSync(built)){const html=fs.readFileSync(built,'utf8');for(const n of [1,500,1000])a.ok(html.includes(lines[n-1]),`level ${n} is in the built game; run tools/build.py`);}
});
test('Level 51 keeps the screenshot layout: keyed blue bar and locked purple elbow',()=>{
  const L=E[50].level,key=L.pieces.find(p=>p.keyId),lock=L.pieces.find(p=>p.lockId);a.equal(key.color,'blue');a.equal(lock.color,'purple');a.equal(L.pieces.length,15);geometry.create(L,shapes);
});
