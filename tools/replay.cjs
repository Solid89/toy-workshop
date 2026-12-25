/* Authoring verification using the real gameplay engine and drag controller.
   No alternate movement rules, consumables, timeout simulation, or solver. */
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const vm = require('node:vm');
const geometry = require('../geometry.js');
const drag = require('../drag.js');
const root = path.resolve(__dirname,'..');

const ownKeys = (obj,allowed) => obj !== null && typeof obj === 'object' &&
  !Array.isArray(obj) && Object.keys(obj).every(k=>allowed.includes(k));

function verifyReplay(level, shapes, replay, dragOptions={}) {
  const fail = (reason, step=null, detail=null) => ({ok:false, levelId:level?.id??null, reason, step, detail});
  // Fail closed if a future mechanic has not been wired into the shared engine/verifier.
  if (!ownKeys(level,['schemaVersion','id','world','number','columns','rows','pieces','gates','countdownSeconds','crates','posts','pots','button','barriers','ratchets','dark','misty','holes','lift','news']) ||
      level.schemaVersion!==1 || !Array.isArray(level.pieces) || !level.pieces.length ||
      !Array.isArray(level.gates) || !level.gates.length ||
      !level.pieces.every(p=>ownKeys(p,['id','shape','color','variant','column','row','movement','keyId','lockId','thaw','crate','screwed','driver','inner','wrap','order','raw','turns','alarm','lifted','fuse','bonus','gold','core','tied']) &&
        ownKeys(shapes?.[p.shape],['id','rows','cells'])) ||
      !level.gates.every(g=>ownKeys(g,['id','side','start','span','color','opens','swap','lockId','rests'])))
    return fail('unsupported-level-schema');
  if (!ownKeys(replay,['schemaVersion','levelId','moves']) || replay.schemaVersion!==1 ||
      replay.levelId!==level.id || !Array.isArray(replay.moves) || !replay.moves.length)
    return fail('invalid-replay');
  let board;
  try { board=geometry.create(level,shapes); }
  catch(e) { return fail('invalid-layout',null,e.message); }
  const controller=drag.create(board,dragOptions);
  const trace=[];
  for(const [i,m] of replay.moves.entries()){
    const step=i+1;
    if(!board.snapshot().length)return fail('trailing-move',step);
    if(m.action==='turn'){ // a tap on a block with a turning pin
      if(!ownKeys(m,['pieceId','action'])||!board.turn(m.pieceId).ok)return fail('invalid-turn',step,m.pieceId??null);
      trace.push({step,pieceId:m.pieceId,action:'turn',remaining:board.snapshot().length});continue;
    }
    if(!ownKeys(m,['pieceId','dx','dy','action','gateId']) ||
      typeof m.pieceId!=='string' ||
      ![m.dx,m.dy].every(Number.isSafeInteger) ||
      ((m.dx===0)===(m.dy===0)) || Math.abs(m.dx)+Math.abs(m.dy)>geometry.MAX ||
      !['move','exit','peel'].includes(m.action) ||
      (m.action!=='move'?typeof m.gateId!=='string':Object.hasOwn(m,'gateId')))
      return fail('invalid-move',step);
    const piece=board.snapshot().find(p=>p.id===m.pieceId);
    if(!piece)return fail('unknown-or-exited-piece',step,m.pieceId);
    // Exact intent is mandatory; a controller may clamp a swipe, but verification
    // must reject a certificate that claims movement farther than legally possible.
    if(m.action==='move'){
      const probe=board.inspect(m.pieceId,m.dx,m.dy);
      if(!probe.ok)return fail(probe.reason,step,probe.blocker??null);
    }else{
      let exit=board.exitPath(m.pieceId,m.dx,m.dy);
      if(!exit){board.flip();exit=board.exitPath(m.pieceId,m.dx,m.dy);} // a two-color exit comes round to the other color by itself
      if(!exit || exit.gateId!==m.gateId || exit.distance!==Math.abs(m.dx)+Math.abs(m.dy))
        return fail('invalid-exit',step,m.gateId);
    }
    const [x,y]=geometry.occupiedCells(piece,shapes)[0];
    if(!controller.begin(piece.id,x+.5,y+.5))return fail('drag-start-rejected',step);
    controller.update(x+.5+m.dx,y+.5+m.dy);
    const committed=controller.finish(true);
    if(!committed?.ok || committed.dx!==m.dx || committed.dy!==m.dy ||
      Boolean(committed.exited)!==(m.action==='exit') ||
      Boolean(committed.peeled)!==(m.action==='peel') ||
      ((committed.exited||committed.peeled)&&committed.gateId!==m.gateId))
      return fail('drag-commit-mismatch',step);
    trace.push({step,pieceId:m.pieceId,action:m.action,remaining:board.snapshot().length});
  }
  const remaining=board.snapshot().length;
  if(remaining)return fail('incomplete-solution',replay.moves.length,remaining);
  return {ok:true,levelId:level.id,moveCount:trace.length,lengthClassification:'verified-solution-not-proven-minimum',consumablesUsed:0,trace};
}

function loadCampaign(projectRoot=root){
  // Read fresh authoring content via the existing static validator, never a stale preview.
  return JSON.parse(execFileSync('python3',['-c',
    'import json,sys;sys.path.insert(0,"tools");from content import load_content;print(json.dumps(load_content(".")))'
  ],{cwd:projectRoot,encoding:'utf8'}));
}
function loadDragOptions(projectRoot=root){
  const source=fs.readFileSync(path.join(projectRoot,'settings','tuning.js'),'utf8');
  return vm.runInNewContext(source+'\n({axisThresholdCells:workshopGameplay.dragAxisThresholdCells,edgeExitOnRelease:workshopGameplay.edgeExitOnRelease})');
}
function verifyCampaign(catalog, directory, dragOptions=loadDragOptions()){
  const ids=new Set(Object.keys(catalog.levels));
  const results=[];
  for(const id of ids){
    const file=path.join(directory,id+'.json');
    let replay;
    try { replay=JSON.parse(fs.readFileSync(file,'utf8')); }
    catch(e){results.push({ok:false,levelId:id,reason:e.code==='ENOENT'?'missing-replay':'unreadable-replay'});continue;}
    results.push(verifyReplay(catalog.levels[id],catalog.shapes,replay,dragOptions));
  }
  if(fs.existsSync(directory))for(const name of fs.readdirSync(directory)){
    if(name.endsWith('.json')&&!ids.has(name.slice(0,-5)))results.push({ok:false,levelId:name.slice(0,-5),reason:'orphan-replay'});
  }
  return {ok:results.length>0&&results.every(r=>r.ok),results};
}
if(require.main===module){
  try {
    const catalog=loadCampaign(),opts=loadDragOptions();
    const campaign=verifyCampaign(catalog,path.join(root,'content','solutions'),opts);
    const fixtures=verifyCampaign({...catalog,levels:catalog.fixtures},path.join(root,'content','fixture-solutions'),opts);
    const shapes=require('./shapes.cjs'),dir=path.join(root,'content','campaign');
    const levelResults=fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f)).sort((a,b)=>parseInt(a)-parseInt(b)).map(f=>{const e=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));return verifyReplay(e.level,shapes,e.replay,opts);});
    const report={ok:campaign.ok&&fixtures.ok&&levelResults.length===1000&&levelResults.every(r=>r.ok),campaignLevels:levelResults.length,
      campaignFailures:levelResults.filter(r=>!r.ok),results:campaign.results,fixtureResults:fixtures.results};
    console.log(JSON.stringify(report,null,2));
    if(!report.ok)process.exitCode=1;
  }catch(e){console.error('Replay verification failed: '+e.message);process.exitCode=1;}
}
module.exports={verifyReplay,verifyCampaign,loadCampaign,loadDragOptions};
