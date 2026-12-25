const test=require('node:test'),a=require('node:assert/strict'),C=require('../app/campaign.js');
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
test('a train every other day: two cars open with wins, the rest wait on the pay car',()=>{
  let now=new Date(2026,7,3,12);const s=mem(),g=C.open(s,{clock:()=>now,random:()=>.5});g.state();
  if(!g.train()){now=new Date(2026,7,4,12);g.forget();}
  let t=g.train();a.equal(t.cars.length,8);a.equal(g.claimCar(0),null);
  g.win(1,9,0);a.equal(g.claimCar(0)[0].kind,'coins');a.equal(g.claimCar(0),null);a.equal(g.claimCar(1),null);g.win(2,9,0);g.win(3,9,0);a.ok(g.claimCar(1));
  a.equal(g.claimCar(2),null);a.equal(g.claimCar(3),null);
  now=new Date(now.getTime()+864e5);g.forget();a.equal(g.train(),null);
});
test('no heart is spent while lives are unlimited, and a hint is carried by old saves',()=>{
  let now=new Date(2026,7,3,12);const m=mem(),g=C.open(m,{clock:()=>now,random:()=>.5}),s=g.state();
  s.unlimited=now.getTime()+6e4;delete s.inventory.hint;delete s.train;m.setItem('toy-workshop.save',JSON.stringify(s));g.forget();
  a.equal(g.state().inventory.hint,3);a.ok(g.unlimited()>0);g.lose(1);a.equal(g.state().hearts,C.HEARTS);now=new Date(2026,7,3,13);g.forget();g.lose(1);a.equal(g.state().hearts,C.HEARTS-1);
  const q=g.state();q.inventory.sand=1;q.coins=400;m.setItem('toy-workshop.save',JSON.stringify(q));g.forget();
  a.equal(g.buyTime(),true);a.equal(g.state().coins,400);a.equal(g.buyTime(),true);a.equal(g.state().coins,0);a.equal(g.buyTime(),false);
});
