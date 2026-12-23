/* Does a level's stored solution work for a finger that never leaves the screen, handled exactly as the puzzle screen does it? Throws where it does not. */
const a=require('node:assert/strict'),geometry=require('../geometry.js'),glide=require('../app/glide.js'),shapes=require('./shapes.cjs');
function finger({level,replay,drags},n=level.number){
  const E=geometry.create(level,shapes),g=glide.create(E,shapes,geometry.occupiedCells),keep=(v,most,room)=>Math.max(-room,Math.min(most+room,v));let k=0;
    for(const [i,count] of drags.entries()){const legs=replay.moves.slice(k,k+=count),last=legs.at(-1),q=E.snapshot().find(q=>q.id===last.pieceId);a.ok(q,`level ${n}, drag ${i+1}: ${last.pieceId} is there`);const gate=last.gateId&&level.gates.find(g=>g.id===last.gateId);if(gate?.swap&&q.color!=='rainbow'&&E.gateColor(gate.id)!==q.color)E.flip();
      if(last.action==='turn')a.ok(E.turn(q.id).ok);
      else{const cells=geometry.occupiedCells(q,shapes).sort((a,b)=>(a[0]*last.dx+a[1]*last.dy)-(b[0]*last.dx+b[1]*last.dy));let X=cells[0][0]+.5,Y=cells[0][1]+.5,r=null;a.ok(g.begin(q.id,X,Y));const step=()=>{const d=g.update(keep(X,E.columns,.55),keep(Y,E.rows,2.5));if(d?.exit?.take)r=g.finish(true,d.exit);return r;};
        for(const l of legs){X+=l.dx;Y+=l.dy;if(step())break;}if(!r&&!step())r=g.finish(true,null);a.equal(Boolean(r.exited||r.peeled),last.action!=='move',`level ${n}, drag ${i+1}`);}
      E.countDrag();a.equal(E.ringing().length,0,`level ${n}: no alarm goes off`);}
    a.equal(E.snapshot().length,0,`level ${n} is cleared`);
}
module.exports={finger};
