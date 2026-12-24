// The offline worker, run against a pretend phone cache and a pretend network that serves dist/offline.
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.resolve(__dirname,'../dist/offline')+'/',scope='https://private.test/workshop/',source=fs.readFileSync(dir+'offline-sw.js','utf8'),manifest=JSON.parse(fs.readFileSync(dir+'manifest.webmanifest'));
const table=(name,text=source)=>JSON.parse(text.match(new RegExp(name+' = (\\{.*?\\})[,;]'))[1]);
const CORE=table('CORE'),NEED=table('NEED'),EXTRA=table('EXTRA'),paths=Object.keys(EXTRA),needs=Object.keys(NEED),prefix='toy-workshop-offline:'+scope+':';
function phone(stores=new Map(),worker=source){
  const handlers={},net={on:true,asked:[],change:{}},claimed={count:0},key=x=>typeof x==='string'?x:x.url;
  const read=url=>{const f=url.split(/[?#]/)[0].slice(scope.length);net.asked.push(f);if(!net.on)throw TypeError('offline');return net.change[f]??fs.readFileSync(dir+f);};
  const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());const m=stores.get(name);return {
      async addAll(list){const got=list.map(r=>[key(r),read(key(r))]);for(const [k,v] of got)m.set(k,v);},
      async match(r){const v=m.get(key(r));return v&&new Response(v);},async put(r,res){m.set(key(r),Buffer.from(await res.arrayBuffer()));},async keys(){return [...m.keys()].map(url=>({url}));},async delete(r){return m.delete(key(r));}};},
    async keys(){return [...stores.keys()];},async delete(n){return stores.delete(n);}};
  const self={registration:{scope},clients:{async claim(){claimed.count++;}},addEventListener:(k,v)=>handlers[k]=v};
  vm.runInNewContext(worker,{self,caches,URL,Request,Response,crypto,Uint8Array,fetch:async r=>new Response(read(key(r)))});
  const event=(name,props={})=>{let p;handlers[name]({...props,waitUntil:q=>p=q,respondWith:q=>p=q});return p;};
  const get=(file,mode='no-cors',method='GET')=>event('fetch',{request:{url:scope+file,method,mode}}),body=async r=>Buffer.from(await (await r).arrayBuffer());
  const check=async()=>{let reply;await event('message',{data:'workshop-offline-check',ports:[{postMessage:x=>reply=x}]});return JSON.parse(JSON.stringify(reply));};
  return {event,get,body,check,stores,net,claimed};
}
test('the installable game is complete, relative and has its own icon',()=>{
  a.equal(manifest.start_url,'./');a.equal(manifest.scope,'./');a.equal(manifest.display,'standalone');
  for(const i of manifest.icons)a.equal(fs.readFileSync(dir+i.src).readUInt32BE(16),+i.sizes.split('x')[0],i.src);
  const html=fs.readFileSync(dir+'index.html','utf8');a.match(html,/rel="manifest" href="\.\/manifest.webmanifest"/);a.match(html,/rel="apple-touch-icon" href="\.\/icon-180.png"/);
  a.doesNotMatch(html,/<script[^>]+src=|<link[^>]+rel="stylesheet"|https?:\/\/(?!www\.w3\.org)[a-z]/);a.ok(!source.includes('__REVISION__'));
  const files=fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>path.relative(dir,path.join(e.parentPath,e.name)));
  a.deepEqual(files.sort(),[...Object.keys(CORE),...needs,...paths,'offline-sw.js'].sort());a.ok(needs.length>50);a.ok(fs.statSync(dir+'index.html').size<1.6e6,'the art stays out of the page');a.ok(paths.length>130);
});
test('first visit stores the program, then every other file as it is asked for, and all of it opens without a network',async()=>{
  const h=phone();h.stores.set(prefix+'core:old',new Map());h.stores.set('unrelated',new Map());await h.event('install');a.ok(h.stores.has(prefix+'core:old'));
  await h.event('activate');a.ok(!h.stores.has(prefix+'core:old'));a.ok(h.stores.has('unrelated'));a.equal(h.claimed.count,1);
  let s=await h.check();a.equal(s.core,true);a.equal(s.missing.length,paths.length);a.equal(s.total,paths.length+needs.length);
  for(const p of paths.slice(0,40))a.deepEqual(await h.body(h.get(p)),fs.readFileSync(dir+p));s=await h.check();a.equal(s.missing.length,paths.length-40);
  h.net.on=false;for(const p of ['','index.html'])a.deepEqual(await h.body(h.get(p,'navigate')),fs.readFileSync(dir+'index.html'));a.deepEqual(await h.body(h.get('index.html#level','navigate')),fs.readFileSync(dir+'index.html'));
  for(const p of [...Object.keys(CORE),...needs,...paths.slice(0,40)])a.deepEqual(await h.body(h.get(p)),fs.readFileSync(dir+p),p);await a.rejects(h.get(paths[60]));
  a.equal(h.get('private-data','navigate'),undefined);a.equal(h.get('index.html','navigate','POST'),undefined);a.equal(h.event('fetch',{request:{url:'https://unrelated.test/index.html',method:'GET',mode:'navigate'}}),undefined);
});
test('a file that is not the one this version expects is played but never kept',async()=>{
  const h=phone();await h.event('install');h.net.change[paths[3]]=Buffer.from('half a download');a.equal(String(await h.body(h.get(paths[3]))),'half a download');a.ok((await h.check()).missing.includes(paths[3]));
  delete h.net.change[paths[3]];await h.get(paths[3]);a.ok(!(await h.check()).missing.includes(paths[3]));
});
test('an update keeps every unchanged file, drops the rest, and a failed one leaves the old game alone',async()=>{
  const h=phone();await h.event('install');for(const p of paths.slice(0,6))await h.get(p);
  const next=source.replace(EXTRA[paths[0]],'0123456789abcdef').replace(/core:[0-9a-f]{16}/,'core:v2'),u=phone(h.stores,next);u.net.on=false;await a.rejects(u.event('install'),/offline/);a.ok((await h.check()).core);
  u.net.on=true;await u.event('install');await u.event('activate');const s=await u.check();a.equal(s.core,true);a.deepEqual(s.missing.filter(p=>paths.indexOf(p)<6),[paths[0]]);a.equal([...h.stores.keys()].filter(k=>k.includes('core:')).length,1);
  u.net.asked=[];await u.get(paths[1]);a.deepEqual(u.net.asked,[]);
});
test('an update of the program alone fetches the page and nothing else; a page or picture of another version is never installed',async()=>{
  const h=phone();await h.event('install');await h.event('activate');const page=Buffer.concat([fs.readFileSync(dir+'index.html'),Buffer.from('<!-- next -->')]),print=require('node:crypto').createHash('sha256').update(page).digest('hex').slice(0,16);
  const u=phone(h.stores,source.replace(CORE['index.html'],print).replace(/core:[0-9a-f]{16}/,'core:v2'));await a.rejects(u.event('install'),/not the file/);a.ok((await h.check()).core,'the old one still opens');
  u.net.asked=[];u.net.change['index.html']=page;await u.event('install');a.deepEqual(u.net.asked,['index.html']);await u.event('activate');a.deepEqual(await u.body(u.get('','navigate')),page);
  const b=phone();b.net.change[needs[7]]=Buffer.from('half');await a.rejects(b.event('install'),/not the file/);
});
