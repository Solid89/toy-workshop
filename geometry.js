/* Pure rectangular-board geometry. Coordinates are zero-based logical cells. */
const workshopGeometry = (() => {
  const MAX = 9;
  const integer = Number.isSafeInteger;
  const key = (x,y) => `${x},${y}`;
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
    for (const p of level.pieces) {
      if (typeof p.id !== 'string' || !p.id || pieces.has(p.id)) throw new Error('Invalid or duplicate piece ID');
      const cells = occupiedCells(p,shapes);
      for (const [x,y] of cells) {
        if (!inside(x,y) || occupancy.has(key(x,y))) throw new Error('Invalid initial placement');
        occupancy.set(key(x,y),p.id);
      }
      pieces.set(p.id,{...p});
      masks.set(p.id,cells.map(([x,y])=>[x-p.column,y-p.row]));
    }
    function snapshot() { return [...pieces.values()].map(p=>({...p})); }
    function at(x,y) { return occupancy.get(key(x,y)) ?? null; }
    function inspect(id,dx,dy) {
      if (!pieces.has(id)) return {ok:false,reason:'unknown-piece'};
      if (![dx,dy].every(integer) || (dx!==0 && dy!==0)) return {ok:false,reason:'invalid-displacement'};
      const p=pieces.get(id), mask=masks.get(id);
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
      const side=sx<0?'left':sx>0?'right':sy<0?'top':'bottom';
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
    // Destruction is not a gate traversal. Only ordinary pieces are eligible;
    // future mechanic-bearing pieces require an explicit policy decision.
    function canDestroy(id){
      const p=pieces.get(id);
      return !!p&&Object.keys(p).every(k=>['id','shape','color','variant','column','row'].includes(k));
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
      remove(id);
      return {ok:true,exited:true,gateId:path.gateId};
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
    return Object.freeze({columns,rows,snapshot,at,inspect,move,exitPath,exit,canDestroy,destroy});
  }
  return Object.freeze({MAX,occupiedCells,create});
})();
if(typeof module !== 'undefined' && module.exports) module.exports=workshopGeometry;
