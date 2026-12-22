const {test}=require('node:test');
const assert=require('node:assert/strict');
const geometry=require('../geometry.js'),restart=require('../restart.js');
const {loadCampaign,verifyReplay}=require('../tools/replay.cjs');
const {fixtures,shapes}=loadCampaign();
test('a shell peels at its gate, stays flush, and does not count as an exit',()=>{
  const b=geometry.create(fixtures['fixture-shell-route'],shapes);
  assert.equal(b.canDestroy('egg'),false);
  b.exit('stone',4,0);
  assert.deepEqual(b.exit('egg',0,-5),{ok:true,peeled:true,gateId:'red-top'});
  const egg=b.snapshot().find(p=>p.id==='egg');
  assert.deepEqual([egg.color,egg.inner,egg.column,egg.row],['yellow',undefined,3,0]);
  assert.equal(b.exitCount(),1);
  assert.equal(b.canDestroy('egg'),true);
});
test('shell and combined certificates verify; rewind restores a shell',()=>{
  for(const id of ['fixture-shell-intro','fixture-shell-route','fixture-master']){
    const r=verifyReplay(fixtures[id],shapes,require(`../content/fixture-solutions/${id}.json`));
    assert.equal(r.ok,true,id+JSON.stringify(r));
  }
  const plan=restart.prepare(['a'],[{id:'a',kind:'peel',from:[0,0],to:[0,0]}]);
  assert.deepEqual([0,1].map(t=>restart.sample(plan,t).peeled.has('a')),[true,false]);
});
