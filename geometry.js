/* Pure rectangular-board geometry. Coordinates are zero-based logical cells. */
const workshopGeometry = (() => {
  const MAX = 9;
  const integer = Number.isSafeInteger, count = v => integer(v)&&v>=1;
  const key = (x,y) => `${x},${y}`;
  const movementSides = new Map([
    ['horizontal', ['left','right']], ['vertical', ['top','bottom']],
    ['left',['left']], ['right',['right']], ['up',['top']], ['down',['bottom']]
  ]);
  const STEPS=[[-1,0],[1,0],[0,-1],[0,1]], WAYS={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  const RAINBOW='rainbow', WOOD='wood', POST='#post';                    // a rainbow block fits every exit; bare wood fits none until it is painted
  // A quarter turn to the right, and how far the block's corner shifts so that a bar of three spins about its middle.
  const TURN={h2:['v2',0,0],v2:['h2',0,0],h3:['v3',1,-1],v3:['h3',-1,1],a:['c',0,0],c:['d',0,0],d:['b',0,0],b:['a',0,0]};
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
    const gates=level.gates??[], gateColors=new Set(gates.flatMap(g=>[g.color,g.swap].filter(Boolean)));
    for (const c of level.crates??[]) {
      if (typeof c.id!=='string'||!c.id||crates.has(c.id)||![c.column,c.row,c.width,c.height,c.open].every(integer)||
          c.column<0||c.row<0||c.width<1||c.height<1||c.open<1||c.column+c.width>columns||c.row+c.height>rows) throw new Error('Invalid crate');
      crates.set(c.id,{...c});
    }
    const within=(c,x,y)=>x>=c.column&&y>=c.row&&x<c.column+c.width&&y<c.row+c.height;
    // Things built into the bench: posts never move, the rest lie flat and blocks pass over them.
    const fixed=new Set(), fix=(x,y)=>{if(![x,y].every(integer)||!inside(x,y)||fixed.has(key(x,y)))throw new Error('Invalid bench fitting');fixed.add(key(x,y));return key(x,y);};
    for(const [x,y] of level.posts??[])occupancy.set(fix(x,y),POST);
    for(const [x,y] of level.holes??[])occupancy.set(fix(x,y),POST);             // not part of this board's shape
    const pots=new Map((level.pots??[]).map(p=>{if(!gateColors.has(p.color))throw new Error('Paint needs an exit of its color');return [fix(p.column,p.row),p.color];}));
    const ratchets=new Map((level.ratchets??[]).map(r=>{if(!Object.hasOwn(WAYS,r.way))throw new Error('Invalid ratchet');return [fix(r.column,r.row),r.way];}));
    const barriers=new Set((level.barriers??[]).map(c=>fix(...c))), button=level.button?fix(level.button.column,level.button.row):null;
    if(Boolean(button)!==barriers.size>0)throw new Error('A button and its barrier belong together');
    let pressed=false;
    const barred=(x,y)=>!pressed&&barriers.has(key(x,y));
    const keys = new Set(), locks = new Set(), collected = new Set(), orders=new Set(), ropes=new Map();
    function link(value) {
      if(typeof value!=='string'||! /^[a-z][a-z0-9-]{0,23}$/.test(value)) throw new Error('Invalid key or lock ID');
      return value;
    }
    for(const g of gates)if(Object.hasOwn(g,'lockId'))locks.add(link(g.lockId));
    for (const p of level.pieces) {
      if(p.lifted)continue;                                                     // still under the floor
      if (typeof p.id !== 'string' || !p.id || p.id===POST || pieces.has(p.id)) throw new Error('Invalid or duplicate piece ID');
      if (Object.hasOwn(p,'movement') && !movementSides.has(p.movement)) throw new Error('Invalid movement restriction');
      if (Object.hasOwn(p,'keyId')) {
        const id=link(p.keyId);
        if(keys.has(id)||Object.hasOwn(p,'lockId'))throw new Error('Duplicate key or mixed key and lock');
        keys.add(id);
      }
      if (Object.hasOwn(p,'lockId')) locks.add(link(p.lockId));
      for(const field of ['thaw','wrap','order','alarm','bonus'])if(Object.hasOwn(p,field)&&!count(p[field]))throw new Error('Invalid '+field+' count');
      if(p.order){if(orders.has(p.order))throw new Error('Two blocks share one place in the parade');orders.add(p.order);}
      for(const flag of ['screwed','driver'])if(Object.hasOwn(p,flag)&&(p[flag]!==true||Object.hasOwn(p,'keyId')||Object.hasOwn(p,'lockId')))throw new Error('Invalid screw or screwdriver');
      if(p.screwed&&p.driver)throw new Error('A screwdriver cannot be screwed down');
      if(Object.hasOwn(p,'inner')&&(typeof p.inner!=='string'||!p.inner||p.inner===p.color||Object.hasOwn(p,'keyId')||p.driver))throw new Error('Invalid nested shell');
      if(Object.hasOwn(p,'core')&&(typeof p.core!=='string'||!p.core||!p.inner||p.core===p.inner))throw new Error('Invalid nesting doll');
      if(Boolean(p.raw)!==(p.color===WOOD)||(p.raw&&(!pots.size||p.inner||p.screwed||p.driver||p.wrap)))throw new Error('Bare wood needs paint');
      if(p.color===RAINBOW&&(p.inner||p.screwed||p.driver))throw new Error('Invalid rainbow block');
      if(p.turns&&(!TURN[p.shape]||p.movement||p.crate||p.tied))throw new Error('This block cannot turn');
      if(Object.hasOwn(p,'tied')){
        if(['keyId','lockId','thaw','crate','screwed','driver','inner','movement','raw','wrap'].some(k=>Object.hasOwn(p,k)))throw new Error('A tied block carries nothing else');
        ropes.set(link(p.tied),[...(ropes.get(p.tied)??[]),p.id]);
      }
      const cells = occupiedCells(p,shapes);
      if (Object.hasOwn(p,'crate')&&(!crates.has(p.crate)||
          !cells.every(([x,y])=>within(crates.get(p.crate),x,y)))) throw new Error('Invalid crate member');
      for (const [x,y] of cells) {
        if (!inside(x,y) || occupancy.has(key(x,y))) throw new Error('Invalid initial placement');
        if (barriers.has(key(x,y))||button===key(x,y)||(p.raw&&pots.has(key(x,y)))) throw new Error('A block starts on a bench fitting');
        occupancy.set(key(x,y),p.id);
      }
      pieces.set(p.id,{...p});
      masks.set(p.id,cells.map(([x,y])=>[x-p.column,y-p.row]));
    }
    // A platform under part of the floor: its blocks come up once nothing stands on it.
    const lift=level.lift??null, below=level.pieces.filter(p=>p.lifted);
    if(Boolean(lift)!==below.length>0)throw new Error('A platform and its blocks belong together');
    if(lift){
      const floor=new Set();
      if(![lift.column,lift.row,lift.width,lift.height].every(integer)||lift.column<0||lift.row<0||lift.width<1||lift.height<1||lift.column+lift.width>columns||lift.row+lift.height>rows)throw new Error('Invalid platform');
      for(const p of below){
        if(typeof p.id!=='string'||!p.id||pieces.has(p.id)||Object.keys(p).some(k=>!['id','shape','color','column','row','lifted'].includes(k)))throw new Error('Invalid platform block');
        for(const [x,y] of occupiedCells(p,shapes)){const k=key(x,y);if(x<lift.column||y<lift.row||x>=lift.column+lift.width||y>=lift.row+lift.height||floor.has(k)||fixed.has(k))throw new Error('Invalid platform placement');floor.add(k);}
      }
    }
    let risen=!lift;
    function rise(){
      if(risen)return null;
      for(let x=lift.column;x<lift.column+lift.width;x++)for(let y=lift.row;y<lift.row+lift.height;y++){const who=occupancy.get(key(x,y));if(who!==undefined&&who!==POST)return null;}
      risen=true;
      for(const p of below){const cells=occupiedCells(p,shapes),q={...p};delete q.lifted;pieces.set(q.id,q);masks.set(q.id,cells.map(([x,y])=>[x-q.column,y-q.row]));for(const c of cells)occupancy.set(key(...c),q.id);}
      return below.map(p=>p.id);
    }
    if([...keys].some(id=>!locks.has(id))||[...locks].some(id=>!keys.has(id)))
      throw new Error('Every key and lock ID must be paired');
    if([...orders].some(n=>n>orders.size))throw new Error('A parade counts up from one');
    if([...ropes.values()].some(pair=>pair.length!==2))throw new Error('A rope ties two blocks');
    // A closed crate fills its whole rectangle, so its contents leave no outline.
    const shells=new Map();
    for (const c of crates.values()) {
      if([...pieces.values()].filter(p=>p.crate===c.id).length<2) throw new Error('A crate must hide at least two blocks');
      for(let x=c.column;x<c.column+c.width;x++)for(let y=c.row;y<c.row+c.height;y++){
        const owner=occupancy.get(key(x,y)),id='crate:'+c.id;
        if(fixed.has(key(x,y))||(owner?pieces.get(owner)?.crate!==c.id:shells.has(key(x,y))||owner===null)) throw new Error('Invalid crate placement');
        if(!owner){occupancy.set(key(x,y),id);shells.set(key(x,y),c.open);}
      }
    }
    for(const a of crates.values())for(const b of crates.values())
      if(a!==b&&a.column<b.column+b.width&&b.column<a.column+a.width&&a.row<b.row+b.height&&b.row<a.row+a.height) throw new Error('Crates overlap');
    const need=p=>Math.max(p?.thaw??0,crates.get(p?.crate)?.open??0);
    // A shuttered gate stays closed until enough blocks have left through the others.
    const gateIds=new Set();
    for(const g of gates){if((Object.hasOwn(g,'opens')&&!count(g.opens))||gateIds.has(g.id)&&(g.opens||g.swap)||(Object.hasOwn(g,'swap')&&(typeof g.swap!=='string'||g.swap===g.color)))throw new Error('Invalid gate shutter');gateIds.add(g.id);}
    const gateLeft=g=>Math.max(0,(g?.opens??0)-exits), padlocked=g=>g?.lockId!==undefined&&!collected.has(g.lockId);
    // A two-color exit shows one color at a time; the game turns it over as time passes.
    let phase=0;
    const shows=g=>phase&&g.swap?g.swap:g.color;
    // Is any exit of this color open once `left` blocks and the keys in `have` are out? Boards without such an exit are only half built, so let them be.
    const outlet=(color,left,have)=>{const own=gates.filter(g=>color===RAINBOW||g.color===color||g.swap===color);return !own.length||own.some(g=>(g.opens??0)<=left&&(g.lockId===undefined||have.has(g.lockId)));};
    const released=(p,left,have)=>need(p)<=left&&(p.wrap??0)<=left&&(p.raw?[...pots.values()]:[p.color]).some(c=>outlet(c,left,have))&&[p.inner,p.core].every(c=>!c||outlet(c,left,have));
    // Only committed gate exits count toward thaw; Hammer breaks never do.
    let exits=0;
    const thawLeft=id=>Math.max(0,need(pieces.get(id))-exits);
    const isFrozen=id=>thawLeft(id)>0;
    // A wrapped block can be moved, but no exit takes it until the paper comes off.
    const wrapLeft=id=>Math.max(0,(pieces.get(id)?.wrap??0)-exits);
    // Numbered blocks leave in order.
    const isWaiting=id=>{const n=pieces.get(id)?.order;return Boolean(n)&&[...pieces.values()].some(p=>p.order<n);};
    const nextInLine=()=>Math.min(...[...pieces.values()].map(p=>p.order??Infinity));
    // An alarm counts the player's drags; the block must be gone before it rings.
    let drags=0;
    const alarmLeft=id=>pieces.get(id)?.alarm?Math.max(0,pieces.get(id).alarm-drags):null;
    // A screwed block waits for the screwdriver block of its own color to exit.
    const freed=new Set();
    const isScrewed=id=>{const p=pieces.get(id);return Boolean(p?.screwed)&&!freed.has(p.color);};
    const drivers=[...pieces.values()].filter(p=>p.driver).map(p=>p.color);
    if(new Set(drivers).size!==drivers.length||[...pieces.values()].some(p=>p.screwed&&!drivers.includes(p.color))||
       drivers.some(c=>![...pieces.values()].some(p=>p.screwed&&p.color===c)))throw new Error('Each screwdriver needs screws of its color');
    // Ignoring geometry: can counters and keys still release every block?
    function completable(skip){
      let left=exits;
      const have=new Set(collected),tools=new Set(freed),waiting=[...pieces].filter(([id])=>id!==skip).map(([,p])=>p);
      for(let i=0;i<waiting.length;){
        const p=waiting[i];
        if(!released(p,left,have)||(p.lockId!==undefined&&!have.has(p.lockId))||(p.screwed&&!tools.has(p.color))||(p.order&&waiting.some(q=>q.order<p.order))){i++;continue;}
        waiting.splice(i,1);left++;if(p.keyId)have.add(p.keyId);if(p.driver)tools.add(p.color);i=0;
      }
      return !waiting.length;
    }
    if(!completable())throw new Error('Counters and keys can never release every block');
    function isLocked(id) {
      const lock=pieces.get(id)?.lockId;
      return lock!==undefined&&!collected.has(lock);
    }
    // Two blocks on one rope move as one until either leaves.
    const partner=id=>{const rope=pieces.get(id)?.tied;if(!rope)return null;for(const [other,p] of pieces)if(other!==id&&p.tied===rope)return other;return null;};
    const group=id=>{const other=partner(id);return other?[id,other]:[id];};
    const covers=(ids,ox=0,oy=0)=>ids.flatMap(i=>{const p=pieces.get(i);return masks.get(i).map(([x,y])=>[p.column+x+ox,p.row+y+oy]);});
    function snapshot() { return [...pieces.values()].map(p=>({...p})); }
    function at(x,y) { return occupancy.get(key(x,y)) ?? null; }
    // What stops a block, already covering `cells`, from being pushed one square further. Null when nothing does.
    function hurdle(ids,cells,sx,sy){
      const before=new Set(cells.map(c=>key(...c)));
      for(const [x,y] of cells){
        const c=x+sx,r=y+sy,k=key(c,r);
        if(!inside(c,r))return {reason:'boundary'};
        const other=at(c,r);
        if(other!==null&&!ids.includes(other))return {reason:'collision',blocker:other};
        if(before.has(k))continue;
        if(barred(c,r))return {reason:'barrier'};
        const way=ratchets.get(k);if(way&&(WAYS[way][0]!==sx||WAYS[way][1]!==sy))return {reason:'ratchet'};
      }
      return null;
    }
    const held=id=>isLocked(id)?'locked-piece':isFrozen(id)?(pieces.get(id).crate?'crated-piece':'frozen-piece'):isScrewed(id)?'screwed-piece':null;
    function inspect(id,dx,dy) {
      if (!pieces.has(id)) return {ok:false,reason:'unknown-piece'};
      if (![dx,dy].every(integer) || (dx!==0 && dy!==0)) return {ok:false,reason:'invalid-displacement'};
      const stuck=(dx||dy)&&held(id);
      if(stuck)return {ok:false,reason:stuck,clearSteps:0};
      if (!permits(pieces.get(id),dx,dy)) return {ok:false,reason:'restricted-direction',clearSteps:0};
      const distance=Math.abs(dx)+Math.abs(dy), sx=Math.sign(dx), sy=Math.sign(dy), ids=group(id);
      // Check every intermediate cell, not only the destination. A blocked move is atomic.
      for(let step=1;step<=distance;step++) {
        const stop=hurdle(ids,covers(ids,sx*(step-1),sy*(step-1)),sx,sy);
        if(stop)return {ok:false,...stop,clearSteps:step-1};
      }
      return {ok:true,clearSteps:distance};
    }
    // An exit is a straight swept path through one matching gate. No partial removal.
    // `from` asks the same question for a block carried to another position.
    // A resting exit, the last one used, stays shut until a block leaves by another. It never shuts her in:
    // it only rests while some block can really get out some other way.
    let last=null,any=false,version=0,asked=null;
    function resting(gateId){
      if(gateId!==last||!gates.find(g=>g.id===gateId)?.rests)return false;
      const stamp=version+':'+phase+':'+pressed; if(asked?.stamp===stamp)return asked.value;
      any=true; const value=[...pieces.keys()].some(id=>elsewhere(id,gateId)); any=false; asked={stamp,value}; return value;
    }
    function elsewhere(id,gateId){
      if(held(id))return false;
      const p=pieces.get(id),ids=group(id),seen=new Set([key(0,0)]),queue=[[0,0]];
      for(const [ox,oy] of queue){
        const at={column:p.column+ox,row:p.row+oy};
        for(const [sx,sy] of STEPS){const path=exitPath(id,sx,sy,at);if(path&&path.gateId!==gateId)return true;}
        if((ox||oy)&&dips(id,ox,oy))continue;
        const cells=covers(ids,ox,oy);
        for(const [sx,sy] of STEPS){const nx=ox+sx,ny=oy+sy;if(seen.has(key(nx,ny))||!permits(p,sx,sy)||hurdle(ids,cells,sx,sy))continue;seen.add(key(nx,ny));queue.push([nx,ny]);}
      }
      return false;
    }
    function exitPath(id,dx,dy,from=null) {
      if (!pieces.has(id) || ![dx,dy].every(integer) || ((dx===0)===(dy===0))) return null;
      const p=pieces.get(id), sx=Math.sign(dx), sy=Math.sign(dy);
      if (held(id)||p.raw||wrapLeft(id)||isWaiting(id)||!permits(p,dx,dy)) return null;
      const side=sideFor(dx,dy), ox=(from??p).column-p.column, oy=(from??p).row-p.row;
      let cells=covers([id],ox,oy);
      const cross=cells.map(([x,y])=>sx?y:x), rim=([x,y])=>sx<0?x:sx>0?columns-1-x:sy<0?y:rows-1-y;
      const gate=gates.find(g=>g.side===side && (p.color===RAINBOW||shows(g)===p.color) && !gateLeft(g) && !padlocked(g) && cross.every(v=>v>=g.start&&v<g.start+g.span));
      if(!gate||(!any&&resting(gate.id)))return null;
      const other=partner(id), beside=new Set();
      if(other){ // the pair comes up to the wall together; then the rope slips off and the other stays
        const rest=covers([other],ox,oy);if(Math.min(...[...cells,...rest].map(rim))>0)return null;rest.forEach(c=>beside.add(key(...c)));
      }
      const distance=Math.max(...cells.map(rim))+1;
      for(let step=1;step<=distance;step++){
        const before=new Set(cells.map(c=>key(...c)));
        cells=cells.map(([x,y])=>[x+sx,y+sy]);
        for(const [x,y] of cells){
          if(!inside(x,y))continue;
          const who=at(x,y),k=key(x,y);
          if((who!==null&&who!==id&&who!==other)||beside.has(k))return null;
          if(before.has(k))continue;
          const way=ratchets.get(k);if(barred(x,y)||(way&&(WAYS[way][0]!==sx||WAYS[way][1]!==sy)))return null;
        }
      }
      return {gateId:gate.id,distance};
    }
    // Directional arrows constrain sliding, including exits. Hammer still
    // destroys these ordinary pieces without traversing a gate.
    function canDestroy(id){
      const p=pieces.get(id);
      return !!p&&!p.keyId&&!isLocked(id)&&!isFrozen(id)&&!isScrewed(id)&&!p.driver&&completable(id)&&Object.keys(p).every(k=>['id','shape','color','variant','column','row','movement','lockId','thaw','crate','screwed','wrap','order','raw','turns','alarm','bonus','gold','tied'].includes(k));
    }
    function remove(id){
      const p=pieces.get(id),other=partner(id);
      for(const [x,y] of masks.get(id))occupancy.delete(key(p.column+x,p.row+y));
      pieces.delete(id);masks.delete(id);version++;
      if(other)delete pieces.get(other).tied;
      return other;
    }
    function destroy(id){
      if(!canDestroy(id))return {ok:false,reason:'ineligible-target'};
      const untied=remove(id),up=rise();
      return {ok:true,destroyed:true,id,...untied&&{untied},...up&&{risen:up}};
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
        move(id,sx*steps,sy*steps);last=path.gateId;version++;
        const moved=pieces.get(id);moved.color=moved.inner;delete moved.inner;delete moved.variant;if(moved.core){moved.inner=moved.core;delete moved.core;}
        return {ok:true,peeled:true,gateId:path.gateId};
      }
      const frozen=[...pieces.keys()].filter(isFrozen),wrapped=[...pieces.keys()].filter(other=>other!==id&&wrapLeft(other)),shut=gates.filter(gateLeft);
      const untied=remove(id);exits++;last=path.gateId;
      for(const [cell,open] of shells)if(open<=exits){occupancy.delete(cell);shells.delete(cell);}
      const result={ok:true,exited:true,gateId:path.gateId};
      if(untied)result.untied=untied;
      if(piece.bonus)result.bonus=piece.bonus;
      const thawed=frozen.filter(other=>!isFrozen(other)),unwrapped=wrapped.filter(other=>!wrapLeft(other));
      if(thawed.length)result.thawed=thawed;
      if(unwrapped.length)result.unwrapped=unwrapped;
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
        const doors=gates.filter(g=>g.lockId===keyId).map(g=>g.id);if(doors.length)result.unbolted=doors;
      }
      const up=rise();if(up)result.risen=up;
      return result;
    }
    // Coming to rest: bare wood takes the paint it lies on, and any block pushes the button down for good.
    function rest(ids){
      const out={};
      for(const i of ids){
        const p=pieces.get(i),cells=covers([i]).map(c=>key(...c));
        const color=p.raw&&cells.map(c=>pots.get(c)).find(Boolean);
        if(color){p.color=color;delete p.raw;out.painted=color;}
        if(button&&!pressed&&cells.includes(button)){pressed=true;out.pressed=true;}
      }
      version++;const up=rise();if(up)out.risen=up;
      return out;
    }
    // For the hint. A block that can be carried to an exit as things stand; failing that, one block to move so that another can.
    function places(id){
      const p=pieces.get(id),ids=group(id),seen=new Set([key(0,0)]),queue=[[0,0]];
      for(const [ox,oy] of queue){
        if((ox||oy)&&dips(id,ox,oy))continue;
        const cells=covers(ids,ox,oy);
        for(const [sx,sy] of STEPS){const nx=ox+sx,ny=oy+sy;if(seen.has(key(nx,ny))||!permits(p,sx,sy)||hurdle(ids,cells,sx,sy))continue;seen.add(key(nx,ny));queue.push([nx,ny]);}
      }
      return queue;
    }
    function leaves(skip){
      for(const [id,p] of pieces){
        if(id===skip||held(id))continue;
        for(const [ox,oy] of places(id))for(const [sx,sy] of STEPS){const path=exitPath(id,sx,sy,{column:p.column+ox,row:p.row+oy});if(path)return {id,at:[ox,oy],way:[sx,sy],gateId:path.gateId};}
      }
      return null;
    }
    function hint(){
      const out=leaves(null);if(out)return out;
      for(const id of [...pieces.keys()]){
        if(held(id))continue;const ids=group(id);
        for(const [ox,oy] of places(id)){
          if(!ox&&!oy)continue;
          carry(ids,ox,oy);let next=null;try{next=leaves(id);}finally{carry(ids,-ox,-oy);}
          if(next)return {id,at:[ox,oy],gateId:null,frees:next.id};
        }
      }
      return null;
    }
    function carry(ids,dx,dy){
      for(const c of covers(ids))occupancy.delete(key(...c));
      for(const i of ids){const p=pieces.get(i);p.column+=dx;p.row+=dy;}
      for(const i of ids)for(const c of covers([i]))occupancy.set(key(...c),i);
    }
    function move(id,dx,dy) {
      const result=inspect(id,dx,dy);
      if(!result.ok) return result;
      const ids=group(id);carry(ids,dx,dy);
      return {...result,...rest(ids)};
    }
    // Would a block held at this offset touch paint it can take? There its trip ends.
    const dips=(id,ox,oy)=>Boolean(pieces.get(id)?.raw)&&covers([id],ox,oy).some(c=>pots.has(key(...c)));
    const pushes=(id,ox,oy)=>Boolean(button)&&!pressed&&covers(group(id),ox,oy).some(c=>key(...c)===button);
    // A free drag: any net displacement the block can really be carried to, square by square.
    function glide(id,dx,dy) {
      if (!pieces.has(id)) return {ok:false,reason:'unknown-piece'};
      if (![dx,dy].every(integer)) return {ok:false,reason:'invalid-displacement'};
      if (!dx&&!dy) return {ok:true};
      if (held(id)) return {ok:false,reason:'held-piece'};
      const p=pieces.get(id), ids=group(id), seen=new Set([key(0,0)]), queue=[[0,0]];
      for(const [ox,oy] of queue){
        if(ox===dx&&oy===dy){carry(ids,dx,dy);return {ok:true,...rest(ids)};}
        if((ox||oy)&&dips(id,ox,oy))continue;
        const cells=covers(ids,ox,oy);
        for(const [sx,sy] of STEPS){
          const nx=ox+sx,ny=oy+sy;
          if(seen.has(key(nx,ny))||!permits(p,sx,sy)||hurdle(ids,cells,sx,sy))continue;
          seen.add(key(nx,ny));queue.push([nx,ny]);
        }
      }
      return {ok:false,reason:'unreachable'};
    }
    // A block with a turning pin goes round a quarter turn where it stands, if there is room.
    function turnable(id){return Boolean(pieces.get(id)?.turns);}
    function turn(id){
      const p=pieces.get(id);
      if(!p?.turns||held(id))return {ok:false,reason:'fixed-piece'};
      const [shape,ox,oy]=TURN[p.shape],before=new Set(covers([id]).map(c=>key(...c))),next={...p,shape,column:p.column+ox,row:p.row+oy},cells=occupiedCells(next,shapes);
      for(const [x,y] of cells){const k=key(x,y),who=at(x,y);if(!inside(x,y)||(who!==null&&who!==id)||(!before.has(k)&&(barred(x,y)||ratchets.has(k))))return {ok:false,reason:'no-room'};}
      for(const c of covers([id]))occupancy.delete(key(...c));
      Object.assign(p,{shape,column:next.column,row:next.row});masks.set(id,cells.map(([x,y])=>[x-p.column,y-p.row]));
      for(const c of cells)occupancy.set(key(...c),id);
      return {ok:true,turned:true,shape,...rest([id])};
    }
    function crateAt(x,y){return [...crates.values()].find(c=>c.open>exits&&within(c,x,y))??null;}
    function exitCount(){return exits;}
    function movementAxis(id) {
      const sides = movementSides.get(pieces.get(id)?.movement);
      if (!sides) return null;
      return sides.some(side=>side==='left'||side==='right')?'x':'y';
    }
    return Object.freeze({columns,rows,snapshot,at,hint,isLocked,isFrozen,isScrewed,thawLeft,crateAt,gateLeft:id=>gateLeft(gates.find(g=>g.id===id)),exitCount,movementAxis,inspect,move,glide,exitPath,exit,canDestroy,destroy,
      wrapLeft,isWaiting,nextInLine,alarmLeft,countDrag:()=>++drags,ringing:()=>[...pieces.keys()].filter(id=>alarmLeft(id)===0),
      resting,lifted:()=>risen?[]:below.map(p=>({...p})),
      partner,turnable,turn,dips,pushes,barred,pressed:()=>pressed,ratchetAt:(x,y)=>ratchets.get(key(x,y))??null,
      gateLocked:id=>padlocked(gates.find(g=>g.id===id)),gateColor:id=>{const g=gates.find(v=>v.id===id);return g?shows(g):null;},flip:()=>phase=1-phase,phase:()=>phase});
  }
  return Object.freeze({MAX,RAINBOW,WOOD,POST,TURN,WAYS,occupiedCells,create});
})();
if(typeof module !== 'undefined' && module.exports) module.exports=workshopGeometry;
