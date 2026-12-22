const {test}=require('node:test'),a=require('node:assert/strict');const R=require('../app/robot.js');
const at=(seconds,state='playing')=>({state,seconds,suspended:false});
test('worry rises all the way down the clock and moves the brows',()=>{
  for(const total of [45,110,205]){let last=-1,y=99;
    for(let s=total;s>=0;s--){const w=R.worry(at(s),total),p=R.pose('watching',0,w,null,true);a.ok(w>=last-1e-9&&w<=1,`${total}s clock at ${s}`);a.ok(p.browY<=y+1e-9);last=w;y=p.browY;}
    a.equal(R.worry(at(total),total),0);a.equal(R.worry(at(2),total),1);}
  const calm=R.pose('watching',0,0,null,true),scared=R.pose('watching',0,1,null,true);
  a.ok(scared.browA-calm.browA>30);a.ok(calm.browY-scared.browY>8);
});
test('time-out: he lets go, drops behind the placard and stays hidden until play restarts',()=>{
  const r=R.create();r.update(at(1),60,{now:0});r.update(at(0,'failed'),60,{now:1000});
  const mid=r.update(at(0,'failed'),60,{now:1500});a.ok(mid.y>20&&!mid.hidden&&mid.hands<.5);
  a.equal(r.update(at(0,'failed'),60,{now:2000}).hidden,true);a.equal(r.update(at(0,'failed'),60,{now:9000}).hidden,true);
  a.ok(!r.update(at(60,'ready'),60,{now:9100}).hidden);
});
test('reduced motion hides him at once and has no trembling',()=>{
  const r=R.create();a.equal(r.update(at(0,'failed'),60,{now:5,calm:true}).hidden,true);
  a.deepEqual(R.pose('watching',100,1,null,true),R.pose('watching',977,1,null,true));
});
