// Shared by the browser checks: a small local server (the game loads sounds and toys from files beside the page), a phone-size page, saves made
// with the real rules, and solving a level with real pointer drags from its stored solution. DIST=folder tests a copy of the build.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),C=require('../../app/campaign.js');
const TYPES={html:'text/html',js:'text/javascript',webp:'image/webp',m4a:'audio/mp4',mp3:'audio/mpeg',json:'application/json',webmanifest:'application/manifest+json',png:'image/png'};
const serve=(dir=process.env.DIST||root+'/dist',port=0)=>new Promise(done=>{const s=http.createServer((q,r)=>{let f=path.join(dir,decodeURIComponent(q.url.split(/[?#]/)[0]));if(f.endsWith('/'))f+='index.html';
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':TYPES[f.split('.').pop()]||'application/octet-stream','cache-control':'no-store'});r.end(d);});});
  s.listen(port,'127.0.0.1',()=>done({port:s.address().port,close:()=>new Promise(ok=>{s.closeAllConnections();s.close(ok);})}));});
// A save as it stands after winning every level up to `through`; `edit(state)` can change it further.
function saved(through=0,edit,date='2026-08-20T12:00:00'){
  const m=new Map(),g=C.open({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},{clock:()=>new Date(date),random:()=>.5}),s=g.state();
  s.completedThrough=through;for(let n=1;n<=through;n++){const id='level-'+String(n).padStart(3,'0');s.stars[id]=3;s.practiceBestMoves[id]=9;}
  s.day='';s.love.day=s.love.day||'';s.marks.family=1;edit?.(s);s.revision=1;return JSON.stringify(s);
}
// TODAY=2026-12-23T12:00:00 runs the checks as on that day: a big day's greeting covers the map and hides the buttons they press.
const asToday=async ctx=>{if(process.env.TODAY)await ctx.addInitScript(by=>{const D=Date;globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+by]));}static now(){return D.now()+by;}};},new Date(process.env.TODAY)-Date.now());};
async function open({save=null,date=null,w=390,h=844,dpr=1,motion='no-preference',dir,touch=true,init,who='Woman'}={}){
  const server=await serve(dir),browser=await chromium.launch(),ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,hasTouch:touch,reducedMotion:motion,...process.env.VIDEO&&{recordVideo:{dir:process.env.VIDEO,size:{width:w,height:h}}}}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))errors.push(r.status()+' '+r.url());});
  if(date)await p.clock.install({time:new Date(date)});
  if(!date)await asToday(ctx);if(init)await p.addInitScript(init);const url=`http://127.0.0.1:${server.port}/index.html`,ready=async()=>{await p.waitForSelector('body[data-ready]',{timeout:30000});if(who&&await p.$('#who'))await p.click(`#who >> text="${who}"`);};   // a new game asks who is playing
  await p.addInitScript(v=>{if(v&&!localStorage.getItem('toy-workshop.save'))localStorage.setItem('toy-workshop.save',v);},save);await p.goto(url);await ready();
  const use=async raw=>{await p.evaluate(r=>{localStorage.clear();if(r)localStorage.setItem('toy-workshop.save',r);},raw);await p.reload();await ready();};
  const through=()=>p.waitForFunction(()=>!document.querySelector('dialog[open] .gates[data-leaving]'));   // a block is on its way out through a gate
  const press=async label=>{await through();return p.evaluate(l=>{const b=[...document.querySelectorAll('#hits button')].find(b=>b.getAttribute('aria-label').startsWith(l));if(!b)throw Error('no button '+l);b.click();if(l==='Back to world map')document.querySelector('dialog[open] .leave')?.click();},label);},dialog=()=>p.evaluate(()=>document.getElementById('dialog').open);
  const start=async()=>{await press('Play level');if(await dialog())await p.evaluate(()=>document.querySelector('#dialog-actions .go').click());await p.waitForFunction(()=>!workshopDebug.play?.session.snapshot().suspended);};   // the clock may start once the dialog has finished closing
  return {p,errors,url,use,press,dialog,start,ready,solve:(n,o)=>solve(p,n,o),server,browser,ctx,close:async()=>{await browser.close();await server.close();}};
}
// Plays the stored solution of level n; the finger stays on the screen. Returns what went wrong, or null. `each(i)` runs after every drag.
async function solve(p,n,{each=()=>{},upTo=Infinity,steps=1,from='campaign'}={}){
  const name=`${String(n).padStart(3,'0')}.json`,more=`${root}/content/extras/${name}`; // the game carries the changed board
  const {replay,drags}=JSON.parse(fs.readFileSync(from==='campaign'&&fs.existsSync(more)?more:`${root}/content/${from}/${name}`));let k=0;
  for(const [i,count] of drags.entries()){if(i>=upTo)return null;const legs=replay.moves.slice(k,k+=count),say=()=>`drag ${i+1} (${legs.map(l=>`${l.action} ${l.pieceId} ${l.dx},${l.dy}`).join(' | ')})`;
    await p.waitForFunction(()=>!workshopDebug.play?.rising);
    const pts=await p.evaluate(legs=>{const last=legs.at(-1),P=workshopDebug.play,q=P.engine.snapshot().find(q=>q.id===last.pieceId);if(!q)return null;const cells=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes),clamp=([a,b])=>[Math.max(1,Math.min(innerWidth-1,a)),Math.max(1,Math.min(innerHeight-1,b))];
      const gate=last.gateId&&P.level.gates.find(g=>g.id===last.gateId);if(gate?.swap&&q.color!=='rainbow'&&P.engine.gateColor(gate.id)!==q.color){P.engine.flip();P.ran=0;}      // a two-colour exit comes round by itself; the check does not wait for it
      if(last.action==='turn')return [workshopDebug.toClient(cells[0][0]+.5,cells[0][1]+.5)];cells.sort((a,b)=>(a[0]*last.dx+a[1]*last.dy)-(b[0]*last.dx+b[1]*last.dy));const way=c=>{let X=c[0]+.5,Y=c[1]+.5;return [workshopDebug.toClient(X,Y),...legs.map(l=>workshopDebug.toClient(X+=l.dx,Y+=l.dy))];},on=w=>w.every(([x,y])=>x>0&&x<innerWidth&&y>0&&y<innerHeight);
      // as a finger would: by the far end of the block when the near one would have to leave the screen
      const near=way(cells[0]);return (on(near)?near:way(cells.at(-1))).map(clamp);},legs);
    if(!pts)return say()+': no such block';await p.mouse.move(...pts[0]);await p.mouse.down();for(const at of pts.slice(1))await p.mouse.move(...at,{steps});await p.mouse.up();
    const moves=await p.evaluate(()=>workshopDebug.play?.session.snapshot().moves);if(moves!==i+1)return say()+' counted '+moves;await each(i+1);
  }
  return null;
}
module.exports={asToday,root,serve,saved,open,solve,C};
