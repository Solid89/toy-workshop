const {test}=require('node:test');
const assert=require('node:assert/strict');
const geometry=require('../geometry.js');
const {loadCampaign,verifyReplay}=require('../tools/replay.cjs');
const {fixtures,shapes}=loadCampaign();
const level=fixtures['fixture-combo'];
test('frozen key, crated lock and frozen arrow release in order',()=>{
  const r=verifyReplay(level,shapes,require('../content/fixture-solutions/fixture-combo.json'));
  assert.equal(r.ok,true,JSON.stringify(r));
  const b=geometry.create(level,shapes);
  assert.equal(b.move('iced',0,1).reason,'frozen-piece');
  b.exit('lead',0,-2);
  assert.equal(b.canDestroy('iced'),false);
  b.exit('iced',-1,0);
  assert.equal(b.isLocked('gift'),false);
  assert.equal(b.isFrozen('gift'),false);
  assert.equal(b.thawLeft('last'),2);
});
test('circular dependencies between ice and locks are rejected',()=>{
  const bad=structuredClone(level);
  bad.pieces.find(p=>p.id==='iced').thaw=4;
  assert.throws(()=>geometry.create(bad,shapes),/never release/);
});
