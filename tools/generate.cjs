/* Builds content/campaign.json: 100 original boards, each with a solution replayed by the real engine.
   The search is time-limited, so the stored JSON files, not this script, are the campaign. Usage: node tools/generate.cjs [first last]  (writes content/campaign/NNN.json) */
const fs=require('node:fs'),path=require('node:path');
const geometry=require('../geometry.js'),{verifyReplay}=require('./replay.cjs'),{solveDrags}=require('./solver.cjs');
const root=path.resolve(__dirname,'..');
const shapes=require('./shapes.cjs'),MASKS=Object.fromEntries(Object.entries(shapes).map(([k,v])=>[k,v.rows]));
// Five colours at most, each a different hue, so no two can be mistaken for one another.
const COLORS=['red','blue','yellow','green','purple'],SIDES=['left','right','top','bottom'];
let seed=1;const rand=()=>(seed=(seed*48271)%2147483647)/2147483647;
const int=(a,b)=>a+Math.floor(rand()*(b-a+1)),pick=a=>a[Math.floor(rand()*a.length)];
const INTRO={5:'arrows',9:'ice',14:'shutter',20:'crate',26:'screw',51:'keys',61:'shell'};
function mechanics(n){
  if(n<5)return [];if(n<9)return ['arrows'];if(n<14)return n%3?['ice']:['ice','arrows'];
  if(n<20)return n%3?['shutter']:['shutter','ice'];if(n<26)return n%3?['crate']:['crate','shutter'];if(n<32)return n%3?['screw']:['screw','arrows'];
  if(n<=50)return [pick(['arrows','ice','shutter']),pick(['crate','screw'])];
  if(n<61)return n%3?['keys']:['keys','shutter'];if(n<71)return n%3?['shell']:['shell','shutter'];
  if(n<81)return ['keys',pick(['screw','shutter'])];if(n<91)return ['crate',pick(['arrows','shell','shutter'])];
  return ['keys',pick(['ice','screw']),pick(['shell','shutter','crate'])];
}
// A block may not start right beside its own exit.
const beside=(L,p,g)=>g.color===p.color&&shapes[p.shape].cells.some(([a,b])=>{const x=p.column+a,y=p.row+b,v=g.side==='left'||g.side==='right';
  return (g.side==='left'?x===0:g.side==='right'?x===L.columns-1:g.side==='top'?y===0:y===L.rows-1)&&(v?y:x)>=g.start&&(v?y:x)<g.start+g.span;});
const crowdsExit=L=>L.pieces.some(p=>L.gates.some(g=>beside(L,p,g)));
// An exit is exactly as long as the widest (or tallest) block of its colour needs, never longer.
const extent=(p,side)=>side==='left'||side==='right'?shapes[p.shape].rows.length:shapes[p.shape].rows[0].length;
const needed=(pieces,color,side)=>Math.max(...pieces.filter(p=>p.color===color||p.inner===color).map(p=>extent(p,side)));
// Difficulty curve: board size, block count, and `shift`: how many times a block must first be moved aside
// in even the shortest solution. With free dragging, that and crowding are what make a board hard.
function plan(n){
  const w1=n<=50,t=w1?(n-1)/49:(n-51)/49,relief=n%5===1&&n>5,intro=INTRO[n];
  const size=n<=3?6:n<=9?7:n%(w1?7:10)||n<=28?8:9; // 9x9 only now and then: a tighter bench makes the harder puzzle
  let count=Math.round(w1?7+15*t**.6:17+8*t),shift=w1?Math.round(1+3.4*Math.sqrt(t)):Math.round(2+3*t);
  if(intro){count-=1;if(n>=16)shift=Math.max(1,shift-1);}else if(relief)count-=1;
  if(n>=15)shift+=2;
  return {size,count,shift};
}
function layout(n){
  const {size,count}=plan(n),C=size,R=size,used=new Set(),pieces=[];
  const kinds=n<=2?['o','h2','v2','h2','v2','a','b','h3','v3']:n<=8?['o','h2','v2','a','b','c','d','h3','v3']:['o','h2','v2','h3','v3','a','b','c','d','a','c','h2','v2','h2','v2',...(n>30?['q']:[])];
  const palette=COLORS.slice(0,n<=2?3:n<=8?4:5);
  for(let tries=0;pieces.length<count&&tries<3000;tries++){
    const shape=pick(kinds),column=int(0,C-shapes[shape].rows[0].length),row=int(0,R-shapes[shape].rows.length);
    const cells=shapes[shape].cells.map(([x,y])=>(y+row)*C+x+column);
    if(cells.some(c=>used.has(c))||used.size+cells.length>C*R*.74)continue;cells.forEach(c=>used.add(c));
    pieces.push({id:'p'+(pieces.length+1),shape,color:pick(palette),column,row});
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
  // One gate per colour, sized for its widest block.
  const gates=[],taken=new Set(),need=[...new Set(pieces.flatMap(p=>[p.color,p.inner].filter(Boolean)))];
  for(const color of need){
    let placed=0;
    for(let t=0;t<60&&!placed;t++){
      const side=pick(SIDES),vertical=side==='left'||side==='right',span=needed(pieces,color,side),limit=vertical?R:C,start=int(0,limit-span);
      const slots=Array.from({length:span},(_,i)=>side+(start+i));
      if(slots.some(s=>taken.has(s)))continue;
      const g={id:'g-'+color,side,start,span,color};if(t<50&&pieces.some(p=>beside({columns:C,rows:R},p,g)))continue;
      slots.forEach(s=>taken.add(s));gates.push(g);placed=1;
    }
    if(!placed)return null;
  }
  if(mech.includes('shutter'))for(const g of gates.slice().sort(()=>rand()-.5).slice(0,n<20||rand()<.6?1:2))g.opens=int(2,Math.max(3,Math.round(pieces.length*.4)));
  return {schemaVersion:1,id:'level-'+String(n).padStart(3,'0'),world:n<=50?'toy-workshop':'clockwork-atelier',number:n,columns:C,rows:R,pieces,gates,...extra};
}
// Level 51 follows the approved screenshot's blocks. The two orange blocks took other colours when boards were limited
// to five, the yellow exit is where the screenshot shows it, the red one two squares lower
// so that no block starts at its own exit; the rest were found by search.
function level51(){
  const P=(id,shape,color,column,row,more={})=>({id,shape,color,column,row,...more}),G=(color,side,start,span)=>({id:'g-'+color,side,start,span,color});
  const pieces=[P('red-l','a','red',0,0),P('gold-l','a','yellow',4,0),P('plum','o','purple',6,0),P('blue-bar','h3','blue',0,2),P('green-l','a','green',3,1),
    P('gold-post','v2','yellow',0,3),P('amber-l','a','purple',1,3),P('key-bar','h3','blue',3,4,{keyId:'brass'}),P('red-post','v2','red',6,3),
    P('lock-l','a','purple',1,5,{lockId:'brass'}),P('red-mid','v2','red',3,5),P('green-low','a','green',4,5),P('blue-low','h3','blue',0,7),P('amber-bar','h3','green',3,7),P('gold-block','o','yellow',6,7)];
  const gates=[G('yellow','top',5,2),G('red','right',5,2),G('blue','right',1,1),G('green','left',3,2),G('purple','bottom',4,2)];
  return {schemaVersion:1,id:'level-051',world:'clockwork-atelier',number:51,columns:7,rows:8,pieces,gates};
}
// Random boards, then small mutations of the best one, until the planned difficulty is met.
function mutate(level){
  const L=JSON.parse(JSON.stringify(level)),plain=L.pieces.filter(p=>!p.crate&&!p.driver&&!p.screwed);
  for(let k=int(1,2);k;k--){
    if(rand()<.35){const g=pick(L.gates);g.side=pick(SIDES);g.start=int(0,(g.side==='left'||g.side==='right'?L.rows:L.columns)-g.span);}
    else if(plain.length){const p=pick(plain),m=shapes[p.shape].rows;if(rand()<.6){p.column=int(0,L.columns-m[0].length);p.row=int(0,L.rows-m.length);}
      else{const q=pick(plain);if(!p.inner&&!q.inner)[p.color,q.color]=[q.color,p.color];}}
  }
  for(const g of L.gates){g.span=needed(L.pieces,g.color,g.side);g.start=Math.min(g.start,(g.side==='left'||g.side==='right'?L.rows:L.columns)-g.span);}
  const slots=L.gates.flatMap(g=>Array.from({length:g.span},(_,i)=>g.side+(g.start+i)));if(new Set(slots).size!==slots.length||crowdsExit(L))return null;
  return L;
}
function make(n,budget=n<=20?20000:45000){
  seed=5000+n*7919;for(let i=0;i<5;i++)rand();
  if(n===51){const level=level51();return dress(n,level,finish(level));}
  const want=plan(n),t0=Date.now();let best=null;
  const judge=level=>{
    if(!level||level.pieces.length<want.count-3||crowdsExit(level))return null;
    try{geometry.create(level,shapes);}catch{return null;}
    const r=solveDrags(level,shapes,{ms:500,worth:best?Math.min(want.shift,best.shift):0});if(!r)return null;
    const shift=r.bound-r.least,over=r.drags.length-r.bound;
    return {level,shift,score:-6*Math.max(0,want.shift-shift)-4*Math.max(0,shift-want.shift-1)-3*(want.count-level.pieces.length)-over-6*r.gift/level.pieces.length};
  };
  while(Date.now()-t0<budget){
    const fresh=!best||rand()<.12,c=judge(fresh?layout(n):mutate(best.level));
    if(c&&(!best||c.score>=best.score))best=c;
    if(best&&best.score>-1.5)break;
  }
  if(!best)throw Error('No solvable board for '+n);
  return dress(n,best.level,finish(best.level));
}
function dress(n,level,r){
  const aside=r.par-level.pieces.length-level.pieces.filter(p=>p.inner).length;
  level.countdownSeconds=require('./clock.cjs').seconds(n,r.par,aside);
  return {...r,shift:aside,intro:INTRO[n]??null};
}
// Par counts whole drags, as played. `drags` groups the engine-verified replay by drag.
function finish(level){
  const {drags,proven}=solveDrags(level,shapes,{ms:8000}),replay={schemaVersion:1,levelId:level.id,moves:drags.flat()};
  const checked=verifyReplay(level,shapes,replay);
  if(!checked.ok)throw Error(`${level.id} failed engine verification: ${JSON.stringify(checked)}`);
  return {level,replay,drags:drags.map(d=>d.length),par:drags.length,proven};
}
module.exports={shapes,make,needed,level51,beside,COLORS,plan};
if(require.main===module&&process.argv[2]==='pars'){ // node tools/generate.cjs pars [from step]: re-solve the stored boards, leaving them unchanged
  const [from=1,step=1]=process.argv.slice(3).map(Number),dir=path.join(root,'content/campaign');
  for(let n=from;n<=100;n+=step){const f=path.join(dir,String(n).padStart(3,'0')+'.json'),e=JSON.parse(fs.readFileSync(f)),r=finish(e.level);
    fs.writeFileSync(f,JSON.stringify({...r,shift:e.shift,intro:e.intro})+'\n');if(!r.proven)console.log(n,'par',r.par,'best found, not proven');}
}else if(require.main===module){ // node tools/generate.cjs from to step [outDir]
  const [a=1,b=100,step=1]=process.argv.slice(2,5).map(Number),dir=process.argv[5]??path.join(root,'content/campaign');fs.mkdirSync(dir,{recursive:true});
  for(let n=a;n<=b;n+=step){const r=make(n),w=plan(n);fs.writeFileSync(path.join(dir,String(n).padStart(3,'0')+'.json'),JSON.stringify(r)+'\n');
    console.log(n,r.level.columns+'x'+r.level.rows,'blocks',r.level.pieces.length+'/'+w.count,'aside',r.shift+'/'+w.shift,'par',r.par,r.proven?'proven':'',r.level.countdownSeconds+'s');}
}
