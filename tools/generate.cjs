/* Builds content/campaign.json: 100 original boards, each with a solution replayed by the real engine.
   The search is time-limited, so the stored JSON files, not this script, are the campaign. Usage: node tools/generate.cjs [first last]  (writes content/campaign/NNN.json) */
const fs=require('node:fs'),path=require('node:path');
const geometry=require('../geometry.js'),{verifyReplay}=require('./replay.cjs'),{solve,solveDrags}=require('./solver.cjs');
const root=path.resolve(__dirname,'..');
const shapes=require('./shapes.cjs'),MASKS=Object.fromEntries(Object.entries(shapes).map(([k,v])=>[k,v.rows]));
const COLORS=['red','yellow','blue','green','orange','purple','cyan'],SIDES=['left','right','top','bottom'];
let seed=1;const rand=()=>(seed=(seed*48271)%2147483647)/2147483647;
const int=(a,b)=>a+Math.floor(rand()*(b-a+1)),pick=a=>a[Math.floor(rand()*a.length)];
const INTRO={21:'arrows',26:'ice',33:'crate',39:'screw',51:'keys',61:'shell'};
function mechanics(n){
  if(n<21)return [];if(n<26)return ['arrows'];if(n<33)return n%3?['ice']:['ice','arrows'];
  if(n<39)return n%3?['crate']:['crate','ice'];if(n<46)return n%3?['screw']:['screw','arrows'];
  if(n<=50)return [pick(['arrows','ice']),pick(['crate','screw'])];
  if(n<61)return n%4?['keys']:['keys','ice'];if(n<71)return n%3?['shell']:['shell','keys'];
  if(n<81)return ['keys','screw'];if(n<91)return ['crate',pick(['arrows','shell'])];
  return ['keys',pick(['ice','screw']),pick(['shell','arrows','crate'])];
}
// Difficulty curve: board, block count and how many non-exit drags the best solution needs.
function plan(n){
  const size=n<=5?6:n<=15?int(6,7):n<=30?int(7,8):n<=50?int(8,9):n<=75?int(7,9):int(8,9);
  const t=n<=50?(n-1)/49:.35+.65*(n-51)/49,relief=n%5===1&&n>5,intro=INTRO[n];
  let count=Math.round(3+t*11+(size-6)*.6),slides=Math.floor(t*5.4)+(n>5?1:0);
  if(n<=3){count=2+n;slides=n===3?1:0;}
  if(relief||intro){slides=Math.max(1,slides-2);count=Math.max(4,count-2);}
  return {size,count:Math.min(count,Math.floor(size*size/4.2)),slides};
}
function layout(n){
  const {size,count}=plan(n),C=size,R=size,used=new Set(),pieces=[];
  const kinds=n<=3?['o','h2','v2']:n<=8?['o','h2','v2','a','b','h3','v3']:['o','h2','v2','h3','v3','a','b','c','d','q','a','c','h2','v2'];
  const palette=COLORS.slice(0,n<=3?3:n<=15?4:n<=40?5:6);
  for(let tries=0;pieces.length<count&&tries<600;tries++){
    const shape=pick(kinds),column=int(0,C-shapes[shape].rows[0].length),row=int(0,R-shapes[shape].rows.length);
    const cells=shapes[shape].cells.map(([x,y])=>(y+row)*C+x+column);
    if(cells.some(c=>used.has(c)))continue;cells.forEach(c=>used.add(c));
    pieces.push({id:'p'+(pieces.length+1),shape,color:n<=3?palette[pieces.length%palette.length]:pick(palette),column,row});
  }
  const mech=mechanics(n),extra={};
  const some=()=>pick(pieces.filter(p=>!p.keyId&&!p.lockId&&!p.thaw&&!p.crate&&!p.driver&&!p.screwed&&!p.inner&&!p.movement));
  for(const m of mech){
    if(m==='arrows')for(let i=int(1,3);i;i--){const p=some();if(p)p.movement=pick(['horizontal','vertical','horizontal','vertical','left','right','up','down']);}
    if(m==='ice')for(let i=int(1,n>40?3:2);i;i--){const p=some();if(p)p.thaw=int(1,Math.min(4,pieces.length-3));}
    if(m==='keys')for(let i=1;i<=(n>80?2:1);i++){const a=some();if(!a)continue;a.keyId='k'+i;const b=some();if(!b){delete a.keyId;continue;}b.lockId='k'+i;}
    if(m==='screw'){const c=pick(palette.filter(c=>pieces.filter(p=>p.color===c&&!p.keyId&&!p.lockId&&!p.inner).length>=2));
      if(c){const [a,b]=pieces.filter(p=>p.color===c&&!p.keyId&&!p.lockId&&!p.inner).sort(()=>rand()-.5);a.driver=true;b.screwed=true;delete b.movement;}}
    if(m==='shell')for(let i=int(1,n>80?3:2);i;i--){const p=some();if(p){p.inner=pick(palette.filter(c=>c!==p.color));}}
    if(m==='crate'){
      for(let t=0;t<80;t++){
        const w=int(2,3),h=int(2,3),x=int(0,C-w),y=int(0,R-h);
        const inside=p=>shapes[p.shape].cells.map(([a,b])=>a+p.column>=x&&a+p.column<x+w&&b+p.row>=y&&b+p.row<y+h);
        const members=pieces.filter(p=>inside(p).every(Boolean)&&!p.keyId);
        if(members.length<2||pieces.some(p=>inside(p).some(Boolean)&&!members.includes(p)))continue;
        extra.crates=[{id:'box',column:x,row:y,width:w,height:h,open:int(1,Math.min(3,pieces.length-members.length))}];
        members.forEach(p=>{p.crate='box';delete p.thaw;});break;
      }
    }
  }
  // One gate per colour (two on big boards for a few), sized for its widest block.
  const gates=[],taken=new Set(),need=[...new Set(pieces.flatMap(p=>[p.color,p.inner].filter(Boolean)))];
  for(const color of need){
    const mine=pieces.filter(p=>p.color===color||p.inner===color);
    const w=Math.max(...mine.map(p=>shapes[p.shape].rows[0].length)),h=Math.max(...mine.map(p=>shapes[p.shape].rows.length));
    let placed=0,want=size>=8&&rand()<.25?2:1;
    for(let t=0;t<60&&placed<want;t++){
      const side=pick(SIDES),vertical=side==='left'||side==='right',span=Math.max(vertical?h:w,int(1,2)),limit=vertical?R:C,start=int(0,limit-span);
      const slots=Array.from({length:span},(_,i)=>side+(start+i));
      if(slots.some(s=>taken.has(s)))continue;slots.forEach(s=>taken.add(s));
      gates.push({id:`g-${color}-${++placed}`,side,start,span,color});
    }
    if(!placed)return null;
  }
  return {schemaVersion:1,id:'level-'+String(n).padStart(3,'0'),world:n<=50?'toy-workshop':'clockwork-atelier',number:n,columns:C,rows:R,pieces,gates,...extra};
}
// Level 51 follows the approved screenshot block for block; only the gates it does not show are searched.
function level51(){ // same layout every time
  const P=(id,shape,color,column,row,more={})=>({id,shape,color,column,row,...more});
  const pieces=[P('red-l','a','red',0,0),P('gold-l','a','yellow',4,0),P('plum','o','purple',6,0),P('blue-bar','h3','blue',0,2),P('green-l','a','green',3,1),
    P('gold-post','v2','yellow',0,3),P('amber-l','a','orange',1,3),P('key-bar','h3','blue',3,4,{keyId:'brass'}),P('red-post','v2','red',6,3),
    P('lock-l','a','purple',1,5,{lockId:'brass'}),P('red-mid','v2','red',3,5),P('green-low','a','green',4,5),P('blue-low','h3','blue',0,7),P('amber-bar','h3','orange',3,7),P('gold-block','o','yellow',6,7)];
  // Found once by exhaustive random placement around the two screenshot gates, then fixed.
  const gates=[
    {id:'g-yellow-1',side:'left',start:3,span:2,color:'yellow'},
    {id:'g-red-1',side:'right',start:3,span:2,color:'red'},
    {id:'g-blue-1',side:'left',start:0,span:3,color:'blue'},
    {id:'g-green-1',side:'right',start:5,span:2,color:'green'},
    {id:'g-orange-1',side:'bottom',start:3,span:3,color:'orange'},
    {id:'g-purple-1',side:'left',start:5,span:3,color:'purple'},
    {id:'g-yellow-2',side:'top',start:5,span:2,color:'yellow'}];
  return {schemaVersion:1,id:'level-051',world:'clockwork-atelier',number:51,columns:7,rows:8,pieces,gates};
}
function make(n){
  seed=1000+n*7919;for(let i=0;i<5;i++)rand();
  const want=plan(n);let best=null;const t0=Date.now();
  const tries=400;
  if(n===51){const level=level51();for(const weight of [1.2,1.5,2,3]){const r=solve(level,shapes,{cap:12000,weight});
    if(r&&(!best||r.moves.length<best.moves.length))best={level,gap:0,moves:r.moves};}}
  for(let t=0;t<(n===51?0:tries);t++){
    if(best&&(best.gap===0||Date.now()-t0>9000))break;
    const level=layout(n);if(!level)continue;
    try{geometry.create(level,shapes);}catch{continue;}
    const found=solve(level,shapes,{cap:6000});if(!found)continue;
    const gap=Math.max(0,want.slides-found.slides)*3+Math.max(0,found.slides-want.slides-2)+(want.count-level.pieces.length);
    if(!best||gap<best.gap||(gap===best.gap&&found.slides>best.slides))best={level,gap,slides:found.slides,moves:found.moves};
  }
  if(!best)throw Error('No solvable board for '+n);
  best.moves=tighten(best.level,best.moves);best.slides=best.moves.filter(m=>m.action==='move').length;
  best.level.countdownSeconds=Math.max(45,Math.ceil((25+best.moves.length*(n<=10?6:4.5))/5)*5);
  return {...finish(best.level),slides:best.slides,intro:INTRO[n]??null};
}
// Par counts whole drags, as played. `drags` groups the engine-verified replay by drag.
function finish(level){
  const {drags,proven}=solveDrags(level,shapes),replay={schemaVersion:1,levelId:level.id,moves:drags.flat()};
  const checked=verifyReplay(level,shapes,replay);
  if(!checked.ok)throw Error(`${level.id} failed engine verification: ${JSON.stringify(checked)}`);
  return {level,replay,drags:drags.map(d=>d.length),par:drags.length,proven};
}
// Drop detours: delete (or merge) slides while the engine still accepts the whole replay.
function tighten(level,moves){
  const ok=m=>m.length&&verifyReplay(level,shapes,{schemaVersion:1,levelId:level.id,moves:m}).ok;
  for(let again=true;again;){again=false;
    for(let i=moves.length-1;i>=0;i--){if(moves[i].action!=='move')continue;
      let next=moves.filter((_,k)=>k!==i);if(ok(next)){moves=next;again=true;continue;}
      for(let j=i+1;j<moves.length;j++){const a=moves[i],b=moves[j];if(b.pieceId!==a.pieceId)continue;
        const dx=a.dx+b.dx,dy=a.dy+b.dy;
        if((dx===0)!==(dy===0)){const merged={...b,dx,dy};next=moves.flatMap((m,k)=>k===i?[]:k===j?[merged]:[m]);if(ok(next)){moves=next;again=true;}}
        break;}
    }
  }
  return moves;
}
module.exports={shapes,make};
if(require.main===module&&process.argv[2]==='pars'){ // node tools/generate.cjs pars [from step]: re-solve the stored boards, leaving them unchanged
  const [from=1,step=1]=process.argv.slice(3).map(Number),dir=path.join(root,'content/campaign');
  for(let n=from;n<=100;n+=step){const f=path.join(dir,String(n).padStart(3,'0')+'.json'),e=JSON.parse(fs.readFileSync(f)),r=finish(e.level);
    fs.writeFileSync(f,JSON.stringify({...r,slides:e.slides,intro:e.intro})+'\n');if(!r.proven)console.log(n,'par',r.par,'best found, not proven');}
}else if(require.main===module){
  const [a=1,b=100]=process.argv.slice(2).map(Number),dir=path.join(root,'content/campaign');fs.mkdirSync(dir,{recursive:true});
  for(let n=a;n<=b;n++){const r=make(n);fs.writeFileSync(path.join(dir,String(n).padStart(3,'0')+'.json'),JSON.stringify(r)+'\n');
    console.log(n,r.level.columns+'x'+r.level.rows,'blocks',r.level.pieces.length,'moves',r.replay.moves.length,'slides',r.slides);}
}
