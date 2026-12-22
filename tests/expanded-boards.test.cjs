const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {execFileSync}=require('node:child_process'),geo=require('../geometry.js'),gates=require('../gates.js'),drag=require('../drag.js'),stitches=require('../stitches.js');
const {loadCampaign,verifyReplay,verifyCampaign,loadDragOptions}=require('../tools/replay.cjs');
const content=loadCampaign(),specs=[[6,6,10,18],[7,8,16,29],[9,9,23,44]];
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const level=(w,h)=>content.fixtures['fixture-'+w+'x'+h];
const cert=id=>JSON.parse(fs.readFileSync('content/fixture-solutions/'+id+'.json','utf8'));
test('expanded fixtures: isolated from released campaign, larger distinct layouts and verified certificates',()=>{
 a.deepEqual(Object.keys(content.levels),['workshop-003']);a.equal(content.previewLevelId,'workshop-003');
 a.equal(Object.keys(content.fixtures).filter(id=>/^fixture-\d+x\d+$/.test(id)).length,3);
 const report=verifyCampaign({...content,levels:content.fixtures},path.join('content','fixture-solutions'));a.equal(report.ok,true);
 for(const [w,h,count,moves] of specs){
   const l=level(w,h),b=geo.create(l,content.shapes),r=verifyReplay(l,content.shapes,cert(l.id),loadDragOptions());
   a.deepEqual([l.columns,l.rows,l.pieces.length,r.moveCount],[w,h,count,moves]);
   a.equal(r.ok,true);a.equal(r.consumablesUsed,0);a.equal(r.lengthClassification,'verified-solution-not-proven-minimum');
   a.equal(r.trace.at(-1).remaining,0);
   const direct=l.pieces.filter(p=>dirs.some(([x,y])=>b.exitPath(p.id,x,y))).length;
   a.ok(direct>=1&&direct<=2);a.ok(r.moveCount-count>=8);
   a.equal(new Set(l.gates.map(g=>g.side)).size,4);
   a.ok(new Set(l.pieces.map(p=>p.shape)).size>=5);
   const occupied=l.pieces.reduce((n,p)=>n+geo.occupiedCells(p,content.shapes).length,0);
   a.ok(occupied/(w*h)>.65&&occupied/(w*h)<.82);
 }
});
test('expanded limits: both static authoring and runtime independently reject either dimension above nine',()=>{
 const l=level(9,9);
 for(const patch of [{columns:10},{rows:10},{columns:0},{rows:1.5}]){
   a.throws(()=>geo.create({...l,...patch},content.shapes));
 }
 const result=execFileSync('python3',['-c',`import sys;sys.path.insert(0,"tools");from content import load_content,validate_level
c=load_content(".")
for axis in ("columns","rows"):
 l={**c["fixtures"]["fixture-9x9"],axis:10}
 try: validate_level(l,c["worlds"],c["shapes"],c["colors"],{"maxColumns":9,"maxRows":9})
 except ValueError as e: assert "exceeds 9" in str(e)
 else: raise AssertionError("oversize accepted")
print("validated")`],{encoding:'utf8'});
 a.match(result,/validated/);
});
test('expanded clearance: exact three-cell spans pass on all four walls; adjacent same-color smaller gates cannot combine; wrong/shifted gates reject',()=>{
 for(const [side,dx,dy] of [['left',-1,0],['right',1,0],['top',0,-1],['bottom',0,1]]){
   const shape=dx?'bar-vertical-3':'bar-horizontal-3',p={id:'p',shape,color:'yellow',column:3,row:3};
   const gate={id:'exit',side,start:3,span:3,color:'yellow'},l={columns:9,rows:9,pieces:[p],gates:[gate]};
   const e=geo.create(l,content.shapes),path=e.exitPath('p',dx,dy);
   a.ok(path);a.equal(path.gateId,'exit');
   const d=drag.create(e,loadDragOptions());a.equal(d.begin('p',3.5,3.5),true);
   d.update(3.5+dx*path.distance,3.5+dy*path.distance);a.equal(d.finish(true).exited,true);a.equal(e.snapshot().length,0);
   for(const bad of [[{...gate,span:2}],[{...gate,start:4}],[{...gate,color:'red'}],[{...gate,span:1},{...gate,id:'other',start:4,span:2}]]){
     const b=geo.create({...l,gates:bad},content.shapes);a.equal(b.exitPath('p',dx,dy),null);a.equal(b.exit('p',dx*9,dy*9).ok,false);a.deepEqual(b.snapshot(),[p]);
   }
   const blocker={id:'b',shape:'single',color:'red',column:3+dx*2,row:3+dy*2};
   const b=geo.create({...l,pieces:[p,blocker]},content.shapes);
   a.equal(b.exitPath('p',dx,dy),null);a.equal(b.inspect('p',dx*3,dy*3).reason,'collision');
 }
});
test('expanded renderer: actual gate masks fit exact spans and square logical cell across rectangular and maximum layouts',()=>{
 const add=(p,tag,attrs={})=>{const n={tag,attrs:{...attrs},children:[],setAttribute(k,v){this.attrs[k]=v;}};p?.children.push(n);return n;};
 for(const [w,h] of specs){
   const l=level(w,h),defs=add(null,'defs'),ramps=add(null,'g'),lips=add(null,'g'),pieces=add(null,'g');
   const r=gates.mount({level:l,colors:content.colors,rimFraction:.055,defs,ramps,lips,pieces,add});
   const depth=w*100*.055/.89;
   const masks=stitches.gateMasks(w*100+2*depth,h*100+2*depth,depth,w,h,l.gates);
   for(const [i,g] of l.gates.entries()){
     const record=r.records.get(g.id),clip=defs.children.find(n=>n.attrs.id===record.clip),corridor=clip.children[1],horizontal=g.side==='top'||g.side==='bottom';
     a.equal(record.g.span,g.span*100);a.equal(corridor.attrs.width,g.span*100);a.ok(Math.abs(record.g.depth-depth)<1e-8);
     const [x,y]=record.g.point(g.span*100,0);
     a.equal(horizontal?x:y,(g.start+g.span)*100);
     a.ok(Math.abs(masks[i][horizontal?2:3]-g.span*100)<1e-8);
   }
   r.sync([]);a.ok([...r.records.values()].every(g=>g.state==='complete'));
 }
});
test('expanded scaling: width-priority natural flow preserves square cells and 28px target at 320px standard safe width',()=>{
 const css=fs.readFileSync('workshop.css','utf8'),theme=fs.readFileSync('settings/theme.css','utf8');
 const v=k=>Number(theme.match(new RegExp('--'+k+':\\s*([\\d.]+)'))[1]);
 a.match(css,/\.workshop\[data-expanded-board="true"\] \{ height:auto; grid-template-rows:auto;/);
 a.match(css,/\.workshop\[data-expanded-board="true"\] \.board-slot \{ container-type:normal;/);
 a.match(css,/\.workshop\[data-expanded-board="true"\] \.board \{[^}]*width:100%; height:auto/);
 for(const [screen,left,right] of [[320,12,12],[390,12,12],[430,12,12],[820,20,20],[844,44,44]]){
   for(const [w,h] of specs){
     const outer=Math.min(screen-left-right,v('screen-max-width'))-2*v('gate-clearance-inline');
     const rim=outer*v('rim-fraction'),height=outer*(2*v('rim-fraction')+(1-2*v('rim-fraction'))*h/w);
     const cell=(outer-2*rim)/w;
     a.ok(cell>=28-1e-8);a.ok(Math.abs(cell-(height-2*rim)/h)<1e-8);a.ok(outer<=screen-left-right);
   }
 }
 a.equal(v('tool-target-min'),44);
});
test('expanded content: both standalone and offline bundles contain engineering fixtures and no navigation network request',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
   const html=fs.readFileSync(file,'utf8');
   for(const [w,h] of specs){a.ok(html.includes('href="#fixture-'+w+'x'+h+'"'));a.ok(html.includes('"fixture-'+w+'x'+h+'":{'));}
   a.match(html,/globalThis\.location\?\.hash/);
 }
});
