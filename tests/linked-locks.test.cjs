const {test}=require('node:test');
const assert=require('node:assert/strict');
const geometry=require('../geometry.js');
const drag=require('../drag.js');
const {loadCampaign,verifyReplay}=require('../tools/replay.cjs');
const {fixtures,shapes}=loadCampaign();
const route=fixtures['fixture-locks-route'];

test('locks reject movement, exit and Hammer and obstruct other paths until their key exits',()=>{
  const board=geometry.create(route,shapes);
  assert.equal(board.move('latch',1,0).reason,'locked-piece');
  assert.equal(board.exit('latch',4,0).ok,false);
  assert.equal(board.destroy('latch').ok,false);
  assert.equal(board.destroy('pin').ok,false);
  assert.equal(board.inspect('ward',0,-1).reason,'collision');
  assert.equal(drag.create(board).begin('latch',3.5,2.5),false);
  assert.equal(board.move('pin',0,-1).ok,true);
  assert.equal(board.isLocked('latch'),true);
  assert.equal(board.exit('pin',0,1).ok,false);
  const result=board.exit('pin',0,-1);
  assert.equal(result.keyId,'brass');
  assert.deepEqual(result.unlocked,['latch','bolt']);
  assert.equal(board.isLocked('case'),true);
  assert.equal(board.canDestroy('latch'),true);
  assert.equal(board.exit('pin',0,-1).ok,false);
  assert.equal(board.exit('latch',4,0).ok,true);
  assert.deepEqual(board.exit('ward',0,-5).unlocked,['case']);
  assert.equal(board.isLocked('case'),false);
  assert.equal(geometry.create(route,shapes).isLocked('latch'),true);
});
test('bad links fail at runtime instead of leaving an unopenable board',()=>{
  const cases=[
    p=>{p[0].keyId='unmatched';},
    p=>{p[2].lockId='unmatched';},
    p=>{p[0].keyId='invalid id';},
    p=>{p[3].keyId=p[0].keyId;},
    p=>{p[0].lockId='steel';}
  ];
  for(const modify of cases){
    const input=structuredClone(route);
    modify(input.pieces);
    assert.throws(()=>geometry.create(input,shapes),/key|lock/i);
  }
});
test('replays use the real lock rule and authoring rejects mismatched links',()=>{
  const report=require('../content/fixture-solutions/fixture-locks-route.json');
  assert.equal(verifyReplay(route,shapes,report).ok,true);
  assert.equal(verifyReplay(route,shapes,{...report,moves:[report.moves[1],...report.moves]}).ok,false);
  const {execFileSync}=require('node:child_process');
  execFileSync('python3',['-c',`import sys;sys.path.insert(0,"tools")
from content import load_content,validate_level
c=load_content(".")
l=c["fixtures"]["fixture-locks-route"]
l["pieces"][0]["keyId"]="unmatched"
try: validate_level(l,c["worlds"],c["shapes"],c["colors"],{"maxColumns":9,"maxRows":9})
except ValueError as e: assert "must be paired" in str(e)
else: raise AssertionError("invalid link accepted")`]);
});
