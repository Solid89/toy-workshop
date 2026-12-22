const {test}=require('node:test'),a=require('node:assert/strict');const R=require('../app/robot.js');
const at=(seconds,state='playing')=>({state,seconds,suspended:false});
test('worry rises all the way down the clock and moves the brows',()=>{
  for(const total of [45,110,205]){let last=-1,y=99;
    for(let s=total;s>=0;s--){const w=R.worry(at(s),total),p=R.pose('watching',0,w,null,true);a.ok(w>=last-1e-9&&w<=1,`${total}s clock at ${s}`);a.ok(p.browY<=y+1e-9);last=w;y=p.browY;}
    a.equal(R.worry(at(total),total),0);a.equal(R.worry(at(2),total),1);}
  const calm=R.pose('watching',0,0,null,true),scared=R.pose('watching',0,1,null,true);
  a.ok(scared.browA-calm.browA>30);a.ok(calm.browY-scared.browY>8);
});
test('time-out: he grieves in sight while the stars fall, then drops behind the placard and stays hidden until play restarts',()=>{
  const r=R.create(),hold=2460,go=now=>r.update(at(0,'failed'),60,{now,hold,look:[-.9,.5]});r.update(at(1),60,{now:0});go(1000);let sad;
  for(let t=1040;t<=1000+hold-40;t+=40){sad=go(t);a.ok(!sad.hidden&&sad.hands>.95&&sad.y<40);}
  a.ok(sad.browA>25&&sad.mouth<-.8&&sad.tear>0&&sad.lookX<-.7,'a sad face, watching the stars go');
  let last=sad;for(let t=1000+hold;t<1000+hold+900;t+=40){last=go(t);}a.ok(last.y>60&&last.hands<.5&&!last.hidden);
  a.equal(go(1000+hold+960).hidden,true);a.equal(go(19000).hidden,true);
  a.ok(!r.update(at(60,'ready'),60,{now:19100}).hidden);
});
test('before the first move he grows restless, moves every part, and settles at once when play begins',()=>{
  const rest=R.pose('idle',5000,0,null),seen={};
  for(let wait=1;wait<7600;wait+=30){const p=R.pose('idle',5000+wait,0,null,false,{wait});for(const [k,v] of Object.entries(p))if(typeof v==='number')seen[k]=Math.max(seen[k]??0,Math.abs(v-(rest[k]??0)));a.ok(Math.abs(p.y)<34&&Math.abs(p.angle)<.2&&!p.hidden);}
  for(const [k,least] of [['y',10],['angle',.05],['browY',5],['browA',6],['topY',4],['topA',.08],['sideA',.08],['lookX',.8],['lookY',.4],['mouth',.6],['lid',.8]])a.ok(seen[k]>=least,`${k} ${seen[k]}`);
  let was=R.pose('idle',0,0,null,false,{wait:1});for(let wait=9;wait<16000;wait+=8){const p=R.pose('idle',wait,0,null,false,{wait});a.ok(Math.abs(p.y-was.y)<3.2&&Math.abs(p.angle-was.angle)<.03,`smooth at ${wait}`);was=p;}
  a.deepEqual(R.pose('idle',9000,0,null,true,{wait:4000}),R.pose('idle',9000,0,null,true));
});
test('reduced motion hides him at once and has no trembling',()=>{
  const r=R.create();a.equal(r.update(at(0,'failed'),60,{now:5,calm:true}).hidden,true);
  a.deepEqual(R.pose('watching',100,1,null,true),R.pose('watching',977,1,null,true));
});
