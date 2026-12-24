// Offline for real: a browser installs the game, everything arrives, the network goes away and it still plays; then an update replaces it and keeps her progress.
const kit=require('./kit.js'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tw-'));fs.cpSync(kit.root+'/dist/offline',dir,{recursive:true});
(async()=>{let server=await kit.serve(dir);const port=server.port,url=`http://127.0.0.1:${port}/`,browser=await require('playwright').chromium.launch(),ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true}),errors=[],out={};
  const open=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForSelector('body[data-ready]',{timeout:20000});return p;};
  const ready=p=>p.waitForFunction(()=>workshopOffline.ready,null,{timeout:40000}),text=p=>p.evaluate(()=>workshopOffline.text);
  let p=await open();out.first=await text(p);await ready(p);out.after=await text(p);
  await p.evaluate(()=>{const r=workshopCampaign.open(localStorage);r.win(1,5);});await p.close();
  await server.close();p=await open();out.offlineText=(await ready(p),await text(p));
  out.level=await p.evaluate(()=>workshopCampaign.open(localStorage).current());
  await p.evaluate(()=>workshopDebug.go('shelf'));await p.waitForTimeout(700);out.sheet=await p.evaluate(async()=>(await fetch('./toys/'+workshopToys[0].id+'.webp').catch(()=>null))?.status??'no such sheet');
  out.sound=await p.evaluate(async()=>{const r=await fetch('./audio/w20.mp3').catch(e=>({status:e.message}));return r.status;});await p.close();
  // a new version of the program and of one toy sheet
  server=await kit.serve(dir,port);fs.appendFileSync(path.join(dir,'index.html'),'<!-- v2 -->');const toy='toys/'+fs.readdirSync(dir+'/toys')[0];fs.appendFileSync(path.join(dir,toy),'x');
  const sw=path.join(dir,'offline-sw.js'),mark=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,f))).digest('hex').slice(0,16);let code=fs.readFileSync(sw,'utf8');code=code.replace(/core:[0-9a-f]{16}/,'core:v2').replace(/("index.html":")[0-9a-f]{16}/,`$1${mark('index.html')}`).replace(new RegExp(`("${toy.replace('.','\\.')}":")[0-9a-f]{16}`),`$1${mark(toy)}`);fs.writeFileSync(sw,code);
  p=await open();await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});await p.waitForTimeout(1500);await p.close();await new Promise(ok=>setTimeout(ok,1500));
  p=await open();await ready(p);await p.close();await server.close();await new Promise(ok=>setTimeout(ok,500));p=await open();
  Object.assign(out,await p.evaluate(async toy=>({v2:(await (await fetch('index.html')).text()).includes('<!-- v2 -->'),newToy:(await (await fetch(toy)).arrayBuffer()).byteLength,kept:workshopCampaign.open(localStorage).current(),caches:(await caches.keys()).map(k=>k.split(':').slice(-2).join(':'))}),toy));out.newToy=out.newToy===fs.statSync(path.join(dir,toy)).size;
  console.log(JSON.stringify(out),errors);await browser.close();fs.rmSync(dir,{recursive:true});process.exit(out.v2&&out.newToy&&out.level===2&&out.kept===2&&out.sound===200&&out.sheet===200&&!errors.length?0:1);
})();
