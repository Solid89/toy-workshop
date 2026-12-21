const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib');
const stitches=require('../stitches.js');
const theme=fs.readFileSync('settings/theme.css','utf8'),css=fs.readFileSync('settings/materials.css','utf8');
const number=name=>Number(theme.match(new RegExp('--'+name+':\\s*([\\d.]+)'))[1]);
const config={inset:number('stitch-inset-fraction'),thickness:number('stitch-width'),length:number('stitch-length'),gap:number('stitch-gap')};
test('stitches: uniform fit around corner arcs across all 81 board shapes and four sizes',()=>{
  for(const width of [100,240,354,588])for(let cols=1;cols<=9;cols++)for(let rows=1;rows<=9;rows++){
    const rim=width*.055,height=2*rim+(width-2*rim)*rows/cols;
    const g=stitches.geometry(width,height,rim,width*.07,height*.07,config);
    a.ok(g && g.count>0);
    a.ok(g.inset-g.thickness>0 && g.inset+g.thickness<rim);
    a.ok(g.rx>0 && g.ry>0 && g.rx<=g.w/2 && g.ry<=g.h/2);
    a.ok(Math.abs(g.count*(g.length+g.gap)-g.perimeter)<1e-8);
    a.ok(g.length<config.length*1.15 && g.length>config.length*.85);
    a.ok(g.gap>g.thickness);
  }
});
test('stitches: path includes all four elliptical corners and closes exactly once',()=>{
  const g=stitches.geometry(354,354,19.47,24.78,24.78,config),calls=[];
  const ctx=new Proxy({},{get:(_obj,k)=>(...args)=>calls.push([k,...args])});
  stitches.trace(ctx,g);
  a.equal(calls.filter(c=>c[0]==='ellipse').length,4);
  a.equal(calls.filter(c=>c[0]==='lineTo').length,4);
  a.equal(calls.at(-1)[0],'closePath');
  a.equal(stitches.geometry(0,0,0,0,0,config),null);
});
test('stitches: resize-only renderer uses actual pixel ratio, skips same geometry and re-renders on change',()=>{
  const vm=require('node:vm');let strokes=0,observer,resize,rect={width:350,height:350};
  const ctx=new Proxy({},{get:(_obj,k)=>()=>{if(k==='stroke')strokes++;}});
  const board={getBoundingClientRect:()=>rect},canvas={getContext:()=>ctx};
  const c=vm.createContext({module:{exports:{}},devicePixelRatio:2,getComputedStyle:()=>({paddingLeft:'19.25px',borderTopLeftRadius:'7%',getPropertyValue:()=>''}),ResizeObserver:class{constructor(cb){observer=cb;}observe(b){a.equal(b,board);}},addEventListener:(event,cb)=>{a.equal(event,'resize');resize=cb;}});
  vm.runInContext(fs.readFileSync('stitches.js','utf8'),c);
  c.module.exports.mount(board,canvas);
  a.equal(canvas.width,700); a.equal(canvas.height,700); a.equal(strokes,3);
  observer();resize();a.equal(strokes,3);
  rect={width:350,height:450};observer();a.equal(strokes,6);a.equal(canvas.height,900);
});
function readTile(filename){
  const bytes=fs.readFileSync(filename),w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
  a.equal(bytes[24],8);a.equal(bytes[25],0); // Grayscale relief, tint supplied by CSS.
  let chunks=[];for(let i=8;i<bytes.length;){const len=bytes.readUInt32BE(i),type=bytes.toString('ascii',i+4,i+8);if(type==='IDAT')chunks.push(bytes.subarray(i+8,i+8+len));i+=len+12;}
  const raw=zlib.inflateSync(Buffer.concat(chunks)),values=[];
  for(let y=0;y<h;y++){a.equal(raw[y*(w+1)],0);values.push(...raw.subarray(y*(w+1)+1,(y+1)*(w+1)));}
  return {bytes,w,h,values};
}
test('materials: separate neutral relief tiles have tonal variation and alternate woven crossings',()=>{
  const woven=readTile('assets/Canvas_Weave.png'),leather=readTile('assets/Leather_Grain.png');
  a.equal(woven.w,320);a.equal(leather.w,256);
  a.ok(new Set(woven.values).size>100);
  a.ok(new Set(leather.values).size>40);
  // Compare edge-to-center contrast across vs. along each alternating yarn.
  const p=(x,y)=>woven.values[y*woven.w+x];
  a.ok(p(5,5)-p(5,0)>p(5,5)-p(0,5));
  a.ok(p(15,5)-p(10,5)>p(15,5)-p(15,0));
  a.match(css,/background-blend-mode:soft-light,normal/);
  a.match(css,/#rim-stitches\s*\{[^}]*pointer-events:none/);
  a.doesNotMatch(fs.readFileSync('workshop.css','utf8'),/dashed var\(--stitch-color\)/);
});
test('materials: both offline builds embed the relief bytes, preserve inert canvas and include stitch renderer',()=>{
  for(const path of ['dist/index.html','dist/offline/index.html']){
    const html=fs.readFileSync(path,'utf8');
    for(const filename of ['Canvas_Weave.png','Leather_Grain.png'])a.ok(html.includes('data:image/png;base64,'+fs.readFileSync('assets/'+filename).toString('base64')));
    a.match(html,/<canvas id="rim-stitches" aria-hidden="true"><\/canvas>/);
    a.match(html,/const workshopStitches =/);
    a.doesNotMatch(html,/url\("\.\.\/assets\//);
  }
});
