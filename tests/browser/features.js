// Tools, stars, hearts, time-out, rushing blocks, 49→50→51 journey, the map's side screens and reload persistence.
const {chromium}=require('playwright'),path=require('node:path');const shots=process.argv[2],part=process.argv[3]; // parts: tools, lose, worlds, shutter, extras, love; run them side by side, or leave out for all
if(!part){const {spawn}=require('node:child_process');Promise.all(['tools','lose','worlds','shutter','extras','love'].map(n=>new Promise(done=>spawn(process.execPath,[__filename,shots,n],{stdio:'inherit'}).on('exit',done)))).then(all=>process.exit(all.some(Boolean)?1:0));}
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
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);c.setting('motion','full');const P=workshopDebug.play;P.session.start();const t=performance.now.bind(performance);performance.now=()=>t()+P.level.countdownSeconds*1000-12000;});await p.waitForTimeout(120);await p.evaluate(()=>{shown.length=0;});
  await p.click('[aria-label^="Hourglass"]');s=await snap();await p.waitForTimeout(1300);
  check('the timer bar refills in steps instead of jumping',await p.evaluate(()=>{const up=shown.filter((v,i)=>i&&v>shown[i-1]+1).length,most=Math.max(...shown.map((v,i)=>i?v-shown[i-1]:0));return up>=4&&most<11000&&Math.max(...shown)-Math.min(...shown)>12000;}));check('hourglass adds 15s and spends one',s.seconds>=20&&s.seconds<=27&&(await save()).inventory.sand===2);
  check('the item cost one star, which has fallen off the screen',await p.evaluate(()=>{const P=workshopDebug.play;return P.uses===1&&workshopCampaign.rate(P.uses)===2;}));
  await p.click('[aria-label^="Freeze"]');s=await snap();check('freeze stops the clock',s.frozen&&(await save()).inventory.freeze===2);
  check('a second item drops a second star',await p.evaluate(()=>{const P=workshopDebug.play;return P.uses===2&&P.falls.some(f=>f.i===1);}));
  await p.waitForTimeout(700);check('the screen freezes over',await p.evaluate(()=>workshopDebug.play.ice===1));
  await p.evaluate(()=>{const t=performance.now.bind(performance);performance.now=()=>t()+9600;});await p.waitForFunction(()=>workshopDebug.play.thawing&&workshopDebug.play.ice<.8&&workshopDebug.play.ice>.1,null,{timeout:6000});await p.screenshot({path:shots+'/features_thaw.png'});
  await p.waitForFunction(()=>workshopDebug.play.ice===0,null,{timeout:6000});check('then visibly thaws back to normal',!(await snap()).frozen);
  await p.click('[aria-label^="Hammer"]');await p.waitForTimeout(200);check('an armed hammer draws no dotted outlines',await p.evaluate(()=>workshopDebug.play.armed&&dashes===0));await p.screenshot({path:shots+'/features_hammer.png'});
  const before=s.left;const pt=await p.evaluate(()=>{const P=workshopDebug.play,q=P.engine.snapshot().find(q=>P.engine.canDestroy(q.id));const c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes)[0];return workshopDebug.toClient(c[0]+.5,c[1]+.5);});
  await p.mouse.click(...pt);s=await snap();check('hammer breaks one block',s.left===before-1&&(await save()).inventory.hammer===2);check('the last star holds on',await p.evaluate(()=>{const P=workshopDebug.play;return P.uses===3&&workshopCampaign.rate(P.uses)===1&&!P.falls.some(f=>f.i===0);}));
  await p.click('[aria-label="Restart level"]');s=await snap();check('restart restores every block and star for free',s.left===before&&s.moves===0&&(await save()).inventory.hammer===2&&(await save()).hearts===5&&await p.evaluate(()=>workshopDebug.play.uses===0));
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
  }
  if(part==='lose'){
  await start();
  // nobody touches anything: the clock stays still and the robot gets restless, until a block is touched
  const poses=()=>p.evaluate(()=>new Promise(done=>{const out=[],t0=performance.now(),f=()=>{const q=workshopDebug.play.robot.pose;out.push([q.y,q.angle,q.topA,q.browY,q.lookX]);performance.now()-t0<2600?requestAnimationFrame(f):done(out);};f();}));
  const swing=a=>[0,1,2,3,4].map(k=>Math.max(...a.map(v=>v[k]))-Math.min(...a.map(v=>v[k])));
  const early=swing(await poses());await p.waitForTimeout(3300);const eager=swing(await poses());let s=await snap();
  check('the robot stays calm at first, then moves all over while the player thinks',early[0]<4&&eager[0]>12&&eager[1]>.04&&eager[2]>.05&&eager[4]>.4);check('while the clock waits',s.state==='ready');
  const id=await p.evaluate(()=>workshopDebug.play.engine.snapshot()[0].id),spot=await p.evaluate(()=>{const q=workshopDebug.play.engine.snapshot()[0],c=workshopGeometry.occupiedCells(q,workshopCampaignData.shapes)[0];return workshopDebug.toClient(c[0]+.5,c[1]+.5);});
  await p.mouse.move(...spot);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(700);check('and settles as soon as a block is touched',swing(await poses())[0]<6);
  // out of time
  await p.evaluate(()=>{window.seen=[];const t=performance.now.bind(performance);performance.now=()=>t()+600000;window.fades=[];const draw=CanvasRenderingContext2D.prototype.drawImage,top=workshopDraw.images.robot_top,side=workshopDraw.images.robot_side;CanvasRenderingContext2D.prototype.drawImage=function(i,...a){if((i===top||i===side)&&workshopDebug.play?.lost)fades.push(this.globalAlpha);return draw.call(this,i,...a);};const f=()=>{const P=workshopDebug.play;if(P)seen.push([performance.now(),P.lost?1:0,P.falls.filter(f=>performance.now()>=f.t0+f.hang).length,P.falls.length,P.robot.pose.hidden?1:0,P.robot.pose.tear>0?1:0,document.getElementById('dialog').open?1:0]);requestAnimationFrame(f);};f();});
  await p.waitForSelector('dialog[open]',{timeout:9000});
  const log=await p.evaluate(()=>seen),lost=log.find(v=>v[1])[0],when=f=>{const v=log.find(f);return v?v[0]-lost:null;};
  const first=when(v=>v[2]===1),gone=when(v=>v[1]&&v[0]>lost+600&&v[3]===0),tears=when(v=>v[5]),hid=when(v=>v[4]),open=when(v=>v[6]);
  check(`three stars dangle and drop, the robot weeps, hides, and only then the dialog opens (${[first,tears,hid,gone,open].map(v=>v===null?'never':Math.round(v)).join(' ')} ms)`,first>300&&tears!==null&&tears<hid&&first<hid&&hid<=open&&gone!==null&&gone<=open+400&&open<5000);
  check('he never fades: his hands stay solid until he is out of sight',await p.evaluate(()=>fades.length>20&&fades.every(a=>a===1)));
  check('time running out costs a heart',(await title())==="Time's up"&&(await save()).hearts===4&&await p.evaluate(()=>workshopHearts.playing?.left===4));await p.waitForTimeout(1350);await p.screenshot({path:shots+'/features_heart.png'});
  await p.click('dialog >> text=Try again');await p.waitForTimeout(500);
  check('robot and stars come back on retry',await p.evaluate(()=>!workshopDebug.play.robot.pose.hidden&&workshopDebug.play.uses===0));
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);while(c.lose());});await p.click('[aria-label="Back to world map"]');await p.click('[aria-label^="Play level"]');await p.waitForSelector('dialog[open]');
  check('no hearts, no play',(await title())==='Out of hearts'&&await p.evaluate(()=>workshopDebug.screen==='map'));await p.click('dialog >> text=Win a heart back');check('and the way back leads to the good deeds',await p.evaluate(()=>workshopDebug.screen==='love'));
  await p.click('[aria-label^="I did it"]');await p.click('[aria-label="Collect"]');await p.click('[aria-label="Back to world map"]');await start();check('one deed wins one heart, enough to play',(await save()).hearts===1&&await p.evaluate(()=>workshopDebug.screen==='game'));
  // a block held up by a wall, and a finger that finds the way round
  await p.evaluate(()=>{const L=workshopCampaignData.levels[0].level;L.columns=6;L.rows=6;L.pieces=[{id:'x',shape:'o',color:'red',column:1,row:1},...[0,1,2,3,4].map(r=>({id:'w'+r,shape:'o',color:'blue',column:3,row:r}))];L.gates=[{id:'g',side:'right',start:4,span:1,color:'red'},{id:'h',side:'bottom',start:0,span:1,color:'blue'}];});
  await p.click('[aria-label="Back to world map"]');await start();const go=async(x,y)=>p.mouse.move(...await p.evaluate(q=>workshopDebug.toClient(...q),[x,y]));
  await go(1.5,1.5);await p.mouse.down();await go(4.5,1.5);await p.waitForTimeout(80);
  await p.evaluate(()=>{window.way=[];const f=()=>{const o=workshopDebug.play.offsets.get('x');if(o)way.push([o.dx,o.dy]);requestAnimationFrame(f);};f();});await go(4.5,3);await go(4.5,5.5);await go(4.6,5.5);await p.waitForTimeout(500);
  const way=await p.evaluate(()=>way),moving=way.filter((v,i)=>i&&Math.hypot(v[0]-way[i-1][0],v[1]-way[i-1][1])>.01).length,through=way.some(([x,y])=>x>1.15&&x<2.85&&y<3.7),end=way.at(-1);
  check(`it rushes there round the end of the wall in ${moving} frames instead of jumping`,moving>=5&&!through&&Math.abs(end[0]-3.1)<.15&&Math.abs(end[1]-4)<.15);await p.mouse.up();await p.waitForTimeout(250);
  check('and lands there as one move',await p.evaluate(()=>{const q=workshopDebug.play.engine.snapshot().find(q=>q.id==='x');return q.column===4&&q.row===5&&workshopDebug.play.session.snapshot().moves===1;}));
  }
  if(part==='tools'){
  await p.reload();await p.waitForSelector('body[data-ready]');await start();let s;
  // magnetic exit: the block is taken while the finger is still down, as one move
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
  await p.waitForSelector('dialog[open]');check('level 50 win screen',(await title())==='Level 50 complete!');check('no items keeps three stars and earns the bonus and level 50 one hunt play',await p.evaluate(()=>workshopStars.playing.count===3)&&(await p.textContent('#dialog-body')).includes('+25 bonus')&&(await save()).stars['level-050']===3&&/Finished with \d+:\d\d left/.test(await p.textContent('#dialog-body'))&&/\+1 toy hunt play$/m.test(await p.textContent('#dialog-body')));
  await p.waitForTimeout(1900);check('and confetti',await p.evaluate(()=>workshopStars.playing.bits>30));await p.screenshot({path:shots+'/features_win.png'});
  await p.click('dialog >> text=Next level');check('the robot sets off by cart',await p.evaluate(()=>workshopDebug.map.riding));await p.waitForTimeout(1900);await p.screenshot({path:shots+'/features_travel.png'});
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
  await p.evaluate(()=>{const P=workshopDebug.play;P.uses=2;P.session.start();});
  let opened=false;await solve(14,async()=>{opened||=await p.evaluate(()=>workshopDebug.play.doors.size>0);});
  check('its shutter slides open during play',opened);await p.waitForSelector('dialog[open]');await p.waitForTimeout(2600);check('two items leave one sad star',await p.evaluate(()=>workshopStars.playing.count===1)&&(await save()).stars['level-014']===1);await p.screenshot({path:shots+'/features_sad.png'});
  }
  if(part==='extras'){ // the icons at the sides of the map
  const tap=l=>p.click(`[aria-label^="${l}"]`),arcade=()=>p.evaluate(()=>workshopDebug.arcade.state),screen=()=>p.evaluate(()=>workshopDebug.screen),count=l=>p.locator(`[aria-label^="${l}"]`).count();
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);for(let n=1;n<=9;n++)c.win(n,9,0,5);const s=c.state();s.hunt.plays=3;s.revision++;localStorage.setItem('toy-workshop.save',JSON.stringify(s));});await p.reload();await p.waitForSelector('body[data-ready]');
  const coins=(await save()).coins;await tap('Daily gift');await p.waitForFunction(()=>workshopDebug.arcade.state.prize);await p.waitForTimeout(500);await p.screenshot({path:shots+'/features_gift.png'});check('the daily gift opens to 100 coins',(await save()).coins===coins+100);
  await tap('Collect');await p.waitForTimeout(100);check('and its icon is gone for the day',await count('Daily gift')===0&&await screen()==='map');await p.reload();await p.waitForSelector('body[data-ready]');check('also after a reload',await count('Daily gift')===0);
  await tap('Prize wheel');const spins=(await save()).wheel.spins,had=await save();check('one free spin plus one for each daily goal met',spins===4);await tap('Spin the wheel');const after=await save();await p.waitForTimeout(1500);await p.screenshot({path:shots+'/features_wheel.png'});
  await p.waitForFunction(()=>workshopDebug.arcade.state.prize,null,{timeout:9000});const won=(await arcade()).prize,real=won.kind==='coins'?after.coins-had.coins:won.kind==='play'?after.hunt.plays-had.hunt.plays:after.inventory[won.kind]-had.inventory[won.kind];
  check(`the wheel stops on the prize that was paid (${won.n} ${won.kind})`,real===won.n&&after.wheel.spins===spins-1);await tap('Collect');await tap('Back to world map');check('back on the map',await screen()==='map');
  await tap('Toy hunt');const cell=async i=>p.evaluate(i=>{const b=document.querySelector(`[aria-label^="Square ${i+1}"]`).getBoundingClientRect();return [b.x,b.y,b.width,b.height];},i),scratches=()=>p.evaluate(()=>workshopCampaign.open(localStorage).hunt().scratches),before=await scratches();
  let [x,y,w,h]=await cell(5);await p.mouse.move(x+8,y+8);await p.mouse.down();for(let k=0;k<5;k++)await p.mouse.move(x+(k%2?8:w-8),y+8+k*(h-16)/5,{steps:5});await p.screenshot({path:shots+'/features_scratch.png'});await p.mouse.up();
  check('a finger scratches one square open, a quarter of a play',before>=12&&await scratches()===before-1&&((await save()).hunt.open>>5&1)===1);await p.waitForFunction(()=>workshopDebug.arcade.state.scratching===null&&!workshopDebug.arcade.state.flying);
  const toys=await p.evaluate(()=>workshopDebug.save&&workshopCampaign.open(localStorage).hunt().cells.map((t,i)=>t?i:-1).filter(i=>i>=0));for(const i of toys){if((await save()).hunt.open>>i&1)continue;await p.waitForFunction(()=>workshopDebug.arcade.state.scratching===null);[x,y,w,h]=await cell(i);await p.mouse.click(x+w/2,y+h/2);await p.waitForTimeout(60);}
  await p.waitForSelector('[aria-label="Open the chest"]',{timeout:5000});check('six cars and two buttons unlock the chest',(await p.evaluate(()=>{const f=workshopCampaign.open(localStorage).hunt().found;return f.car===6&&f.button===2;})));await p.screenshot({path:shots+'/features_hunt.png'});
  await tap('Open the chest');await p.waitForSelector('[aria-label="Put it on the shelf"]',{timeout:5000});const got=(await arcade()).chest;await p.waitForTimeout(200);await p.screenshot({path:shots+'/features_chest.png'});check('the chest holds a clay toy: '+got.name,(await save()).shelf[got.item]===1);
  await tap('Put it on');await p.waitForTimeout(1100);check('it goes to the bookshelf',await screen()==='shelf'&&await count(got.name)===1&&await count('Not found yet')===11);await p.waitForTimeout(900);await p.screenshot({path:shots+'/features_shelf.png'});
  await tap('Back to world map');await tap('Toy hunt');check('a fresh board is dealt',(await save()).hunt.open===0&&(await save()).hunt.chests===1);await tap('Back to world map');check('a ride hides the icons and play still works',await p.evaluate(()=>{workshopDebug.map.travel(9);return workshopDebug.map.riding;}));await p.waitForTimeout(150);check('no icon can be pressed meanwhile',await p.evaluate(()=>{const b=document.querySelector('[aria-label^="Bookshelf"]');b?.click();return workshopDebug.screen==='map';}));
  await tap('Play level');await p.waitForTimeout(200);if(await dlg())await p.click('dialog .go');check('and nobody has to wait for the ride to play on',await p.evaluate(()=>workshopDebug.play?.n===10&&workshopDebug.screen==='game'));
  }
  if(part==='love'){ // good deeds for him, on her word
  const tap=l=>p.locator(`[aria-label^="${l}"]`).first().click(),deeds=()=>p.evaluate(()=>workshopCampaign.open(localStorage).deeds());
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);c.win(1,9);c.lose();c.lose();for(let i=0;i<9&&!c.deeds()[0].say;i++){c.deed(c.deeds()[0].id);c.lose();}});await p.reload();await p.waitForSelector('body[data-ready]');
  await p.click('[aria-label="Hearts: 3 of 5"]');check('the hearts on the map open the deeds',await p.evaluate(()=>workshopDebug.screen==='love'));await p.waitForTimeout(900);await p.screenshot({path:shots+'/features_love.png'});
  const [note,coins,tool]=await deeds();let was=await save();await tap('Write it');check('a message comes with words to send',(await title())===note.text&&await p.inputValue('#words')===note.say[0]);
  await p.click('dialog >> text=Another idea');check('another idea offers other words',await p.inputValue('#words')===note.say[1]);await p.fill('#words','I love you & miss you');
  check('the link carries exactly what she wrote',await p.getAttribute('dialog a','href')==='sms:?&body=I%20love%20you%20%26%20miss%20you');check('nothing is claimed before she says so',(await save()).hearts===3&&!/sent/i.test(await p.textContent('dialog')));
  await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.copied=t;}}});});await p.click('dialog >> text=Copy');await p.waitForTimeout(50);check('copy takes the same words',await p.evaluate(()=>copied==='I love you & miss you')&&/Copied/.test(await p.textContent('#words-hint')));
  await p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('refused');};});await p.click('dialog >> text=Copy');await p.waitForTimeout(50);check('and where copying is refused, the words are selected for her',await p.evaluate(()=>{const w=document.getElementById('words');return document.activeElement===w&&w.selectionEnd-w.selectionStart===w.value.length;}));
  await p.click('dialog >> text=I did it');check('her tap wins the heart back at once',(await save()).hearts===4&&await p.evaluate(()=>workshopDebug.arcade.state.prize?.kind==='heart'));await p.waitForTimeout(400);await p.screenshot({path:shots+'/features_mend.png'});await tap('Collect');
  await tap('I did it: '+coins.text);await tap('Collect');await tap('I did it: '+tool.text);await tap('Collect');const now=await save();check('the other cards pay coins and a tool',now.coins===was.coins+100&&now.inventory[tool.pays]===was.inventory[tool.pays]+1);
  check('done deeds make way for new ones',(await deeds()).every((d,i)=>d.id!==[note,coins,tool][i].id));check('her words are not kept',!await p.evaluate(()=>JSON.stringify(localStorage).includes('miss you')));
  await tap('I did it');await tap('Collect');await p.waitForTimeout(100);check('full hearts close the heart card only',(await save()).hearts===5&&await p.locator('[aria-label^="I did it"]').count()===2);
  await p.evaluate(()=>{const c=workshopCampaign.open(localStorage);while(c.lose());const D=Date;globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+864e5]));}};});await p.waitForTimeout(200);check('at midnight all five hearts come back',(await save()).hearts===5&&(await save()).love.done.length===0);
  }
  check('no page errors ('+part+')',errors.length===0);console.log(errors.slice(0,3).join('\n'));await b.close();process.exit(bad?1:0);
})();
