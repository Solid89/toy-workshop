/* Adds the later mechanics to the stored campaign: odd board shapes, new block shapes, resting exits, bombs and the rising platform, a
   little more as the levels climb. The boards in content/campaign stay as they were; the changed ones go to content/extras, and every
   one is played through by the real engine before it is written. node tools/enrich.cjs [from to] */
const fs=require('node:fs'),path=require('node:path');
const {solveDrags}=require('./solver.cjs'),G=require('../geometry.js'),{verifyReplay}=require('./replay.cjs'),shapes=require('./shapes.cjs');
const root=path.resolve(__dirname,'..'),copy=o=>JSON.parse(JSON.stringify(o));
// The first level of each new thing, and how often it returns after that.
const FROM={shape:10,t:20,rest:30,bomb:40,z:55,lift:70,x:90};
let seed=1;const rand=()=>(seed=(seed*48271)%2147483647)/2147483647,int=(a,b)=>a+Math.floor(rand()*(b-a+1)),shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;};
const PLAIN=p=>Object.keys(p).every(k=>['id','shape','color','column','row'].includes(k));
const cellsOf=p=>G.occupiedCells(p,shapes),key=c=>c.join();
const ok=(level,replay)=>verifyReplay(level,shapes,replay).ok;
// Plays the moves on a fresh board, setting every exit's length to what it now is. `seen` collects each square any block passes over.
function play(level,moves,seen,partial){
  const stop=()=>partial?{board,moves:out,cut:true}:null;
  let board;try{board=G.create(level,shapes);}catch{return null;}
  const touch=(p,dx=0,dy=0)=>{for(const [x,y] of cellsOf(p))if(seen&&x+dx>=0&&y+dy>=0&&x+dx<level.columns&&y+dy<level.rows)seen.add(key([x+dx,y+dy]));};
  if(seen)board.snapshot().forEach(p=>touch(p));
  const out=[];
  for(const m of moves){
    const p=board.snapshot().find(q=>q.id===m.pieceId);if(!p)return stop();
    if(m.action==='turn'){if(!board.turn(p.id).ok)return stop();touch(board.snapshot().find(q=>q.id===p.id));out.push(m);continue;}
    const sx=Math.sign(m.dx),sy=Math.sign(m.dy);
    if(m.action==='move'){for(let k=1;k<=Math.abs(m.dx+m.dy);k++)touch(p,sx*k,sy*k);if(!board.move(p.id,m.dx,m.dy).ok)return stop();out.push(m);}
    else{let e=board.exitPath(p.id,sx,sy);if(!e){board.flip();e=board.exitPath(p.id,sx,sy);}if(!e||e.gateId!==m.gateId)return stop();
      for(let k=1;k<=e.distance;k++)touch(p,sx*k,sy*k);if(!board.exit(p.id,sx*e.distance,sy*e.distance).ok)return stop();out.push({...m,dx:sx*e.distance,dy:sy*e.distance});}
    for(const c of board.lifted())seen&&cellsOf(c).forEach(c=>seen.add(key(c)));
  }
  return {board,moves:out};
}
// Sends out whatever is left (the platform's blocks), one reachable exit at a time.
function finish(board,level){
  const moves=[],groups=[],STEPS=[[-1,0],[1,0],[0,-1],[0,1]],solid=new Set([...(level.holes??[]),...(level.posts??[])].map(key));
  while(board.snapshot().length){
    let done=false;
    for(const p of shuffle(board.snapshot())){
      const prev=new Map([['0,0',null]]),queue=[[0,0]];
      for(const [ox,oy] of queue){
        const at={column:p.column+ox,row:p.row+oy};let exit=null;
        for(const [sx,sy] of STEPS){const e=board.exitPath(p.id,sx,sy,at);if(e){exit={e,sx,sy};break;}}
        if(exit){
          const legs=[];for(let k=[ox,oy];prev.get(key(k));k=prev.get(key(k)).from){const {dx,dy}=prev.get(key(k)),l=legs[0];if(l&&Math.sign(l.dx)===dx&&Math.sign(l.dy)===dy){l.dx+=dx;l.dy+=dy;}else legs.unshift({pieceId:p.id,dx,dy,action:'move'});}
          for(const l of legs)if(!board.move(p.id,l.dx,l.dy).ok)return null;
          const {e,sx,sy}=exit,last={pieceId:p.id,dx:sx*e.distance,dy:sy*e.distance,action:'exit',gateId:e.gateId};if(!board.exit(p.id,last.dx,last.dy).ok)return null;
          moves.push(...legs,last);groups.push(legs.length+1);done=true;break;
        }
        for(const [sx,sy] of STEPS){const nx=ox+sx,ny=oy+sy,k=key([nx,ny]);if(prev.has(k))continue;
          if(!cellsOf({...p,column:p.column+nx,row:p.row+ny}).every(([x,y])=>x>=0&&y>=0&&x<level.columns&&y<level.rows&&!solid.has(key([x,y]))&&(board.at(x,y)===null||board.at(x,y)===p.id)))continue;
          prev.set(k,{from:[ox,oy],dx:sx,dy:sy});queue.push([nx,ny]);}
      }
      if(done)break;
    }
    if(!done)return null;
  }
  return {moves,groups};
}
// ----- the changes -----
const extent=(shape,side)=>side==='left'||side==='right'?shapes[shape].rows.length:shapes[shape].rows[0].length;
function widen(level,gate,need){
  const max=gate.side==='left'||gate.side==='right'?level.rows:level.columns,others=level.gates.filter(g=>g!==gate&&g.side===gate.side);
  for(let start=Math.max(0,gate.start+gate.span-need);start<=Math.min(gate.start,max-need);start++)
    if(others.every(g=>start+need<=g.start||start>=g.start+g.span)){gate.start=start;gate.span=need;return true;}
  return false;
}
const GROW={t:{h3:[['t',0,0],['i',0,-1]]},z:{h2:[['z',0,0],['s',-1,0]]},x:{h3:[['x',0,-1]]}};
function grow(entry,kind){
  let searches=0;
  for(const p of shuffle(entry.level.pieces.filter(p=>PLAIN(p)&&GROW[kind][p.shape]))){
    for(const [shape,ox,oy] of shuffle([...GROW[kind][p.shape]])){
      const level=copy(entry.level),q=level.pieces.find(k=>k.id===p.id);Object.assign(q,{shape,column:p.column+ox,row:p.row+oy});
      if(q.column<0||q.row<0)continue;
      const used=entry.replay.moves.filter(m=>m.pieceId===q.id&&m.gateId).map(m=>level.gates.find(g=>g.id===m.gateId));
      if(!used.length||!used.every(g=>extent(shape,g.side)<=g.span||widen(level,g,extent(shape,g.side))))continue;
      const run=play(level,entry.replay.moves);
      if(run&&!run.board.snapshot().length){const replay={...entry.replay,moves:run.moves};if(ok(level,replay)){entry.level=level;entry.replay=replay;return true;}}
      // the old solution no longer fits round the bigger block: search for another
      if(searches++>=4||level.lift)continue;
      try{G.create(level,shapes);const found=solveDrags(level,shapes,{ms:1500});if(!found)continue;const replay={...entry.replay,moves:found.drags.flat()};if(ok(level,replay)){entry.level=level;entry.replay=replay;entry.drags=found.drags.map(d=>d.length);entry.par=found.drags.length;return true;}}catch{}
    }
  }
  return false;
}
function rest(entry,count){
  let added=0;
  for(const g of shuffle(entry.level.gates.filter(g=>!g.swap&&!g.lockId&&!g.opens).map(g=>g.id))){
    const level=copy(entry.level);level.gates.find(k=>k.id===g).rests=true;
    if(ok(level,entry.replay)){entry.level=level;if(++added>=count)break;}
  }
  return added>0;
}
function bomb(entry,count){
  let added=0,at=0;const when=new Map();
  entry.drags.forEach((n,drag)=>{for(const m of entry.replay.moves.slice(at,at+n))if(m.action==='exit')when.set(m.pieceId,(drag+1)/entry.drags.length);at+=n;});
  for(const p of shuffle(entry.level.pieces.filter(p=>PLAIN(p)&&!p.lifted&&when.get(p.id)>.2&&when.get(p.id)<.8))){
    const t=entry.level.countdownSeconds;p.fuse=Math.max(30,Math.min(t-5,Math.round(t*when.get(p.id))+20));if(++added>=count)break;
  }
  return added>0;
}
const KINDS=['o','h2','v2','h2','v2','a','b','c','d','h3','v3'];
function lift(entry,n,size,must){
  const L=entry.level;if(L.crates||L.button||L.dark||L.lift)return false;
  const colors=[...new Set(L.gates.filter(g=>!g.swap&&!g.lockId&&!g.opens).map(g=>g.color))];if(colors.length<2)return false;
  const kinds=[...KINDS,...(n>=FROM.t?['t','i']:[]),...(n>=FROM.z?['z','s']:[]),...(n>=FROM.x?['x']:[])];
  const taken=new Set([...(L.posts??[]),...(L.holes??[]),...(L.pots??[]).map(p=>[p.column,p.row]),...(L.ratchets??[]).map(p=>[p.column,p.row])].map(key));
  const start=new Set(L.pieces.flatMap(p=>cellsOf(p).map(key)));
  // When each square is last stood on as the board is solved: a platform must not clear until late, or its blocks would be in the way.
  const last=new Map();{const board=G.create(L,shapes);let step=0;const note=()=>{for(const p of board.snapshot())for(const c of cellsOf(p))last.set(key(c),step);};note();
    for(const m of entry.replay.moves){step++;if(m.action==='turn')board.turn(m.pieceId);else if(m.action==='move')board.move(m.pieceId,m.dx,m.dy);else{if(!board.exitPath(m.pieceId,Math.sign(m.dx),Math.sign(m.dy)))board.flip();board.exit(m.pieceId,m.dx,m.dy);}note();}}
  const rects=[];
  for(let width=3;width<=Math.min(5,L.columns-1);width++)for(let height=2;height<=3;height++)for(let column=0;column+width<=L.columns;column++)for(let row=0;row+height<=L.rows;row++){
    const floor=[];for(let x=column;x<column+width;x++)for(let y=row;y<row+height;y++)floor.push(key([x,y]));
    if(floor.some(c=>taken.has(c))||floor.filter(c=>start.has(c)).length<3)continue;
    rects.push({column,row,width,height,clear:Math.max(...floor.map(c=>last.get(c)??0))});
  }
  shuffle(rects).sort((a,b)=>b.clear-a.clear);
  for(const rect of rects.slice(0,80)){
    const {column,row,width,height}=rect;
    const level=copy(L),used=new Set(),add=[];level.lift={column,row,width,height};
    for(let k=0;k<300&&add.length<size;k++){
      const shape=must&&!add.length?{t:'t',z:'z',x:'x'}[must]:kinds[int(0,kinds.length-1)],w=shapes[shape].rows[0].length,h=shapes[shape].rows.length;if(w>width||h>height)continue;
      const p={id:'p'+(L.pieces.length+add.length+1),shape,color:colors[int(0,colors.length-1)],column:column+int(0,width-w),row:row+int(0,height-h),lifted:true},cells=cellsOf(p).map(key);
      if(cells.some(c=>used.has(c))||used.size+cells.length>width*height-1)continue;cells.forEach(c=>used.add(c));add.push(p);
    }
    if(add.length<3||must&&!add.some(p=>p.shape===must))continue;level.pieces.push(...add);
    const run=play(level,entry.replay.moves,null,true);if(!run)continue;
    const more=finish(run.board,level);if(!more||run.board.lifted().length)continue;
    const replay={...entry.replay,moves:[...run.moves,...more.moves]};if(!ok(level,replay))continue;
    // the drags: the old ones as far as they ran, then one for each block sent out afterwards
    const drags=[];let left=run.moves.length;for(const n of entry.drags){if(left<=0)break;drags.push(Math.min(n,left));left-=n;}
    entry.level=level;entry.replay=replay;entry.drags=[...drags,...more.groups];entry.par=entry.drags.length;level.countdownSeconds+=add.length*5;return true;
  }
  return false;
}
// Cuts squares no block ever needs out of the board's edge, corners first, so boards stop all being oblongs.
function shape(entry,most){
  const L=entry.level,seen=new Set();if(!play(L,entry.replay.moves,seen))return false;
  const fixed=new Set([...(L.posts??[]),...(L.barriers??[]),...[...(L.pots??[]),...(L.ratchets??[]),...(L.button?[L.button]:[])].map(p=>[p.column,p.row])].map(key));
  for(const c of L.crates??[])for(let x=c.column;x<c.column+c.width;x++)for(let y=c.row;y<c.row+c.height;y++)fixed.add(key([x,y]));
  if(L.lift)for(let x=L.lift.column;x<L.lift.column+L.lift.width;x++)for(let y=L.lift.row;y<L.lift.row+L.lift.height;y++)fixed.add(key([x,y]));
  for(const g of L.gates)for(let i=g.start;i<g.start+g.span;i++)fixed.add(key(g.side==='left'?[0,i]:g.side==='right'?[L.columns-1,i]:g.side==='top'?[i,0]:[i,L.rows-1]));
  const holes=[],has=new Set();
  const rim=(x,y)=>x===0||y===0||x===L.columns-1||y===L.rows-1||[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>has.has(key([x+a,y+b])));
  const corner=(x,y)=>Math.min(x,L.columns-1-x)+Math.min(y,L.rows-1-y);
  const all=[];for(let x=0;x<L.columns;x++)for(let y=0;y<L.rows;y++)if(!seen.has(key([x,y]))&&!fixed.has(key([x,y])))all.push([x,y]);
  shuffle(all).sort((a,b)=>corner(...a)-corner(...b));
  for(let grew=true;grew&&holes.length<most;){grew=false;for(const [x,y] of all){if(holes.length>=most)break;if(has.has(key([x,y]))||!rim(x,y))continue;holes.push([x,y]);has.add(key([x,y]));grew=true;}}
  if(holes.length<2)return false;
  const level={...copy(L),holes};if(!ok(level,entry.replay))return false;entry.level=level;return true;
}
// Ice and crates must be earned: three blocks out where the board allows it, never fewer than two. Failing both, the ice or crate goes.
function earn(entry){
  const low=l=>l.pieces.some(p=>p.thaw&&p.thaw<3)||(l.crates??[]).some(c=>c.open<3);if(!low(entry.level))return false;
  const raise=(l,to)=>{for(const p of l.pieces)if(p.thaw&&p.thaw<to)p.thaw=to;for(const c of l.crates??[])if(c.open<to)c.open=to;return l;};
  const take=(level,replay,drags)=>{const more=drags?Math.max(0,drags.length-entry.par):0;if(drags){entry.drags=drags;entry.par=drags.length;}level.countdownSeconds+=more*4;entry.level=level;entry.replay=replay;};
  for(const to of [3,2]){
    const level=raise(copy(entry.level),to);let run=play(level,entry.replay.moves);
    if(run&&!run.board.snapshot().length){const replay={...entry.replay,moves:run.moves};if(ok(level,replay)){take(level,replay);return true;}}
    try{G.create(level,shapes);const found=solveDrags(level,shapes,{ms:to===3?2500:5000});if(!found)continue;const replay={...entry.replay,moves:found.drags.flat()};if(ok(level,replay)){take(level,replay,found.drags.map(d=>d.length));return true;}}catch{}
  }
  const level=copy(entry.level);for(const p of level.pieces)if(p.thaw<3)delete p.thaw;
  if(level.crates){const gone=level.crates.filter(c=>c.open<3);level.crates=level.crates.filter(c=>c.open>=3);if(!level.crates.length)delete level.crates;for(const p of level.pieces)if(gone.some(c=>c.id===p.crate))delete p.crate;}
  const run=play(level,entry.replay.moves);if(run&&!run.board.snapshot().length){const replay={...entry.replay,moves:run.moves};if(ok(level,replay)){take(level,replay);return true;}}
  const found=solveDrags(level,shapes,{ms:8000}),replay=found&&{...entry.replay,moves:found.drags.flat()};if(replay&&ok(level,replay)){take(level,replay,found.drags.map(d=>d.length));return true;}
  throw Error('level '+entry.level.number+' still has ice or a crate that opens too soon');
}
function enrich(n,stored){
  seed=(n*7919+13)%2147483646+1;for(let i=0;i<5;i++)rand();
  const e=copy(stored),has=[],due=(kind,every)=>n===FROM[kind]||(n>FROM[kind]&&every);
  const tried=(kind,f)=>{if(f())has.push(kind);};
  const earned=earn(e);
  if(due('t',n%3===0))tried('t',()=>{if(!grow(e,'t'))return false;if(n>=200)grow(e,'t');return true;});
  if(due('z',n%4===1))tried('z',()=>grow(e,'z')||n>=FROM.lift&&lift(e,n,4,'z'));
  if(due('x',n%5===2))tried('x',()=>grow(e,'x')||lift(e,n,4,'x'));
  if(due('lift',n%6===4))tried('lift',()=>lift(e,n,Math.min(7,4+Math.floor(n/250))));
  if(due('rest',n%3===2))tried('rest',()=>rest(e,n>150?2:1));
  if(due('bomb',n%4===3))tried('bomb',()=>bomb(e,n>300&&n%8===7?2:1));
  if(n>=FROM.shape&&(n===FROM.shape||n%3!==2))tried('shape',()=>shape(e,n<50?6:10));
  return has.length||earned?{entry:{...e,has},has}:{entry:null,has};
}
module.exports={enrich,FROM};
// node tools/enrich.cjs from to step  (levels from, from+step, …)   then: node tools/enrich.cjs news
const dir=path.join(root,'content/extras');
if(require.main===module&&process.argv[2]==='news'){ // the first level to have each new thing says so
  const seen=new Set();
  for(const name of fs.readdirSync(dir).sort((a,b)=>parseInt(a)-parseInt(b))){
    const e=JSON.parse(fs.readFileSync(path.join(dir,name))),has=e.level.lift?['lift',...e.has.filter(k=>k!=='lift')]:e.has,first=has.find(k=>!seen.has(k));e.has=has;if(first)seen.add(first);
    e.news=first??null;fs.writeFileSync(path.join(dir,name),JSON.stringify(e)+'\n');if(first)console.log(first,'first on level',parseInt(name));
  }
}else if(require.main===module&&process.argv[2]==='daily'){ // the daily puzzles keep the same rule about ice and crates
  const days=path.join(root,'content/daily');let changed=0;
  for(const name of fs.readdirSync(days).filter(f=>/^\d+\.json$/.test(f))){const e=JSON.parse(fs.readFileSync(path.join(days,name)));if(earn(e)){changed++;fs.writeFileSync(path.join(days,name),JSON.stringify(e)+'\n');}}
  console.log('daily',changed);
}else if(require.main===module){
  const [from=1,to=1000,step=1]=process.argv.slice(2).map(Number),count={};fs.mkdirSync(dir,{recursive:true});
  for(let n=from;n<=to;n+=step){ // levels 1-9 only get the ice and crate rule
    const name=String(n).padStart(3,'0')+'.json',r=enrich(n,JSON.parse(fs.readFileSync(path.join(root,'content/campaign',name))));
    if(!r.entry)continue;
    if(!ok(r.entry.level,r.entry.replay))throw Error('level '+n+' does not play through');
    for(const k of r.has)count[k]=(count[k]??0)+1;fs.writeFileSync(path.join(dir,name),JSON.stringify(r.entry)+'\n');
  }
  console.log(from,JSON.stringify(count));
}
