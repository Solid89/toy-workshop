const {test}=require('node:test'),a=require('node:assert/strict');
const G=require('../geometry.js'),shapes=require('../tools/shapes.cjs'),{solveDrags}=require('../tools/solver.cjs'),{verifyReplay}=require('../tools/replay.cjs');
const level=(opens=2)=>({schemaVersion:1,id:'t',world:'w',number:1,columns:4,rows:3,pieces:[{id:'r',shape:'o',color:'red',column:1,row:0},{id:'b1',shape:'o',color:'blue',column:1,row:1},{id:'b2',shape:'o',color:'blue',column:1,row:2}],
  gates:[{id:'g-red',side:'left',start:0,span:1,color:'red',opens},{id:'g-blue',side:'right',start:1,span:1,color:'blue'}]});
test('a shuttered exit takes nothing until enough blocks have left',()=>{
  const e=G.create(level(),shapes);a.equal(e.gateLeft('g-red'),2);a.equal(e.gateLeft('g-blue'),0);a.equal(e.exitPath('r',-1,0),null);
  a.equal(e.exit('r',-2,0).ok,false);const one=e.exit('b1',3,0);a.ok(one.exited);a.equal(one.opened,undefined);a.equal(e.gateLeft('g-red'),1);
  a.ok(e.move('b2',0,-1).ok);a.deepEqual(e.exit('b2',3,0).opened,['g-red']);a.equal(e.gateLeft('g-red'),0);a.ok(e.exit('r',-2,0).exited);
});
test('blocks broken by the hammer do not open a shutter, and it never strands the board',()=>{
  const e=G.create(level(),shapes);a.equal(e.canDestroy('b1'),false);a.equal(G.create(level(1),shapes).canDestroy('b1'),true);
  const one=G.create(level(1),shapes);one.destroy('b1');a.equal(one.gateLeft('g-red'),1);
});
test('impossible or malformed shutters are refused',()=>{
  a.throws(()=>G.create(level(3),shapes),/never release/);for(const bad of [0,-1,1.5,'2'])a.throws(()=>G.create(level(bad),shapes),/shutter/);
});
test('the solver obeys shutters and the engine agrees',()=>{
  const L=level(),r=solveDrags(L,shapes),moves=r.drags.flat();a.equal(moves.at(-1).pieceId,'r');a.equal(verifyReplay(L,shapes,{schemaVersion:1,levelId:'t',moves}).ok,true);
});
