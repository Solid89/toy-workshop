const {test}=require('node:test'),a=require('node:assert/strict');const C=require('../app/campaign.js'),saves=require('../saves.js');
const mem=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};
const dice=(seed=7)=>()=>(seed=seed*48271%2147483647)/2147483647;
const game=(day='2026-12-22',random=dice(),s=mem())=>{const clock={day};return{s,clock,c:C.open(s,{today:()=>clock.day,random})};};
test('a failed level costs one heart, never below zero, and winning does not bring one back',()=>{
  const {c,s,clock}=game();a.equal(c.state().hearts,5);a.deepEqual([1,2,3,4,5,6].map(()=>c.lose()),[4,3,2,1,0,0]);a.equal(C.open(s,{today:()=>clock.day}).state().hearts,0);c.win(1,5);a.equal(c.state().hearts,0);a.equal(c.refill,undefined);
});
test('every new day brings all five hearts and a fresh list of deeds, once',()=>{
  const {c,clock}=game();for(let i=0;i<5;i++)c.lose();const id=c.deeds()[0].id;c.deed(id);a.equal(c.state().hearts,1);a.deepEqual(c.state().love.done,[id]);
  clock.day='2026-12-23';a.equal(c.state().hearts,5);a.deepEqual(c.state().love,{day:'2026-12-23',done:[]});c.lose();a.equal(c.state().hearts,4);
});
test('a deed is taken at her word: a tap pays it at once, and only once',()=>{
  const {c}=game();for(let i=0;i<5;i++)c.lose();const [heart,coins,tool]=c.deeds();a.deepEqual([heart.pays,coins.pays],['heart','coins']);a.ok(['freeze','sand','hammer'].includes(tool.pays));
  a.deepEqual(c.deed(heart.id),['heart',1]);a.equal(c.state().hearts,1);a.equal(c.deed(heart.id),null);a.equal(c.deed('nonsense'),null);
  let was=structuredClone(c.state());a.deepEqual(c.deed(coins.id),['coins',100]);a.equal(c.state().coins,was.coins+100);a.deepEqual(c.deed(tool.id),[tool.pays,1]);a.equal(c.state().inventory[tool.pays],was.inventory[tool.pays]+1);
  const now=c.deeds();a.ok(now.every((d,i)=>d.id!==[heart,coins,tool][i].id));
});
test('a deed for a heart waits while all five are there; each list ends for the day, hearts last',()=>{
  const {c}=game();a.equal(c.deed(c.deeds()[0].id),null);a.deepEqual(c.state().love.done,[]);const count=[0,0,0];
  for(let row=0;row<3;row++)for(let d;(d=c.deeds()[row]);){if(!row)c.lose();a.ok(c.deed(d.id));a.ok(++count[row]<30);}
  a.deepEqual(count,C.DEEDS.map(d=>d.daily));a.deepEqual(c.deeds(),[null,null,null]);a.deepEqual(count,[10,5,3]);
});
test('deeds are all different, short enough for a card, vary from day to day, and messages come with several ideas',()=>{
  const all=C.DEEDS.flatMap(d=>d.tasks);a.equal(new Set(all.map(t=>t.id)).size,all.length);a.equal(new Set(all.map(t=>t.text)).size,all.length);
  for(const t of all){a.match(t.id,/^[a-z][a-z0-9-]{0,30}$/);a.ok(t.text.length<=62,t.text);if(t.say)a.ok(t.say.length>=3&&t.say.every(x=>x.length<160));}
  for(const d of C.DEEDS)a.ok(d.tasks.length>=d.daily);const first=new Set();const {c,clock}=game();for(let d=10;d<28;d++){clock.day='2027-01-'+d;first.add(c.deeds().map(x=>x.id).join());}a.ok(first.size>=15);
});
test('the daily gift is paid once a day and runs through a week of gifts',()=>{
  const {c,clock}=game();a.equal(c.giftReady(),true);const got=[];
  for(let d=1;d<=8;d++){clock.day='2026-12-0'+d;const before=structuredClone(c.state()),next=c.nextGift(),g=c.claimGift();a.deepEqual(g,next);got.push(g);a.equal(c.claimGift(),null);a.equal(c.giftReady(),false);
    const now=c.state();a.equal(g[0]==='coins'?now.coins-before.coins:g[0]==='play'?now.hunt.plays-before.hunt.plays:now.inventory[g[0]]-before.inventory[g[0]],g[1]);}
  a.deepEqual(got.slice(0,7),C.GIFTS);a.deepEqual(got[7],C.GIFTS[0]);
});
test('the wheel gives one free spin a day; each goal adds one, once a day',()=>{
  const {c,clock}=game();a.equal(c.wheel().spins,1);a.ok(Number.isInteger(c.spin()));a.equal(c.spin(),null);
  a.equal(c.win(1,9,0,10).spins,0);a.equal(c.win(1,9,0,10).spins,1);a.equal(c.win(1,9,1,10).spins,1);a.equal(c.win(1,9,0,10).spins,1);a.equal(c.win(1,9,0,30).spins,0);a.equal(c.wheel().spins,3);
  clock.day='2026-12-23';const w=c.wheel();a.deepEqual([w.spins,w.wins,w.stars,w.clears],[4,0,0,0]);
});
test('every slice can be won and pays exactly what it shows',()=>{
  const {c,clock}=game();const seen=new Set();for(let d=0;d<400;d++){clock.day=`20${10+d%80}-0${1+d%9}-1${d%7}`;const was=structuredClone(c.state());c.wheel();const i=c.spin(),[kind,n]=C.SLICES[i],now=c.state();seen.add(i);a.equal(kind==='coins'?now.coins-was.coins:kind==='play'?now.hunt.plays-was.hunt.plays:now.inventory[kind]-was.inventory[kind],n);}
  a.equal(seen.size,C.SLICES.length);
});
test('every hunt board hides six cars, two buttons and eight empty squares, in different places',()=>{
  const seen=new Set();for(let k=1;k<=300;k++){const b=C.layout(k*7919);a.equal(b.length,16);a.equal(b.filter(x=>x==='car').length,6);a.equal(b.filter(x=>x==='button').length,2);seen.add(b.join());a.deepEqual(C.layout(k*7919),b);}a.ok(seen.size>290);
});
const upTo=(c,n)=>{for(let k=c.state().completedThrough+1;k<=n;k++)c.win(k,9);};
test('plays are scarce: only every fifth new level earns one, and stars or replays never do',()=>{
  const {c}=game();const got=[];for(let n=1;n<=20;n++)got.push(c.win(n,9).plays);a.deepEqual(got.map((p,i)=>p?i+1:0).filter(Boolean),[5,10,15,20]);a.equal(c.win(5,4).plays,0);a.equal(c.state().hunt.plays,4);
  a.ok(C.SLICES.find(x=>x[0]==='play')[2]/C.SLICES.reduce((n,x)=>n+x[2],0)<.06);
});
test('one play is four scratches; four plays clear a board, and nothing else can be scratched',()=>{
  const {c,s,clock}=game();a.equal(c.scratch(0),null);upTo(c,5);a.equal(c.hunt().scratches,4);
  const h=c.hunt(),toys=h.cells.map((t,i)=>t?i:-1).filter(i=>i>=0),bare=h.cells.map((t,i)=>t?-1:i).filter(i=>i>=0);a.equal(c.scratch(bare[0]).toy,null);a.deepEqual([c.state().hunt.plays,c.state().hunt.left,c.hunt().scratches],[0,3,3]);
  a.equal(c.scratch(bare[0]),null);a.equal(c.scratch(16),null);a.equal(c.hunt().scratches,3);for(const i of toys.slice(0,3))a.equal(c.scratch(i).toy,h.cells[i]);a.equal(c.scratch(toys[3]),null);a.equal(c.openChest(),null);
  upTo(c,15);a.equal(c.hunt().scratches,8);toys.slice(3).forEach((i,k)=>a.equal(c.scratch(i).ready,k===4));a.equal(c.hunt().scratches,3);a.equal(c.scratch(bare[1]),null);a.equal(C.open(s,{today:()=>clock.day}).hunt().ready,true);
  const got=c.openChest();a.ok(got.item);a.equal(c.state().shelf[got.item],1);a.equal(c.openChest(),null);const next=c.hunt();a.deepEqual([next.open,next.chests,next.scratches],[0,1,3]);
});
test('twelve chests fill the shelves one after another without a repeat, each full shelf pays its item, and later chests pay coins',()=>{
  const {c,s}=game();upTo(c,100);const rich=c.state();s.setItem('toy-workshop.save',JSON.stringify({...rich,revision:rich.revision+1,hunt:{...rich.hunt,plays:60}}));const seen=new Set(),paid=[];
  const chest=()=>{c.hunt().cells.forEach((t,i)=>{if(t)a.ok(c.scratch(i));});const was=structuredClone(c.state()),r=c.openChest();return{r,was,now:c.state()};};
  for(let k=0;k<12;k++){const {r,was,now}=chest();a.ok(!seen.has(r.item));a.equal(r.shelf,Math.floor(k/4));seen.add(r.item);if(r.reward){paid.push(r.reward[0]);a.equal(now.inventory[r.reward[0]]-was.inventory[r.reward[0]],C.SHELF_PRIZE);}}
  a.equal(seen.size,12);a.deepEqual(paid,C.SHELVES.map(q=>q.reward));const {r,was,now}=chest();a.equal(r.coins,C.SPARE_CHEST);a.equal(now.coins-was.coins,C.SPARE_CHEST);
});
test('older saves gain the new fields, the pile of plays from before is counted again at one per five levels, and damaged ones are refused',()=>{
  const old={version:1,revision:9,completedThrough:12,coins:900,inventory:{freeze:1,hammer:2,sand:3},settings:{motion:'system',sound:true,haptics:true},stars:{'level-001':2}};
  const s=mem();s.setItem('toy-workshop.save',JSON.stringify(old));const c=C.open(s,{today:()=>'2026-12-22',random:dice()}),st=c.state();a.equal(st.hearts,5);a.equal(st.hunt.plays,2);a.equal(st.coins,900);a.equal(st.stars['level-001'],2);
  c.lose();a.equal(c.state().hunt.plays,2);
  const piled=mem();piled.setItem('toy-workshop.save',JSON.stringify({...old,hearts:3,hunt:{seed:77,open:5,plays:23,chests:1},shelf:{duck:1}}));const q=C.open(piled,{today:()=>'2026-12-22',random:dice()}).state();a.deepEqual(q.hunt,{seed:77,open:5,plays:2,chests:1,left:0});a.equal(q.shelf.duck,1);a.equal(q.hearts,5);
  for(const bad of [{hearts:6},{hearts:-1},{daily:{day:'yesterday',count:0}},{hunt:{seed:1,open:70000,plays:0,chests:0}},{wheel:{day:'',spins:-1,wins:0,stars:0,clears:0}},{shelf:{duck:2}},{love:{day:'',done:'all'}},{love:{day:'',done:['a','a']}},{love:{day:'',done:['<b>']}},{hunt:{seed:1,open:0,plays:0,chests:0,left:4}}]){const m=mem();m.setItem('toy-workshop.save',JSON.stringify({...old,...bad}));a.throws(()=>saves.open(m).load());}
});
