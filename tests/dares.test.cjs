const test=require('node:test'),a=require('node:assert/strict'),C=require('../app/campaign.js');
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const kinds=()=>C.DARES.flat().map(q=>q[0]);
test('three challenges a day; all three done pays one item, once, and the next day starts over',()=>{
  let now=new Date(2026,7,3,12);const m=mem(),g=C.open(m,{clock:()=>now,random:()=>0}),tools=()=>{const v=g.peek().inventory;return v.freeze+v.hammer+v.sand;};
  a.equal(g.dares().list.length,3);a.ok(g.dares().list.every(q=>q.done===0&&q.goal>=1));
  let paid=0,n=0;const had=()=>tools();g.state();for(let k=1;k<=12;k++){const before=had(),r=g.win(k,9,0);const got=r.prizes.filter(p=>['freeze','hammer','sand'].includes(p.kind));if(tools()>before&&g.dares().paid&&!paid){paid=k;}n=k;}
  a.ok(paid>0&&paid<=12,'paid on '+paid);a.ok(g.dares().list.every(q=>q.done===q.goal));a.equal(g.state().dare.paid,1);
  now=new Date(2026,7,4,12);g.forget();a.equal(g.dares().paid,0);a.ok(g.dares().list.every(q=>q.done===0));
});
test('every challenge can be counted, and an older save without them opens',()=>{
  for(const k of kinds())a.ok(['wins','stars','full','clean','fresh'].includes(k),k);
  const m=mem(),g=C.open(m),s=g.state();delete s.dare;m.setItem('toy-workshop.save',JSON.stringify(s));a.equal(C.open(m).state().dare.paid,0);
});
