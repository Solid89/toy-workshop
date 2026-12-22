const {test}=require('node:test');
const assert=require('node:assert/strict');
const geometry=require('../geometry.js');
const {loadCampaign,verifyReplay}=require('../tools/replay.cjs');
const {fixtures,shapes}=loadCampaign();
const level=fixtures['fixture-crate-route'];
test('closed crate blocks its whole area and protects contents until enough exits',()=>{
  const b=geometry.create(level,shapes);
  assert.equal(b.at(2,4),'crate:box');
  assert.equal(b.move('dart',0,-1).reason,'crated-piece');
  assert.equal(b.canDestroy('dart'),false);
  assert.equal(b.canDestroy('lead'),false);
  b.exit('lead',0,-2);
  assert.ok(b.crateAt(2,4));
  assert.deepEqual(b.exit('second',-1,0).thawed,['post','dart','tail']);
  assert.equal(b.crateAt(2,4),null);
  assert.equal(b.at(2,4),null);
  assert.equal(geometry.create(level,shapes).at(2,4),'crate:box');
});
test('bad crates are rejected and certificates verify',()=>{
  for(const edit of [l=>{l.crates[0].open=4;},l=>{l.crates[0].width=1;},l=>{delete l.pieces[0].id;},l=>{l.pieces[0].crate='box';}]){
    const bad=structuredClone(level);edit(bad);assert.throws(()=>geometry.create(bad,shapes));
  }
  for(const id of ['fixture-crate-intro','fixture-crate-route']){
    const r=verifyReplay(fixtures[id],shapes,require(`../content/fixture-solutions/${id}.json`));
    assert.equal(r.ok,true,JSON.stringify(r));
  }
});
