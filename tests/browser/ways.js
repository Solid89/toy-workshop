// The winner's gates, the collectibles jar, stars on their plate and the event icon's countdown.
const kit=require('./kit.js');let bad=0;const check=(what,ok)=>{console.log((ok?'ok   ':'FAIL ')+what);if(!ok)bad++;};
const DAY='2026-12-23T12:00:00',at=kit.saved(36,s=>{s.love.day='2026-12-23';s.daily.day='2026-12-23';s.settings={...s.settings,sound:false,haptics:false};s.events={'christmas-2026':30};s.feted={'christmas-2026':1};},DAY);
(async()=>{const o=await kit.open({date:DAY,save:at}),{p}=o;
  const win=async()=>{await o.start();let jar=false;await o.solve(37,{each:async()=>{jar||=await p.evaluate(()=>workshopDebug.play.loot.length>0);}});await p.waitForSelector('dialog[open] .gates');return jar;};
  const labels=()=>p.evaluate(()=>[...document.querySelectorAll('#hits button')].map(b=>b.getAttribute('aria-label')));
  check('the event button says how long is left',(await labels()).some(l=>/Christmas.*, 3d left$/.test(l)));
  check('a candy cane leaves its block for the jar',await win());
  check('the block is one of the game’s shapes in one colour',/^A (red|blue|green|yellow|purple) block between two exits$/.test(await p.getAttribute('.gates canvas','aria-label')));
  check('the way on is ready for the keyboard',await p.evaluate(()=>document.activeElement.textContent==='Next level'));
  const drag=async by=>{const c=await p.locator('.gates canvas').boundingBox(),x=c.x+c.width/2,y=c.y+c.height/2;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+by*c.width,y,{steps:8});await p.mouse.up();await p.waitForTimeout(700);};
  await drag(.03);check('a small nudge springs back',await o.dialog());
  await drag(-.5);check('out through the left exit replays',!await o.dialog()&&await p.evaluate(()=>workshopDebug.play.session.snapshot().moves===0&&!workshopDebug.play.result));
  await p.evaluate(()=>workshopDebug.game.restart());await o.press('Back to world map');await p.waitForTimeout(400);await o.use(at);await win();
  await drag(.5);check('out through the right exit goes on',!await o.dialog()&&await p.evaluate(()=>workshopDebug.screen==='map'));
  await o.use(at);await win();await p.click('.gates >> text=Next level');await p.waitForTimeout(700);check('and so does tapping its name',!await o.dialog()&&await p.evaluate(()=>workshopDebug.screen==='map'));
  check('no page errors '+o.errors.join(' | '),!o.errors.length);await o.close();process.exit(bad?1:0);})().catch(e=>{console.log('FAIL '+e.message.slice(0,600));process.exit(1);});
