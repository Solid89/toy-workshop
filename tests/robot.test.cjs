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
  for(let t=1040;t<=1000+hold-40;t+=40){sad=go(t);a.ok(!sad.hidden&&!sad.behind&&sad.y<40);}
  a.ok(sad.browA>25&&sad.mouth<-.8&&sad.tear>0&&sad.lookX<-.7,'a sad face, watching the stars go');
  a.equal(go(1000+hold+R.GONE-10).hidden,false);
  a.equal(go(1000+hold+R.GONE+10).hidden,true);a.equal(go(19000).hidden,true);
  a.ok(!r.update(at(60,'ready'),60,{now:19100}).hidden);
});
// Each part's opaque box on the stage, from the art, and the placard's (its corners are round, so its top edge counts from a little lower).
const PARTS={top:[635,196,705,237],side:[721,265,800,329],body:[683,107,877,325]},PLACARD=[242,219,779,424];
function box(p,name){const [x0,y0,x1,y1]=PARTS[name],hand={top:[698,217,0,p.topY,p.topA],side:[790,316,p.sideX,p.sideY,p.sideA]}[name],pts=[[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(([x,y])=>{
    if(hand){const [cx,cy,dx,dy,a]=hand,u=x-cx,v=y-cy;x=cx+dx+u*Math.cos(a)-v*Math.sin(a);y=cy+dy+u*Math.sin(a)+v*Math.cos(a);}
    const u=(x-784)*p.scale,v=(y-250)*p.scale;return [784+p.x+u*Math.cos(p.angle)-v*Math.sin(p.angle),250+p.y+u*Math.sin(p.angle)+v*Math.cos(p.angle)];});
  return [Math.min(...pts.map(q=>q[0])),Math.min(...pts.map(q=>q[1])),Math.max(...pts.map(q=>q[0])),Math.max(...pts.map(q=>q[1]))];}
test('leaving, his hands clear the placard before they pass behind it; he then falls faster and faster, never fades, and is fully covered at the end',()=>{
  const hold=2460,P=(t)=>R.pose('failed',hold+t,1,null,false,{hold}),clear=b=>b[3]<=PLACARD[1]||b[0]>=PLACARD[2];
  const free=P(R.LET_GO);a.equal(P(R.LET_GO-1).behind,false);a.equal(free.behind,true);for(const h of ['top','side'])a.ok(clear(box(free,h)),`${h} hand ${box(free,h).map(Math.round)}`);
  let was=P(0),speed=0;for(let t=4;t<R.GONE;t+=4){const p=P(t);a.ok(!p.hidden&&!('hands' in p));a.ok(Math.abs(p.y-was.y)<6&&Math.abs(p.x-was.x)<4,`smooth at ${t}`);if(t>R.DROP+4){a.ok(p.y-was.y>=speed-1e-6);speed=p.y-was.y;}was=p;}
  const end=P(R.GONE-1);for(const k of ['top','side','body']){const b=box(end,k);a.ok(b[0]>=PLACARD[0]&&b[2]<=PLACARD[2]&&b[1]>=PLACARD[1]+4,`${k} covered: ${b.map(Math.round)}`);}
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
