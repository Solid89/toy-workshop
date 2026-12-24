const kit=require('/home/user/tw35/repo/tests/browser/kit.js'),fs=require('fs');(async()=>{const X=(8*85.508);
const o=await kit.open({save:kit.saved(36,s=>{s.love.day='2026-12-24';s.events={'christmas-2026':90};s.feted={'christmas-2026':1};},'2026-12-24T12:00:00'),date:'2026-12-24T12:00:00',w:1376,h:1032,dpr:1.2}),p=o.p;await o.start();
const {replay,drags}=JSON.parse(fs.readFileSync(kit.root+'/content/campaign/037.json')),clip={x:586.77-62,y:173.97-60,width:X+124,height:X+120};
const last=drags.length-1;await o.solve(37,{upTo:2});let t0=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(t0+1500));
const shot=n=>p.screenshot({path:`${__dirname}/b/${n}.png`,clip,animations:'allow'});
const legs=i=>{let k=0;for(let j=0;j<i;j++)k+=drags[j];return replay.moves.slice(k,k+drags[i]);};
const rec=async(i,tag,N,after)=>{const L=legs(i),pts=await p.evaluate(L=>{const l=L.at(-1),q=workshopDebug.play.engine.snapshot().find(q=>q.id===l.pieceId),c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes);c.sort((a,b)=>(a[0]*l.dx+a[1]*l.dy)-(b[0]*l.dx+b[1]*l.dy));let X=c[0][0]+.5,Y=c[0][1]+.5;return [workshopDebug.toClient(X,Y),...L.map(m=>workshopDebug.toClient(X+=m.dx,Y+=m.dy))];},L);
 await shot(tag+'000');await p.mouse.move(...pts[0]);await p.mouse.down();const len=pts.slice(1).map((q,k)=>Math.hypot(q[0]-pts[k][0],q[1]-pts[k][1])),tot=len.reduce((a,b)=>a+b);
 for(let f=1;f<=N;f++){let u=f/N;u=u*u*(3-2*u)*tot;let k=0;while(k<len.length-1&&u>len[k]){u-=len[k];k++;}const a=pts[k],b=pts[k+1],v=Math.min(1,u/len[k]);await p.mouse.move(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v);await p.clock.runFor(50);await shot(tag+String(f).padStart(3,'0'));}
 await p.mouse.up();for(let f=1;f<=after;f++){await p.clock.runFor(50);await shot(tag+String(N+f).padStart(3,'0'));}};
await rec(2,'a',38,24);console.log('one',await p.evaluate(()=>[workshopDebug.play.session.snapshot().moves,workshopDebug.play.engine.snapshot().length]));
await p.clock.resume();
// the rest up to the last block
for(let i=3;i<last;i++){const L=legs(i),pts=await p.evaluate(L=>{const l=L.at(-1),P=workshopDebug.play,q=P.engine.snapshot().find(q=>q.id===l.pieceId),c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes);if(l.action==='turn')return [workshopDebug.toClient(c[0][0]+.5,c[0][1]+.5)];c.sort((a,b)=>(a[0]*l.dx+a[1]*l.dy)-(b[0]*l.dx+b[1]*l.dy));let X=c[0][0]+.5,Y=c[0][1]+.5;return [workshopDebug.toClient(X,Y),...L.map(m=>workshopDebug.toClient(X+=m.dx,Y+=m.dy))];},L);await p.mouse.move(...pts[0]);await p.mouse.down();for(const q of pts.slice(1))await p.mouse.move(...q);await p.mouse.up();}
await p.waitForTimeout(1200);t0=await p.evaluate(()=>Date.now());await p.clock.pauseAt(new Date(t0+300));await rec(last,'z',16,10);console.log('two',await p.evaluate(()=>[workshopDebug.play.result,workshopDebug.play.engine.snapshot().length]));process.exit();})().catch(e=>{console.log('ERR',e.message.slice(0,300));process.exit(1);});
