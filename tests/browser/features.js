// Tools, restart, pause, settings, shop, time-out, 49→50→51 transition and reload persistence.
const {chromium}=require('playwright'),path=require('node:path');const shots=process.argv[2];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const url='file://'+path.resolve(__dirname,'../../dist/index.html');let bad=0;
  const check=(name,ok)=>{console.log(ok?'ok  ':'FAIL',name);if(!ok)bad++;};
  const save=()=>p.evaluate(()=>workshopDebug.save()),snap=()=>p.evaluate(()=>({...workshopDebug.play.session.snapshot(),left:workshopDebug.play.engine.snapshot().length}));
  const dlg=()=>p.locator('dialog[open]').count(),title=()=>p.textContent('#dialog-title');
  const start=async()=>{await p.click('[aria-label^="Play level"]');if(await dlg())await p.click('dialog .go');};
  await p.goto(url);await p.waitForSelector('body[data-ready]');
  check('new player starts at level 1 with a starter kit',(await save()).coins===500&&(await save()).inventory.hammer===3);
  await start();
  await p.click('[aria-label^="Hourglass"]');let s=await snap();check('hourglass adds 30s and spends one',s.seconds>=73&&(await save()).inventory.sand===2);
  await p.click('[aria-label^="Freeze"]');s=await snap();check('freeze stops the clock',s.frozen&&(await save()).inventory.freeze===2);
  await p.click('[aria-label^="Hammer"]');
  const before=s.left;const pt=await p.evaluate(()=>{const P=workshopDebug.play,q=P.engine.snapshot().find(q=>P.engine.canDestroy(q.id));const c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes)[0];return workshopDebug.toClient(c[0]+.5,c[1]+.5);});
  await p.mouse.click(...pt);s=await snap();check('hammer breaks one block',s.left===before-1&&(await save()).inventory.hammer===2);
  await p.click('[aria-label="Restart level"]');s=await snap();check('restart restores every block for free',s.left===before&&s.moves===0&&(await save()).inventory.hammer===2);
  await p.evaluate(()=>{const s=workshopCampaign.open(localStorage);s.setting('motion','full');});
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
  const first=require('../../content/campaign/001.json').replay.moves;
  for(const m of first){const pts=await p.evaluate(({id,dx,dy})=>{const q=workshopDebug.play.engine.snapshot().find(q=>q.id===id),c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes);c.sort((a,b)=>(a[0]*dx+a[1]*dy)-(b[0]*dx+b[1]*dy));const [x,y]=c[0];
      return [workshopDebug.toClient(x+.5,y+.5),workshopDebug.toClient(x+.5+dx,y+.5+dy)];},{id:m.pieceId,dx:m.dx,dy:m.dy});
    const n=(await snap()).left;await p.mouse.move(...pts[0]);await p.mouse.down();await p.mouse.move(...pts[1],{steps:12});
    if(m.action==='exit'){s=await snap();check('exit takes the block before release',s.left===n-1);const mv=s.moves;await p.mouse.up();check('release adds no extra move',(await snap()).moves===mv);break;}
    await p.mouse.up();}
  // world transition
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);for(let n=1;n<=49;n++)c.win(n,9);});
  await p.reload();await p.waitForSelector('body[data-ready]');check('reload resumes at level 50',(await save()).completedThrough===49);
  await start();
  const fifty=require('../../content/campaign/050.json');let k=0;
  for(const n of fifty.drags){const legs=fifty.replay.moves.slice(k,k+=n);const pts=await p.evaluate(legs=>{const {pieceId:id,dx,dy}=legs.at(-1),q=workshopDebug.play.engine.snapshot().find(q=>q.id===id),cells=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes);
      cells.sort((a,b)=>(a[0]*dx+a[1]*dy)-(b[0]*dx+b[1]*dy));let [X,Y]=cells[0];X+=.5;Y+=.5;const c=([a,b])=>[Math.max(1,Math.min(innerWidth-1,a)),Math.max(1,Math.min(innerHeight-1,b))];
      return [workshopDebug.toClient(X,Y),...legs.map(l=>c(workshopDebug.toClient(X+=l.dx,Y+=l.dy)))];},legs);
    await p.mouse.move(...pts[0]);await p.mouse.down();for(const at of pts.slice(1))await p.mouse.move(...at,{steps:2});await p.mouse.up();}
  await p.waitForSelector('dialog[open]');check('level 50 win screen',(await title())==='Level 50 complete!');await p.screenshot({path:shots+'/features_win.png'});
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
  check('no page errors',errors.length===0);console.log(errors.slice(0,3).join('\n'));await b.close();process.exit(bad?1:0);
})();
