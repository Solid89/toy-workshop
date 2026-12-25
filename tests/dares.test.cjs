const test=require('node:test'),a=require('node:assert/strict'),C=require('../app/campaign.js');
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const kinds=()=>C.DARES.flat().map(q=>q[0]);
test('three challenges a day; all three done pays one item, once, and the next day starts over',()=>{
  let now=new Date(2026,7,3,12);const m=mem(),g=C.open(m,{clock:()=>now,random:()=>0}),tools=()=>{const v=g.peek().inventory;return v.freeze+v.hammer+v.sand;};
  a.equal(g.dares().list.length,3);a.ok(g.dares().list.every(q=>q.done===0&&q.goal>=1));
  g.state();a.equal(g.claimDare(2),null);for(let k=1;k<=12;k++)g.win(k,9,0);
  a.ok(g.dares().ready);const had=tools();a.equal(g.claimDare(2)[0].kind,'hammer');a.equal(tools(),had+1);a.equal(g.claimDare(2),null);a.equal(g.doubleDare(),true);a.equal(tools(),had+2);a.equal(g.doubleDare(),false);a.ok(g.dares().list.every(q=>q.done===q.goal));a.equal(g.state().dare.paid,1);
  now=new Date(2026,7,4,12);g.forget();a.equal(g.dares().paid,0);a.ok(g.dares().list.every(q=>q.done===0));
});
test('every challenge can be counted, and an older save without them opens',()=>{
  for(const k of kinds())a.ok(['wins','stars','full','clean'].includes(k),k);
  const m=mem(),g=C.open(m),s=g.state();delete s.dare;m.setItem('toy-workshop.save',JSON.stringify(s));a.equal(C.open(m).state().dare.paid,0);
});
test('wins and stars count on new levels only; three stars also on a level that had fewer',()=>{
  let now=new Date(2026,7,3,12);const m=mem(),g=C.open(m,{clock:()=>now,random:()=>0});g.win(1,9,2);g.win(2,9,0);
  const day=want=>{for(let d=4;d<40;d++){now=new Date(2026,7,d,12);g.forget();if(g.dares().list[1].text===want)return;}a.fail(want);},done=()=>g.dares().list.map(q=>q.done);
  day('Win 2 levels with all three stars');g.win(2,9,0);a.deepEqual(done(),[0,0,0],'a level already won with three counts for nothing');
  g.win(1,9,1);a.equal(done()[1],0,'two stars is not three');g.win(1,9,0);a.deepEqual(done(),[0,1,0],'it had fewer, now three');g.win(3,9,0);a.equal(done()[1],2);a.equal(done()[0],1);
});
