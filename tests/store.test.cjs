const test=require('node:test'),a=require('node:assert/strict'),C=require('../app/campaign.js');
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const at=(y,m,d,edit)=>{let now=new Date(y,m,d,12);const s=mem(),g=C.open(s,{clock:()=>now,random:()=>.5});g.state();if(edit){const q=JSON.parse(s.getItem('toy-workshop.save'));edit(q);s.setItem('toy-workshop.save',JSON.stringify(q));g.forget();}return {g,to:(...t)=>{now=new Date(...t,12);g.forget();}};};
test('every visit is kept, each reward is paid once, and a new month starts over',()=>{
  const {g,to}=at(2026,7,1);let got=[];for(let d=1;d<=31;d++){to(2026,7,d);g.checkIn();a.equal(g.checkIn(),false);got.push(g.claimGift().length);a.equal(g.month().visits,d);}
  a.ok(g.month().miles.every(q=>q.won));a.deepEqual(got.map((n,i)=>n>1?i+1:0).filter(Boolean),got.map((n,i)=>[5,10,15,20,31].includes(i+1)&&n>1?i+1:0).filter(Boolean));a.ok(got[4]>1&&got[30]>1);
  to(2026,8,1);a.equal(g.month().visits,0);a.ok(g.month().miles.every(q=>!q.won));
});
test('love notes open for the family word or for who has used them',()=>{
  const {g}=at(2026,7,1);a.equal(g.family(),false);a.equal(g.redeem('love'),false);a.equal(g.redeem(' Potion Number 9 '),true);a.equal(g.family(),true);g.reset();a.equal(g.family(),true);
  a.equal(at(2026,7,1,q=>{q.love.total=3;}).g.family(),true);
});
test('hearts for coins, one offer a day, and the bonus pile grows with the tokens',()=>{
  const {g,to}=at(2026,11,10,q=>{q.hearts=1;q.coins=1000;q.completedThrough=100;});a.equal(g.refill(),true);a.equal(g.state().coins,100);a.equal(g.state().hearts,C.HEARTS);a.equal(g.refill(),false);
  a.equal(g.offer(),true);a.equal(g.offer(),false);to(2026,11,11);a.equal(g.offer(),true);
  g.win(101,9,0,0,3);const t=g.tree();a.equal(t.canes,3);a.equal(t.have,3);a.equal(t.lots.length,0);for(let n=102;n<=108;n++)g.win(n,9,0,0,3);a.equal(g.tree().canes,24);a.equal(g.tree().lots.length,1);
});
test('the last prize takes every day of the month, and an ad makes up a missed one',()=>{
  a.equal(at(2026,1,3).g.month().miles.at(-1).days,28);a.equal(at(2026,3,3).g.month().miles.at(-1).days,30);a.equal(at(2026,11,3).g.month().miles.at(-1).days,31);
  const {g}=at(2026,11,5);g.checkIn();a.equal(g.month().missed,4);for(const d of [4,3,2])a.equal(g.makeUp().day,d);const last=g.makeUp();a.equal(last.day,1);a.ok(last.got.length);a.equal(g.month().visits,5);a.equal(g.month().missed,0);a.equal(g.makeUp(),null);
});
