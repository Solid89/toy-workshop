const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const gates=require('../gates.js'),stitches=require('../stitches.js');
test('gate layout: all four sides and legal spans across the 9x9 maximum, never invade playable interior',()=>{
 for(let cols=1;cols<=9;cols++)for(let rows=1;rows<=9;rows++)for(const side of ['top','bottom','left','right']){
   const count=['top','bottom'].includes(side)?cols:rows;
   for(let start=0;start<count;start++)for(let span=1;span<=count-start;span++){
     const g=gates.layout({side,start,span},cols,rows);
     a.equal(g.span,span*100);
     const [x,y]=g.point(0,0),[endX,endY]=g.point(g.span,0);
     if(side==='top'||side==='bottom'){a.equal(x,start*100);a.equal(endX,(start+span)*100);a.equal(y,side==='top'?0:rows*100);a.equal(endY,y);}
     else{a.equal(y,start*100);a.equal(endY,(start+span)*100);a.equal(x,side==='left'?0:cols*100);a.equal(endX,x);}
     const [px,py]=g.point(g.span/2,g.depth);
     a.ok(px<0||px>cols*100||py<0||py>rows*100);
     a.ok(Math.abs(g.depth/(g.w+2*g.depth)-.055)<1e-12);
   }
 }
 a.throws(()=>gates.layout({side:'top',start:8,span:2},9,9),/Invalid/);
});
function node(tag,attrs={}){return {tag,attrs,children:[],setAttribute(k,v){this.attrs[k]=v;}};}
function mountFixture(){
 const level={columns:9,rows:7,gates:[{id:'a',side:'bottom',start:1,span:3,color:'cyan'},{id:'b',side:'bottom',start:4,span:1,color:'red'},{id:'c',side:'left',start:0,span:2,color:'cyan'}]};
 const defs=node('defs'),ramps=node('g'),lips=node('g'),pieces=node('g');
 const gate=gates.mount({level,colors:{cyan:{paint:'--cyan'},red:{paint:'--red'}},rimFraction:.055,defs,ramps,lips,pieces,add(parent,tag,attrs){const c=node(tag,attrs);parent.children.push(c);return c;}});
 return {gate,defs,ramps,lips,pieces};
}
test('gate layers: adjacent widths remain exact, ramp below and cap above, clip corridors are distinct',()=>{
 const {gate,defs,ramps,lips,pieces}=mountFixture();
 a.equal(ramps.children.length,6);a.equal(lips.children.length,3);
 a.equal(pieces.attrs['clip-path'],'url(#gate-frame-clip)');
 for(const r of gate.records.values()){
   const clip=defs.children.find(x=>x.attrs.id===r.clip);
   a.equal(clip.children.length,2);a.equal(clip.children[1].attrs.width,r.g.span);a.equal(clip.children[1].attrs.transform,r.g.transform);
   a.ok(r.ramp.children[0].attrs.x+r.ramp.children[0].attrs.width<r.g.span);
   a.ok(r.lip.children[0].attrs.y>0&&r.lip.children[0].attrs.y+r.lip.children[0].attrs.height<=r.g.depth+1e-10);
 }
 const aGate=gate.records.get('a').g,bGate=gate.records.get('b').g;
 a.deepEqual(aGate.point(aGate.span,0),bGate.point(0,0));
 a.notEqual(gate.clipFor('a'),gate.clipFor('b'));
 a.equal(gate.clipFor('unknown'),'url(#piece-board-clip)');
});
test('gate completion: all same-color gates remain active until last piece and visual departure clear; restart restores',()=>{
 const {gate}=mountFixture();
 gate.sync([{color:'red'},{color:'cyan'}]);
 gate.sync([{color:'red'}],['cyan']);
 a.equal(gate.records.get('a').state,'active');
 gate.sync([{color:'red'}]);
 for(const id of ['a','c']){
   const r=gate.records.get(id);a.equal(r.state,'complete');a.equal(r.lip.attrs['data-state'],'complete');a.equal(r.check.attrs['data-state'],'complete');
   a.equal(r.lip.attrs.style,'color:var(--gate-complete-color)');
 }
 a.equal(gate.records.get('b').state,'active');
 gate.sync([{color:'red'},{color:'cyan'}]);
 a.equal(gate.records.get('c').state,'active');
});
test('stitch interruption masks: proper span on every side, confined to rim depth',()=>{
 const mask=stitches.gateMasks(400,300,20,9,7,
  ['top','bottom','left','right'].map(side=>({side,start:1,span:2})),0);
 a.deepEqual(mask[0],[60,0,80,20]);a.deepEqual(mask[1],[60,280,80,20]);
 a.deepEqual(mask[2],[0,20+260/7,20,520/7]);a.deepEqual(mask[3],[380,20+260/7,20,520/7]);
});
test('exit animation: interpolation, idempotent finish and fallback',()=>{
 let callback,draws=[],done=0,cancel=0;
 const finish=gates.animate({from:[0,0],to:[-100,0],duration:200,draw:p=>draws.push(p),done:()=>done++,raf:fn=>{callback=fn;return 7;},caf:()=>cancel++,now:()=>0});
 callback(100);a.deepEqual(draws[0],[-75,0]);a.equal(done,0);
 finish();finish();callback(200);a.equal(done,1);a.deepEqual(draws.at(-1),[-100,0]);a.equal(cancel,1);
 gates.animate({from:[0,0],to:[0,100],duration:0,draw:p=>draws.push(p),done:()=>done++});
 a.equal(done,2);a.deepEqual(draws.at(-1),[0,100]);
});
test('built gate visual layer contract remains offline and inert',()=>{
 for(const path of ['dist/index.html','dist/offline/index.html']){
   const html=fs.readFileSync(path,'utf8');
   a.match(html,/<g id="gate-ramps" pointer-events="none"><\/g>\s*<g id="pieces"><\/g>\s*<g id="gate-lips" pointer-events="none">/);
   a.match(html,/const workshopGateRenderer=/);
   a.match(html,/ctx.clearRect\(\.\.\.mask\)/);
   a.match(html,/gateExitMs: 250/);
 }
});
