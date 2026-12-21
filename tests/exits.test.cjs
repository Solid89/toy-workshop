const {test}=require('node:test'),a=require('node:assert/strict'),g=require('../geometry.js'),d=require('../drag.js');
const shapes={s:{cells:[[0,0]]},L:{cells:[[0,0],[0,1],[1,1]]}};
function setup(side='left',span=2,color='red',block=false){return g.create({columns:5,rows:5,pieces:[{id:'a',shape:'L',column:2,row:2,color:'red'},...(block?[{id:'b',shape:'s',column:1,row:3,color:'blue'}]:[])],gates:[{id:'gate',side,start:2,span,color}]},shapes);}
test('all four directions clear entire shape and occupancy',()=>{for(const [side,x,y] of [['left',-1,0],['right',1,0],['top',0,-1],['bottom',0,1]]){const b=setup(side);const p=b.exitPath('a',x,y);a.ok(p);a.equal(b.exit('a',x*p.distance,y*p.distance).ok,true);a.equal(b.snapshot().length,0);a.equal(b.at(2,2),null);}});
test('wrong color, narrow gate and blocked path reject atomically',()=>{for(const b of [setup('left',1),setup('left',2,'blue'),setup('left',2,'red',true)]){const before=b.snapshot();a.equal(b.exit('a',-9,0).ok,false);a.deepEqual(b.snapshot(),before);}});
test('partial exit and diagonal exit rejected',()=>{const b=setup();a.equal(b.exit('a',-3,0).ok,false);a.equal(b.exit('a',-4,1).ok,false);a.equal(b.snapshot().length,1);});
test('drag full clearance removes; partial release snaps inside; cancellation retains',()=>{let b=setup(),c=d.create(b);c.begin('a',2,2);c.update(-1.8,2);c.finish();a.equal(b.snapshot()[0].column,0);c.begin('a',0,2);c.update(-2,2);c.finish(false);a.equal(b.snapshot().length,1);c.begin('a',0,2);c.update(-2,2);a.equal(c.finish().exited,true);a.equal(b.snapshot().length,0);});
test('touch-reachable edge release completes only a collision-safe whole exit on all four sides',()=>{
 for(const [side,x,y] of [['left',-0.02,2.5],['right',5.02,2.5],['top',2.5,-0.02],['bottom',2.5,5.02]]){
   const b=setup(side),c=d.create(b,{edgeExitOnRelease:true});c.begin('a',2.5,2.5);c.update(x,y);const r=c.finish();a.equal(r.exited,true,side);a.equal(b.snapshot().length,0);
 }
 for(const b of [setup('left',1),setup('left',2,'blue'),setup('left',2,'red',true)]){
   const c=d.create(b,{edgeExitOnRelease:true});c.begin('a',2.5,2.5);c.update(-0.02,2.5);a.equal(Boolean(c.finish().exited),false);a.equal(b.snapshot().some(p=>p.id==='a'),true);
 }
 const b=setup(),c=d.create(b,{edgeExitOnRelease:true});c.begin('a',2.5,2.5);c.update(-0.02,2.5);c.finish(false);a.equal(b.snapshot()[0].column,2);
});
