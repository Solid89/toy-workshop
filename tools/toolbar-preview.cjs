// Static artwork/material fixture: DOM contents come from the actual toolbar
// renderer; SVG material lighting approximates CSS for inspection, not a screenshot.
const fs=require('node:fs'),toolbar=require('../toolbar.js');
const catalog=JSON.parse(fs.readFileSync('content/catalog.json'));
const tools=Object.fromEntries(catalog.tools.map(t=>[t.id,t]));
const files=Object.fromEntries(catalog.artwork.map(a=>[a.id,a.file]));
const image=file=>'data:image/png;base64,'+fs.readFileSync('assets/'+file).toString('base64');
const vars=Object.fromEntries([...fs.readFileSync('settings/theme.css','utf8').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
const create=tag=>({tag,attrs:{},children:[],textContent:'',append(n){this.children.push(n);},setAttribute(k,v){this.attrs[k]=v;}});
const root=create('div'),view=toolbar.mount({root,tools,artwork:id=>image(files[id]),create});
const frozen=process.argv.includes("--frozen"),sand=process.argv.includes("--sand");
const single=process.argv.includes('--single'),c=k=>vars['--'+k],w=840,h=single?202:402,button=174,gap=26,start=33;
const radius=button*parseFloat(c('tool-radius'))/100,pad=button*parseFloat(c('tool-icon-padding'))/100;
let output=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="leather" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="${c('tool-lit')}"/><stop offset=".82" stop-color="${c('tool-shade')}"/></linearGradient>
<linearGradient id="edge" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#7db2ae"/><stop offset=".6" stop-color="#2b6368"/><stop offset="1" stop-color="#041e25"/></linearGradient>
<radialGradient id="canvas"><stop stop-color="${c('canvas-lit')}"/><stop offset="1" stop-color="${c('canvas-shade')}"/></radialGradient>
<radialGradient id="gold" cx=".31" cy=".21" r=".84"><stop stop-color="${c('badge-light')}"/><stop offset=".53" stop-color="${c('badge-mid')}"/><stop offset="1" stop-color="${c('badge-shade')}"/></radialGradient>
<pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse"><image xlink:href="${image('Leather_Grain.png')}" width="128" height="128" opacity=".13"/></pattern>
<pattern id="fabric" width="128" height="128" patternUnits="userSpaceOnUse"><image xlink:href="${image('Canvas_Weave.png')}" width="128" height="128" opacity=".14"/></pattern>
</defs>${process.argv.includes('--transparent')?'':`<rect width="${w}" height="${h}" fill="url(#canvas)"/><rect width="${w}" height="${h}" fill="url(#fabric)"/>`}`;
for(const [row,inventory] of (single?[[0,frozen?{freeze:1,hammer:8,sand:3}:sand?{freeze:6,hammer:8,sand:2}:{freeze:0,hammer:0,sand:0}]]:[[0,{freeze:6,hammer:8,sand:3}],[1,{freeze:0,hammer:0,sand:0}]])){
 view.setInventory(inventory);
 root.children.forEach((n,i)=>{
  const x=start+i*(button+gap),y=18+row*196,badge=n.children.find(n=>n.attrs.class==='tool-badge');
  output+=`<rect x="${x}" y="${y+8}" width="${button}" height="${button}" rx="${radius}" fill="#041c22" opacity=".9"/><rect x="${x}" y="${y+4}" width="${button}" height="${button}" rx="${radius}" fill="#072b30"/><rect x="${x}" y="${y}" width="${button}" height="${button}" rx="${radius}" fill="url(#leather)" stroke="url(#edge)" stroke-width="2.5"/><rect x="${x+1}" y="${y+1}" width="${button-2}" height="${button-2}" rx="${radius-1}" fill="url(#grain)"/>${sand&&i===2?'':'<image xlink:href="'+n.children[0].src+'" x="'+(x+pad)+'" y="'+(y+pad)+'" width="'+(button-2*pad)+'" height="'+(button-2*pad)+'"/>'}`;
  if(frozen&&i===0)output+='<rect x="'+x+'" y="'+y+'" width="'+button+'" height="'+button+'" rx="'+radius+'" fill="none" stroke="#47dfff" stroke-width="5"/>';
  if(badge){const bx=x+button-15,by=y+13,r=23;output+=`<circle cx="${bx}" cy="${by+4}" r="${r}" fill="#84501c"/><circle cx="${bx}" cy="${by}" r="${r}" fill="url(#gold)" stroke="${c('badge-edge')}" stroke-width="1.4"/><path d="M${bx-15} ${by-9} Q${bx} ${by-28} ${bx+15} ${by-9}" stroke="#fff5ba" stroke-opacity=".7" stroke-width="2" fill="none"/><text x="${bx}" y="${by+9}" font-family="DejaVu Sans" font-size="27" font-weight="bold" fill="${c('badge-ink')}" text-anchor="middle">${badge.textContent}</text>`;}
 });
}
console.log(output+'</svg>');
