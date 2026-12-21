// Static, renderer-derived artwork alignment fixture; not a browser screenshot.
const fs=require('node:fs'),vm=require('node:vm'),cp=require('node:child_process'),robot=require('../robot.js');
const style=vm.runInNewContext(fs.readFileSync('settings/robot.js','utf8')+'\nworkshopRobotStyle');
const art=Object.fromEntries(JSON.parse(fs.readFileSync('content/catalog.json')).artwork.map(a=>[a.id,a.file]));
const source=cp.execFileSync(process.execPath,['tools/timer-preview.cjs','40'],{maxBuffer:10*1024*1024}).toString().trim().replace(/<rect width="1897" height="829" fill="[^"]+"\/>/,'');
const add=(parent,tag,attrs={})=>{const n={tag,attrs,children:[],setAttribute(k,v){this.attrs[k]=v;}};if(parent)parent.children.push(n);return n;};
const serialize=n=>'<'+n.tag+' '+Object.entries(n.attrs).map(([k,v])=>`${k==='href'?'xlink:href':k}="${v}"`).join(' ')+'>'+n.children.map(serialize).join('')+'</'+n.tag+'>';
const back=add(null,'g'),front=add(null,'g'),scene={style:{setProperty(){}}};
const view=robot.mount({scene,back,front,style,artwork:id=>'data:image/png;base64,'+fs.readFileSync('assets/'+art[id]).toString('base64'),add});
if(process.argv[2]==='expression')view.setPose({browLeft:{y:-18,angle:-10},browRight:{y:-8,angle:13},eyeLeft:{scaleY:.85},eyeRight:{scaleY:.85},topGrip:{angle:-3,y:-5},sideGrip:{angle:3}});
const {x,y,width,height}=style.scene;
console.log(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">${process.argv.includes('--transparent')?'':`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#102f35"/>`}${serialize(back)}${source}${serialize(front)}</svg>`);
