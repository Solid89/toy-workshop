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
    const crates = new Map();
    for (const c of level.crates??[]) {
      if (typeof c.id!=='string'||!c.id||crates.has(c.id)||![c.column,c.row,c.width,c.height,c.open].every(integer)||
          c.column<0||c.row<0||c.width<1||c.height<1||c.open<1||c.column+c.width>columns||c.row+c.height>rows) throw new Error('Invalid crate');
      crates.set(c.id,{...c});
    }
    const within=(c,x,y)=>x>=c.column&&y>=c.row&&x<c.column+c.width&&y<c.row+c.height;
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
      if (Object.hasOwn(p,'thaw')&&(!integer(p.thaw)||p.thaw<1)) throw new Error('Invalid thaw count');
      for(const flag of ['screwed','driver'])if(Object.hasOwn(p,flag)&&(p[flag]!==true||Object.hasOwn(p,'keyId')||Object.hasOwn(p,'lockId')))throw new Error('Invalid screw or screwdriver');
      if(p.screwed&&p.driver)throw new Error('A screwdriver cannot be screwed down');
      if(Object.hasOwn(p,'inner')&&(typeof p.inner!=='string'||!p.inner||p.inner===p.color||Object.hasOwn(p,'keyId')||p.driver))throw new Error('Invalid nested shell');
      const cells = occupiedCells(p,shapes);
      if (Object.hasOwn(p,'crate')&&(!crates.has(p.crate)||
          !cells.every(([x,y])=>within(crates.get(p.crate),x,y)))) throw new Error('Invalid crate member');
      for (const [x,y] of cells) {
        if (!inside(x,y) || occupancy.has(key(x,y))) throw new Error('Invalid initial placement');
        occupancy.set(key(x,y),p.id);
      }
      pieces.set(p.id,{...p});
      masks.set(p.id,cells.map(([x,y])=>[x-p.column,y-p.row]));
    }
    if([...keys].some(id=>!locks.has(id))||[...locks].some(id=>!keys.has(id)))
      throw new Error('Every key and lock ID must be paired');
    // A closed crate fills its whole rectangle, so its contents leave no outline.
    const shells=new Map();
    for (const c of crates.values()) {
      if([...pieces.values()].filter(p=>p.crate===c.id).length<2) throw new Error('A crate must hide at least two blocks');
      for(let x=c.column;x<c.column+c.width;x++)for(let y=c.row;y<c.row+c.height;y++){
        const owner=occupancy.get(key(x,y)),id='crate:'+c.id;
        if(owner?pieces.get(owner)?.crate!==c.id:shells.has(key(x,y))||owner===null) throw new Error('Invalid crate placement');
        if(!owner){occupancy.set(key(x,y),id);shells.set(key(x,y),c.open);}
      }
    }
    for(const a of crates.values())for(const b of crates.values())
      if(a!==b&&a.column<b.column+b.width&&b.column<a.column+a.width&&a.row<b.row+b.height&&b.row<a.row+a.height) throw new Error('Crates overlap');
    const need=p=>Math.max(p?.thaw??0,crates.get(p?.crate)?.open??0);
    // A shuttered gate stays closed until enough blocks have left through the others.
    const gates=level.gates??[],gateIds=new Set();
    for(const g of gates){if(Object.hasOwn(g,'opens')&&(!integer(g.opens)||g.opens<1||gateIds.has(g.id)))throw new Error('Invalid gate shutter');gateIds.add(g.id);}
    const gateLeft=g=>Math.max(0,(g?.opens??0)-exits);
    const gateNeed=color=>{const own=gates.filter(g=>g.color===color);return own.length?Math.min(...own.map(g=>g.opens??0)):0;};
    const leaveNeed=p=>Math.max(need(p),gateNeed(p.color),p.inner?gateNeed(p.inner):0);
    // Only committed gate exits count toward thaw; Hammer breaks never do.
    let exits=0;
    const thawLeft=id=>Math.max(0,need(pieces.get(id))-exits);
    const isFrozen=id=>thawLeft(id)>0;
    // A screwed block waits for the screwdriver block of its own color to exit.
    const freed=new Set();
    const isScrewed=id=>{const p=pieces.get(id);return Boolean(p?.screwed)&&!freed.has(p.color);};
    const drivers=[...pieces.values()].filter(p=>p.driver).map(p=>p.color);
    if(new Set(drivers).size!==drivers.length||[...pieces.values()].some(p=>p.screwed&&!drivers.includes(p.color))||
       drivers.some(c=>![...pieces.values()].some(p=>p.screwed&&p.color===c)))throw new Error('Each screwdriver needs screws of its color');
    // Ignoring geometry: can counters and keys still release every block?
    function completable(skip){
      let count=exits;
      const have=new Set(collected),tools=new Set(freed),waiting=[...pieces].filter(([id])=>id!==skip).map(([,p])=>p);
      for(let i=0;i<waiting.length;){
        const p=waiting[i];
        if(leaveNeed(p)>count||(p.lockId!==undefined&&!have.has(p.lockId))||(p.screwed&&!tools.has(p.color))){i++;continue;}
        waiting.splice(i,1);count++;if(p.keyId)have.add(p.keyId);if(p.driver)tools.add(p.color);i=0;
      }
      return !waiting.length;
    }
    if(!completable())throw new Error('Counters and keys can never release every block');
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
      if((dx||dy)&&isFrozen(id))return {ok:false,reason:pieces.get(id).crate?'crated-piece':'frozen-piece',clearSteps:0};
      if((dx||dy)&&isScrewed(id))return {ok:false,reason:'screwed-piece',clearSteps:0};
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
    // `from` asks the same question for a block carried to another position.
    function exitPath(id,dx,dy,from=null) {
      if (!pieces.has(id) || ![dx,dy].every(integer) || ((dx===0)===(dy===0))) return null;
      const p=from?{...pieces.get(id),column:from.column,row:from.row}:pieces.get(id), mask=masks.get(id), sx=Math.sign(dx), sy=Math.sign(dy);
      if (isLocked(id)||isScrewed(id)||isFrozen(id)||!permits(p,dx,dy)) return null;
      const side=sideFor(dx,dy);
      const cells=mask.map(([x,y])=>[p.column+x,p.row+y]);
      const cross=cells.map(([x,y])=>sx?y:x);
      const gate=gates.find(g=>g.side===side && g.color===p.color && !gateLeft(g) && cross.every(v=>v>=g.start&&v<g.start+g.span));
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
      return !!p&&!p.keyId&&!isLocked(id)&&!isFrozen(id)&&!isScrewed(id)&&!p.driver&&completable(id)&&Object.keys(p).every(k=>['id','shape','color','variant','column','row','movement','lockId','thaw','crate','screwed'].includes(k));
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
      const keyId=pieces.get(id).keyId,driver=pieces.get(id).driver?pieces.get(id).color:null;
      // A shell stays behind at the gate: the block remains, flush, in its inner color.
      const piece=pieces.get(id);
      if(piece.inner){
        const sx=Math.sign(dx),sy=Math.sign(dy),cells=masks.get(id).map(([x,y])=>[piece.column+x,piece.row+y]);
        const steps=Math.min(...cells.map(([x,y])=>sx<0?x:sx>0?columns-1-x:sy<0?y:rows-1-y));
        move(id,sx*steps,sy*steps);
        const moved=pieces.get(id);moved.color=moved.inner;delete moved.inner;delete moved.variant;
        return {ok:true,peeled:true,gateId:path.gateId};
      }
      const frozen=[...pieces.keys()].filter(isFrozen),shut=gates.filter(gateLeft);
      remove(id);exits++;
      for(const [cell,open] of shells)if(open<=exits){occupancy.delete(cell);shells.delete(cell);}
      const result={ok:true,exited:true,gateId:path.gateId};
      const thawed=frozen.filter(other=>!isFrozen(other));
      if(thawed.length)result.thawed=thawed;
      const opened=shut.filter(g=>!gateLeft(g)).map(g=>g.id);
      if(opened.length)result.opened=opened;
      if(driver){
        result.unscrewed=[...pieces.keys()].filter(isScrewed).filter(other=>pieces.get(other).color===driver);
        freed.add(driver);result.driver=driver;
      }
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
    // A free drag: any net displacement the block can really be carried to, square by square.
    function glide(id,dx,dy) {
      if (!pieces.has(id)) return {ok:false,reason:'unknown-piece'};
      if (![dx,dy].every(integer)) return {ok:false,reason:'invalid-displacement'};
      if (!dx&&!dy) return {ok:true};
      if (isLocked(id)||isFrozen(id)||isScrewed(id)) return {ok:false,reason:'held-piece'};
      const p=pieces.get(id), mask=masks.get(id), seen=new Set([key(0,0)]), queue=[[0,0]];
      const clear=(ox,oy)=>mask.every(([x,y])=>{const c=p.column+x+ox,r=p.row+y+oy,o=at(c,r);return inside(c,r)&&(o===null||o===id);});
      for(const [ox,oy] of queue){
        if(ox===dx&&oy===dy){
          for(const [x,y] of mask) occupancy.delete(key(p.column+x,p.row+y));
          p.column+=dx; p.row+=dy;
          for(const [x,y] of mask) occupancy.set(key(p.column+x,p.row+y),id);
          return {ok:true};
        }
        for(const [sx,sy] of [[-1,0],[1,0],[0,-1],[0,1]]){
          const nx=ox+sx,ny=oy+sy;
          if(seen.has(key(nx,ny))||!permits(p,sx,sy)||!clear(nx,ny))continue;
          seen.add(key(nx,ny));queue.push([nx,ny]);
        }
      }
      return {ok:false,reason:'unreachable'};
    }
    function crateAt(x,y){return [...crates.values()].find(c=>c.open>exits&&within(c,x,y))??null;}
    function exitCount(){return exits;}
    function movementAxis(id) {
      const sides = movementSides.get(pieces.get(id)?.movement);
      if (!sides) return null;
      return sides.some(side=>side==='left'||side==='right')?'x':'y';
    }
    return Object.freeze({columns,rows,snapshot,at,isLocked,isFrozen,isScrewed,thawLeft,crateAt,gateLeft:id=>gateLeft(gates.find(g=>g.id===id)),exitCount,movementAxis,inspect,move,glide,exitPath,exit,canDestroy,destroy});
  }
  return Object.freeze({MAX,occupiedCells,create});
})();
if(typeof module !== 'undefined' && module.exports) module.exports=workshopGeometry;
