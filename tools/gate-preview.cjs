// Board-only display fixture for the real gate + plastic renderer, not a campaign level.
const fs=require('node:fs'),vm=require('node:vm'),plastic=require('../plastic.js'),gates=require('../gates.js'),stitches=require('../stitches.js');
const fixtureId=process.argv.find(a=>a.startsWith('--fixture='))?.split('=')[1];
if(fixtureId&&!/^fixture-(6x6|7x8|9x9|arrows-intro|arrows-route|locks-intro|locks-route)$/.test(fixtureId))throw Error('Unknown board fixture');
const level=fixtureId?require('../content/fixtures/'+fixtureId+'.json'):require('../content/levels/003.json'),catalog=require('../content/catalog.json');
const links=plastic.linkNumbers(level.pieces);
const shapes=Object.fromEntries(catalog.shapes.map(s=>[s.id,s.rows.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='X'?[[x,y]]:[]))]));
const colors=Object.fromEntries(catalog.colors.map(c=>[c.id,c]));
const config=vm.runInNewContext(fs.readFileSync('settings/plastic.js','utf8')+'\nworkshopPlastic');
const vars=Object.fromEntries([...fs.readFileSync('settings/theme.css','utf8').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
const defsSource=fs.readFileSync('index.html','utf8').match(/<defs id="deck-defs">[\s\S]+?<\/defs>/)[0];
const make=(parent,tag,attrs={})=>{const n={tag,attrs,children:[],setAttribute(k,v){this.attrs[k]=v;}};parent?.children.push(n);return n;};
const serialize=n=>'<'+n.tag+' '+Object.entries(n.attrs).map(([k,v])=>`${k}="${v}"`).join(' ')+'>'+ (n.textContent??'')+n.children.map(serialize).join('')+'</'+n.tag+'>';
const defs=make(null,'defs'),ramps=make(null,'g'),lips=make(null,'g'),pieces=make(null,'g');
const actual=!!fixtureId||process.argv.includes('--actual'),transparent=process.argv.includes('--transparent'),hammerRemoved=process.argv.includes('--hammer-removed');
const fixture=actual?level:{...level,gates:[...level.gates,{id:'right-demo',side:'right',start:2,span:2,color:'yellow'},{id:'bottom-demo',side:'bottom',start:2,span:1,color:'orange'},{id:'adjacent-demo',side:'bottom',start:3,span:1,color:'red'}]};
const renderer=gates.mount({level:fixture,colors,rimFraction:Number(vars['--rim-fraction']),defs,ramps,lips,pieces,add:make});
const width=level.columns*100,height=level.rows*100,depth=gates.layout({side:'top',start:0,span:1},level.columns,level.rows,Number(vars['--rim-fraction'])).depth;
const phaseArg=process.argv.find(a=>a.startsWith('--rewind-phase='));
let rewindFrame=null;
if(actual&&phaseArg&&!fixtureId){
 const rewind=require('../restart.js'),geo=require('../geometry.js');
 const engine=geo.create(level,Object.fromEntries(Object.entries(shapes).map(([id,cells])=>[id,{cells}])));
 const origin=new Map(engine.snapshot().map(p=>[p.id,p])),history=[];
 for(const m of require('../content/solutions/workshop-003.json').moves.slice(0,3)){
  const p=engine.snapshot().find(p=>p.id===m.pieceId),o=origin.get(p.id),base=[(p.column-o.column)*100,(p.row-o.row)*100];
  const exit=m.action==='exit',r=exit?engine.exit(p.id,m.dx,m.dy):engine.move(p.id,m.dx,m.dy);
  if(!r.ok)throw Error('Fixture move rejected');
  const d=exit?renderer.depthFor(r.gateId)+10:0;
  history.push({id:p.id,kind:exit?'exit':'move',from:base,to:[base[0]+m.dx*100+Math.sign(m.dx)*d,base[1]+m.dy*100+Math.sign(m.dy)*d],gateId:r.gateId});
 }
 const red=origin.get('red-square');
 history.push({id:red.id,kind:'destroy',from:[0,0],to:[0,0]});
 rewindFrame=rewind.sample(rewind.prepare([...origin.keys()],history),Number(phaseArg.split('=')[1]));
}
for(const part of level.pieces.filter(p=>(actual||p.color!=='red')&&(!hammerRemoved||p.id!=='red-square'))){
 const paint=part.variant?colors[part.color].variants[part.variant]:colors[part.color].paint;
 const cells=shapes[part.shape].map(([x,y])=>[x+part.column,y+part.row]);
 // Show yellow elbow halfway through its left gate, as a visual-only fixture.
 const exiting=!actual&&part.id==='yellow-left',wrapper=make(pieces,'g',{'clip-path':renderer.clipFor(exiting?'yellow-left-exit':null)});
 const state=rewindFrame?.states.get(part.id);
 if(state){wrapper.attrs['clip-path']=renderer.clipFor(state.gateId);wrapper.attrs.opacity=state.opacity;}
 const group=make(wrapper,'g',state?{transform:'translate('+state.offset.join(' ')+')'}:exiting?{transform:'translate(-242 0)'}:{});
 if(rewindFrame?.focus===part.id)group.attrs.style='filter:drop-shadow(0 0 4px #ffe2a080)';
 plastic.draw(group,cells,'var('+paint+')',config,make);
 const link=part.keyId??part.lockId;
 plastic.drawMovement(group,cells,part.movement,make,Boolean(link));
 plastic.drawLink(group,cells,part,links.get(link),make);
}
renderer.sync(level.pieces.filter(p=>actual||p.color!=='red'));
const outer=width+depth*2,margin=14;
for(const record of renderer.records.values()){
 if(record.state==='complete'){
   record.ramp.attrs.opacity='var(--gate-complete-opacity)';
   record.lip.attrs.opacity='var(--gate-complete-opacity)';
   record.ramp.children.find(n=>n.attrs.class==='gate-arrows').attrs.display='none';
 }else record.check.attrs.display='none';
}
// Draw the same stitch perimeter + gate masks in a static SVG for visual inspection.
// The live game uses its existing Canvas painter rather than this export path.
const outerH=height+depth*2,stitchScale=Number(process.argv.find(a=>a.startsWith('--scale='))?.split('=')[1])||1.6;
const stitch=stitches.geometry(outer,outerH,depth,outer*.07,outerH*.07,{
 inset:Number(vars['--stitch-inset-fraction']),thickness:parseFloat(vars['--stitch-width'])*stitchScale,
 length:parseFloat(vars['--stitch-length'])*stitchScale,gap:parseFloat(vars['--stitch-gap'])*stitchScale});
let d='';
stitches.trace({beginPath(){},moveTo(x,y){d+=`M${x} ${y}`;},lineTo(x,y){d+=`L${x} ${y}`;},
 ellipse(cx,cy,rx,ry,_,start,end){d+=`A${rx} ${ry} 0 0 1 ${cx+rx*Math.cos(end)} ${cy+ry*Math.sin(end)}`;},closePath(){d+='Z';}},stitch);
const mask=stitches.gateMasks(outer,outerH,depth,level.columns,level.rows,fixture.gates,stitch.length/2+stitch.thickness);
const stitchMarkup=`<defs><mask id="fixture-stitch-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="${outer}" height="${outerH}"><rect width="${outer}" height="${outerH}" fill="white"/>${mask.map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="black"/>`).join('')}</mask></defs><g transform="translate(${-depth} ${-depth})" mask="url(#fixture-stitch-cut)" fill="none" stroke-linecap="round" stroke-dasharray="${stitch.length} ${stitch.gap}" stroke-dashoffset="${-stitch.gap/2}"><path d="${d}" stroke="var(--stitch-shadow)" stroke-width="${stitch.thickness*1.3}" transform="translate(0 ${stitch.thickness*.28})"/><path d="${d}" stroke="var(--stitch-color)" stroke-width="${stitch.thickness}"/></g>`;
const prefix=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${outer+2*margin}" height="${height+2*depth+2*margin}" viewBox="${-depth-margin} ${-depth-margin} ${outer+2*margin} ${height+2*depth+2*margin}">${defsSource}${serialize(defs)}<defs><linearGradient id="fixture-leather" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="var(--leather-lit)"/><stop offset="1" stop-color="var(--leather-shade)"/></linearGradient></defs>${transparent?'':`<rect x="${-depth-margin}" y="${-depth-margin}" width="${outer+2*margin}" height="${height+2*depth+2*margin}" fill="var(--canvas-base)"/>`}<rect x="${-depth}" y="${-depth+6}" width="${outer}" height="${height+depth*2}" rx="${outer*.07}" fill="#071e23"/><rect x="${-depth}" y="${-depth}" width="${outer}" height="${height+2*depth}" rx="${outer*.07}" fill="url(#fixture-leather)"/><rect x="${-depth}" y="${-depth}" width="${outer}" height="${height+2*depth}" rx="${outer*.07}" fill="none" stroke="#438987" stroke-width="2"/><rect width="${width}" height="${height}" rx="12" fill="url(#pegs)" stroke="#071f24" stroke-width="2"/>`;
console.log((prefix+serialize(ramps)+serialize(pieces)+serialize(lips)+stitchMarkup+'</svg>').replace(/var\((--[\w-]+)\)/g,(_,k)=>{if(!vars[k])throw Error('Missing '+k);return vars[k];}).replace(/\bhref=/g,'xlink:href='));
