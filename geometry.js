/* Pure rectangular-board geometry. Coordinates are zero-based logical cells. */
const workshopGeometry = (() => {
  const MAX = 9;
  const integer = Number.isSafeInteger;
  const key = (x,y) => `${x},${y}`;
  const movementSides = new Map([
    ['horizontal', ['left','right']], ['vertical', ['top','bottom']],
    ['left',['left']], ['right',['right']], ['up',['top']], ['down',['bottom']]
  ]);
  const sideFor = (dx,dy) => dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'top' : 'bottom';
  const permits = (piece,dx,dy) => (dx===0&&dy===0) ||
    !Object.hasOwn(piece,'movement') || movementSides.get(piece.movement).includes(sideFor(dx,dy));
  function occupiedCells(piece, shapes) {
    const cells = shapes[piece.shape]?.cells;
    if (!Array.isArray(cells) || !cells.length || !integer(piece.column) || !integer(piece.row)) throw new Error('Invalid piece geometry');
    const seen = new Set();
    return cells.map(cell => {
      if (!Array.isArray(cell) || cell.length !== 2 || !cell.every(integer) || cell.some(v=>v<0) || seen.has(key(...cell))) throw new Error('Invalid shape cell');
      seen.add(key(...cell));
      return [piece.column+cell[0],piece.row+cell[1]];
    });
  }
  function create(level, shapes) {
    const {columns,rows} = level;
    if (![columns,rows].every(n=>integer(n)&&n>=1&&n<=MAX)) throw new Error('Board dimensions must be 1–9');
    const pieces = new Map(), masks = new Map();
    const inside = (x,y) => x>=0 && y>=0 && x<columns && y<rows;
    const occupancy = new Map();
    const keys = new Set(), locks = new Set(), collected = new Set();
    function link(value) {
      if(typeof value!=='string'||! /^[a-z][a-z0-9-]{0,23}$/.test(value)) throw new Error('Invalid key or lock ID');
      return value;
    }
    for (const p of level.pieces) {
      if (typeof p.id !== 'string' || !p.id || pieces.has(p.id)) throw new Error('Invalid or duplicate piece ID');
      if (Object.hasOwn(p,'movement') && !movementSides.has(p.movement)) throw new Error('Invalid movement restriction');
      if (Object.hasOwn(p,'keyId')) {
        const id=link(p.keyId);
        if(keys.has(id)||Object.hasOwn(p,'lockId'))throw new Error('Duplicate key or mixed key and lock');
        keys.add(id);
      }
      if (Object.hasOwn(p,'lockId')) locks.add(link(p.lockId));
      if (Object.hasOwn(p,'thaw')&&(!integer(p.thaw)||p.thaw<1||Object.hasOwn(p,'keyId')||Object.hasOwn(p,'lockId'))) throw new Error('Invalid thaw count');
      const cells = occupiedCells(p,shapes);
      for (const [x,y] of cells) {
        if (!inside(x,y) || occupancy.has(key(x,y))) throw new Error('Invalid initial placement');
        occupancy.set(key(x,y),p.id);
      }
      pieces.set(p.id,{...p});
      masks.set(p.id,cells.map(([x,y])=>[x-p.column,y-p.row]));
    }
    if([...keys].some(id=>!locks.has(id))||[...locks].some(id=>!keys.has(id)))
      throw new Error('Every key and lock ID must be paired');
    // Only committed gate exits count toward thaw; Hammer breaks never do.
    let exits=0;
    const thawLeft=id=>Math.max(0,(pieces.get(id)?.thaw??0)-exits);
    const isFrozen=id=>thawLeft(id)>0;
    // Every block must still be able to thaw using the exits that remain possible.
    function thawable(skip){
      let count=exits;
      const waiting=[];
      for(const [id,p] of pieces){if(id===skip)continue;if(p.thaw>exits)waiting.push(p.thaw);else count++;}
      return waiting.sort((a,b)=>a-b).every(need=>need<=count++);
    }
    if(!thawable())throw new Error('Thaw count can never be reached');
    function isLocked(id) {
      const lock=pieces.get(id)?.lockId;
      return lock!==undefined&&!collected.has(lock);
    }
    function snapshot() { return [...pieces.values()].map(p=>({...p})); }
    function at(x,y) { return occupancy.get(key(x,y)) ?? null; }
    function inspect(id,dx,dy) {
      if (!pieces.has(id)) return {ok:false,reason:'unknown-piece'};
      if (![dx,dy].every(integer) || (dx!==0 && dy!==0)) return {ok:false,reason:'invalid-displacement'};
      const p=pieces.get(id), mask=masks.get(id);
      if((dx||dy)&&isLocked(id))return {ok:false,reason:'locked-piece',clearSteps:0};
      if((dx||dy)&&isFrozen(id))return {ok:false,reason:'frozen-piece',clearSteps:0};
      if (!permits(p,dx,dy)) return {ok:false,reason:'restricted-direction',clearSteps:0};
      const distance=Math.abs(dx)+Math.abs(dy), sx=Math.sign(dx), sy=Math.sign(dy);
      // Check every intermediate cell, not only the destination. A blocked move is atomic.
      for(let step=1;step<=distance;step++) {
        for(const [x,y] of mask) {
          const col=p.column+x+sx*step,row=p.row+y+sy*step;
          if (!inside(col,row)) return {ok:false,reason:'boundary',clearSteps:step-1};
          const other=at(col,row);
          if(other!==null && other!==id) return {ok:false,reason:'collision',blocker:other,clearSteps:step-1};
        }
      }
      return {ok:true,clearSteps:distance};
    }
    // An exit is a straight swept path through one matching gate. No partial removal.
    function exitPath(id,dx,dy) {
      if (!pieces.has(id) || ![dx,dy].every(integer) || ((dx===0)===(dy===0))) return null;
      const p=pieces.get(id), mask=masks.get(id), sx=Math.sign(dx), sy=Math.sign(dy);
      if (isLocked(id)||isFrozen(id)||!permits(p,dx,dy)) return null;
      const side=sideFor(dx,dy);
      const cells=mask.map(([x,y])=>[p.column+x,p.row+y]);
      const cross=cells.map(([x,y])=>sx?y:x);
      const gate=(level.gates??[]).find(g=>g.side===side && g.color===p.color && cross.every(v=>v>=g.start&&v<g.start+g.span));
      if(!gate)return null;
      const distance=Math.max(...cells.map(([x,y])=>sx<0?x+1:sx>0?columns-x:sy<0?y+1:rows-y));
      for(let step=1;step<=distance;step++)for(const [x,y] of cells){
        const col=x+sx*step,row=y+sy*step;
        if(inside(col,row)&&at(col,row)!==null&&at(col,row)!==id)return null;
      }
      return {gateId:gate.id,distance};
    }
    // Directional arrows constrain sliding, including exits. Hammer still
    // destroys these ordinary pieces without traversing a gate.
    function canDestroy(id){
      const p=pieces.get(id);
      return !!p&&!p.keyId&&!isLocked(id)&&!isFrozen(id)&&thawable(id)&&Object.keys(p).every(k=>['id','shape','color','variant','column','row','movement','lockId','thaw'].includes(k));
    }
    function remove(id){
      const p=pieces.get(id);
      for(const [x,y] of masks.get(id))occupancy.delete(key(p.column+x,p.row+y));
      pieces.delete(id);masks.delete(id);
    }
    function destroy(id){
      if(!canDestroy(id))return {ok:false,reason:'ineligible-target'};
      remove(id);
      return {ok:true,destroyed:true,id};
    }
    function exit(id,dx,dy){
      const path=exitPath(id,dx,dy);
      if(!path||Math.abs(dx)+Math.abs(dy)<path.distance)return {ok:false,reason:'invalid-exit'};
      const keyId=pieces.get(id).keyId;
      const frozen=[...pieces.keys()].filter(isFrozen);
      remove(id);exits++;
      const result={ok:true,exited:true,gateId:path.gateId};
      const thawed=frozen.filter(other=>!isFrozen(other));
      if(thawed.length)result.thawed=thawed;
      if(keyId){
        collected.add(keyId);
        result.keyId=keyId;
        result.unlocked=[...pieces.values()].filter(piece=>piece.lockId===keyId).map(piece=>piece.id);
      }
      return result;
    }
    function move(id,dx,dy) {
      const result=inspect(id,dx,dy);
      if(!result.ok) return result;
      const p=pieces.get(id), mask=masks.get(id);
      for(const [x,y] of mask) occupancy.delete(key(p.column+x,p.row+y));
      p.column+=dx; p.row+=dy;
      for(const [x,y] of mask) occupancy.set(key(p.column+x,p.row+y),id);
      return result;
    }
    function movementAxis(id) {
      const sides = movementSides.get(pieces.get(id)?.movement);
      if (!sides) return null;
      return sides.some(side=>side==='left'||side==='right')?'x':'y';
    }
    return Object.freeze({columns,rows,snapshot,at,isLocked,isFrozen,thawLeft,movementAxis,inspect,move,exitPath,exit,canDestroy,destroy});
  }
  return Object.freeze({MAX,occupiedCells,create});
})();
if(typeof module !== 'undefined' && module.exports) module.exports=workshopGeometry;
