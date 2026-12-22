/* Breadth-first shortest solution on packed states. One move = one drag: any
   rotation or one ring step. tests/circular.test.cjs replays it on the real engine.
   Supports one key and lock pair. */
const c=require('../circular.js');
function solve({rings,sectors,pieces,gates}){
  const n=pieces.length,gone=rings*sectors,base=gone+1,total=base**n*2;
  const lock=pieces.findIndex(p=>p.lockId),key=pieces.findIndex(p=>p.keyId);
  const bits=pieces.map(p=>Array.from({length:sectors},(_,s)=>{let m=0;for(let i=0;i<p.span;i++)m|=1<<((s+i)%sectors);return m;}));
  const exit=pieces.map(p=>Array.from({length:sectors},(_,s)=>gates.some(g=>g.color===p.color&&(s-g.start+sectors)%sectors+p.span<=g.span)));
  const weight=pieces.map((_,i)=>base**i),parent=new Int32Array(total).fill(-1),queue=new Int32Array(total);
  const start=pieces.reduce((a,p,i)=>a+(p.ring*sectors+p.start)*weight[i],0);
  parent[start]=start;queue[0]=start;
  const at=new Array(n),ring=new Int32Array(rings);
  for(let head=0,tail=1;head<tail;head++){
    const state=queue[head],open=state>=total/2?1:0,code=state%(total/2);
    ring.fill(0);
    for(let i=0;i<n;i++){const v=at[i]=Math.floor(code/weight[i])%base;if(v<gone)ring[Math.floor(v/sectors)]|=bits[i][v%sectors];}
    for(let i=0;i<n;i++){
      const v=at[i];if(v===gone||i===lock&&!open)continue;
      const r=Math.floor(v/sectors),s=v%sectors,others=ring[r]&~bits[i][s],next=[];
      for(const d of [1,-1])for(let k=1;k<sectors;k++){const t=(s+d*k+sectors)%sectors;if(bits[i][t]&others)break;next.push(r*sectors+t);}
      for(const q of [r-1,r+1])if(q>=0&&q<rings&&!(ring[q]&bits[i][s]))next.push(q*sectors+s);
      if(r===rings-1&&exit[i][s]&&!((i===key||i===lock)&&!open))next.push(gone);
      for(const w of next){
        let o=open;
        if(!o&&i===key&&w<gone){const l=at[lock];if(w%sectors===l%sectors&&Math.floor(w/sectors)<Math.floor(l/sectors))o=1;}
        const moved=code+(w-v)*weight[i],id=moved+o*total/2;
        if(parent[id]>=0)continue;
        parent[id]=state;queue[tail++]=id;
        if(moved===total/2-1){
          const path=[id];while(path[0]!==start)path.unshift(parent[path[0]]);
          return path.slice(1).map((now,j)=>{
            const a=path[j]%(total/2),b=now%(total/2);
            const x=weight.findIndex(m=>Math.floor(a/m)%base!==Math.floor(b/m)%base);
            const from=Math.floor(a/weight[x])%base,to=Math.floor(b/weight[x])%base,p=pieces[x];
            if(to===gone)return {id:p.id,ring:1};
            const dr=Math.floor(to/sectors)-Math.floor(from/sectors);
            if(dr)return {id:p.id,ring:dr};
            // Recover the unobstructed turn direction.
            const board=c.create({rings,sectors,gates,pieces:pieces.map((q,y)=>({...q,ring:Math.floor(Math.floor(a/weight[y])%base/sectors),start:(Math.floor(a/weight[y])%base)%sectors,y})).filter(q=>Math.floor(a/weight[q.y])%base!==gone).map(({y,...q})=>path[j]>=total/2?(({keyId,lockId,...rest})=>rest)(q):q)});
            let turn=(to%sectors-from%sectors+sectors)%sectors;
            if(turn>board.free(p.id,1))turn-=sectors;
            return {id:p.id,turn};
          });
        }
      }
    }
  }
  return null;
}
module.exports=solve;
if(require.main===module){const r=solve(c.puzzle);console.log(r&&r.length,JSON.stringify(r));if(r)require('fs').writeFileSync(__dirname+'/../content/ring-solution.json',JSON.stringify(r));}
