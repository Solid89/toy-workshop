// Plays levels FROM..TO one after another without ever reloading, as one long session: every block is dragged by a real pointer along the stored
// solution, corners included, with the finger on the screen. After each win: three stars, the win saved, time left on the clock, and on to the next
// level through the map, its new sections and its new worlds. At the end the page must not have grown.
// usage: node tests/browser/playthrough.js            the whole game in four workers side by side (about ten minutes)
//        node tests/browser/playthrough.js FROM TO    one worker
const kit=require('./kit.js'),{spawn}=require('node:child_process'),[from,to]=process.argv.slice(2).map(Number);
if(!from)Promise.all([[1,250],[251,500],[501,750],[751,1000]].map(r=>new Promise(done=>spawn(process.execPath,[__filename,...r],{stdio:'inherit'}).on('exit',done)))).then(all=>process.exit(all.some(Boolean)?1:0));
else(async()=>{
  const quiet=s=>{s.settings={...s.settings,motion:'reduced',sound:false,music:false,haptics:false};s.daily.day='2026-08-20';},{p,errors,press,dialog,use,close}=await kit.open({w:375,h:667,save:kit.saved(from-1,quiet)});
  const cdp=await p.context().newCDPSession(p),size=async()=>{await cdp.send('HeapProfiler.collectGarbage');const m=await cdp.send('Performance.getMetrics'),v=k=>m.metrics.find(q=>q.name===k).value;return {heap:v('JSHeapUsedSize')/1e6,nodes:v('Nodes')};};await cdp.send('Performance.enable');
  let bad=0,first=null,worlds=0,treats=0,parties=0,tight=1;const fail=(n,why)=>{bad++;console.log('FAIL level',n,why);};
  for(let n=from;n<=to;n++){
    try{
      await p.waitForFunction(n=>{const b=[...document.querySelectorAll('#hits button')].find(b=>b.getAttribute('aria-label').split(',')[0]==='Play level '+n);return b&&workshopDebug.screen==='map'&&!workshopDebug.party.busy&&!workshopDebug.map.riding;},n,{timeout:15000});
      await press('Play level');if(await dialog())await p.evaluate(()=>document.querySelector('#dialog-actions .go').click());
      const why=await kit.solve(p,n);if(why){fail(n,why);throw Error('level given up');}
      await p.waitForFunction(()=>document.getElementById('dialog').open,null,{timeout:8000});
      const s=await p.evaluate(n=>{const s=workshopDebug.save(),P=workshopDebug.play;return {won:s.completedThrough===n,stars:s.stars['level-'+String(n).padStart(3,'0')],title:document.getElementById('dialog-title').textContent,left:P.session.snapshot().remainingMs/1000,all:P.level.countdownSeconds};},n);
      if(!s.won)fail(n,'win not saved: '+s.title);if(s.stars!==3)fail(n,'no items used, but '+s.stars+' stars');if(s.left<1)fail(n,'won with no time left');tight=Math.min(tight,s.left/s.all);if(s.title!==(n===1000?'You finished Toy Workshop!':`Level ${n} complete!`))fail(n,s.title);
      await p.evaluate(()=>document.querySelector('#dialog-actions .go').click());
      if(await p.evaluate(()=>Boolean(workshopDebug.prize))){await p.waitForFunction(()=>workshopDebug.prize.ready,null,{timeout:8000});await press('Collect');treats++;}
      for(let i=0;i<4&&await p.evaluate(()=>workshopDebug.party.state?.event);i++){await p.waitForTimeout(1050);await press('Hooray!');parties++;await p.waitForTimeout(700);}   // and a finished event has its party   // what an event paid is held up first
      if(n%50===0){worlds++;await p.waitForFunction(()=>workshopDebug.party.busy,null,{timeout:8000});for(let i=0;i<90&&await p.evaluate(()=>workshopDebug.party.busy);i++){await p.evaluate(()=>[...document.querySelectorAll('#hits button')].find(b=>/^(Continue|Let’s go!)$/.test(b.getAttribute('aria-label')))?.click());await p.waitForTimeout(150);}}
      if(n===from+9)first=await size();
    }catch(e){fail(n,String(e.message).split('\n')[0]);await use(kit.saved(n,quiet));}
    if(bad>8)break;
  }
  const end=await size();if(first&&end.heap>first.heap+40)fail(to,`memory grew from ${first.heap.toFixed(0)} to ${end.heap.toFixed(0)} MB`);if(first&&end.nodes>first.nodes*2+500)fail(to,`page grew from ${first.nodes} to ${end.nodes} nodes`);
  if(errors.length)fail(to,errors.length+' page errors: '+[...new Set(errors)].slice(0,3).join('; '));
  console.log(`levels ${from}-${to}: ${bad?bad+' problems':'all won with three stars'}, ${worlds} new worlds, ${treats} event prizes held up, ${parties} event parties, memory ${first?.heap.toFixed(0)} to ${end.heap.toFixed(0)} MB, nodes ${first?.nodes} to ${end.nodes}`);await close();process.exit(bad?1:0);
})();
