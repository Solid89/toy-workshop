const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const geometry=require('../geometry.js'),hammer=require('../hammer.js'),session=require('../session.js');
const shapes={el:{cells:[[0,0],[1,0],[0,1]]},one:{cells:[[0,0]]}};
function fixture(extra={}){
 const level={columns:9,rows:9,pieces:[{id:'el',shape:'el',color:'red',column:4,row:4,...extra},{id:'b',shape:'one',color:'blue',column:6,row:4}],gates:[]};
 return geometry.create(level,shapes);
}
test('hammer engine: irregular occupancy is removed atomically without any gate event, other blocks can use freed space',()=>{
 const e=fixture();a.equal(e.inspect('b',-2,0).ok,false);a.equal(e.canDestroy('el'),true);
 a.deepEqual(e.destroy('el'),{ok:true,destroyed:true,id:'el'});a.equal(e.at(4,4),null);a.equal(e.at(5,4),null);a.equal(e.at(4,5),null);
 a.equal(e.at(6,4),'b');a.equal(e.inspect('b',-2,0).ok,true);a.equal(e.destroy('el').ok,false);a.equal(e.exit('b',1,0).ok,false);
});
test('hammer engine: unknown and future special-mechanic targets fail closed',()=>{
 for(const extra of [{locked:true},{frozen:2},{key:'gold'},{hammerImmune:true},{shell:'blue'}]){
  const e=fixture(extra);a.equal(e.canDestroy('el'),false);a.equal(e.destroy('el').ok,false);a.equal(e.snapshot().length,2);
 }
 a.equal(fixture().canDestroy(null),false);
});
test('hammer transaction: requires live round and eligible target, failed spend leaves geometry intact',()=>{
 const e=fixture(),s=session.create({seconds:10,now:()=>0});let spend=0;
 const consume=()=>{spend++;return true;};
 a.equal(hammer.commit({engine:e,id:'el',session:s,consume}).ok,false);
 s.start();a.equal(hammer.commit({engine:e,id:'absent',session:s,consume}).ok,false);a.equal(spend,0);
 a.equal(hammer.commit({engine:e,id:'el',session:s,consume:()=>false}).ok,false);
 a.throws(()=>hammer.commit({engine:e,id:'el',session:s,consume:()=>{throw Error('quota')}}));a.equal(e.snapshot().length,2);
 const r=hammer.commit({engine:e,id:'el',session:s,consume});a.equal(spend,1);a.equal(r.destroyed,true);a.equal(s.record(r,1).moves,1);
 a.equal(hammer.commit({engine:e,id:'el',session:s,consume}).ok,false);a.equal(spend,1);
});
test('hammer flight: exact toolbar start and striking face ends at target, all samples finite',()=>{
 const from={x:100,y:700,size:60},to={x:250,y:360};
 const first=hammer.flightFrame(0,from,to);a.deepEqual(first,{x:100,y:700,size:60,angle:0});
 for(let i=0;i<=100;i++)a.ok(Object.values(hammer.flightFrame(i/100,from,to)).every(Number.isFinite));
 const end=hammer.flightFrame(1,from,to),rad=end.angle*Math.PI/180,x=-.115*end.size,y=-.28*end.size;
 a.ok(Math.abs(end.x+x*Math.cos(rad)-y*Math.sin(rad)-to.x)<1e-8);
 a.ok(Math.abs(end.y+x*Math.sin(rad)+y*Math.cos(rad)-to.y)<1e-8);
});
test('hammer visuals: independent noninteractive layers and original embedded icon',()=>{
 const css=fs.readFileSync('settings/hammer.css','utf8'),html=fs.readFileSync('index.html','utf8');
 a.match(css,/#hammer-flight\s*\{[^}]*position:fixed;[^}]*pointer-events:none/);
 a.match(css,/#hammer-impact\s*\{[^}]*pointer-events:none/);
 a.match(html,/#piece-board-clip\)" pointer-events="none" aria-hidden="true"/);
 a.match(html,/id="hammer-flight" aria-hidden="true"/);
 const image=fs.readFileSync('assets/Hammer.png').toString('base64');
 for(const f of ['dist/index.html','dist/offline/index.html'])a.equal(fs.readFileSync(f,'utf8').split(image).length,2);
});
