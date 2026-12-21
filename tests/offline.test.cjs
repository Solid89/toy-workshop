const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const dir='dist/offline/',scope='https://private.test/workshop/';
const worker=fs.readFileSync(dir+'offline-sw.js','utf8');
const manifest=JSON.parse(fs.readFileSync(dir+'manifest.webmanifest'));
function harness(){
  const handlers={},stores=new Map(),network={available:true},claimed={count:0},prefix='toy-workshop-offline:'+scope+':';
  const key=x=>typeof x==='string'?x:x.url;
  const caches={
    async open(name){
      if(!stores.has(name)) stores.set(name,new Map());
      const map=stores.get(name);
      return {
        async addAll(requests){
          if(!network.available)throw Error('offline');
          const loaded=requests.map(req=>[key(req),fs.readFileSync(dir+new URL(key(req)).pathname.split('/').pop())]);
          for(const [k,v] of loaded)map.set(k,v);
        },
        async match(req){return map.get(key(req));}
      };
    },
    async keys(){return [...stores.keys()];},
    async delete(name){return stores.delete(name);}
  };
  const self={registration:{scope},clients:{async claim(){claimed.count++;}},addEventListener:(k,v)=>handlers[k]=v};
  vm.runInNewContext(worker,{self,caches,URL,Request,Response});
  function event(name,props={}){
    let promise;
    handlers[name]({...props,waitUntil:p=>promise=p,respondWith:p=>promise=p});
    return promise;
  }
  return {event,stores,network,claimed,prefix};
}
test('offline manifest and assets use relative private scope and self-contained gameplay',()=>{
  a.equal(manifest.start_url,'./');a.equal(manifest.scope,'./');a.equal(manifest.display,'standalone');
  a.equal(fs.readFileSync(dir+'icon.png').readUInt32BE(16),512);
  a.equal(fs.readFileSync(dir+'icon-192.png').readUInt32BE(16),192);
  const html=fs.readFileSync(dir+'index.html','utf8');
  a.match(html,/rel="manifest" href="\.\/manifest.webmanifest"/);
  a.doesNotMatch(html,/<script[^>]+src=|<link[^>]+rel="stylesheet"/);
  a.match(html,/data:image\/png;base64,/);
  a.ok(!worker.includes('__REVISION__'));
});
test('worker: initial cache, scoped cleanup, offline cold launches and assets',async()=>{
  const h=harness();
  h.stores.set(h.prefix+'old',new Map());h.stores.set('unrelated',new Map());
  await h.event('install');a.equal(h.stores.has(h.prefix+'old'),true);
  await h.event('activate');a.equal(h.stores.has(h.prefix+'old'),false);a.equal(h.stores.has('unrelated'),true);a.equal(h.claimed.count,1);
  h.network.available=false;
  for(const path of ['','index.html','manifest.webmanifest','icon.png','icon-192.png']){
    const result=await h.event('fetch',{request:{url:scope+path,method:'GET',mode:path===''||path==='index.html'?'navigate':'no-cors'}});
    a.deepEqual(result,fs.readFileSync(dir+(path||'index.html')));
  }
  a.equal(h.event('fetch',{request:{url:scope+'private-data',method:'GET',mode:'navigate'}}),undefined);
  a.equal(h.event('fetch',{request:{url:scope+'index.html',method:'POST',mode:'navigate'}}),undefined);
  a.equal(h.event('fetch',{request:{url:'https://unrelated.test/index.html',method:'GET',mode:'navigate'}}),undefined);
  let reply;await h.event('message',{data:'workshop-offline-check',ports:[{postMessage:x=>reply=x}]});a.equal(reply.complete,true);
  const active=[...h.stores.keys()].find(k=>k.startsWith(h.prefix));
  h.stores.get(active).delete(scope+'icon.png');
  await h.event('message',{data:'workshop-offline-check',ports:[{postMessage:x=>reply=x}]});a.equal(reply.complete,false);
  a.equal((await h.event('fetch',{request:{url:scope+'icon.png',method:'GET',mode:'no-cors'}})).status,503);
});
test('worker: failed first download does not delete earlier version',async()=>{
  const h=harness();h.stores.set(h.prefix+'old',new Map());h.network.available=false;
  await a.rejects(h.event('install'),/offline/);
  a.equal(h.stores.has(h.prefix+'old'),true);a.equal(h.claimed.count,0);
});
