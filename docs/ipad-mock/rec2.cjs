const kit=require('/home/user/tw35/repo/tests/browser/kit.js'),fs=require('fs');(async()=>{const X=8*85.508,clip={x:586.77-62,y:173.97-60,width:X+124,height:X+120};
const o=await kit.open({save:kit.saved(36,s=>{s.love.day='2026-12-24';s.events={'christmas-2026':90};s.feted={'christmas-2026':1};},'2026-12-24T12:00:00'),date:'2026-12-24T12:00:00',w:1376,h:1032,dpr:1.2}),p=o.p;
const {replay,drags}=JSON.parse(fs.readFileSync(kit.root+'/content/campaign/037.json'));await o.start();await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+500));
const legs=i=>{let k=0;for(let j=0;j<i;j++)k+=drags[j];return replay.moves.slice(k,k+drags[i]);};
const path=L=>p.evaluate(L=>{const l=L.at(-1),q=workshopDebug.play.engine.snapshot().find(q=>q.id===l.pieceId),c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes);if(l.action==='turn')return [workshopDebug.toClient(c[0][0]+.5,c[0][1]+.5)];c.sort((a,b)=>(a[0]*l.dx+a[1]*l.dy)-(b[0]*l.dx+b[1]*l.dy));let X=c[0][0]+.5,Y=c[0][1]+.5;return [workshopDebug.toClient(X,Y),...L.map(m=>workshopDebug.toClient(X+=m.dx,Y+=m.dy))];},L);
const loot=()=>p.evaluate(()=>{const P=workshopDebug.play,a=P.loot.map(f=>workshopDebug.at(f.x,f.y));P.loot.length=0;return a;});
// which drags send a candy cane out: found by playing once, then the level is started again
const will=[];for(let i=0;i<drags.length&&will.length<3;i++){const pts=await path(legs(i));await p.mouse.move(...pts[0]);await p.mouse.down();for(const q of pts.slice(1))await p.mouse.move(...q);await p.mouse.up();if((await loot()).length)will.push(i);await p.clock.runFor(700);}
console.log('drags',will);await p.evaluate(()=>workshopDebug.game.restart());await p.clock.runFor(900);await p.evaluate(()=>document.querySelector('dialog[open] .go')?.click());await p.clock.runFor(900);
let f=0;const events=[],shot=()=>p.screenshot({path:`${__dirname}/c/${String(f++).padStart(3,'0')}.png`,clip,animations:'allow'});
const note=async()=>{for(const [x,y] of await loot())events.push({f,x:(x-clip.x)/clip.width,y:(y-clip.y)/clip.height});};
for(let i=0;i<=will.at(-1);i++){const pts=await path(legs(i));
 if(!will.includes(i)){await p.mouse.move(...pts[0]);await p.mouse.down();for(const q of pts.slice(1))await p.mouse.move(...q);await p.mouse.up();await p.clock.runFor(700);await loot();continue;}
 await shot();await p.mouse.move(...pts[0]);await p.mouse.down();const len=pts.slice(1).map((q,k)=>Math.hypot(q[0]-pts[k][0],q[1]-pts[k][1])),tot=len.reduce((a,b)=>a+b,0),N=16;
 for(let s=1;s<=N;s++){let u=s/N;u=u*u*(3-2*u)*tot;let k=0;while(k<len.length-1&&u>len[k]){u-=len[k];k++;}const a=pts[k],b=pts[k+1],v=Math.min(1,u/len[k]);await p.mouse.move(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v);await note();await p.clock.runFor(50);await shot();}
 await p.mouse.up();await note();for(let s=0;s<22;s++){await p.clock.runFor(50);await note();await shot();}}
for(let s=0;s<14;s++){await p.clock.runFor(50);await shot();}
fs.writeFileSync(__dirname+'/c/meta.json',JSON.stringify({events,n:f}));console.log(f,JSON.stringify(events));process.exit();})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1);});
