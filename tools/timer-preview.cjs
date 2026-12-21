// Static artwork-alignment fixture made using the actual live timer renderer.
// Emits an SVG for raster inspection (not a browser screenshot).
const fs=require('node:fs'),vm=require('node:vm'),timer=require('../timer.js');
const style=vm.runInNewContext(fs.readFileSync('settings/timer.js','utf8')+'\nworkshopTimerStyle');
const vars=Object.fromEntries([...fs.readFileSync('settings/theme.css','utf8').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
const sourceDefs=fs.readFileSync('index.html','utf8').match(/<defs id="timer-defs">([\s\S]+?)<\/defs>/)[1];
const add=(parent,tag,attrs={})=>{const n={tag,attrs,children:[],setAttribute(k,v){this.attrs[k]=v;},replaceChildren(){this.children=[];}};if(parent)parent.children.push(n);return n;};
const serialize=n=>'<'+n.tag+' '+Object.entries(n.attrs).map(([k,v])=>`${k}="${v}"`).join(' ')+'>'+n.children.map(serialize).join('')+'</'+n.tag+'>';
const defs=add(null,'defs'),lenses=add(null,'g'),digits=add(null,'g'),view=timer.mount({style,initialSeconds:40,defs,lenses,digits,add});
const image=fs.readFileSync('assets/Workshop_Placard_Charcoal_Teal.png').toString('base64');
const frozen=process.argv.includes("--frozen");
if(frozen){const ice=Object.fromEntries([...fs.readFileSync("settings/freeze.css","utf8").matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));for(const k of ["light","mid","dark","glow"])vars["--timer-amber-"+k]=ice["--freeze-lens-"+k];}
const snapshots=process.argv.length>2?[Number(process.argv[2])]:[40,18,10,0];
let markup=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${style.width}" height="${style.height*snapshots.length}" viewBox="0 0 ${style.width} ${style.height*snapshots.length}"><defs>${sourceDefs}${defs.children.map(serialize).join('')}<image id="timer-housing" width="${style.width}" height="${style.height}" xlink:href="data:image/png;base64,${image}"/></defs>`;
for(let i=0;i<snapshots.length;i++){
 const seconds=snapshots[i];view.render({seconds,state:seconds===0?'failed':'playing'});
 if(frozen)for(const node of lenses.children)if(node.attrs['data-tone']==='amber')node.attrs.opacity=1;
 markup+=`<g transform="translate(0 ${style.height*i})"><rect width="${style.width}" height="${style.height}" fill="var(--canvas-base)"/><use href="#timer-housing"/>${serialize(lenses)}${serialize(digits)}</g>`;
}
console.log((markup+'</svg>').replace(/var\((--[\w-]+)\)/g,(_,k)=>{if(!vars[k])throw Error('Missing '+k);return vars[k];}).replace(/(?<!xlink:)\bhref=/g,'xlink:href='));
