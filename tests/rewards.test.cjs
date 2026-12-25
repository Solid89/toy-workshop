const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../app/campaign.js'),saves=require('../saves.js'),E=require('../app/events.js');
const mem=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};
// A quiet time of year: only the monthly event runs in late August.
const at=(y,m,d,h=12)=>()=>new Date(y,m-1,d,h);let seed=9;const dice=()=>(seed=seed*48271%2147483647)/2147483647;
const game=(clock=at(2026,8,20),random=dice)=>C.open(mem(),{clock:()=>clock(),random});
const set=(g,f)=>{const s=g.state();f(s);const api=g;return s;};
const kinds=r=>r.prizes.map(p=>p.kind);
const climb=(g,from,to,items=()=>0)=>{const out=[];for(let n=from;n<=to;n++)out.push(g.win(n,5,items(n)));return out;};

test('losing costs one heart and one star of the stamp card; every new day brings all five back',()=>{
  let day=20;const g=game(()=>new Date(2026,7,day,12));g.win(1,5);g.win(2,5);a.equal(g.state().stamps,2);
  a.deepEqual(g.lose(),{hearts:4,stamps:2});a.deepEqual(g.lose(),{hearts:3,stamps:1});for(let i=0;i<9;i++)g.lose();a.equal(g.state().hearts,0);
  g.win(3,5);a.equal(g.state().hearts,0,'winning does not bring one back');day=21;a.equal(g.state().hearts,5);a.deepEqual(g.state().love.done,[]);
});
test('wheel spins are earned only by finishing a section: one at every tenth new level, none for days, replays or stars',()=>{
  let day=1;const g=game(()=>new Date(2026,7,day,12));for(day=1;day<9;day++)a.equal(g.spins(),0);
  const all=climb(g,1,30);all.forEach((r,i)=>a.equal(kinds(r).filter(k=>k==='spin').length,(i+1)%10===0?1:0,`level ${i+1}`));a.equal(g.spins(),3);g.win(10,4);a.equal(g.spins(),3);
});
test('a scratch takes three stars on the card; a lost star or a loss takes one off, and a replay never earns one',()=>{
  const g=game();a.deepEqual(climb(g,1,3).map(r=>r.stamp),[1,2,3]);a.equal(g.hunt().plays,1);a.equal(g.state().stamps,0);
  climb(g,4,5);g.win(6,5,1);a.equal(g.state().stamps,1);climb(g,7,8);a.equal(g.hunt().plays,3,'one of them waited on level 5');g.lose();climb(g,9,10);g.lose();a.equal(g.hunt().plays,3);climb(g,11,12);a.equal(g.hunt().plays,4);
  for(let i=0;i<9;i++)a.equal(g.win(3,5).stamp,null);a.equal(g.hunt().plays,4);
});
test('one play is one square; six cars and two buttons open the chest, and nothing else can be scratched meanwhile',()=>{
  const g=game();a.equal(g.scratch(0),null);climb(g,1,60);const plays=g.hunt().plays;a.equal(plays,32,'twenty from the card, six on the road, six for whole sections');let n=0;
  for(let i=0;i<16&&!g.hunt().ready;i++){const r=g.scratch(i);a.ok(r);n++;a.equal(r.plays,plays-n);a.equal(g.scratch(i),null,'a square opens once');}
  a.ok(g.hunt().ready&&n>=8&&n<=16);a.equal(g.scratch(15),null);const got=g.openChest();a.deepEqual(got.filter(p=>p.kind!=='shelf').map(p=>p.kind),['toy']);a.equal(g.openChest(),null);a.equal(g.hunt().open,0);
  for(let s=1;s<200;s++){const l=C.layout(s);a.equal(l.filter(x=>x==='car').length,6);a.equal(l.filter(x=>x==='button').length,2);}
});
test('the wheel: every slice can come up, pays exactly what it shows, and is spent before it turns',()=>{
  const sum=C.SLICES.reduce((x,s)=>x+s[2],0);let from=0;
  C.SLICES.forEach(([kind,amount,odds],i)=>{const g=C.open(mem(),{clock:at(2026,8,20),random:()=>r});let r=.5;climb(g,1,10);const was=g.state();r=(from+odds/2)/sum;from+=odds;const {slice,got}=g.spin(),now=g.state();a.equal(slice,i);a.equal(now.wheel.spins,0);
    if(kind==='coins')a.equal(now.coins-was.coins,amount);else if(kind==='toy')a.equal(got.filter(p=>p.kind==='toy').length,amount);else if(kind==='item')a.equal(got[0].kind,'item');else if(kind==='scratch')a.equal(now.hunt.plays-was.hunt.plays,amount);else a.equal(now.inventory[kind]-was.inventory[kind],amount);a.equal(g.spin(),null);});
});
test('the wheel shows the very toys and clothes it pays, for a woman and for a man, also when little is left to win',()=>{
  const held=s=>{const m=mem();m.setItem('toy-workshop.save',JSON.stringify(s));return m;};a.equal(C.SLICES.reduce((x,q)=>x+q[2],0),100);const flat=l=>l.map(p=>p.id??p.kind+p.amount).join();
  for(const man of [false,true]){let r=.5;const g=C.open(mem(),{clock:at(2026,8,20),random:()=>r});if(man)g.become('man');climb(g,1,10);
    for(let n=0;n<120;n++){const s=g.state();s.wheel.spins=1;const copy=C.open(held(s),{clock:at(2026,8,20),random:()=>r});r=((n*37)%100+.5)/100;const shown=copy.slices();a.deepEqual(copy.slices(),shown,'it holds still');
      const {slice,got,faces}=copy.spin();a.deepEqual(faces,shown);a.equal(flat(got.filter(p=>p.kind!=='shelf')),flat(shown[slice]),`spin ${n}`);const toys=shown.flat().filter(p=>p.kind==='toy').map(p=>p.id);a.equal(new Set(toys).size,toys.length,'no toy twice');for(const p of shown[4])a.ok(p.kind==='coins'||C.fits(p.id,man));
      
      for(const p of got)if(p.kind==='toy'||p.kind==='item')climb(g,g.current(),g.current());}}
  const all=game(at(2026,8,20)),s=all.state();for(const q of C.SHOP)for(const [k] of q.items)s.shelf[k]=1;for(const k of C.PRIZES)s.closet[k]=1;s.wheel.spins=1;const done=C.open(held(s),{clock:at(2026,8,20)});a.ok(done.slices().flat().every(p=>!p.id&&p.amount>0),'coins stand where nothing is left to win');
});
test('the wheel: the kind of prize won last is a third as likely next time, also after closing the game, and older saves start even',()=>{
  const share=(g,kind)=>{const o=g.odds(),f=g.slices(),all=o.reduce((x,y)=>x+y,0);return o.reduce((x,y,i)=>x+(f[i][0].kind===kind?y:0),0)/all;};
  const m=mem();let r=0;const g=C.open(m,{clock:at(2026,8,20),random:()=>r});climb(g,1,60);const s0=JSON.parse(m.getItem('toy-workshop.save'));delete s0.wheel.last;const old=mem();old.setItem('toy-workshop.save',JSON.stringify(s0));a.deepEqual(C.open(old,{clock:at(2026,8,20)}).odds(),C.SLICES.map(q=>q[2]));
  a.ok(Math.abs(share(g,'coins')-.16)<1e-9);const first=g.spin();a.equal(first.got[0].kind,'coins');a.ok(Math.abs(share(g,'coins')-(16/3)/(84+16/3))<1e-9);a.deepEqual(C.open(m,{clock:at(2026,8,20)}).odds(),g.odds());
  r=.2;const second=g.spin();a.equal(second.got[0].kind,'scratch');a.ok(Math.abs(share(g,'coins')-16/(100-32*2/3))<1e-9,'coins are back to normal');a.ok(share(g,'scratch')<.14);a.ok(share(g,'toy')<.08,'a toy on the wheel is rare');
  const x=JSON.parse(m.getItem('toy-workshop.save'));x.wheel.spins=1;x.wheel.last=1;let coins=0;for(let i=0;i<1500;i++){const o=mem();o.setItem('toy-workshop.save',JSON.stringify(x));if(C.open(o,{clock:at(2026,8,20),random:dice}).spin().got[0].kind==='coins')coins++;}
  a.ok(coins>50&&coins<135,`coins after coins ${coins} of 1500`);a.throws(()=>{const b=mem();b.setItem('toy-workshop.save',JSON.stringify({...x,wheel:{...x.wheel,last:9}}));C.open(b,{clock:at(2026,8,20)}).state();});
});
test('every fifth level holds a square for all three stars, once; the tenth holds a spin and something to wear',()=>{
  const g=game();climb(g,1,4);let r=g.win(5,5,1);a.ok(!kinds(r).includes('scratch'));const had=g.peek().hunt.plays;r=g.win(5,5,0);a.deepEqual(r.prizes.filter(p=>p.kind==='scratch'),[{kind:'scratch',amount:1}]);a.equal(g.peek().hunt.plays,had+1);r=g.win(5,5,0);a.ok(!kinds(r).includes('scratch'));
  climb(g,6,9);r=g.win(10,5);a.ok(kinds(r).includes('item'));a.ok(kinds(r).includes('perfect'),'a whole section of three stars');a.equal(Object.keys(g.state().shelf).filter(k=>!C.SHELVES[C.toy(k).shelf].kind).length,0,'no toy for so little');a.equal(r.prizes.filter(p=>p.kind==='scratch').length,1,'one sticker for all the squares');
});
test('finishing a world wins its trophy, its backdrop and its frame; every star in it wins three more toys',()=>{
  const g=game();const r=climb(g,1,50).at(-1);a.ok(r.world);a.ok(r.prizes.some(p=>p.id==='tr01'));a.ok(r.prizes.some(p=>p.id==='scene-w01'));a.ok(r.prizes.some(p=>p.id==='frame-w01'));a.equal(r.prizes.filter(p=>p.kind==='perfect').length,2);
  a.ok(g.wear('scene','scene-w01'));a.equal(g.look().scene,'scene-w01');a.equal(g.wear('scene','scene-w02'),false);a.equal(g.wear('hat','scene-w01'),false);
});
test('no toy is ever won twice; toys come from the first four shelves with gaps, and a full shelf pays its tools',()=>{
  const g=game(),seen=new Set();let shelves=0;const take=list=>{for(const p of list){if(p.kind==='shelf'){shelves++;a.equal(p.reward[1],C.SHELF_PRIZE);}if(p.kind!=='toy')continue;a.ok(!seen.has(p.id),p.id);seen.add(p.id);}};
  for(let n=1;n<=600;n++){take(g.win(n,5).prizes);while(g.spins())take(g.spin().got);if(g.hunt().ready)take(g.openChest());else for(let i=0;i<16&&g.hunt().plays&&!g.hunt().ready;i++)take((g.scratch(i),[]));}
  a.equal(seen.size,Object.keys(g.state().shelf).length);a.ok(shelves>=2,String(shelves));const open=C.SHOP.map(q=>q.items.filter(([k])=>g.state().shelf[k]).length).filter((n,i)=>n&&n<C.SHOP[i].items.length);a.ok(open.length<=4,'never more than four shelves begun');
});
test('a whole game of 1000 levels wins well under half of the bookcase, chests give one prize each: the most common prize is a scratch',()=>{
  const run=(every)=>{const g=game(at(2026,8,20)),r=[];for(let n=1;n<=1000;n++){g.win(n,5,every(n));while(g.spins())g.spin();if(g.hunt().ready)g.openChest();for(let i=0;i<16&&g.hunt().plays&&!g.hunt().ready;i++)g.scratch(i);}const s=g.state();return {toys:Object.keys(s.shelf).length,items:Object.keys(s.closet).length,chests:s.hunt.chests};};
  const best=run(()=>0),usual=run(()=>dice()<.3?1:0);a.ok(best.toys>80&&best.toys<150&&best.items>=100,JSON.stringify(best));a.ok(best.chests<=42&&best.chests>=30,JSON.stringify(best));a.ok(usual.toys<best.toys*.7&&usual.chests<best.chests*.75,JSON.stringify(usual));
});
test('the last toys of a shelf can be ordered for coins, never a whole shelf, a limited toy or a trophy',()=>{
  const g=game(at(2026,8,20));a.equal(g.orderable('duck'),false);let n=1;const left=q=>q.items.filter(([k])=>!g.state().shelf[k]).length,half=q=>left(q)>0&&left(q)<=q.items.length/2;
  {const m=JSON.parse(g.copy());for(const [k] of C.SHOP[0].items.slice(0,Math.ceil(C.SHOP[0].items.length/2)))m.shelf[k]=1;g.paste(JSON.stringify(m));}const q=C.SHOP.find(half),k=q.items.find(([k])=>!g.state().shelf[k])[0];
  while(g.state().coins<C.ORDER)g.win(n++,5);const s=g.state();if(!s.shelf[k]){a.ok(g.orderable(k));const got=g.order(k);a.equal(got[0].id,k);a.equal(g.state().coins,s.coins-C.ORDER);a.equal(g.order(k),null);}
  a.equal(g.orderable('tr09'),false);a.equal(g.orderable('nutcracker'),false);a.equal(g.orderable('nothing'),false);
});
test('love goes both ways: a tap pays at once and only once, on either side',()=>{
  const g=game();for(let i=0;i<4;i++)g.lose();a.equal(g.state().hearts,1);
  for(const side of ['hers','his']){const d=g.deeds(side)[0];a.equal(d.pays,'heart');const was=g.state().hearts;a.deepEqual(g.deed(d.id),[{kind:'heart',amount:1}]);a.equal(g.state().hearts,was+1);a.equal(g.deed(d.id),null);a.notEqual(g.deeds(side)[0].id,d.id);}
  const coins=g.deeds('hers')[1],tool=g.deeds('his')[2],s=g.state();g.deed(coins.id);a.equal(g.state().coins,s.coins+100);g.deed(tool.id);a.equal(g.state().inventory[tool.pays],s.inventory[tool.pays]+1);
  while(g.state().hearts<5)g.deed(g.deeds('hers')[0].id);const full=g.state();a.deepEqual(g.deed(g.deeds('his')[1].id)[0],{kind:'coins',amount:C.FULL_COINS});a.equal(g.state().hearts,5);a.equal(g.state().coins,full.coins+C.FULL_COINS);
});
test('her one special card fills every heart, once a day, and waits while they are all there',()=>{
  let day=20;const g=game(()=>new Date(2026,7,day,12));a.equal(g.moodReady(),false);a.equal(g.mood(),null);for(let i=0;i<5;i++)g.lose();a.ok(g.moodReady());a.deepEqual(g.mood(),[{kind:'heart',amount:5}]);a.equal(g.state().hearts,5);g.lose();a.equal(g.moodReady(),false);a.equal(g.mood(),null);day=21;g.lose();a.ok(g.moodReady());
});
test('every twentieth deed wins a toy for the love shelf, and each list ends for the day',()=>{
  let day=1;const g=game(()=>new Date(2026,7,day,12));let done=0,toys=0;for(day=1;day<=20;day++)for(const side of ['hers','his'])for(let row=0;row<3;row++)for(let d;(d=g.deeds(side)[row]);){const got=g.deed(d.id);done++;if(got.some(p=>p.kind==='toy')){toys++;a.equal(done%C.LOVE_TOY,0);a.equal(C.SHELVES[got.find(p=>p.kind==='toy').shelf].kind,'love');}}
  a.equal(toys,12);a.equal(done,20*Object.values({a:C.DEEDS.hers,b:C.DEEDS.his}).flat().reduce((n,d)=>n+d.daily,0));
});
test('deeds are all different, short enough for a card, change from day to day, and messages come with several ideas',()=>{
  const all=[...C.DEEDS.hers,...C.DEEDS.his].flatMap(d=>d.tasks);a.equal(new Set(all.map(t=>t.id)).size,all.length);a.equal(new Set(all.map(t=>t.text)).size,all.length);
  for(const t of [...all,C.DEEDS.mood]){a.match(t.id,/^[a-z][a-z0-9-]{0,30}$/);a.ok(t.text.length<=66,t.text);if(t.say)a.ok(t.say.length>=3);}for(const side of ['hers','his']){a.equal(C.DEEDS[side].flatMap(d=>d.tasks).length,250);for(const d of C.DEEDS[side])a.ok(d.tasks.length>=60);}
  let d=1;const days=new Set(),g=game(()=>new Date(2026,8,d,12));for(;d<15;d++)days.add(g.deeds('his').map(t=>t.id).join());a.equal(days.size,14);
});
test('five hundred deeds go by from end to end: nothing returns before its whole list was offered, day after day',()=>{
  let now=new Date(2026,0,1,12),done=0;const g=game(()=>now),seen={},see=(side,row)=>{const d=g.deeds(side)[row],list=seen[side+row]??=[],all=C.DEEDS[side][row].tasks.length;if(!d||list.at(-1)===d.id)return d;const last=list.lastIndexOf(d.id);a.ok(last<0||list.length-last>=all,`${d.id} came back after ${list.length-last} of ${all}`);list.push(d.id);return d;};
  for(let day=0;day<140;day++){now=new Date(2026,0,1+day,12);for(const side of ['hers','his'])for(let row=0;row<3;row++){for(let k=0;k<=day%3;k++){const d=see(side,row);if(!d)break;if(k%2)g.another(d.id);else{g.deed(d.id);done++;}}see(side,row);}}
  a.ok(done>500);for(const side of ['hers','his'])C.DEEDS[side].forEach((d,row)=>a.equal(new Set(seen[side+row]).size,d.tasks.length,'every task had its turn'));
});
test('another idea costs nothing and pays nothing, and a finished task is not offered again that day',()=>{
  const g=game(at(2026,8,1)),first=g.deeds('hers')[1],was=g.state();a.ok(g.another(first.id));const s=g.state();a.equal(s.coins,was.coins);a.deepEqual(s.love.done,[]);a.notEqual(g.deeds('hers')[1].id,first.id);a.equal(g.another('nothing'),false);
  const mine=g.deeds('hers')[1];g.deed(mine.id);for(let i=0;i<200;i++){a.notEqual(g.deeds('hers')[1].id,mine.id);g.another(g.deeds('hers')[1].id);}
});
test('two events at once: the first to end comes first, a finished one steps aside after one party',()=>{
  let now=new Date(2026,11,22,12);const g=game(()=>now),names=l=>l.map(e=>e.id).join();a.equal(names(g.running()),'christmas');a.equal(names(g.unfeted()),'');const r=climb(g,1,30);a.equal(r.flatMap(q=>q.prizes).filter(p=>p.kind==='event'&&p.whole).map(p=>p.id).join(),'christmas');
  a.equal(names(g.running()),'');a.equal(names(g.unfeted()),'christmas');g.fete('christmas-2026');a.equal(names(g.unfeted()),'');a.equal(names(g.running()),'dec','the month takes over once it has had its party');climb(g,31,164);a.equal(names(g.running()),'dec','a month stays on the map: its tokens go on');a.equal(names(g.unfeted()),'dec');g.fete('dec-2026');a.equal(g.unfeted().length,0);a.equal(g.live().length,1);
});
test('the daily gift is paid once a day through a week of gifts, with two scratches on the seventh',()=>{
  let day=1;const g=game(()=>new Date(2026,7,day,12)),got=[];for(day=1;day<=14;day++){a.ok(g.giftReady());got.push(g.claimGift()[0]);a.equal(g.claimGift(),null);}
  a.deepEqual(got.map(p=>[p.kind,p.amount??1]),[...C.GIFTS,...C.GIFTS]);
});
test('events take turns: a star counts for one of them, the big day before its month; each rung pays once, and never after the event ends',()=>{
  let now=new Date(2026,11,22,12);const g=game(()=>now),won=q=>q.prizes.filter(p=>p.event).map(p=>p.id).join();a.deepEqual(g.live().map(e=>e.key),['christmas-2026'],'never two at once');let r=climb(g,1,29);
  a.equal(g.state().events['christmas-2026'],87);a.ok(!g.state().events['dec-2026'],'the month waits');a.equal(won(r[14]),'stockingkitten');a.equal(r.filter(won).length,1,'one prize at a time');a.ok(r.every(q=>q.prizes.filter(p=>p.kind==='event').length===1));
  r=climb(g,30,30);a.equal(won(r[0]),'body-xmas');
  climb(g,31,64);const s=g.state();a.ok(s.shelf.stockingkitten&&s.closet['body-xmas']&&s.shelf.xmastree&&!s.shelf.nutcracker);a.equal(s.events['christmas-2026'],90);a.equal(s.events['dec-2026'],102);
  now=new Date(2026,11,30,12);a.deepEqual(g.live().map(e=>e.id),['newyear'],'the month waits out a big day');climb(g,65,66);a.equal(g.state().events['newyear-2026'],6);a.equal(g.state().events['dec-2026'],102);
  now=new Date(2027,0,28);climb(g,67,80);a.equal(g.state().events['dec-2026'],102);a.equal(g.state().events['jan-2027'],42);a.ok(g.state().shelf.snowglobe&&!g.state().shelf.nutcracker);
  now=new Date(2027,11,2);climb(g,81,141);a.ok(g.state().shelf.nutcracker,'next year brings another chance');
});
test('a save from before the harder goals keeps what it won, stands as far along the new ladder, and is moved up only once',()=>{
  const clock=at(2026,12,24),open=(events,tokens={},shelf={},feted={})=>{const m=mem(),g=C.open(m,{clock,random:()=>.5}),s=g.state();delete s.marks[C.RULES];Object.assign(s,{events,tokens,shelf,feted});m.setItem('toy-workshop.save',JSON.stringify(s));return [C.open(m,{clock,random:()=>.5}),m];};
  for(const [was,now] of [[0,0],[4,20],[8,40],[19,95],[20,100],[36,180],[70,350],[79,395],[80,400],[86,406]])a.equal(E.climbed('dec-2026',was),now,'month '+was);
  for(const [id,was,now] of [['christmas',12,45],['christmas',30,96],['birthday',6,30],['anniversary',23,101],['anniversary',36,150]])a.equal(E.climbed(id+'-2026',was),now,id);
  for(let n=0;n<100;n++)for(const id of ['dec','christmas','birthday']){const [,old]={dec:[0,E.EASY.STEPS],christmas:[0,E.EASY.SHORT],birthday:[0,E.EASY.OURS]}[id],to={dec:E.STEPS,christmas:E.SHORT,birthday:E.OURS}[id];a.equal(to.filter(v=>v<=E.climbed(id+'-2026',n)).length,old.filter(v=>v<=n).length,id+' '+n);}
  const [g,m]=open({'dec-2026':60,'christmas-2026':30},{'dec-2026':200},{santa:1,xmastree:1,nutcracker:1,santasleigh:1,stockingkitten:1,'gold-dec':1},{'christmas-2026':1});a.deepEqual(g.peek().events,{'dec-2026':300,'christmas-2026':96});a.equal(g.peek().tokens['dec-2026'],360);a.equal(g.running().map(e=>e.id).join(),'dec');a.equal(g.unfeted().length,0,'no second party');
  const r=climb(g,1,3);a.ok(!r.some(q=>q.prizes.some(p=>p.event)),'nothing is won twice');a.equal(C.open(m,{clock}).peek().events['dec-2026'],309,'only once');
  const old=JSON.parse(g.copy());delete old.marks[C.RULES];old.events={'dec-2026':20};const there=game(clock);there.paste(JSON.stringify(old));a.equal(there.peek().events['dec-2026'],100,'an older code too');there.paste(there.copy());a.equal(there.peek().events['dec-2026'],100);there.paste(there.visit(50));a.equal(there.peek().events['dec-2026'],100);there.reset();climb(there,1,1);a.equal(there.state().events['christmas-2026'],3);a.ok(!there.state().events['dec-2026']);
});
test('her birthday and the anniversary each bring a week of their own once the day is set',()=>{
  const now=new Date(2026,7,20,12),g=game(()=>now);a.ok(!g.live().some(e=>e.id==='birthday'));a.ok(g.special('birthday','08-22'));a.ok(g.live()[0].id==='birthday');a.throws(()=>g.special('birthday','soon'));climb(g,1,35);a.ok(g.state().shelf.birthdaybear&&g.state().shelf.gifttower&&g.state().shelf.pinata);
  a.ok(g.special('birthday',''));a.ok(!g.live().some(e=>e.id==='birthday'));
});
test('every event prize exists, limited toys are never handed out elsewhere, and every month has exactly one event',()=>{
  for(const e of E.all(new Date(2026,0,1),{birthday:'03-04',anniversary:'05-06'}).concat(...Array.from({length:12},(_,m)=>E.all(new Date(2026,m,15)))))for(const [,kind,k] of e.prizes){a.ok(kind==='toy'?C.toy(k):k in C.NAMES,k);if(kind==='toy')a.equal(C.SHELVES[C.toy(k).shelf].id,e.shelf);else a.ok(!C.PRIZES.includes(k),k);}
  a.equal(C.FESTIVE.length,44);a.equal(new Set(C.FESTIVE).size,44);for(let i=0;i<800;i++){const d=new Date(2026,0,1+i,12);a.equal(E.active(d,{birthday:'12-28',anniversary:'02-13'}).length,1,'one event at a time, '+d.toDateString());a.equal(E.all(d).filter(e=>e.kind==='month'&&e.start<=+d&&+d<e.end).length,1);}
  a.ok(C.SHELVES.flatMap(q=>q.items).length>=680&&C.SHOP.length===49&&C.SHOP.every(q=>q.items.length===12));
});
test('older saves gain the new fields, scratches count over into single squares, and damaged saves are refused',()=>{
  const m=mem(),old={version:1,revision:3,completedThrough:22,coins:70,inventory:{freeze:1,hammer:2,sand:0},settings:{motion:'full',sound:false,haptics:true},hunt:{seed:9,open:5,plays:3,chests:1,left:2},shelf:{duck:1},love:{day:'2026-01-02',done:['hug']}};
  m.setItem('toy-workshop.save',JSON.stringify(old));const s=saves.open(m).load().state;a.equal(s.hunt.plays,14);a.equal(s.hunt.left,0);a.equal(s.hunt.open,5);a.equal(s.settings.music,true);a.equal(s.settings.sound,false);a.equal(s.love.total,0);a.deepEqual(s.days,{birthday:'',anniversary:''});
  const again=saves.open(m);again.commit(s);a.equal(again.load().state.hunt.plays,14,'converted once');
  for(const bad of [{stamps:3},{closet:{x:2}},{days:{birthday:'soon'}},{look:{hat:'<b>'}},{events:{'dec-2026':-1}},{settings:{...old.settings,loud:11}},{love:{day:'',done:[1]}},{love:{day:'',done:[],at:[1,2]}},{love:{day:'',done:[],at:[0,0,0,0,0,-1]}},{feted:{'dec-2026':2}}]){const q=mem();q.setItem('toy-workshop.save',JSON.stringify({...old,...bad}));a.throws(()=>saves.open(q).load(),JSON.stringify(bad));}
});
test('what the screen draws from is read once, stays true after every change, and sees another tab after forget()',()=>{
  const m=mem();let reads=0;const st={getItem:k=>{reads++;return m.getItem(k);},setItem:m.setItem},g=C.open(st,{clock:at(2026,8,20)});g.peek();const was=reads;for(let i=0;i<500;i++){g.peek();g.current();g.unlocked(3);g.look();g.live();}a.equal(reads,was);
  g.win(1,5);a.equal(g.peek().completedThrough,1);const other=C.open(st,{clock:at(2026,8,20)});other.win(2,5);a.equal(g.peek().completedThrough,1);g.forget();a.equal(g.peek().completedThrough,2);
});

test('what she wins stays new until she puts it away, and old saves have nothing to put away',()=>{
  const m=mem(),c=C.open(m,{clock:()=>new Date('2026-12-22T12:00:00'),random:()=>.3}),s=c.state(),[a1,b1]=C.SHOP[0].items.map(q=>q[0]);
  const old=JSON.parse(m.getItem('toy-workshop.save'));old.shelf={[a1]:1};delete old.fresh;delete old.pep;const o=mem();o.setItem('toy-workshop.save',JSON.stringify(old));a.deepEqual(C.open(o,{clock:()=>new Date('2026-12-22T12:00:00')}).waiting(),{toys:[],items:[]});
  const key=c.live()[0].key;c.special('birthday','');let k=0;while(c.waiting().toys.length<2&&++k<60)c.win(c.current(),9);
  const w=c.waiting();a.ok(w.toys.length>=2,'toys wait');a.equal(C.SHELVES[C.toy(w.toys[0]).shelf].kind,'event','limited editions first');
  const again=C.open(m,{clock:()=>new Date('2026-12-22T13:00:00')});a.deepEqual(again.waiting(),w,'also after closing the game');a.ok(again.put(w.toys[0]));a.ok(!again.put(w.toys[0]));a.equal(again.waiting().toys.length,w.toys.length-1);a.equal(again.peek().shelf[w.toys[0]],1,'still hers');
  while(!again.waiting().items.length&&k++<90)again.win(again.current(),9);const it=again.waiting().items[0];a.ok(again.wear(it.split('-')[0],it));a.ok(!again.waiting().items.includes(it),'wearing it is putting it away');
});
test('the robot has twenty kind lines, each with a move, and they take turns',()=>{
  const R=require('../app/robot.js'),c=C.open(mem());a.equal(R.PEP.length,40);a.equal(new Set(R.PEP.map(p=>p[1])).size,40);for(const [move,text] of R.PEP){a.ok(R.POKES.includes(move),move);a.ok(text.length<46,text);}
  a.deepEqual([c.pep(),c.pep(),c.pep()],[0,1,2]);
});
test('a man has a wardrobe of his own: what he wins fits him, events pay his version, and each portrait keeps its look',()=>{
  const W=require('../app/avatar/avatar.json'),E=require('../app/events.js'),his=k=>C.fits(k,true),hers=k=>C.fits(k,false);
  for(const k of [...W.men,...W.women])a.ok(k in C.NAMES&&k in W.parts,k);a.ok(!W.men.some(k=>W.women.includes(k)));
  a.ok(C.PRIZES.filter(hers).length>=70&&C.PRIZES.filter(his).length>=90);for(const k of C.PRIZES.filter(his).filter(k=>k.startsWith('body-')))a.ok(k in W.parts&&(W.men.includes(k)||k+'-m' in W.parts),k);
  for(const [was,now] of Object.entries(E.HIS))a.ok(C.FESTIVE.includes(was)&&!his(was)&&his(now)&&!hers(now)&&!C.PRIZES.includes(now),was);
  for(const man of [false,true])for(let m=0;m<12;m++)for(const e of E.all(new Date(2026,m,15),{birthday:'03-04',anniversary:'05-06'},man))for(const [,kind,k] of e.prizes)if(kind==='item')a.ok(k in C.NAMES&&C.fits(k,man),k);
  const g=game(at(2026,10,20));a.equal(g.chosen(),false);a.equal(g.look().sex,'woman');a.ok(g.wear('hair','bun'));g.become('man');a.ok(g.chosen()&&g.man());a.equal(g.look().hair,'mshort');a.equal(g.look().body,'body-tee-navy');
  a.ok(g.wear('hair','mquiff'));a.ok(g.wear('beard','beard-full'));a.ok(g.wear('skin','6'));a.equal(g.wear('body','body-tee-coral'),false,'hers');a.equal(g.wear('hat','hat-fedora'),false,'not won yet');
  g.become('woman');let l=g.look();a.equal(l.hair,'bun');a.equal(l.skin,'6');a.equal(l.beard,undefined);a.equal(l.body,'body-tee-coral');a.equal(g.wear('beard','beard-full'),false);g.become('man');l=g.look();a.equal(l.hair,'mquiff');a.equal(l.beard,'beard-full');
  climb(g,1,300);while(g.spins())g.spin();const won=Object.keys(g.state().closet).filter(k=>!/^(scene|frame)/.test(k));a.ok(won.length>20&&won.every(his));a.ok(g.state().closet['hat-pumpkin']&&!g.state().closet['hat-witchhat'],'the October hat is his');
  a.ok(g.waiting().items.length>20);g.become('woman');a.ok(g.waiting().items.every(hers));g.reset();a.equal(g.look(true).hair,'mquiff');
});
test('stars left over when an event is finished go on to the next one in the same win',()=>{
  const m=mem(),clock=at(2026,12,24),s=C.open(m,{clock,random:()=>.5}).state();s.events={'christmas-2026':88};m.setItem('toy-workshop.save',JSON.stringify(s));const g=C.open(m,{clock,random:()=>.5}),[r]=climb(g,1,1);
  a.deepEqual(g.peek().events,{'christmas-2026':90,'dec-2026':1});a.deepEqual(r.prizes.filter(p=>p.kind==='event').map(p=>[p.id,p.amount]),[['christmas',2],['dec',1]]);
});
