const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const r=require('../robot.js'),s=vm.runInNewContext(fs.readFileSync('settings/robot.js','utf8')+'\nworkshopRobotStyle');
const art=Object.fromEntries(JSON.parse(fs.readFileSync('content/catalog.json')).artwork.map(a=>[a.id,a.file]));
function fixture(){
 const add=(p,tag,attrs={})=>{const n={tag,attrs:{...attrs},children:[],setAttribute(k,v){this.attrs[k]=v;}};if(p)p.children.push(n);return n;};
 const back=add(null,'svg'),front=add(null,'svg'),scene={style:{setProperty(k,v){this[k]=v;}}};
 const view=r.mount({scene,back,front,style:s,artwork:id=>art[id],add});
 const parts=Object.fromEntries([...back.children[0].children,...front.children[0].children].map(n=>[n.attrs['data-robot-part'],n]));
 return {view,back,front,scene,parts};
}
test('robot: neutral sprites are in reserved scene; true original transparent PNGs and no resolution distortion',()=>{
 const {x,y,width,height}=s.scene;a.equal(y+height,s.housing.height);a.equal(-x,width-s.housing.width+x);
 for(const [id,p] of Object.entries(s.parts)){
  const [px,py,w,h]=p.rect; a.ok(px>=x&&py>=y&&px+w<=x+width&&py+h<=y+height,id);a.ok(w>0&&h>0);
  const png=fs.readFileSync('assets/'+art[p.art]);a.equal(png.readUInt32BE(12),0x49484452);
  a.equal(png[25],6,'RGBA '+id);
  a.ok(Math.abs(w/h-png.readUInt32BE(16)/png.readUInt32BE(20))<.08,id);
 }
 const f=fixture();a.equal(f.back.attrs.viewBox,f.front.attrs.viewBox);a.equal(f.scene.style['--robot-housing-width'],s.housing.width/width*100+'%');
 a.equal(f.back.children[0].children.length,5);a.equal(f.front.children[0].children.length,4);
 a.equal(f.parts.fingerLeft.attrs.opacity,0);a.equal(f.parts.fingerRight.attrs.opacity,0);
});
test('robot: eyes, brows, grips and spare fingers can be adjusted separately, then reset',()=>{
 const {view,parts}=fixture(),initial=Object.fromEntries(Object.entries(parts).map(([k,n])=>[k,{...n.attrs}]));
 view.setPose({eyeLeft:{scaleY:.2},browRight:{y:-12,angle:15},topGrip:{angle:4},fingerLeft:{opacity:1,angle:-8}});
 for(const id of ['eyeLeft','browRight','topGrip','fingerLeft'])a.notDeepEqual(parts[id].attrs,initial[id]);
 for(const id of ['eyeRight','browLeft','sideGrip','shell','fingerRight'])a.deepEqual(parts[id].attrs,initial[id]);
 view.reset();for(const [id,n] of Object.entries(parts))a.deepEqual(n.attrs,initial[id]);
});
test('robot: front grips inherit body translation and rotation exactly; body pose preserves local face transforms',()=>{
 const {view,parts,back,front}=fixture(),initial=parts.eyeLeft.attrs.transform;
 view.setPose({body:{x:-30,y:100,angle:4,scale:.9,opacity:.5}});
 a.equal(back.children[0].attrs.transform,front.children[0].attrs.transform);
 a.match(back.children[0].attrs.transform,/translate\(-30 100\)/);a.equal(front.children[0].attrs.opacity,.5);
 a.equal(parts.eyeLeft.attrs.transform,initial);
 a.doesNotMatch(r.transform({x:Infinity,y:NaN,scale:-3}),/NaN|Infinity/);
});
test('robot: stable scene reservations, background/foreground order, noninteractive overlays, assets embedded offline',()=>{
 const css=fs.readFileSync('workshop.css','utf8');
 a.match(css,/#robot-back,#robot-front \{[^}]+pointer-events:none/);a.match(css,/#robot-back \{ z-index:0/);a.match(css,/#robot-front \{ z-index:2/);
 a.match(css,/\.timer \{[^}]+z-index:1/);
 for(const path of ['dist/index.html','dist/offline/index.html']){
  const h=fs.readFileSync(path,'utf8');a.ok(h.indexOf('id="robot-back"')<h.indexOf('id="placard"'));a.ok(h.indexOf('id="robot-front"')>h.indexOf('id="placard"'));
  for(const p of Object.values(s.parts)){const data=fs.readFileSync('assets/'+art[p.art]).toString('base64');a.ok(h.includes(data),p.art);}
 }
});
