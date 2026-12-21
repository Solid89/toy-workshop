// Renderer-derived composition. CSS flow, effects, and type are approximated.
// It is deliberately not a browser screenshot or a substitute for device QA.
const fs=require('node:fs'),cp=require('node:child_process');
const vars=Object.fromEntries([...fs.readFileSync('settings/theme.css','utf8').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m=>[m[1],m[2].trim()]));
const c=k=>vars['--'+k],n=k=>parseFloat(c(k)),clamp=(a,x,b)=>Math.min(b,Math.max(a,x));
const w=Number(process.argv[2])||512,h=Number(process.argv[3])||768;
const safe=n('safe-gutter'),W=Math.min(w-2*safe,n('screen-max-width')),gap=clamp(...[...c('section-gap').matchAll(/[\d.]+/g)].map((v,i)=>Number(v[0])*(i===1?h/100:1)));
const headerH=67,sceneW=Math.min(W,W*n('timer-width')/100*1.253,h*n('timer-height-budget')/100*1.253),sceneH=sceneW/(2377/1259);
const toolW=Math.min(W,Math.max(n('toolbar-min-width'),Math.min(W*.9,h*n('toolbar-height-budget')/100))),button=(toolW-12-toolW*.035*3)/4;
const slot=h-2*safe-headerH-sceneH-button-12-3*gap;
const board=Math.min(W-12,slot-24),boardY=safe+headerH+sceneH+gap*2+(slot-board)/2;
const fixture=500/(1-2*n('rim-fraction')),margin=14,scale=board/fixture;
const run=(file,args)=>cp.execFileSync(process.execPath,['tools/'+file,...args],{maxBuffer:25*1024*1024}).toString().trim();
function place(markup,x,y,width,height){
 return markup.replace(/<svg([^>]+)>/,(_,attrs)=>'<svg '+attrs.replace(/\b(width|height)="[^"]*"/g,'')+' x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'">');
}
const data=fs.readFileSync('assets/Canvas_Weave.png').toString('base64');
const heading=clamp(18.4,h*.03,26.4);
console.log(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><radialGradient id="screen-canvas" cx=".35" cy=".2" r=".9"><stop stop-color="${c('canvas-lit')}"/><stop offset=".48" stop-color="${c('canvas-base')}"/><stop offset="1" stop-color="${c('canvas-shade')}"/></radialGradient><pattern id="screen-weave" patternUnits="userSpaceOnUse" width="128" height="128"><image xlink:href="data:image/png;base64,${data}" width="128" height="128" opacity=".12"/></pattern><linearGradient id="screen-plaque" x2=".4" y2="1"><stop stop-color="${c('plaque-shadow')}"/><stop offset="1" stop-color="${c('plaque')}"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#screen-canvas)"/><rect width="${w}" height="${h}" fill="url(#screen-weave)"/>
<g font-family="DejaVu Sans" text-anchor="middle"><rect x="${w/2-84}" y="${safe}" width="168" height="43" rx="13" fill="url(#screen-plaque)" stroke="${c('plaque-edge')}"/><text x="${w/2}" y="${safe+23}" font-size="${heading*.87}" font-weight="bold" fill="${c('ink')}">Level 3</text><text x="${w/2}" y="${safe+36}" font-size="10" font-weight="bold" letter-spacing="1" fill="${c('accent')}">TOY WORKSHOP</text><rect x="${w/2-32}" y="${safe+47}" width="64" height="19" rx="10" fill="url(#screen-plaque)" stroke="${c('plaque-edge')}"/><text x="${w/2}" y="${safe+60}" font-size="11.5" font-weight="bold" fill="${c('ink')}">Moves 0</text><circle cx="${w/2+W/2-22}" cy="${safe+33}" r="21" fill="${c('info-face')}" stroke="${c('info-edge')}"/><text x="${w/2+W/2-22}" y="${safe+39}" font-size="18" fill="${c('ink')}" font-family="Georgia" font-weight="bold">i</text></g>
${place(run('robot-preview.cjs',['--transparent']),(w-sceneW)/2,safe+headerH+gap,sceneW,sceneH)}
${place(run('gate-preview.cjs',['--actual','--transparent','--scale='+1/scale]),(w-board)/2-margin*scale,boardY-margin*scale,board+2*margin*scale,board+2*margin*scale)}
${place(run('toolbar-preview.cjs',['--single','--transparent']),(w-840*button/174)/2,h-safe-button-18*button/174,840*button/174,202*button/174)}
</svg>`);
