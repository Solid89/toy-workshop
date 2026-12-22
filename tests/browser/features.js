// Tools, restart, pause, settings, shop, time-out, 49→50→51 transition and reload persistence.
const {chromium}=require('playwright'),path=require('node:path');const shots=process.argv[2],part=process.argv[3]; // parts: tools, worlds, shutter; run them side by side, or leave out for all
if(!part){const {spawn}=require('node:child_process');Promise.all(['tools','worlds','shutter'].map(n=>new Promise(done=>spawn(process.execPath,[__filename,shots,n],{stdio:'inherit'}).on('exit',done)))).then(all=>process.exit(all.some(Boolean)?1:0));}
else 
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const url='file://'+path.resolve(__dirname,'../../dist/index.html');let bad=0;
  const check=(name,ok)=>{console.log(ok?'ok  ':'FAIL',name);if(!ok)bad++;};
  const save=()=>p.evaluate(()=>workshopDebug.save()),snap=()=>p.evaluate(()=>({...workshopDebug.play.session.snapshot(),left:workshopDebug.play.engine.snapshot().length}));
  const dlg=()=>p.locator('dialog[open]').count(),title=()=>p.textContent('#dialog-title');
  const start=async()=>{await p.click('[aria-label^="Play level"]');if(await dlg())await p.click('dialog .go');};
  const solve=async(level,each=()=>{})=>{const e=require(`../../content/campaign/${String(level).padStart(3,'0')}.json`);let k=0;
    for(const n of e.drags){const legs=e.replay.moves.slice(k,k+=n);const pts=await p.evaluate(legs=>{const {pieceId:id,dx,dy}=legs.at(-1),q=workshopDebug.play.engine.snapshot().find(q=>q.id===id),cells=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes);
        cells.sort((a,b)=>(a[0]*dx+a[1]*dy)-(b[0]*dx+b[1]*dy));let [X,Y]=cells[0];X+=.5;Y+=.5;const c=([a,b])=>[Math.max(1,Math.min(innerWidth-1,a)),Math.max(1,Math.min(innerHeight-1,b))];
        return [workshopDebug.toClient(X,Y),...legs.map(l=>c(workshopDebug.toClient(X+=l.dx,Y+=l.dy)))];},legs);
      await p.mouse.move(...pts[0]);await p.mouse.down();for(const at of pts.slice(1))await p.mouse.move(...at,{steps:2});await p.mouse.up();await each();}};
  await p.goto(url);await p.waitForSelector('body[data-ready]');
  if(part==='tools'){
  check('new player starts at level 1 with a starter kit',(await save()).coins===500&&(await save()).inventory.hammer===3);
  await start();let s;
  await p.evaluate(()=>{window.shown=[];const draw=workshopDraw.clock;workshopDraw.clock=(g,o)=>{shown.push(o.left);draw(g,o);};window.dashes=0;const dash=CanvasRenderingContext2D.prototype.setLineDash;CanvasRenderingContext2D.prototype.setLineDash=function(v){if(v.length)dashes++;dash.call(this,v);};});
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);c.setting('motion','full');const P=workshopDebug.play;P.session.start();const t=performance.now.bind(performance);performance.now=()=>t()+40000;});await p.waitForTimeout(120);await p.evaluate(()=>{shown.length=0;});
  await p.click('[aria-label^="Hourglass"]');s=await snap();await p.waitForTimeout(1300);
  check('the timer bar refills in steps instead of jumping',await p.evaluate(()=>{const up=shown.filter((v,i)=>i&&v>shown[i-1]+1).length,most=Math.max(...shown.map((v,i)=>i?v-shown[i-1]:0));return up>=4&&most<22000&&Math.max(...shown)-Math.min(...shown)>25000;}));check('hourglass adds 30s and spends one',s.seconds>=45&&(await save()).inventory.sand===2);
  await p.click('[aria-label^="Freeze"]');s=await snap();check('freeze stops the clock',s.frozen&&(await save()).inventory.freeze===2);
  await p.waitForTimeout(700);check('the screen freezes over',await p.evaluate(()=>workshopDebug.play.ice===1));
  await p.evaluate(()=>{const t=performance.now.bind(performance);performance.now=()=>t()+9600;});await p.waitForFunction(()=>workshopDebug.play.thawing&&workshopDebug.play.ice<.8&&workshopDebug.play.ice>.1,null,{timeout:6000});await p.screenshot({path:shots+'/features_thaw.png'});
  await p.waitForFunction(()=>workshopDebug.play.ice===0,null,{timeout:6000});check('then visibly thaws back to normal',!(await snap()).frozen);
  await p.click('[aria-label^="Hammer"]');await p.waitForTimeout(200);check('an armed hammer draws no dotted outlines',await p.evaluate(()=>workshopDebug.play.armed&&dashes===0));await p.screenshot({path:shots+'/features_hammer.png'});
  const before=s.left;const pt=await p.evaluate(()=>{const P=workshopDebug.play,q=P.engine.snapshot().find(q=>P.engine.canDestroy(q.id));const c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes)[0];return workshopDebug.toClient(c[0]+.5,c[1]+.5);});
  await p.mouse.click(...pt);s=await snap();check('hammer breaks one block',s.left===before-1&&(await save()).inventory.hammer===2);
  await p.click('[aria-label="Restart level"]');s=await snap();check('restart restores every block for free',s.left===before&&s.moves===0&&(await save()).inventory.hammer===2);
  for(let i=0;i<3;i++){const at=await p.evaluate(()=>{const P=workshopDebug.play,q=P.engine.snapshot()[0],c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes)[0];return workshopDebug.toClient(c[0]+.5,c[1]+.5);});
    await p.mouse.move(...at);await p.mouse.down();await p.mouse.move(at[0]+9,at[1]+2);await p.mouse.up();await p.mouse.down();await p.waitForTimeout(200);await p.mouse.move(at[0]+4,at[1]);await p.mouse.up();}
  check('quick re-grab during the snap animation is safe',errors.length===0);
  await p.click('[aria-label="Restart level"]');await p.click('[aria-label="Pause"]');s=await snap();check('pause stops the clock',(await title())==='Paused'&&s.suspended);
  await p.click('dialog >> text=Resume');check('resume',!(await snap()).suspended);
  await p.click('[aria-label="Settings"]');await p.click('dialog >> text=Sound: On');check('sound setting saved',(await save()).settings.sound===false);await p.click('dialog >> text=Done');
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);for(let i=0;i<2;i++)c.spend('hammer');});
  await p.click('[aria-label^="Hammer"]');await p.waitForTimeout(100);check('empty tool offers a purchase',(await title())==='Out of Hammer');
  await p.click('dialog >> text=Buy one for 500');check('buying spends coins',(await save()).coins===0&&(await save()).inventory.hammer===1);
  await p.screenshot({path:shots+'/features_game.png'});
  await p.evaluate(()=>{const t=performance.now.bind(performance);performance.now=()=>t()+600000;});
  await p.evaluate(()=>workshopDebug.play.session.start());await p.evaluate(()=>{const t=performance.now.bind(performance);performance.now=()=>t()+600000;});
  await p.waitForTimeout(1000);check('robot is fully hidden behind the placard before the dialog',await p.evaluate(()=>workshopDebug.play.robot.pose.hidden===true)&&!(await dlg()));
  await p.waitForSelector('dialog[open]');check('time runs out into a retry screen',(await title())==="Time's up");
  // magnetic exit: the block is taken while the finger is still down, as one move
  await p.click('dialog >> text=Try again');await p.waitForTimeout(500);
  check('robot comes back on retry',await p.evaluate(()=>!workshopDebug.play.robot.pose.hidden));
  const one=require('../../content/campaign/001.json');let f=0;
  for(const n of one.drags){const legs=one.replay.moves.slice(f,f+=n),pts=await p.evaluate(legs=>{const {pieceId:id,dx,dy}=legs.at(-1),q=workshopDebug.play.engine.snapshot().find(q=>q.id===id),c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes);c.sort((a,b)=>(a[0]*dx+a[1]*dy)-(b[0]*dx+b[1]*dy));let [x,y]=c[0];x+=.5;y+=.5;
      return [workshopDebug.toClient(x,y),...legs.map(l=>workshopDebug.toClient(x+=l.dx,y+=l.dy))];},legs);
    const left=(await snap()).left;await p.mouse.move(...pts[0]);await p.mouse.down();for(const at of pts.slice(1))await p.mouse.move(...at,{steps:12});
    if(legs.at(-1).action==='exit'){s=await snap();check('exit takes the block before release',s.left===left-1);const mv=s.moves;await p.mouse.up();check('release adds no extra move',(await snap()).moves===mv);break;}
    await p.mouse.up();}
  }
  if(part==='worlds'){ // 49 to 50 to 51, the star screen and the map
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);for(let n=1;n<=49;n++)c.win(n,9);});
  await p.reload();await p.waitForSelector('body[data-ready]');check('reload resumes at level 50',(await save()).completedThrough===49);
  await start();
  await solve(50);
  await p.waitForSelector('dialog[open]');check('level 50 win screen',(await title())==='Level 50 complete!');check('par without items earns three stars and the bonus',await p.evaluate(()=>workshopStars.playing.count===3)&&(await p.textContent('#dialog-body')).includes('+25 bonus')&&(await save()).stars['level-050']===3);
  await p.waitForTimeout(1900);check('and confetti',await p.evaluate(()=>workshopStars.playing.bits>30));await p.screenshot({path:shots+'/features_win.png'});
  await p.click('dialog >> text=Next level');await p.waitForTimeout(450);await p.screenshot({path:shots+'/features_travel.png'});
  await p.waitForSelector('dialog[open]');check('travel ends at the Clockwork Atelier',(await title())==='Clockwork Atelier');await p.click('dialog >> text=Continue');
  await p.click('[aria-label="Locked level 52"]');check('level 52 stays locked',await p.evaluate(()=>workshopDebug.screen==='map'));
  const cam=()=>p.evaluate(()=>workshopDebug.map.cam);const top=await cam();
  await p.mouse.move(60,420);await p.mouse.down();await p.mouse.move(60,120,{steps:8});await p.waitForTimeout(120);await p.mouse.up();
  check('dragging scrolls the map back down the track',await cam()<top-500&&await p.evaluate(()=>workshopDebug.screen==='map'));
  const box=await p.locator('[aria-label="Level 48"]').boundingBox(),mid=[box.x+box.width/2,box.y+box.height/2];
  await p.mouse.move(...mid);await p.mouse.down();await p.mouse.move(mid[0],mid[1]+60,{steps:5});await p.mouse.up();check('a drag that starts on a medal does not open it',await p.evaluate(()=>workshopDebug.screen==='map'));
  await p.waitForTimeout(500);await p.mouse.wheel(0,600);await p.click('[aria-label="Back to level 51"]',{timeout:5000});await p.waitForTimeout(1100);check('one tap returns to the current level',Math.abs(await cam()-top)<2);
  await p.click('[aria-label="Level 50"]');check('earlier levels can be replayed from the map',await p.evaluate(()=>workshopDebug.play?.n===50));
  }
  if(part==='shutter'){ // the exit opens during play; then the board is won with too many moves and an item
  // find a board where some block can be carried straight up to its own closed exit
  const G=require('../../geometry.js'),shapes=require('../../tools/shapes.cjs');let spot=null;
  for(let n=14;n<=100&&!spot;n++){const {level:L}=require(`../../content/campaign/${String(n).padStart(3,'0')}.json`);
    for(const g of L.gates.filter(g=>g.opens))for(const q of L.pieces.filter(q=>q.color===g.color)){const cells=shapes[q.shape].cells,w=Math.max(...cells.map(c=>c[0]))+1,h=Math.max(...cells.map(c=>c[1]))+1,flat=g.side==='top'||g.side==='bottom';
      const to=flat?[g.start,g.side==='top'?0:L.rows-h]:[g.side==='left'?0:L.columns-w,g.start],dx=to[0]-q.column,dy=to[1]-q.row;if(dx&&dy)continue; // one straight drag
      if(!spot&&(dx||dy)&&G.create(L,shapes).inspect(q.id,dx,dy).ok)spot={n,id:q.id,at:[q.column+cells[0][0]+.5,q.row+cells[0][1]+.5],dx,dy,push:{left:[-1.5,0],right:[1.5,0],top:[0,-1.5],bottom:[0,1.5]}[g.side]};}}
  if(!spot)console.log('note no board offers a straight run to a closed exit');
  else{await p.evaluate(n=>{const c=workshopCampaign.open(localStorage);for(let i=1;i<n;i++)c.win(i,9);},spot.n);await p.reload();await p.waitForSelector('body[data-ready]');await p.click('[aria-label^="Play level"]');if(await dlg())await p.click('dialog .go');
    const left=(await snap()).left,pts=await p.evaluate(({at:[x,y],dx,dy,push:[a,b]})=>[[x,y],[x+dx,y+dy],[x+dx+a,y+dy+b]].map(q=>workshopDebug.toClient(...q)),spot);
    await p.mouse.move(...pts[0]);await p.mouse.down();await p.mouse.move(...pts[1],{steps:6});await p.mouse.move(...pts[2],{steps:4});await p.mouse.up();
    check('a closed exit refuses its block and says when it opens',(await snap()).left===left&&/This exit opens after \d+ more/.test(await p.textContent('#say')));await p.evaluate(()=>localStorage.clear());}
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);for(let n=1;n<=13;n++)c.win(n,9);});await p.reload();await p.waitForSelector('body[data-ready]');
  check('level 14 introduces a shuttered exit',await p.evaluate(()=>workshopCampaignData.levels[13].level.gates.some(g=>g.opens)));await p.click('[aria-label^="Play level"]');await p.waitForSelector('dialog[open]');check('and explains it',(await title())==='Shuttered exits');await p.click('dialog .go');
  await p.evaluate(()=>{const P=workshopDebug.play;P.used.add('sand');P.session.start();for(let i=0;i<16;i++)P.session.record({ok:true,dx:1},9);});
  let opened=false;await solve(14,async()=>{opened||=await p.evaluate(()=>workshopDebug.play.doors.size>0);});
  check('its shutter slides open during play',opened);await p.waitForSelector('dialog[open]');await p.waitForTimeout(2600);check('many moves and an item leave one sad star',await p.evaluate(()=>workshopStars.playing.count===1)&&(await save()).stars['level-014']===1);await p.screenshot({path:shots+'/features_sad.png'});
  }
  check('no page errors ('+part+')',errors.length===0);console.log(errors.slice(0,3).join('\n'));await b.close();process.exit(bad?1:0);
})();
