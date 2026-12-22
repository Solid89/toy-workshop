const {test}=require('node:test');
const assert=require('node:assert/strict');
const geometry=require('../geometry.js'),drag=require('../drag.js'),restart=require('../restart.js');
const {loadCampaign,verifyReplay}=require('../tools/replay.cjs');
const {fixtures,shapes}=loadCampaign();
const level=fixtures['fixture-screw-route'];
test('screwed blocks stay put until their own colour screwdriver exits',()=>{
  const b=geometry.create(level,shapes);
  assert.equal(b.move('bar',0,1).reason,'screwed-piece');
  assert.equal(drag.create(b).begin('bar',3.5,3.5),false);
  assert.equal(b.canDestroy('bar'),false);
  assert.equal(b.canDestroy('driver-red'),false);
  assert.deepEqual(b.exit('driver-red',-1,0).unscrewed,['bar']);
  assert.equal(b.isScrewed('nut'),true);
  assert.equal(b.isScrewed('bar'),false);
  assert.equal(geometry.create(level,shapes).isScrewed('bar'),true);
});
test('missing screwdriver is rejected, certificates verify, rewind tracks screws',()=>{
  const bad=structuredClone(level);delete bad.pieces[0].driver;
  assert.throws(()=>geometry.create(bad,shapes),/screwdriver/);
  for(const id of ['fixture-screw-intro','fixture-screw-route']){
    const r=verifyReplay(fixtures[id],shapes,require(`../content/fixture-solutions/${id}.json`));
    assert.equal(r.ok,true,JSON.stringify(r));
  }
  const plan=restart.prepare(['a'],[{id:'a',kind:'exit',from:[0,0],to:[100,0],gateId:'g',driver:'red'}]);
  assert.deepEqual([0,1].map(t=>restart.sample(plan,t).drivers.has('red')),[true,false]);
});
