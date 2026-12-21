const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),rewind=require('../restart.js'),geometry=require('../geometry.js');
const level=require('../content/levels/003.json'),catalog=require('../content/catalog.json');
const shapes=Object.fromEntries(catalog.shapes.map(s=>[s.id,{cells:s.rows.flatMap((r,y)=>[...r].flatMap((c,x)=>c==='X'?[[x,y]]:[]))}]));
const steps=[
 {id:'a',kind:'move',from:[0,0],to:[100,0]},
 {id:'b',kind:'exit',from:[0,0],to:[0,-230],gateId:'top'},
 {id:'a',kind:'destroy',from:[100,0],to:[100,0]},
 {id:'c',kind:'move',from:[0,0],to:[-100,0]}
];
test('rewind pure timeline: latest move reverses first, destroyed pieces reassemble at last position, exited pieces follow their gate, final state exact',()=>{
 const plan=rewind.prepare(['a','b','c'],steps);
 const s=t=>rewind.sample(plan,t);
 a.equal(s(0).focus,'c');a.deepEqual(s(0).states.get('c').offset,[-100,0]);a.equal(s(0).states.get('a').opacity,0);
 a.equal(s(.375).focus,'a');a.deepEqual(s(.375).states.get('a').offset,[100,0]);a.equal(s(.375).states.get('a').opacity,.5);
 a.equal(s(.625).focus,'b');a.deepEqual(s(.625).states.get('b').offset,[0,-115]);a.equal(s(.625).states.get('b').gateId,'top');
 a.equal(s(.875).focus,'a');a.deepEqual(s(.875).states.get('a').offset,[50,0]);
 for(const state of s(1).states.values())a.deepEqual(state,{offset:[0,0],opacity:1,gateId:null});
 a.equal(s(1).turn,-360);a.equal(s(1).focus,null);
});
test('rewind validates exact continuity, known IDs, original geometry and bounded duration',()=>{
 a.equal(rewind.prepare(['a'],[]),null);
 a.equal(rewind.prepare(['a'],[{...steps[0],from:[100,0]}]),null);
 a.equal(rewind.prepare(['a'],[{...steps[0],to:[100,100]}]),null);
 a.equal(rewind.prepare(['a'],[{...steps[1],id:'a',gateId:null}]),null);
 a.equal(rewind.prepare(['a'],[steps[0],{...steps[0],from:[100,0],to:[200,0],kind:'destroy'}]),null);
 a.equal(rewind.prepare(['a'],Array(rewind.MAX_HISTORY+1).fill(steps[0])),null);
 const plan=rewind.prepare(['a'],[steps[0]]),origin=new Map([['a',{column:0,row:0}]]);
 a.equal(rewind.matches(plan,[{id:'a',column:1,row:0}],origin),true);
 a.equal(rewind.matches(plan,[],origin),false);
 a.equal(rewind.matches(plan,[{id:'a',column:0,row:0}],origin),false);
 a.equal(rewind.duration(1,550,100,1400),550);a.equal(rewind.duration(9,550,100,1400),900);
 a.equal(rewind.duration(500,550,100,1400),1400);a.equal(rewind.duration(9,0,100,1400),0);
});
test('rewind real verified route: sample every action, all on-board visible cells stay collision-free and exact initial layout returns',()=>{
 const e=geometry.create(level,shapes),origin=new Map(e.snapshot().map(p=>[p.id,p])),history=[];
 for(const m of require('../content/solutions/workshop-003.json').moves){
  const p=e.snapshot().find(p=>p.id===m.pieceId),o=origin.get(p.id),base=[(p.column-o.column)*100,(p.row-o.row)*100];
  const exit=m.action==='exit',result=exit?e.exit(p.id,m.dx,m.dy):e.move(p.id,m.dx,m.dy);a.equal(result.ok,true);
  const to=[base[0]+m.dx*100+(exit?Math.sign(m.dx)*40:0),base[1]+m.dy*100+(exit?Math.sign(m.dy)*40:0)];
  history.push({id:p.id,kind:exit?'exit':'move',from:base,to,gateId:result.gateId});
 }
 const plan=rewind.prepare([...origin.keys()],history);a.equal(rewind.matches(plan,e.snapshot(),origin),true);
 for(let i=0;i<=180;i++){
  const frame=rewind.sample(plan,i/180),rects=[];
  for(const [id,s] of frame.states){
   if(s.opacity===0)continue;
   for(const [x,y] of geometry.occupiedCells(origin.get(id),shapes)){
    const l=Math.max(0,x*100+s.offset[0]),r=Math.min(500,(x+1)*100+s.offset[0]);
    const t=Math.max(0,y*100+s.offset[1]),b=Math.min(500,(y+1)*100+s.offset[1]);
    if(l>=r||t>=b)continue;
    for(const q of rects)if(q.id!==id)a.ok(Math.min(r,q.r)-Math.max(l,q.l)<1e-6||Math.min(b,q.b)-Math.max(t,q.t)<1e-6,'overlap at '+i);
    rects.push({id,l,r,t,b});
   }
  }
 }
 a.ok([...rewind.sample(plan,1).states.values()].every(s=>s.opacity===1&&s.offset.every(x=>x===0)));
});
test('rewind renderer: idempotent finish cancels stale callbacks; zero duration never paints',()=>{
 const plan=rewind.prepare(['a'],[steps[0]]);let fn,paints=0,done=0,cancels=0;
 const finish=rewind.animate({plan,duration:550,paint:()=>paints++,done:()=>done++,raf:f=>{fn=f;return 1;},caf:()=>cancels++,now:()=>0});
 a.equal(paints,1);fn(275);a.equal(paints,2);finish();finish();fn(400);a.equal(done,1);a.equal(cancels,1);a.equal(paints,2);
 rewind.animate({plan,duration:0,paint:()=>paints++,done:()=>done++});a.equal(paints,2);a.equal(done,2);
});
test('rewind styles: outline and icon rotation preserve layout; independent duration settings are bundled',()=>{
 const css=fs.readFileSync('settings/restart.css','utf8');a.match(css,/transform:rotate\(var\(--rewind-turn\)\)/);a.match(css,/\.board\s*\{[^}]*outline:/);
 a.doesNotMatch(css,/\b(width|height|margin|padding|display)\s*:/);
 for(const f of ['dist/index.html','dist/offline/index.html']){
  const html=fs.readFileSync(f,'utf8');a.ok(html.includes('const workshopRestart='));a.ok(html.includes('restartStepMs: 100'));
 }
});
