const {test}=require('node:test');
const assert=require('node:assert/strict');
const c=require('../circular.js');
const at=(r,deg)=>[r*Math.sin(deg*Math.PI/180),-r*Math.cos(deg*Math.PI/180)];
const make=()=>c.create(c.sample);
test('rotation is blocked by neighbours, wraps at 12 o\'clock and rings are independent',()=>{
  const b=make();
  assert.deepEqual([b.free('a',1),b.free('a',-1)],[3,4]);
  assert.equal(b.rotate('a',4),false);
  assert.equal(b.rotate('a',-4),true);
  assert.equal(b.snapshot().find(p=>p.id==='a').start,8);
  assert.throws(()=>c.create({...c.sample,pieces:[...c.sample.pieces,{id:'z',ring:2,start:0,span:1}]}),/overlap/);
});
test('picking ignores hub, ring gaps and outside',()=>{
  const b=make();
  assert.equal(b.pick(...at(95,15)),'a');
  assert.equal(b.pick(...at(20,15)),null);
  assert.equal(b.pick(...at(130,15)),null);
  assert.equal(b.pick(...at(400,15)),null);
});
test('drag snaps to the nearest sector, clamps at collisions and cancels cleanly',()=>{
  let b=make(),d=c.drag(b,'a',...at(95,15));
  d.update(...at(95,57));assert.equal(d.finish(),1);
  b=make();d=c.drag(b,'a',...at(95,15));
  for(let a=45;a<=165;a+=30)d.update(...at(95,a));
  assert.equal(d.finish(),3);
  b=make();d=c.drag(b,'a',...at(95,15));
  d.update(...at(250,345));assert.equal(Math.round(d.update(...at(250,345))),-30);
  assert.equal(d.finish(false),0);assert.equal(b.snapshot()[0].start,0);
});
test('transfers, exits and alignment: the ring puzzle certificate clears the board',()=>{
  const b=c.create(c.puzzle);
  assert.equal(b.locked('vault'),true);
  assert.equal(b.free('vault',1),0);
  assert.equal(b.transfer('vault',-1).ok,false);
  assert.equal(b.transfer('key',-1).ok,false);
  for(const m of require('../content/ring-solution.json'))
    assert.ok(m.turn?b.rotate(m.id,m.turn):b.transfer(m.id,m.ring).ok,JSON.stringify(m));
  assert.equal(b.snapshot().length,0);
});
