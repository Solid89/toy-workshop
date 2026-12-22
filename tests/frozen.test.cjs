const {test}=require('node:test');
const assert=require('node:assert/strict');
const geometry=require('../geometry.js'),drag=require('../drag.js'),restart=require('../restart.js');
const {loadCampaign,verifyReplay}=require('../tools/replay.cjs');
const {fixtures,shapes}=loadCampaign();
const level=fixtures['fixture-frost-route'];
test('frozen blocks refuse grab, movement, exit and Hammer until enough exits',()=>{
  const b=geometry.create(level,shapes);
  assert.equal(b.move('sill',0,1).reason,'frozen-piece');
  assert.equal(b.canDestroy('gatekeeper'),false);
  assert.equal(drag.create(b).begin('gatekeeper',4.5,3.5),false);
  assert.equal(b.thawLeft('anchor'),4);
  assert.deepEqual(b.exit('lead',0,-2).thawed,['gatekeeper']);
  assert.equal(b.exit('lead',0,-2).ok,false);
  assert.equal(b.thawLeft('anchor'),3);
  assert.equal(geometry.create(level,shapes).thawLeft('anchor'),4);
});
test('Hammer never counts and cannot strand a counter',()=>{
  const b=geometry.create(level,shapes);
  // anchor needs all four other blocks to exit, so none may be broken.
  assert.equal(b.canDestroy('lead'),false);
  assert.equal(b.canDestroy('plug'),false);
});
test('unreachable counts are rejected and both certificates verify',()=>{
  const bad=structuredClone(level);bad.pieces.at(-1).thaw=5;
  assert.throws(()=>geometry.create(bad,shapes),/never release/);
  for(const id of ['fixture-frost-intro','fixture-frost-route']){
    const r=verifyReplay(fixtures[id],shapes,require(`../content/fixture-solutions/${id}.json`));
    assert.equal(r.ok,true,JSON.stringify(r));
  }
});
test('rewind restores exit counts one exit at a time',()=>{
  const plan=restart.prepare(['a','b'],[{id:'a',kind:'exit',from:[0,0],to:[100,0],gateId:'g'},{id:'b',kind:'exit',from:[0,0],to:[0,100],gateId:'h'}]);
  assert.deepEqual([0,.75,1].map(t=>restart.sample(plan,t).exits),[2,1,0]);
});
