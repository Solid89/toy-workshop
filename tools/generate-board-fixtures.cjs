// Deterministic reverse-construction of three engineering fixtures only.
// This is NOT a campaign generator, difficulty solver or proof of optimality.
const fs=require('node:fs');
const geo=require(process.cwd()+'/geometry.js');
const {verifyReplay}=require(process.cwd()+'/tools/replay.cjs');
const cat=require(process.cwd()+'/content/catalog.json');
const shapes=Object.fromEntries(cat.shapes.map(s=>[s.id,{...s,cells:s.rows.flatMap((r,y)=>[...r].flatMap((c,x)=>c==='X'?[[x,y]]:[]))}]));
const specs=[
 {columns:6,rows:6,number:6,count:10,countdownSeconds:85,gates:[['top',1,2,'orange'],['top',3,2,'red'],['right',1,3,'yellow'],['bottom',2,3,'red'],['left',1,2,'yellow'],['left',3,2,'orange']]},
 {columns:7,rows:8,number:18,count:16,countdownSeconds:115,gates:[['top',1,3,'yellow'],['right',1,2,'red'],['right',3,3,'orange'],['bottom',1,3,'orange'],['bottom',4,2,'yellow'],['left',2,3,'red']]},
 {columns:9,rows:9,number:36,count:23,countdownSeconds:160,gates:[['top',1,3,'red'],['top',4,3,'orange'],['right',2,3,'yellow'],['right',5,2,'red'],['bottom',1,3,'yellow'],['bottom',5,3,'orange'],['left',2,3,'orange'],['left',5,2,'yellow']]}
];
const directions={top:[0,-1],right:[1,0],bottom:[0,1],left:[-1,0]};
const dirs=Object.values(directions);
function gen(spec,seed){
 let state=seed;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;};
 const {columns,rows,number,count,countdownSeconds}=spec;
 const id='fixture-'+columns+'x'+rows;
 const gates=spec.gates.map(([side,start,span,color])=>({id:color+'-'+side,side,start,span,color}));
 const level={schemaVersion:1,id,world:'toy-workshop',number,columns,rows,countdownSeconds,pieces:[],gates};
 const reverse=[];
 const create=pieces=>geo.create({...level,pieces},shapes);
 const occupancy=piece=>geo.occupiedCells(piece,shapes);
 const canExit=(engine,p)=>dirs.some(([dx,dy])=>engine.exitPath(p.id,dx,dy));
 function shuffle(avoid=null){
   const engine=create(level.pieces),candidates=[];
   for(const p of level.pieces){
     // Prefer pieces with immediately available gates; undoing this deliberately
     // introduces a repositioning requirement and frees injection lanes.
     const direct=canExit(engine,p);
     for(const [sx,sy] of dirs)for(let d=1;d<Math.max(columns,rows);d++){
       if(!engine.inspect(p.id,sx*d,sy*d).ok)break;
       const moved={...p,column:p.column+sx*d,row:p.row+sy*d};
       const future=level.pieces.map(q=>q.id===p.id?moved:q);
       const next=create(future),blocked=!canExit(next,moved);
       if(reverse.at(-1)?.pieceId===p.id&&reverse.at(-1)?.action==='move')continue;
       const central=1-(Math.abs(moved.column-(columns-1)/2)+Math.abs(moved.row-(rows-1)/2))/(columns+rows);
       candidates.push({p,moved,dx:sx*d,dy:sy*d,score:rand()*5+(direct&&blocked?4:0)+(p.id===avoid?-.5:0)+central});
     }
   }
   if(!candidates.length)return false;
   candidates.sort((a,b)=>b.score-a.score);
   const {p,moved,dx,dy}=candidates[0];
   level.pieces=level.pieces.map(q=>q.id===p.id?moved:q);
   reverse.push({pieceId:p.id,dx:-dx,dy:-dy,action:'move'});
   return true;
 }
 for(let i=0;i<count;i++){
   let inserted=false;
   for(let extra=0;extra<4&&!inserted;extra++){
     const engine=create(level.pieces),candidates=[];
     for(const g of gates){
       const [sx,sy]=directions[g.side];
       for(const shape of Object.values(shapes)){
         const w=shape.rows[0].length,h=shape.rows.length;
         if((sx?h:w)>g.span)continue;
         for(let y=0;y<=rows-h;y++)for(let x=0;x<=columns-w;x++){
           const low=sx?y:x,high=low+(sx?h:w);
           if(low<g.start||high>g.start+g.span)continue;
           const p={id:'piece-'+String(i+1).padStart(2,'0'),shape:shape.id,color:g.color,column:x,row:y};
           if(occupancy(p).some(([cx,cy])=>engine.at(cx,cy)))continue;
           const e=create([...level.pieces,p]),path=e.exitPath(p.id,sx,sy);
           if(!path||path.gateId!==g.id)continue;
           const used=level.pieces.filter(q=>q.shape===shape.id).length,usedColor=level.pieces.filter(q=>q.color===g.color).length;
           const size=shape.cells.length;
           // Prefer varied geometry and meaningful long swept routes; taper piece
           // size late so smaller maneuvering gaps remain feasible.
           const score=rand()*6+path.distance*.60+size*(i<count*.62?1.2:.2)-used*.7-usedColor*.2;
           candidates.push({p,path,sx,sy,score});
         }
       }
     }
     if(candidates.length){
       candidates.sort((a,b)=>b.score-a.score);
       const {p,path,sx,sy}=candidates[0];
       level.pieces.push(p);reverse.push({pieceId:p.id,dx:sx*path.distance,dy:sy*path.distance,action:'exit',gateId:path.gateId});inserted=true;
       // Add a single useful reverse maneuver between arrivals. More than one
       // only on some early pieces or when the insertion lanes need freeing.
       if(i<count-1&&rand()<.90)shuffle();
     }else if(!shuffle())break;
   }
   if(!inserted)break;
 }
 for(let i=0;i<3;i++)shuffle();
 const replay={schemaVersion:1,levelId:id,moves:reverse.reverse()};
 const e=create(level.pieces),direct=level.pieces.filter(p=>canExit(e,p)).length,occupied=level.pieces.reduce((acc,p)=>acc+occupancy(p).length,0);
 const result=verifyReplay(level,shapes,replay);
 if(!result.ok)throw Error(JSON.stringify(result));
 const score=level.pieces.length*30 -Math.abs(occupied-columns*rows*(columns===6?.72:columns===7?.74:.76))*.9-direct*5+(new Set(level.pieces.map(p=>p.shape)).size)*2;
 return {level,replay,direct,occupied,score,seed};
}
for(const spec of specs){
 let best=null;
 for(let seed=1;seed<=22;seed++){
   const out=gen(spec,seed);
   if(!best||out.score>best.score)best=out;
 }
 const {level,replay,direct,occupied,seed}=best;
 // Remove provably unnecessary same-piece detours if the shortened exact
 // certificate still passes the real drag engine. No optimality claim.
 let changed=true;
 while(changed){
  changed=false;
  const moves=replay.moves;
  outer:for(let i=0;i<moves.length;i++){
   if(moves[i].action!=='move')continue;
   for(let j=i+1;j<moves.length;j++){
    if(moves[j].pieceId!==moves[i].pieceId)continue;
    const first=moves[i],second=moves[j];
    if((first.dx===0)!==(second.dx===0))break;
    const sum={...second,dx:first.dx+second.dx,dy:first.dy+second.dy};
    for(const at of [i,j]){
     const shorter=moves.flatMap((m,k)=>k===i||k===j?(k===at&&(sum.dx||sum.dy)?[sum]:[]):[m]);
     const candidate={...replay,moves:shorter};
     if(verifyReplay(level,shapes,candidate).ok){replay.moves=shorter;changed=true;break outer;}
    }
    break;
   }
  }
 }

 console.log(level.id,level.pieces.length,occupied+'/'+level.columns*level.rows,'moves',replay.moves.length,'direct',direct,'seed',seed);
 fs.writeFileSync('content/fixtures/'+level.id+'.json',JSON.stringify(level,null,2)+'\n');
 fs.writeFileSync('content/fixture-solutions/'+level.id+'.json',JSON.stringify(replay,null,2)+'\n');
}
