// Plays levels FROM..TO with real pointer drags from their stored solutions; the finger never leaves the screen.
// usage: node tests/browser/playthrough.js [from to step]
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');const [from=1,to=100,step=1]=process.argv.slice(2).map(Number);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:375,height:667},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+root+'/dist/index.html');
  let failures=0;
  for(let n=from;n<=to;n+=step){
    const {replay}=JSON.parse(fs.readFileSync(`${root}/content/campaign/${String(n).padStart(3,'0')}.json`));
    await p.evaluate(n=>localStorage.setItem('toy-workshop.save',JSON.stringify({version:1,revision:1,completedThrough:n-1,coins:0,inventory:{freeze:0,hammer:0,sand:0},settings:{motion:'reduced',sound:false,haptics:false},practiceBestMoves:{}})),n);
    await p.reload();await p.waitForSelector('body[data-ready]');
    await p.click(`text=Play Level ${n}`);
    if(await p.locator('dialog[open]').count())await p.click('dialog[open] .go');
    let bad=null;
    for(const [i,m] of replay.moves.entries()){
      const pts=await p.evaluate(({id,dx,dy})=>{const P=workshopDebug.play,piece=P.engine.snapshot().find(q=>q.id===id);
        const cells=workshopGeometry.occupiedCells(piece,workshopCampaignData.shapes);
        // grab the trailing cell so the finger has the most room ahead
        cells.sort((a,b)=>(a[0]*dx+a[1]*dy)-(b[0]*dx+b[1]*dy));const [x,y]=cells[0];
        const clamp=([a,b])=>[Math.max(1,Math.min(innerWidth-1,a)),Math.max(1,Math.min(innerHeight-1,b))];
        return [workshopDebug.toClient(x+.5,y+.5),clamp(workshopDebug.toClient(x+.5+dx,y+.5+dy))];},{id:m.pieceId,dx:m.dx,dy:m.dy});
      await p.mouse.move(...pts[0]);await p.mouse.down();await p.mouse.move(...pts[1],{steps:3});await p.mouse.up();
      const moved=await p.evaluate(()=>workshopDebug.play.session.snapshot().moves);
      if(moved!==i+1){bad=`move ${i+1} (${m.action} ${m.pieceId} ${m.dx},${m.dy}) did not register`;break;}
    }
    if(!bad&&!(await p.evaluate(n=>workshopDebug.save().completedThrough===n,n)))bad='win not saved';
    if(bad){failures++;console.log('FAIL level',n,bad);}
  }
  console.log(`worker ${from}: done, ${failures} failures, ${errors.length} page errors ${errors.slice(0,3).join(';')}`);await b.close();process.exit(failures||errors.length?1:0);
})();
