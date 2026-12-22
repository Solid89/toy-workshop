const {test}=require('node:test'),a=require('node:assert/strict');const C=require('../app/campaign.js'),saves=require('../saves.js');
const mem=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};
const dice=(seed=7)=>()=>(seed=seed*48271%2147483647)/2147483647;
const game=(day='2026-12-22',random=dice(),s=mem())=>{const clock={day};return{s,clock,c:C.open(s,{today:()=>clock.day,random})};};
test('a failed level costs one heart, never below zero, and a refill brings all five back',()=>{
  const {c,s}=game();a.equal(c.state().hearts,5);a.deepEqual([1,2,3,4,5,6].map(()=>c.lose()),[4,3,2,1,0,0]);a.equal(C.open(s).state().hearts,0);c.win(1,5);a.equal(c.state().hearts,0);c.refill();a.equal(c.state().hearts,5);
});
test('the daily gift is paid once a day and runs through a week of gifts',()=>{
  const {c,clock}=game();a.equal(c.giftReady(),true);const got=[];
  for(let d=1;d<=8;d++){clock.day='2026-12-0'+d;const before=structuredClone(c.state()),next=c.nextGift(),g=c.claimGift();a.deepEqual(g,next);got.push(g);a.equal(c.claimGift(),null);a.equal(c.giftReady(),false);
    const now=c.state();a.equal(g[0]==='coins'?now.coins-before.coins:now.inventory[g[0]]-before.inventory[g[0]],g[1]);}
  a.deepEqual(got.slice(0,7),C.GIFTS);a.deepEqual(got[7],C.GIFTS[0]);
});
test('the wheel gives one free spin a day; each goal adds one, once a day',()=>{
  const {c,clock}=game();a.equal(c.wheel().spins,1);a.ok(Number.isInteger(c.spin()));a.equal(c.spin(),null);
  a.equal(c.win(1,9,0,10).spins,0);a.equal(c.win(1,9,0,10).spins,1);a.equal(c.win(1,9,1,10).spins,1);a.equal(c.win(1,9,0,10).spins,1);a.equal(c.win(1,9,0,30).spins,0);a.equal(c.wheel().spins,3);
  clock.day='2026-12-23';const w=c.wheel();a.deepEqual([w.spins,w.wins,w.stars,w.clears],[4,0,0,0]);
});
test('every slice can be won and pays exactly what it shows',()=>{
  const {c,clock}=game();const seen=new Set();for(let d=0;d<400;d++){clock.day=`20${10+d%80}-0${1+d%9}-1${d%7}`;const was=structuredClone(c.state());c.wheel();const i=c.spin(),[kind,n]=C.SLICES[i],now=c.state();seen.add(i);a.equal(kind==='coins'?now.coins-was.coins:now.inventory[kind]-was.inventory[kind],n);}
  a.equal(seen.size,C.SLICES.length);
});
test('every hunt board hides six cars, two buttons and eight empty squares, in different places',()=>{
  const seen=new Set();for(let k=1;k<=300;k++){const b=C.layout(k*7919);a.equal(b.length,16);a.equal(b.filter(x=>x==='car').length,6);a.equal(b.filter(x=>x==='button').length,2);seen.add(b.join());a.deepEqual(C.layout(k*7919),b);}a.ok(seen.size>290);
});
test('finishing levels earns plays: one for a new level, one more for keeping all three stars',()=>{
  const {c}=game();a.equal(c.win(1,9,1).plays,1);a.equal(c.win(1,9).plays,1);a.equal(c.win(1,9).plays,0);a.equal(c.win(2,9).plays,2);a.equal(c.state().hunt.plays,4);
});
test('a play opens one square, never twice; all eight toys unlock the chest and nothing else can be scratched',()=>{
  const {c,s}=game();a.equal(c.scratch(0),null);for(let n=1;n<=10;n++)c.win(n,9);let plays=c.state().hunt.plays;a.equal(plays,20);
  const h=c.hunt(),toys=h.cells.map((t,i)=>t?i:-1).filter(i=>i>=0),empty=h.cells.findIndex(t=>!t);a.equal(c.scratch(empty).toy,null);a.equal(c.scratch(empty),null);a.equal(c.scratch(16),null);a.equal(c.openChest(),null);
  toys.forEach((i,k)=>{const r=c.scratch(i);a.equal(r.toy,h.cells[i]);a.equal(r.ready,k===7);});plays-=9;a.equal(c.state().hunt.plays,plays);
  a.equal(c.scratch(h.cells.findIndex((t,i)=>!t&&i!==empty)),null);a.equal(C.open(s).hunt().ready,true);
  const got=c.openChest();a.ok(got.item);a.equal(c.state().shelf[got.item],1);a.equal(c.openChest(),null);const next=c.hunt();a.equal(next.open,0);a.equal(next.chests,1);
});
test('twelve chests fill three shelves without a repeat, each full shelf pays its item, and later chests pay coins',()=>{
  const {c}=game();for(let n=1;n<=100;n++)c.win(n,9);const seen=new Set(),paid=[];
  const chest=()=>{c.hunt().cells.forEach((t,i)=>{if(t)a.ok(c.scratch(i));});const was=structuredClone(c.state()),r=c.openChest();return{r,was,now:c.state()};};
  for(let k=0;k<12;k++){const {r,was,now}=chest();a.ok(!seen.has(r.item));seen.add(r.item);if(r.reward){paid.push(r.reward[0]);a.equal(now.inventory[r.reward[0]]-was.inventory[r.reward[0]],C.SHELF_PRIZE);}}
  a.equal(seen.size,12);a.deepEqual(paid.sort(),['freeze','hammer','sand']);const {r,was,now}=chest();a.equal(r.coins,C.SPARE_CHEST);a.equal(now.coins-was.coins,C.SPARE_CHEST);
});
test('older saves gain the new fields and a play for every level already finished; damaged ones are refused',()=>{
  const old={version:1,revision:9,completedThrough:12,coins:900,inventory:{freeze:1,hammer:2,sand:3},settings:{motion:'system',sound:true,haptics:true},stars:{'level-001':2}};
  const s=mem();s.setItem('toy-workshop.save',JSON.stringify(old));const c=C.open(s,{today:()=>'2026-12-22',random:dice()}),st=c.state();a.equal(st.hearts,5);a.equal(st.hunt.plays,12);a.equal(st.coins,900);a.equal(st.stars['level-001'],2);
  c.lose();a.equal(c.state().hunt.plays,12);
  for(const bad of [{hearts:6},{hearts:-1},{daily:{day:'yesterday',count:0}},{hunt:{seed:1,open:70000,plays:0,chests:0}},{wheel:{day:'',spins:-1,wins:0,stars:0,clears:0}},{shelf:{duck:2}}]){const m=mem();m.setItem('toy-workshop.save',JSON.stringify({...old,...bad}));a.throws(()=>saves.open(m).load());}
});
