const {test}=require('node:test');
const assert=require('node:assert/strict');
const geometry=require('../geometry.js');
const drag=require('../drag.js');
const {loadCampaign,verifyReplay}=require('../tools/replay.cjs');
const {fixtures,shapes}=loadCampaign();
const directions={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const permitted={horizontal:['left','right'],vertical:['up','down'],left:['left'],right:['right'],up:['up'],down:['down']};
const piece={id:'block',shape:'single',color:'red',column:2,row:2};
const gates=['left','right','top','bottom'].map(side=>({id:side,side,color:'red',start:2,span:1}));
function board(movement,extra=[]){
  return geometry.create({columns:5,rows:5,pieces:[{...piece,movement},...extra],gates},shapes);
}

test('each restriction independently governs slides, full exits and zero displacement',()=>{
  for(const [movement,allowed] of Object.entries(permitted)){
    for(const [side,[dx,dy]] of Object.entries(directions)){
      const engine=board(movement),legal=allowed.includes(side);
      assert.equal(engine.inspect('block',0,0).ok,true);
      assert.equal(engine.inspect('block',dx,dy).ok,legal);
      assert.equal(Boolean(engine.exitPath('block',dx,dy)),legal);
      assert.equal(engine.exit('block',dx*3,dy*3).ok,legal);
      assert.equal(engine.snapshot().length,legal?0:1);
    }
  }
  for(const invalid of [null,'diagonal','constructor',[]]){
    assert.throws(()=>board(invalid),/Invalid movement restriction/);
  }
});
test('permitted swipes still collide and forbidden swipes cannot edge-release',()=>{
  const blocker={...piece,id:'blocker',column:3};
  const blocked=board('right',[blocker]);
  assert.equal(blocked.inspect('block',1,0).reason,'collision');
  assert.equal(blocked.exitPath('block',1,0),null);
  const engine=board('right');
  const gesture=drag.create(engine,{edgeExitOnRelease:true});
  gesture.begin('block',2.5,2.5);
  assert.equal(Math.abs(gesture.update(-.1,2.5).dx),0);
  assert.equal(gesture.finish().exited,undefined);
  assert.equal(engine.snapshot()[0].column,2);
  gesture.begin('block',2.5,2.5);
  assert.equal(gesture.update(2.5,4.5).dy,0);
  assert.equal(gesture.update(3.5,4.5).dx,1);
  gesture.finish(false);
  assert.equal(engine.snapshot()[0].column,2);
  gesture.begin('block',2.5,2.5);
  gesture.update(5.1,2.5);
  assert.equal(gesture.finish().exited,true);
});
test('replay rejects a backward claimed move and validates both authored routes',()=>{
  const intro=fixtures['fixture-arrows-intro'];
  const replay=require('../content/fixture-solutions/fixture-arrows-intro.json');
  const illegal={...replay,moves:[{pieceId:'oneway',dx:1,dy:0,action:'move'},...replay.moves]};
  assert.equal(verifyReplay(intro,shapes,illegal).reason,'restricted-direction');
  for(const id of ['fixture-arrows-intro','fixture-arrows-route']){
    const certificate=require('../content/fixture-solutions/'+id+'.json');
    assert.equal(verifyReplay(fixtures[id],shapes,certificate).ok,true);
  }
});
test('hammer spends ordinary directional pieces under the normal eligibility rule',()=>{
  const engine=board('left');
  assert.equal(engine.canDestroy('block'),true);
  assert.equal(engine.destroy('block').ok,true);
});
