/* Best-first search. solve() works in straight slides; solveDrags() in whole free drags, as played
   (one drag may turn any number of corners and leave through a gate), so its count is the par shown.
   Fast mirror of geometry.js rules; every result is re-verified with the real engine. */
const SIDE={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]};
const ALLOW={horizontal:['left','right'],vertical:['top','bottom'],left:['left'],right:['right'],up:['top'],down:['bottom']};
function solve(level,shapes,{cap=40000,weight=3,drags=false,ms=Infinity}={}){
  const C=level.columns,R=level.rows,N=level.pieces.length,crates=level.crates??[];
  const P=level.pieces.map(p=>({...p,m:shapes[p.shape].cells}));
  const crateOpen=p=>p.crate?crates.find(c=>c.id===p.crate).open:0;
  P.forEach(p=>{p.need=Math.max(p.thaw??0,crateOpen(p));p.w=Math.max(...p.m.map(c=>c[0]))+1;p.h=Math.max(...p.m.map(c=>c[1]))+1;});
  const keyOwner={};P.forEach((p,i)=>{if(p.keyId)keyOwner[p.keyId]=i;});
  const driver={};P.forEach((p,i)=>{if(p.driver)driver[p.color]=i;});
  // state: position per piece (-1 gone), then peeled flag per piece
  const start=new Int16Array(2*N);P.forEach((p,i)=>start[i]=p.row*C+p.column);
  const grid=new Int8Array(C*R);let gone=0; // blocks that have left in the state last read by info()
  function info(s){
    let exits=0;grid.fill(0);
    for(let i=0;i<N;i++){if(s[i]<0){exits++;continue;}const x=s[i]%C,y=(s[i]/C)|0;for(const [a,b] of P[i].m)grid[(y+b)*C+x+a]=i+1;}
    for(const c of crates)if(c.open>exits)for(let y=c.row;y<c.row+c.height;y++)for(let x=c.column;x<c.column+c.width;x++)if(!grid[y*C+x])grid[y*C+x]=-1;
    return gone=exits;
  }
  const color=(s,i)=>s[N+i]?P[i].inner:P[i].color;
  const stuck=(s,i,exits)=>{const p=P[i];return exits<p.need||(p.lockId&&s[keyOwner[p.lockId]]>=0)||(p.screwed&&s[driver[p.color]]>=0);};
  const free=(i,x,y)=>{for(const [a,b] of P[i].m){const X=x+a,Y=y+b;if(X<0||Y<0||X>=C||Y>=R)return false;const v=grid[Y*C+X];if(v&&v!==i+1)return false;}return true;};
  function exitAt(s,i,side){
    const p=P[i];if(p.movement&&!ALLOW[p.movement].includes(side))return null;
    const x=s[i]%C,y=(s[i]/C)|0,[sx,sy]=SIDE[side],col=color(s,i);
    const lo=sx?y:x,hi=lo+(sx?p.h:p.w);
    const gate=level.gates.find(g=>g.side===side&&g.color===col&&(g.opens??0)<=gone&&lo>=g.start&&hi<=g.start+g.span);
    if(!gate)return null;
    const dist=sx<0?x+p.w:sx>0?C-x:sy<0?y+p.h:R-y;
    let real=0;for(const [a,b] of p.m)real=Math.max(real,sx<0?x+a+1:sx>0?C-x-a:sy<0?y+b+1:R-y-b);
    void dist;
    for(let k=1;k<=real;k++)for(const [a,b] of p.m){const X=x+a+sx*k,Y=y+b+sy*k;if(X<0||Y<0||X>=C||Y>=R)continue;const v=grid[Y*C+X];if(v&&v!==i+1)return null;}
    return {gate,dist:real,sx,sy};
  }
  function apply(s,i,e){
    const n=s.slice(),move={pieceId:P[i].id,dx:e.sx*e.dist,dy:e.sy*e.dist,gateId:e.gate.id};
    if(P[i].inner&&!s[N+i]){ // the shell peels and the block stays against that wall
      const x=s[i]%C,y=(s[i]/C)|0;const steps=Math.min(...P[i].m.map(([a,b])=>e.sx<0?x+a:e.sx>0?C-1-x-a:e.sy<0?y+b:R-1-y-b));
      n[i]=s[i]+e.sy*steps*C+e.sx*steps;n[N+i]=1;move.action='peel';
    }else{n[i]=-1;move.action='exit';}
    return [n,move];
  }
  // Removing a block only ever frees space, so take every standing exit at once.
  function settle(s,path){
    for(;;){
      const exits=info(s);let found=false;
      for(let i=0;i<N&&!found;i++){
        if(s[i]<0||stuck(s,i,exits)||(P[i].inner&&!s[N+i]))continue;
        for(const side in SIDE){const e=exitAt(s,i,side);if(e){const [n,m]=apply(s,i,e);s=n;path.push(m);found=true;break;}}
      }
      if(!found)return s;
    }
  }
  // Every cell one held block can be carried to, with the straight legs that get it there.
  function reach(s,i){
    const from=s[i],prev=new Map([[from,null]]),queue=[from];
    for(let q=0;q<queue.length;q++){const x=queue[q]%C,y=(queue[q]/C)|0;
      for(const side in SIDE){if(P[i].movement&&!ALLOW[P[i].movement].includes(side))continue;
        const [sx,sy]=SIDE[side],to=(y+sy)*C+x+sx;if(x+sx<0||x+sx>=C||prev.has(to)||!free(i,x+sx,y+sy))continue;prev.set(to,[queue[q],sx,sy]);queue.push(to);}}
    const legs=to=>{const out=[];for(let at=to;prev.get(at);at=prev.get(at)[0]){const [,dx,dy]=prev.get(at),l=out[0];
      if(l&&Math.sign(l.dx)===dx&&Math.sign(l.dy)===dy){l.dx+=dx;l.dy+=dy;}else out.unshift({pieceId:P[i].id,dx,dy,action:'move'});}return out;};
    return {cells:queue,legs};
  }
  function leave(s,i){ // carry the block to any gate it can reach
    const {cells,legs}=reach(s,i),t=s.slice();
    for(const c of cells){t[i]=c;for(const side in SIDE){const e=exitAt(t,i,side);if(e){const [n,m]=apply(t,i,e);return [n,[...legs(c),m]];}}}
    return null;
  }
  function settleDrags(s,path){
    for(;;){const exits=info(s);let hit=null;
      for(let i=0;i<N&&!hit;i++)if(s[i]>=0&&!stuck(s,i,exits)&&!(P[i].inner&&!s[N+i]))hit=leave(s,i);
      if(!hit)return s;s=hit[0];path.push(hit[1]);}
  }
  const heap=[];const push=(f,v)=>{heap.push([f,v]);let c=heap.length-1;while(c){const q=(c-1)>>1;if(heap[q][0]<=heap[c][0])break;[heap[q],heap[c]]=[heap[c],heap[q]];c=q;}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let c=0;for(;;){let l=2*c+1,m=c;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(l+1<heap.length&&heap[l+1][0]<heap[m][0])m=l+1;if(m===c)break;[heap[m],heap[c]]=[heap[c],heap[m]];c=m;}}return top[1];};
  const remaining=s=>{let r=0;for(let i=0;i<N;i++)if(s[i]>=0)r+=P[i].inner&&!s[N+i]?2:1;return r;};
  const seen=new Set();
  const add=(s,moves,slides)=>{const k=s.join();if(seen.has(k))return;seen.add(k);push(moves.length+weight*remaining(s),{s,moves,slides});};
  const calm=drags?settleDrags:settle;
  let gift=0;{const path=[];add(calm(start,path),path,0);gift=path.length;} // gift: blocks that can simply leave before anything must make way
  let nodes=0;const t0=Date.now();
  while(heap.length&&nodes++<cap&&Date.now()-t0<ms){
    const {s,moves,slides}=pop();
    if(!remaining(s))return {moves,slides,nodes,gift};
    const exits=info(s),next=[];
    for(let i=0;i<N;i++){
      if(s[i]<0||stuck(s,i,exits))continue;
      if(drags){
        if(P[i].inner&&!s[N+i]){const e=leave(s,i);if(e)next.push([...e,0]);}
        const {cells,legs}=reach(s,i);for(const c of cells)if(c!==s[i]){const n=s.slice();n[i]=c;next.push([n,legs(c),1]);}
        continue;
      }
      const x=s[i]%C,y=(s[i]/C)|0;
      for(const side in SIDE){
        if(P[i].movement&&!ALLOW[P[i].movement].includes(side))continue;
        if(P[i].inner&&!s[N+i]){const e=exitAt(s,i,side);if(e)next.push([...apply(s,i,e),0]);}
        const [sx,sy]=SIDE[side];
        for(let k=1;free(i,x+sx*k,y+sy*k);k++){const n=s.slice();n[i]=(y+sy*k)*C+x+sx*k;next.push([n,{pieceId:P[i].id,dx:sx*k,dy:sy*k,action:'move'},1]);}
      }
    }
    for(const [n,m,sl] of next){const path=[...moves,m];add(calm(n,path),path,slides+sl);}
  }
  return drags&&heap.length?{moves:null,bound:weight===1?heap[0][0]:0}:null;
}
// Fewest drags. `proven` is true when the exhaustive search finished, so no shorter solution exists.
function solveDrags(level,shapes,{ms=6000,worth=0}={}){
  // `worth`: give up at once when even the first rough solution is already this easy
  const floor=level.pieces.length+level.pieces.filter(p=>p.inner).length;
  let best=null;for(const weight of [3,1.5]){if(best&&best.moves.length-floor<worth)return null;const r=solve(level,shapes,{drags:true,weight,cap:Infinity,ms:ms/6});if(r?.moves&&(!best||r.moves.length<best.moves.length))best=r;}
  const least=level.pieces.length+level.pieces.filter(p=>p.inner).length;
  if(!best)return null;
  if(best.moves.length===least)return {drags:best.moves,proven:true,least,bound:least,gift:best.gift};
  const exact=solve(level,shapes,{drags:true,weight:1,cap:Infinity,ms});
  if(exact?.moves)return {drags:exact.moves,proven:true,least,bound:exact.moves.length,gift:exact.gift};
  return {drags:best.moves,proven:false,least,bound:Math.max(least,exact?.bound??0),gift:best.gift};
}
module.exports={solve,solveDrags};
