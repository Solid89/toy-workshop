// Static two-frame board inspection, using the actual hammer frame functions.
// Not a browser screenshot; the coordinate transform approximates a fitted board.
const fs=require('node:fs'),cp=require('node:child_process'),hammer=require('../hammer.js');
const image='data:image/png;base64,'+fs.readFileSync('assets/Hammer.png').toString('base64');
const vars=Object.fromEntries([...fs.readFileSync('settings/theme.css','utf8').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
const catalog=require('../content/catalog.json'),paint=vars[catalog.colors.find(c=>c.id==='red').paint];
const fixture=removed=>cp.execFileSync(process.execPath,['tools/gate-preview.cjs','--actual','--transparent',...(removed?['--hammer-removed']:[])],{encoding:'utf8'}).trim();
function decorate(svg,extra){return svg.replace('</svg>',extra+'</svg>');}
const p=hammer.flightFrame(.95,{x:185,y:660,size:108},{x:50,y:450});
const flight=decorate(fixture(false),`<image xlink:href="${image}" x="${p.x-p.size/2}" y="${p.y-p.size/2}" width="${p.size}" height="${p.size}" transform="rotate(${p.angle} ${p.x} ${p.y})"/>`);
const make=(parent,tag,attrs={})=>{const n={tag,attrs,children:[],setAttribute(k,v){this.attrs[k]=v;},replaceChildren(){this.children=[];},dataset:{},style:{}};parent?.children.push(n);return n;};
const impact=make(null,'g'),root=make(null,'g'),flightNode=make(null,'g'),icon=make(null,'g'),wrapper=make(null,'g');
let tick;global.DOMPoint=class{constructor(x,y){this.x=x;this.y=y;}matrixTransform(){return this;}};
hammer.animate({root,flight:flightNode,icon,button:{children:[{src:image,getBoundingClientRect:()=>({x:131,y:606,width:108,height:108})}],getBoundingClientRect:()=>({})},deck:{getScreenCTM:()=>({})},impact,wrapper,point:[50,450],cells:[[0,4]],color:paint,add:make,swingMs:420,impactMs:260,raf:f=>{tick=f;return 1;},now:()=>0,done:()=>{}});
tick(480);
const serialize=n=>'<'+n.tag+' '+Object.entries(n.attrs).map(([k,v])=>`${k}="${v}"`).join(' ')+'>'+n.children.map(serialize).join('')+'</'+n.tag+'>';
const strike=decorate(fixture(true),serialize(impact).replace('var(--hammer-impact-flash)','#fff0b0'));
const place=(svg,x)=>svg.replace(/<svg /,`<svg x="${x}" y="30" `);
console.log(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="655" viewBox="0 0 1200 655"><rect width="1200" height="655" fill="#0a262c"/><g fill="#f2e3bd" font-family="DejaVu Sans" font-weight="bold" font-size="18" text-anchor="middle"><text x="300" y="24">Swing</text><text x="900" y="24">Impact</text></g>${place(flight,7)}${place(strike,607)}</svg>`);
