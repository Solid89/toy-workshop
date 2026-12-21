const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {verifyReplay,verifyCampaign,loadCampaign,loadDragOptions}=require('../tools/replay.cjs');
const catalog=loadCampaign();
const level=catalog.levels['workshop-003'];
const example=require('../content/solutions/workshop-003.json');
const verify=(replay=example,l=level,shapes=catalog.shapes,opts=loadDragOptions())=>verifyReplay(l,shapes,replay,opts);
const change=(step,patch)=>{const r=structuredClone(example);Object.assign(r.moves[step-1],patch);return r;};
test('replay: known nine-move solution verified by actual drag engine, no mutation or tools',()=>{
  const before=JSON.stringify(level),certificate=JSON.stringify(example),r=verify();
  assert.equal(r.ok,true);assert.equal(r.moveCount,9);assert.equal(r.trace.at(-1).remaining,0);
  assert.equal(r.consumablesUsed,0);assert.equal(r.lengthClassification,'verified-solution-not-proven-minimum');
  assert.equal(JSON.stringify(level),before);assert.equal(JSON.stringify(example),certificate);
});
test('replay: blocked movement cannot be silently clamped or tunneled',()=>{
  const v=structuredClone(example);v.moves[0]={pieceId:'yellow-left',dx:1,dy:0,action:'move'};
  const result=verify(v);assert.equal(result.reason,'collision');assert.equal(result.step,1);
});
test('replay: rejects wrong gate, short/overshot exit, wrong color and undersized gate',()=>{
  for(const patch of [{gateId:'red-top'},{dx:-3},{dx:-5},{pieceId:'orange-bar'}])assert.equal(verify(change(1,patch)).reason,'invalid-exit');
  const narrow=structuredClone(level);narrow.gates.find(g=>g.id==='yellow-left-exit').span=1;
  assert.equal(verify(example,narrow).reason,'invalid-exit');
});
test('replay: rejects no-op, diagonal, noninteger, oversized and power-up actions',()=>{
  for(const patch of [{dx:0},{dy:1},{dx:-1.2},{dx:-10},{action:'hammer'}])assert.equal(verify(change(1,patch)).reason,'invalid-move');
});
test('replay: missing and already removed pieces rejected',()=>{
  assert.equal(verify(change(1,{pieceId:'missing'})).reason,'unknown-or-exited-piece');
  assert.equal(verify(change(2,{pieceId:'yellow-left'})).reason,'unknown-or-exited-piece');
});
test('replay: incomplete and trailing sequences rejected',()=>{
  const r=structuredClone(example);r.moves.pop();assert.equal(verify(r).reason,'incomplete-solution');
  const extra=structuredClone(example);extra.moves.push(extra.moves[0]);assert.equal(verify(extra).reason,'trailing-move');
});
test('replay: mismatched level, version, malformed certificate and new mechanics rejected',()=>{
  for(const r of [{...example,levelId:'different'},{...example,schemaVersion:2},{...example,moves:[]},null])assert.equal(verify(r).reason,'invalid-replay');
  const future=structuredClone(level);future.pieces[0].frozenUntil=2;assert.equal(verify(example,future).reason,'unsupported-level-schema');
  const oversize=structuredClone(level);oversize.columns=10;assert.equal(verify(example,oversize).reason,'invalid-layout');
});
test('replay: uses actual drag threshold instead of ignoring changed settings',()=>{
  const r=verify(example,level,catalog.shapes,{axisThresholdCells:1.5});
  assert.equal(r.reason,'drag-commit-mismatch');assert.equal(r.step,3);
});
test('campaign gate: missing, malformed, orphan and valid solution files',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'workshop-replays-'));
  try {
    assert.equal(verifyCampaign(catalog,dir).results[0].reason,'missing-replay');
    const file=path.join(dir,level.id+'.json');fs.writeFileSync(file,'not json');
    assert.equal(verifyCampaign(catalog,dir).results[0].reason,'unreadable-replay');
    fs.writeFileSync(file,JSON.stringify(example));assert.equal(verifyCampaign(catalog,dir).ok,true);
    fs.writeFileSync(path.join(dir,'unused.json'),JSON.stringify(example));
    assert.equal(verifyCampaign(catalog,dir).ok,false);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
