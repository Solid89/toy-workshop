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
const frozen=process.argv.includes('--frozen'),sand=process.argv.includes('--sand');
const asset=name=>'data:image/png;base64,'+fs.readFileSync('assets/'+name).toString('base64');
const frost=()=>{const d=clamp(44,w*.12,108),url=asset('Freeze_Frost_Edge.png');
  return `<defs><linearGradient id="freeze-edge-fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="white"/><stop offset=".48" stop-color="white"/><stop offset=".68" stop-color="black"/><stop offset="1" stop-color="black"/></linearGradient><mask id="freeze-edge-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${2*d}" height="${d}"><rect width="${2*d}" height="${d}" fill="url(#freeze-edge-fade)"/></mask><pattern id="freeze-screen-edge" width="${2*d}" height="${d}" patternUnits="userSpaceOnUse"><image xlink:href="${url}" width="${2*d}" height="${d}" mask="url(#freeze-edge-mask)"/></pattern><radialGradient id="freeze-preview-blue"><stop stop-color="#087dcb" stop-opacity=".5"/><stop offset="1" stop-color="#087dcb" stop-opacity=".1"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#freeze-preview-blue)"/><g opacity=".96"><rect width="${w}" height="${d}" fill="url(#freeze-screen-edge)"/><rect width="${w}" height="${d}" fill="url(#freeze-screen-edge)" transform="translate(${w} ${h}) rotate(180)"/><rect width="${h}" height="${d}" fill="url(#freeze-screen-edge)" transform="translate(0 ${h}) rotate(-90)"/><rect width="${h}" height="${d}" fill="url(#freeze-screen-edge)" transform="translate(${w} 0) rotate(90)"/></g>`;};
const ice=()=>{const tw=sceneW*1897/2377,th=sceneH*829/1259,tx=(w-tw)/2,ty=safe+headerH+gap+sceneH-th;
return `<image xlink:href="${asset('Freeze_Icicles.png')}" x="${tx+tw*.14}" y="${ty+th*.78}" width="${tw*.72}" height="${th*.34}" preserveAspectRatio="none"/><rect x="${w/2-42}" y="${ty+th-4}" width="84" height="13" rx="6" fill="#0b3237"/><text x="${w/2}" y="${ty+th+5}" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="7.5" fill="#ffd47b">TIMER FROZEN</text>`;};
const sandEffect=()=>{
 const tw=sceneW*1897/2377,th=sceneH*829/1259,tx=(w-tw)/2,ty=safe+headerH+gap+sceneH-th;
 const bs=button/174,pad=button*n('tool-icon-padding')/100;
 const from={x:(w-840*bs)/2+(33+2*200+87)*bs,y:h-safe-button/2,size:button-2*pad};
 const to={x:tx+tw*.26,y:ty+th*.76};
 const p=require('../sand.js').transferFrame(.5,from,to);
 const g=p.grains.map((v,i)=>`<circle cx="${v.x}" cy="${v.y}" r="${v.r}" opacity="${v.opacity}" fill="${i%3?'#ffbd4b':'#fff2bb'}"/>`).join('');
 return `<rect x="${tx+tw*.13}" y="${ty+th*.01}" width="42" height="16" rx="8" fill="#30250b" stroke="#ffbd4b"/><text x="${tx+tw*.13+21}" y="${ty+th*.01+11}" text-anchor="middle" font-family="DejaVu Sans" font-size="10" font-weight="bold" fill="#fff2bb">+10s</text><path d="M${p.source.x} ${p.source.y} Q${p.bend.x} ${p.bend.y} ${p.to.x} ${p.to.y}" stroke="#ffbd4b" stroke-width="3.5" stroke-opacity=".22" fill="none"/>${g}<circle cx="${to.x}" cy="${to.y}" r="9" fill="none" stroke="#fff2bb" stroke-width="2" opacity=".75"/><image xlink:href="${asset('Sand_Timer.png')}" x="${p.x-p.size/2}" y="${p.y-p.size/2}" width="${p.size}" height="${p.size}" transform="rotate(${p.angle} ${p.x} ${p.y})"/>`;
};
const heading=clamp(18.4,h*.03,26.4);
console.log(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><radialGradient id="screen-canvas" cx=".35" cy=".2" r=".9"><stop stop-color="${c('canvas-lit')}"/><stop offset=".48" stop-color="${c('canvas-base')}"/><stop offset="1" stop-color="${c('canvas-shade')}"/></radialGradient><pattern id="screen-weave" patternUnits="userSpaceOnUse" width="128" height="128"><image xlink:href="data:image/png;base64,${data}" width="128" height="128" opacity=".12"/></pattern><linearGradient id="screen-plaque" x2=".4" y2="1"><stop stop-color="${c('plaque-shadow')}"/><stop offset="1" stop-color="${c('plaque')}"/></linearGradient></defs>
<rect width="${w}" height="${h}" fill="url(#screen-canvas)"/><rect width="${w}" height="${h}" fill="url(#screen-weave)"/>
${frozen?frost():''}
<g font-family="DejaVu Sans" text-anchor="middle"><rect x="${w/2-84}" y="${safe}" width="168" height="43" rx="13" fill="url(#screen-plaque)" stroke="${c('plaque-edge')}"/><text x="${w/2}" y="${safe+23}" font-size="${heading*.87}" font-weight="bold" fill="${c('ink')}">Level 3</text><text x="${w/2}" y="${safe+36}" font-size="10" font-weight="bold" letter-spacing="1" fill="${c('accent')}">TOY WORKSHOP</text><rect x="${w/2-32}" y="${safe+47}" width="64" height="19" rx="10" fill="url(#screen-plaque)" stroke="${c('plaque-edge')}"/><text x="${w/2}" y="${safe+60}" font-size="11.5" font-weight="bold" fill="${c('ink')}">Moves 0</text><circle cx="${w/2+W/2-22}" cy="${safe+33}" r="21" fill="${c('info-face')}" stroke="${c('info-edge')}"/><text x="${w/2+W/2-22}" y="${safe+39}" font-size="18" fill="${c('ink')}" font-family="Georgia" font-weight="bold">i</text></g>
${place(run('robot-preview.cjs',['--transparent',...(frozen?['--frozen']:[]),...(sand?['--sand']:[])]),(w-sceneW)/2,safe+headerH+gap,sceneW,sceneH)}
${frozen?ice():''}
${frozen?`<rect x="${(w-board)/2-1.5}" y="${boardY-1.5}" width="${board+3}" height="${board+3}" rx="${board*.07}" fill="none" stroke="#47dfff" stroke-width="2" opacity=".65"/>`:''}
${place(run('gate-preview.cjs',['--actual','--transparent','--scale='+1/scale]),(w-board)/2-margin*scale,boardY-margin*scale,board+2*margin*scale,board+2*margin*scale)}
${place(run('toolbar-preview.cjs',['--single','--transparent',...(frozen?['--frozen']:[]),...(sand?['--sand']:[])]),(w-840*button/174)/2,h-safe-button-18*button/174,840*button/174,202*button/174)}
${sand?sandEffect():''}
</svg>`);
