// The rules added around the levels: hard levels, quiet help, the toy hunt card, tokens on the blocks, the daily puzzle, the shop, toys that move, notes.
const test=require('node:test'),a=require('node:assert/strict'),C=require('../app/campaign.js'),E=require('../app/events.js'),P=require('../app/toyplay.js'),fs=require('node:fs'),path=require('node:path');
const mem=()=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const at=(when,through=0,edit,more={})=>{let now=new Date(when);const s=mem(),g=C.open(s,{clock:()=>new Date(now),random:()=>.5,puzzles:[1,1,1,1,1,1,1,1],...more}),st=g.state();st.completedThrough=through;for(let n=1;n<=through;n++)st.stars[C.id(n)]=3;st.shelf={duck:1};edit?.(st);st.revision=1;s.setItem('toy-workshop.save',JSON.stringify(st));g.forget?.();return {g:C.open(s,{clock:()=>new Date(now),random:()=>.5,puzzles:[1,1,1,1,1,1,1,1],...more}),to:v=>{now=new Date(v);},store:s};};
const QUIET='2026-10-06T12:00:00';
test('the seventh of every ten is hard from level 61 on, and pays double once',()=>{
  for(let n=1;n<=1000;n++)a.equal(C.hard(n),n>60&&n%10===7);const {g}=at(QUIET,66);a.equal(g.win(67,9,1).coins,100);a.equal(g.win(67,9,1).coins,0);
});
test('three losses on one level bring ten seconds, never more than thirty; another level or a win starts afresh',()=>{
  const {g,to}=at(QUIET,70);a.equal(g.help(71),0);for(let i=1;i<=12;i++){to('2026-10-'+String(6+i).padStart(2,'0')+'T12:00:00');g.lose(71);a.equal(g.help(71),Math.min(30,10*Math.floor(i/3)));}a.equal(g.help(72),0);g.win(71,9);a.equal(g.help(71),0);a.equal(g.help(72),0);
  g.lose();a.equal(g.help(72),0,'leaving is not being stuck');
});
test('a lost star or a lost level takes one off the card, and three make a scratch',()=>{
  const {g}=at(QUIET,70);g.win(71,9);g.win(72,9);a.equal(g.peek().stamps,2);a.equal(g.lose(73).stamps,2);a.equal(g.peek().stamps,1);g.win(73,9,1);a.equal(g.peek().stamps,0);g.lose(74);a.equal(g.peek().stamps,0);
  g.win(74,9);g.win(75,9);const was=g.peek().hunt.plays;g.win(76,9);a.equal(g.peek().stamps,0);a.ok(g.peek().hunt.plays>was);
});
test('tokens carried home add up, pay every thirty, and the golden toy comes at six hundred',()=>{
  const {g}=at(QUIET,100);let got=[],gold=0;for(let n=101;n<=220;n++){const r=g.win(n,9,1,0,5);got.push(...r.prizes);const t=r.prizes.find(p=>p.kind==='token');a.equal(t.amount,5);a.equal(t.points,(n-100)*5);gold+=r.prizes.some(p=>p.id==='gold-oct');}
  a.equal(g.peek().tokens['oct-2026'],600);a.equal(gold,1);a.equal(g.peek().shelf['gold-oct'],1);a.equal(g.win(5,9,0,0,5).prizes.find(p=>p.kind==='token').amount,1,'a replay gives one at most');a.ok(g.live().some(e=>e.token),'the month goes on');
});
test('tokens count double while a big day is on, and there are none without a month event to carry them',()=>{
  const {g}=at('2026-10-30T12:00:00',100);a.ok(g.double());a.equal(g.win(101,9,0,0,3).prizes.find(p=>p.kind==='token').amount,6);
  for(const [k,[one,many]] of Object.entries(E.TOKENS))a.ok(one&&many&&C.toy('gold-'+k),k);
});
test('one puzzle a day from level 31 on: it pays once, costs nothing, and every fifth brings two scratches',()=>{
  a.equal(at(QUIET,29).g.puzzle(),null);const {g,to}=at(QUIET,40);const ids=[];for(let d=0;d<10;d++){to('2026-11-'+String(2+d).padStart(2,'0')+'T12:00:00');const q=g.puzzle();a.equal(q.done,0);ids.push(q.id);a.equal(g.puzzle().id,q.id);const r=g.winPuzzle(9,0,2);a.equal(r.coins,C.PUZZLE);a.ok(!r.prizes.some(p=>p.kind==='toy'));a.equal(r.prizes.find(p=>p.kind==='scratch').amount,(d+1)%5===0?2:1,'day '+d);a.equal(g.puzzle().done,1);const again=g.winPuzzle(9,0,5);a.equal(again.coins,0);a.deepEqual(again.prizes,[]);}
  a.equal(new Set(ids.slice(0,8)).size,8,'each is seen once before one returns');a.equal(g.peek().completedThrough,40);
  const few=at(QUIET,40,null,{puzzles:[900,900,1]}).g;a.equal(few.puzzle().id,2,'one with blocks she has not met waits');
});
test('the shop has four different outfits a day that suit the portrait, for coins',()=>{
  const {g,to}=at(QUIET,40,s=>{s.coins=2000;});const day=g.goods();a.equal(day.length,4);a.equal(new Set(day.map(q=>q.id)).size,4);for(const q of day){a.ok(C.fits(q.id,false)&&C.PRIZES.includes(q.id)&&!q.sold&&q.price>=600);}
  const cheap=day.reduce((x,y)=>x.price<=y.price?x:y);a.ok(g.buyItem(cheap.id));a.equal(g.peek().coins,2000-cheap.price);a.ok(g.owns(cheap.id));a.equal(g.buyItem(cheap.id),null);a.ok(g.goods().find(q=>q.id===cheap.id).sold);a.equal(g.buyItem('hat-santa'),null);
  g.become('man');a.ok(g.goods().every(q=>C.fits(q.id,true)));to('2026-10-07T12:00:00');a.notDeepEqual(g.goods().map(q=>q.id),day.map(q=>q.id));
});
test('every toy has a sound that exists and ends its move where it began',()=>{
  const sheet=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/audio/effects.json'))).at;for(const q of C.SHELVES)for(const [k] of q.items){const o=P.of(q.id,k);a.ok(sheet[o.sound],k+' '+o.sound);for(const u of [0,1])a.deepEqual(P.pose(o.move,u),{x:0,y:0,turn:0,sx:1,sy:1});let most=0;for(let u=.01;u<1;u+=.01){const p=P.pose(o.move,u);a.ok(Object.values(p).every(Number.isFinite));most=Math.max(most,Math.abs(p.x)+Math.abs(p.y)+Math.abs(p.turn)+Math.abs(p.sx-1)+Math.abs(p.sy-1));}a.ok(most>.05,o.move);}
});
test('saves from before keep working, and odd values are put right',()=>{
  const {store}=at(QUIET,20),s=JSON.parse(store.getItem('toy-workshop.save'));for(const k of ['stuck','tokens','shop','puzzle'])delete s[k];delete s.settings.symbols;s.revision=2;const m=mem();m.setItem('toy-workshop.save',JSON.stringify(s));const g=C.open(m,{clock:()=>new Date(QUIET),puzzles:[1]});a.equal(g.peek().completedThrough,20);a.equal(g.peek().settings.symbols,false);a.equal(g.help(21),0);
});
