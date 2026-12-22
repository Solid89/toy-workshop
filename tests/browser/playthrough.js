// Plays levels FROM..TO with real pointer drags from their stored solutions, corners included; the finger never leaves the screen.
// usage: node tests/browser/playthrough.js [from to step]
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');const [from=1,to=100,step=1]=process.argv.slice(2).map(Number);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:375,height:667},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+root+'/dist/index.html');
  let failures=0;
  for(let n=from;n<=to;n+=step){
    const {replay,drags}=JSON.parse(fs.readFileSync(`${root}/content/campaign/${String(n).padStart(3,'0')}.json`));
    await p.evaluate(n=>{localStorage.clear();localStorage.setItem('toy-workshop.save',JSON.stringify({version:1,revision:1,completedThrough:n-1,coins:0,inventory:{freeze:0,hammer:0,sand:0},settings:{motion:'reduced',sound:false,haptics:false},practiceBestMoves:{}}));},n);
    await p.reload();await p.waitForSelector('body[data-ready]');
    await p.click(`text=Play Level ${n}`);
    if(await p.locator('dialog[open]').count())await p.click('dialog[open] .go');
    let bad=null;
    let k=0;
    for(const [i,count] of drags.entries()){const legs=replay.moves.slice(k,k+=count),m=legs[0];
      const pts=await p.evaluate(legs=>{const {pieceId:id,dx,dy}=legs.at(-1);const P=workshopDebug.play,piece=P.engine.snapshot().find(q=>q.id===id);
        const cells=workshopGeometry.occupiedCells(piece,workshopCampaignData.shapes);
        // grab the trailing cell so the finger has the most room ahead
        cells.sort((a,b)=>(a[0]*dx+a[1]*dy)-(b[0]*dx+b[1]*dy));const [x,y]=cells[0];
        const clamp=([a,b])=>[Math.max(1,Math.min(innerWidth-1,a)),Math.max(1,Math.min(innerHeight-1,b))];
        let X=x+.5,Y=y+.5;return [workshopDebug.toClient(X,Y),...legs.map(l=>clamp(workshopDebug.toClient(X+=l.dx,Y+=l.dy)))];},legs);
      await p.mouse.move(...pts[0]);await p.mouse.down();for(const at of pts.slice(1))await p.mouse.move(...at);await p.mouse.up();
      const moved=await p.evaluate(()=>workshopDebug.play.session.snapshot().moves);
      if(moved!==i+1){bad=`drag ${i+1} (${legs.map(l=>l.action+' '+l.pieceId+' '+l.dx+','+l.dy).join(' | ')}) counted ${moved}`;break;}
    }
    if(!bad&&!(await p.evaluate(n=>workshopDebug.save().completedThrough===n,n)))bad='win not saved';
    if(!bad&&!(await p.evaluate(n=>workshopDebug.save().stars['level-'+String(n).padStart(3,'0')]===3,n)))bad='no items used, but not three stars';
    if(!bad){const left=await p.evaluate(()=>workshopDebug.play.session.snapshot().seconds);if(left<1)bad='won with no time left';}
    if(bad){failures++;console.log('FAIL level',n,bad);}
  }
  console.log(`worker ${from}: done, ${failures} failures, ${errors.length} page errors ${errors.slice(0,3).join(';')}`);await b.close();process.exit(failures||errors.length?1:0);
})();
