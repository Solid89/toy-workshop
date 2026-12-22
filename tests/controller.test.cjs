const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
// Minimal DOM/event adapter, exercising the actual bundled controller without a browser.
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};}
function boot(localStorage=storage(), builtFile=null, options={}){
  class Node {
    constructor(){this.children=[];this.attrs={};this.writes={};this.dataset={};this.style={setProperty(k,v){this[k]=v;}};this.events={};this.textContent='';this.captured=null;}
    append(n){this.children.push(n);n.parent=this;}
    before(){}
    replaceChildren(){this.children=[];}
    remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
    removeAttribute(k){delete this.attrs[k];}
    setAttribute(k,v){this.writes[k]=(this.writes[k]||0)+1;this.attrs[k]=String(v);}
    querySelector(){return this.digit??=new Node();}
    addEventListener(k,f){this.events[k]=f;}
    emit(k,e={}){this.events[k]?.(e);}
    getBoundingClientRect(){return {x:100,y:650,width:60,height:60};}
    getScreenCTM(){return {inverse(){return this;},scale:options.scale??1,offsetX:options.offsetX??0,offsetY:options.offsetY??0};}
    setPointerCapture(p){this.captured=p;}
    hasPointerCapture(p){return this.captured===p;}
    releasePointerCapture(){this.captured=null;}
  }
  const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,new Node());return nodes.get(k);};
  const doc=new Node();doc.querySelector=get;doc.getElementById=id=>get('#'+id);doc.createElement=doc.createElementNS=()=>new Node();
  doc.hidden=false;
  // restart is created by controller; register on append.
  const tools=get('.tools');tools.append=function(n){Node.prototype.append.call(this,n);if(n.id)nodes.set('#'+n.id,n);};
  let clock=0,runInterval;const windowEvents={};
  const c=vm.createContext({location:{hash:options.hash??'',reload:()=>{doc.reloaded=true;}},localStorage,addEventListener:(name,fn)=>{windowEvents[name]=fn;},document:doc,performance:{now:()=>clock},DOMPoint:class{constructor(x,y){this.x=x;this.y=y;}matrixTransform(m){return {x:(this.x-m.offsetX)/m.scale,y:(this.y-m.offsetY)/m.scale};}},getComputedStyle:()=>({getPropertyValue:()=>''}),setInterval:f=>{runInterval=f;}});
  const frames=new Map();let nextFrame=0;
  if(options.animated){
    c.requestAnimationFrame=fn=>{frames.set(++nextFrame,fn);return nextFrame;};
    c.cancelAnimationFrame=id=>frames.delete(id);
    c.matchMedia=()=>({matches:!!options.reduced});
  }
  if(builtFile){
    const html=fs.readFileSync(builtFile,'utf8');
    for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(match[1],c,{filename:builtFile});
  }else for(const name of ['settings/tuning.js','dist/content.js','saves.js','geometry.js','drag.js','session.js','settings/plastic.js','plastic.js','gates.js','settings/timer.js','timer.js','settings/robot.js','robot.js','settings/robot-motion.js','robot-motion.js','toolbar.js','settings/freeze.js','freeze.js','hammer.js','sand.js','restart.js','workshop.js'])vm.runInContext(fs.readFileSync(name,'utf8'),c,{filename:name});
  const deck=get('#deck'),read=code=>vm.runInContext(code,c);
  const event=(x,y)=>({clientX:x*100*(options.scale??1)+(options.offsetX??0),clientY:y*100*(options.scale??1)+(options.offsetY??0),pointerId:1,button:0,preventDefault(){}});
  function gesture(id,dx,dy){const [x,y]=read('workshopGeometry.occupiedCells(boardEngine.snapshot().find(p=>p.id==='+JSON.stringify(id)+'),data.shapes)[0]');deck.emit('pointerdown',event(x+.5,y+.5));deck.emit('pointermove',event(x+.5+dx,y+.5+dy));deck.emit('pointerup',event(x+.5+dx,y+.5+dy));}
  return {get,doc,deck,read,gesture,event,frameCount:()=>frames.size,elapse:ms=>{clock+=ms;},emitWindow:(name,e)=>windowEvents[name]?.(e),advance:ms=>{clock+=ms;runInterval();const pending=[...frames];frames.clear();for(const [,callback] of pending)callback(clock);}};
}
test('controller: real drag engine wins sample, updates moves, restart restores all pieces',()=>{
  const b=boot();b.advance(90000);a.equal(b.read('session.snapshot().state'),'ready');
  for(const {pieceId,dx,dy} of require('../content/solutions/workshop-003.json').moves)b.gesture(pieceId,dx,dy);
  a.equal(b.read('boardEngine.snapshot().length'),0);a.equal(b.read('session.snapshot().state'),'won');a.equal(b.get('#moves').textContent,'Moves 9');
  b.advance(90000);a.equal(b.get('#round-status').textContent,'LEVEL COMPLETE · SAVED');
  b.get('#restart').emit('click');a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.get('#pieces').children.length,5);a.equal(b.get('#moves').textContent,'Moves 0');
});
test('controller: timeout cancels active drag and rejects late release; restart works',()=>{
  const b=boot();b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointermove',b.event(-1.5,1.5));b.advance(41000);b.deck.emit('pointerup',b.event(-1.5,1.5));
  a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.read('pointer'),null);a.equal(b.get('#round-status').textContent,'TIME UP');b.gesture('yellow-left',-4,0);a.equal(b.read('boardEngine.snapshot().length'),5);b.get('#restart').emit('click');a.equal(b.read('session.snapshot().state'),'ready');
});
test('controller: visibility cancellation leaves block and remaining time intact',()=>{
  const b=boot();b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointermove',b.event(-1.5,1.5));b.advance(1000);b.doc.hidden=true;b.doc.emit('visibilitychange');b.advance(80000);a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.read('session.snapshot().seconds'),39);b.doc.hidden=false;b.doc.emit('visibilitychange');b.gesture('yellow-left',-4,0);a.equal(b.read('boardEngine.snapshot().length'),4);
});

function win(b){for(const {pieceId,dx,dy} of require('../content/solutions/workshop-003.json').moves)b.gesture(pieceId,dx,dy);}
test('controller: reload retains practice best only; no campaign skip, coins or tool changes',()=>{
  const store=storage();const first=boot(store);win(first);
  const state=JSON.parse(store.getItem('toy-workshop.save'));a.equal(state.practiceBestMoves['workshop-003'],9);a.equal(state.completedThrough,0);a.equal(state.coins,0);
  const again=boot(store);a.equal(again.read('boardEngine.snapshot().length'),5);a.equal(again.get('#save-status').textContent,'Saved practice best: 9 moves.');
  win(again);a.equal(JSON.parse(store.getItem('toy-workshop.save')).revision,state.revision);
  again.get('#restart').emit('click');a.equal(again.get('#save-status').textContent,'Saved practice best: 9 moves.');
});
test('controller: blocked movement and timeout do not write progress',()=>{
  const store=storage(),b=boot(store);b.gesture('yellow-left',1,0);
  a.equal(b.get('#moves').textContent,'Moves 0');b.advance(41000);a.equal(b.get('#round-status').textContent,'TIME UP');a.equal(store.getItem('toy-workshop.save'),null);
});
test('controller: save failure is visible and does not prevent restart',()=>{
  const store=storage();store.setItem=()=>{throw Error('storage denied');};const b=boot(store);win(b);
  a.equal(b.get('#round-status').textContent,'LEVEL COMPLETE · NOT SAVED');a.match(b.get('#save-status').textContent,/could not be saved/);
  b.get('#restart').emit('click');a.equal(b.read('boardEngine.snapshot().length'),5);
});
test('controller: full sample can be won by releasing just past physical board edge',()=>{
 const b=boot();
 for(const m of require('../content/solutions/workshop-003.json').moves){
   const [x,y]=b.read('workshopGeometry.occupiedCells(boardEngine.snapshot().find(p=>p.id==='+JSON.stringify(m.pieceId)+'),data.shapes)[0]');
   let dx=m.dx,dy=m.dy;
   if(m.action==='exit'){if(dx<0)dx=-0.02-(x+.5);if(dy<0)dy=-0.02-(y+.5);if(dx>0)dx=5.02-(x+.5);if(dy>0)dy=5.02-(y+.5);}
   b.gesture(m.pieceId,dx,dy);
 }
 a.equal(b.read('session.snapshot().state'),'won');a.equal(b.get('#moves').textContent,'Moves 9');
});

for(const file of ['dist/index.html','dist/offline/index.html'])test('offline bundled controller: cold launch, victory, cold restore '+file,()=>{
  const store=storage(), first=boot(store,file);
  win(first);a.equal(first.get('#round-status').textContent,'LEVEL COMPLETE · SAVED');
  const again=boot(store,file);a.equal(again.get('#save-status').textContent,'Saved practice best: 9 moves.');
  a.equal(again.read('boardEngine.snapshot().length'),5);
  a.equal(again.read('session.snapshot().state'),'ready');
});

test('controller: board layout ratio is set from the same data as the SVG dimensions',()=>{
  const b=boot();
  a.equal(b.get('.board').style['--board-row-ratio'],String(b.read('level.rows/level.columns')));
  a.equal(b.get('#deck').attrs.viewBox,b.read('0 + " " + 0 + " " + width + " " + height'));
});

test('controller: layered piece renderer shares one movable group and removes every layer on exit',()=>{
  const b=boot();
  const wrapper=b.get('#pieces').children.find(n=>n.dataset.piece==='yellow-left');
  const original=wrapper.children[0];
  a.equal(original.children.filter(n=>n.attrs['data-piece-face']==='true').length,1);
  a.equal(original.children.filter(n=>n.attrs['data-piece-stud']==='true').length,12);
  b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointermove',b.event(1.5,1.5));
  a.match(original.attrs.transform,/translate\(-100 0\)/);
  b.deck.emit('pointercancel',b.event(1.5,1.5));
  a.equal(original.attrs.transform,'translate(0 0)');
  b.gesture('yellow-left',-4,0);
  a.ok(!b.get('#pieces').children.includes(wrapper));
  b.get('#restart').emit('click');a.equal(b.get('#pieces').children.length,5);
  a.ok(b.get('#pieces').children.every(n=>n.children[0].children.some(c=>c.attrs['data-piece-face']==='true')));
});

test('gates controller: valid drag reveals only matching corridor; cancellation restores board clip; blocked drag stays clipped',()=>{
  const b=boot(),wrapper=b.get('#pieces').children.find(n=>n.dataset.piece==='yellow-left');
  b.deck.emit('pointerdown',b.event(2.5,1.5));
  b.deck.emit('pointermove',b.event(3.5,1.5));
  a.equal(wrapper.attrs['clip-path'],'url(#piece-board-clip)');
  b.deck.emit('pointercancel',b.event(3.5,1.5));
  b.deck.emit('pointerdown',b.event(2.5,1.5));
  b.deck.emit('pointermove',b.event(-.02,1.5));
  a.equal(wrapper.attrs['clip-path'],b.read("gateRenderer.clipFor('yellow-left-exit')"));
  b.deck.emit('pointercancel',b.event(-.02,1.5));
  a.equal(wrapper.attrs['clip-path'],'url(#piece-board-clip)');
  a.equal(b.read('boardEngine.snapshot().length'),5);
});
test('gates controller: visual departure delays only charcoal presentation, not gameplay, and restart cancels pending animation',()=>{
  const b=boot(storage(),null,{animated:true});
  const moves=require('../content/solutions/workshop-003.json').moves;
  b.gesture(moves[0].pieceId,moves[0].dx,moves[0].dy);
  a.equal(b.read('boardEngine.snapshot().length'),4);
  a.equal(b.read('departures.size'),1);
  a.equal(b.get('#pieces').children.length,5);
  b.advance(125);a.equal(b.read('departures.size'),1);
  b.advance(125);a.equal(b.read('departures.size'),0);a.equal(b.get('#pieces').children.length,4);
  for(const m of moves.slice(1))b.gesture(m.pieceId,m.dx,m.dy);
  a.equal(b.read('session.snapshot().state'),'won');
  a.equal(b.read('departures.size'),1);
  a.equal(b.read("gateRenderer.records.get('red-top').state"),'active');
  a.equal(b.read('boardEngine.snapshot().length'),0);
  b.advance(250);
  a.equal(b.read("gateRenderer.records.get('red-top').state"),'complete');
  a.ok(b.read("[...gateRenderer.records.values()].every(r=>r.state==='complete')"));
  b.get('#restart').emit('click');
  a.ok(b.read("[...gateRenderer.records.values()].every(r=>r.state==='active')"));
  b.gesture(moves[0].pieceId,moves[0].dx,moves[0].dy);
  a.equal(b.read('departures.size'),1);
  b.get('#restart').emit('click');b.advance(500);
  a.equal(b.read('departures.size'),0);a.equal(b.get('#pieces').children.length,5);
});
test('gates controller: reduced motion clears visual departure immediately; save is still authoritative',()=>{
  const b=boot(storage(),null,{animated:true,reduced:true});
  win(b);
  a.equal(b.read('departures.size'),0);
  a.equal(b.get('#pieces').children.length,0);
  a.equal(b.get('#round-status').textContent,'LEVEL COMPLETE · SAVED');
});

test('timer controller: actual countdown, visibility pause, unit-stable digits, timeout and restart',()=>{
 const b=boot(),digits=b.get('#timer-digits'),lenses=b.get('#timer-lenses');
 const check=(display,lit,seconds)=>{a.equal(digits.children.map(n=>n.attrs['data-character']).join(''),display);a.equal(lenses.children.filter(n=>n.attrs['data-lit']==='true').length,lit);a.equal(b.get('.timer').attrs['aria-label'],'Time remaining, '+seconds+' seconds');};
 check('0:40',8,40);const nodes=[...digits.children],transform=digits.attrs.transform;
 b.deck.emit('pointerdown',b.event(2.5,1.5));b.advance(22000);check('0:18',3,18);
 b.doc.hidden=true;b.doc.emit('visibilitychange');b.advance(100000);check('0:18',3,18);
 b.doc.hidden=false;b.doc.emit('visibilitychange');b.advance(8000);check('0:10',1,10);
 b.advance(10000);check('0:00',0,0);a.equal(digits.attrs.transform,transform);a.equal(digits.children[0],nodes[0]);
 b.get('#restart').emit('click');check('0:40',8,40);
});

test('timer controller: victory freezes the display and restart restores its initial lamps',()=>{
 const b=boot();b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointercancel',b.event(2.5,1.5));b.advance(22000);win(b);
 a.equal(b.read('session.snapshot().state'),'won');b.advance(90000);
 a.equal(b.get('#timer-digits').children.map(n=>n.attrs['data-character']).join(''),'0:18');
 a.equal(b.get('#timer-lenses').children.filter(n=>n.attrs['data-lit']==='true').length,3);
 b.get('#restart').emit('click');a.equal(b.get('#timer-digits').children.map(n=>n.attrs['data-character']).join(''),'0:40');
});

test('robot controller: posing never affects session, digits, pieces or saves; restart resets pose',()=>{
 const store=storage(),b=boot(store,'dist/offline/index.html'),back=b.get('#robot-back').children[0],front=b.get('#robot-front').children[0];
 const before=b.read('JSON.stringify(session.snapshot())'),pieces=b.read('JSON.stringify(boardEngine.snapshot())'),scene=b.get('.timer-scene').style['--robot-scene-ratio'],neutral=back.attrs.transform;
 b.read("robotView.setPose({body:{x:-15,y:45},eyeLeft:{scaleY:.35},topGrip:{angle:8},fingerRight:{opacity:1}})");
 a.equal(b.read('JSON.stringify(session.snapshot())'),before);a.equal(b.read('JSON.stringify(boardEngine.snapshot())'),pieces);a.equal(store.getItem('toy-workshop.save'),null);a.equal(front.attrs.transform,back.attrs.transform);a.equal(b.get('.timer-scene').style['--robot-scene-ratio'],scene);
 a.equal(b.get('#timer-digits').children.map(n=>n.attrs['data-character']).join(''),'0:40');
 win(b);a.equal(b.read('session.snapshot().state'),'won');
 b.get('#restart').emit('click');a.equal(back.attrs.transform,neutral);a.equal(front.attrs.transform,neutral);a.equal(b.read('session.snapshot().state'),'ready');
});

test('toolbar controller: fresh inventory is zero; existing saved stock survives disabled tool taps, win and restart',()=>{
 const empty=boot();a.deepEqual(['freeze','hammer','sand'].map(k=>empty.get('#'+k).children[1].textContent),['0','0','0']);
 const store=storage(),save=require('../saves.js').defaults();save.inventory={freeze:6,hammer:8,sand:3};store.setItem('toy-workshop.save',JSON.stringify(save));
 const b=boot(store,'dist/offline/index.html'),counts=()=>['freeze','hammer','sand'].map(k=>b.get('#'+k).children[1].textContent);
 const before=b.read('JSON.stringify(session.snapshot())'),persisted=store.getItem('toy-workshop.save');
 a.deepEqual(counts(),['6','8','3']);
 for(const id of ['freeze','hammer','sand']){a.equal(b.get('#'+id).disabled,true);b.get('#'+id).emit('click');}
 a.equal(b.read('JSON.stringify(session.snapshot())'),before);a.equal(store.getItem('toy-workshop.save'),persisted);
 win(b);a.deepEqual(counts(),['6','8','3']);a.deepEqual(JSON.parse(store.getItem('toy-workshop.save')).inventory,save.inventory);
 b.get('#restart').emit('click');a.deepEqual(counts(),['6','8','3']);
 const next=JSON.parse(store.getItem('toy-workshop.save'));next.inventory.sand=12;next.revision++;store.setItem('toy-workshop.save',JSON.stringify(next));b.emitWindow('storage',{key:'toy-workshop.save'});a.deepEqual(counts(),['6','8','12']);
});
test('toolbar controller: invalid save shows unknown inventory, never writes or resets it',()=>{
 const store=storage();store.setItem('toy-workshop.save','{"version":2}');const b=boot(store);
 for(const id of ['freeze','hammer','sand']){a.equal(b.get('#'+id).children[1].textContent,'—');a.match(b.get('#'+id).children[2].textContent,/Inventory unavailable/);}
 b.get('#restart').emit('click');a.equal(store.getItem('toy-workshop.save'),'{"version":2}');
});

test('review: idle and countdown do not write piece transforms or queue frames',()=>{
 const b=boot(storage(),null,{animated:true}),w=b.get('#pieces').children[0],g=w.children[0];
 b.advance(1000);a.equal(b.frameCount(),0);a.equal(g.writes.transform,undefined);
 b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointercancel',b.event(2.5,1.5));
 const n=g.writes.transform,clip=w.writes['clip-path'],labels=b.get('.timer').writes['aria-label'];
 b.advance(2000);a.equal(b.frameCount(),0);a.equal(g.writes.transform,n);a.equal(w.writes['clip-path'],clip);
 a.equal(b.get('.timer').writes['aria-label'],labels+1);
});
test('review: 100 samples coalesce into one paint and repeated collision clamp does not repaint',()=>{
 const b=boot(storage(),null,{animated:true}),w=b.get('#pieces').children.find(n=>n.dataset.piece==='yellow-left'),g=w.children[0];
 b.deck.emit('pointerdown',b.event(2.5,1.5));
 for(let i=1;i<=100;i++)b.deck.emit('pointermove',b.event(2.5-i/100,1.5));
 a.equal(b.frameCount(),1);a.equal(g.writes.transform,undefined);
 b.advance(16);a.equal(g.writes.transform,1);a.equal(g.attrs.transform,'translate(-100 0)');
 for(let i=0;i<100;i++)b.deck.emit('pointermove',b.event(3.5,1.5));
 b.advance(16);a.equal(g.attrs.transform,'translate(0 0)');const n=g.writes.transform,clip=w.writes['clip-path'];
 for(let i=0;i<100;i++)b.deck.emit('pointermove',b.event(3.5,1.5));
 b.advance(16);a.equal(g.writes.transform,n);a.equal(w.writes['clip-path'],clip);a.equal(b.frameCount(),0);
 b.deck.emit('pointercancel',b.event(3.5,1.5));
});
test('review: axis samples are processed before paint and release uses latest actual coordinate',()=>{
 const b=boot(storage(),null,{animated:true}),g=b.get('#pieces').children[0].children[0];
 b.deck.emit('pointerdown',b.event(2.5,1.5));
 b.deck.emit('pointermove',b.event(2,1.5));b.deck.emit('pointermove',b.event(1.5,4.5));
 b.advance(16);a.equal(g.attrs.transform,'translate(-100 0)');
 b.deck.emit('pointermove',b.event(1.5,1.5));a.equal(b.frameCount(),1);
 b.deck.emit('pointerup',b.event(-1.5,1.5));a.equal(b.read('boardEngine.snapshot().length'),4);
 a.equal(b.read('departures.size'),1);a.equal(b.frameCount(),1);b.advance(250);a.equal(b.frameCount(),0);
});
test('review: cancellation, restart, visibility and timeout discard queued drag paint',()=>{
 for(const action of ['cancel','restart','hidden','timeout']){
  const b=boot(storage(),null,{animated:true}),g=b.get('#pieces').children[0].children[0];
  b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointermove',b.event(1.5,1.5));a.equal(b.frameCount(),1);
  if(action==='cancel')b.deck.emit('pointercancel',b.event(1.5,1.5));
  if(action==='restart')b.get('#restart').emit('click');
  if(action==='hidden'){b.doc.hidden=true;b.doc.emit('visibilitychange');}
  if(action==='timeout')b.advance(41000);
  a.equal(b.frameCount(),0);b.advance(16);a.equal(g.attrs.transform,'translate(0 0)');
  a.equal(b.read('boardEngine.snapshot().length'),5);
 }
});

function stockedFreeze(count=2){const store=storage(),save=require('../saves.js').defaults();save.inventory={freeze:count,hammer:8,sand:3};store.setItem('toy-workshop.save',JSON.stringify(save));return store;}
function beginRound(b){b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointercancel',b.event(2.5,1.5));}
const freezeStock=store=>JSON.parse(store.getItem('toy-workshop.save')).inventory.freeze;
test('freeze controller: real toolbar consumes exactly one, locks duplicate clicks, clock and lamps hold, collision and exits still work',()=>{
 const store=stockedFreeze(),b=boot(store),button=b.get('#freeze');a.equal(button.disabled,true);
 button.emit('click');a.equal(freezeStock(store),2);beginRound(b);a.equal(button.disabled,false);
 b.advance(1750);button.emit('click');a.equal(freezeStock(store),1);a.equal(button.children[1].textContent,'1');a.equal(button.disabled,true);
 a.equal(b.get('#deck').dataset.frozen,'true');a.equal(b.get('#round-status').textContent,'TIMER FROZEN');
 const digits=b.get('#timer-digits').children.map(n=>n.attrs['data-character']).join(''),lights=b.get('#timer-lenses').children.filter(n=>n.attrs['data-lit']==='true').length;
 for(let i=0;i<10;i++)button.emit('click');a.equal(freezeStock(store),1);
 b.gesture('yellow-left',1,0);a.equal(b.read('session.snapshot().moves'),0);
 b.gesture('yellow-left',-4,0);a.equal(b.read('boardEngine.snapshot().length'),4);a.equal(b.read('session.snapshot().moves'),1);
 b.advance(4999);a.equal(b.get('#timer-digits').children.map(n=>n.attrs['data-character']).join(''),digits);a.equal(b.get('#timer-lenses').children.filter(n=>n.attrs['data-lit']==='true').length,lights);
 b.advance(1);a.equal(b.get('#deck').dataset.frozen,'false');a.equal(b.get('#round-status').textContent,'');a.equal(button.disabled,false);
 b.advance(1000);a.equal(b.read('session.snapshot().seconds'),38); // 40 - 2.75 = 37.25, rounded up
 button.emit('click');a.equal(freezeStock(store),0);b.advance(5000);a.equal(button.disabled,true);button.emit('click');a.equal(freezeStock(store),0);
});
test('freeze controller: reload of both self-contained builds retains spent stock; active effect is round-local',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
  const store=stockedFreeze(),b=boot(store,file);beginRound(b);b.get('#freeze').emit('click');a.equal(freezeStock(store),1);
  const restored=boot(store,file);a.equal(restored.read('session.snapshot().frozen'),false);a.equal(restored.read('session.snapshot().state'),'ready');a.equal(restored.get('#freeze').children[1].textContent,'1');a.equal(restored.get('#freeze').disabled,true);
  b.get('#restart').emit('click');a.equal(freezeStock(store),1);a.equal(b.read('session.snapshot().frozen'),false);beginRound(b);b.advance(40000);a.equal(b.read('session.snapshot().state'),'failed');
 }
});
test('freeze controller: hidden app preserves remaining freeze, no hidden spend, resume restores accessibility and clock',()=>{
 const store=stockedFreeze(),b=boot(store);beginRound(b);b.get('#freeze').emit('click');b.advance(2000);b.doc.hidden=true;b.doc.emit('visibilitychange');b.advance(300000);
 a.equal(b.read('session.snapshot().freezeRemainingMs'),3000);b.get('#freeze').emit('click');a.equal(freezeStock(store),1);
 b.doc.hidden=false;b.doc.emit('visibilitychange');b.advance(3000);a.equal(b.read('session.snapshot().frozen'),false);a.equal(b.get('#freeze').disabled,false);b.advance(1000);a.equal(b.read('session.snapshot().seconds'),39);
});
test('freeze controller: failed save does not freeze; stale stock is revalidated; expired round cannot spend',()=>{
 const store=stockedFreeze(1),b=boot(store);beginRound(b);const original=store.setItem;store.setItem=(k,v)=>{if(k==='toy-workshop.save')throw Error('quota');original(k,v);};
 b.get('#freeze').emit('click');a.equal(freezeStock(store),1);a.equal(b.read('session.snapshot().frozen'),false);a.equal(b.get('#round-status').textContent,'FREEZE NOT SAVED');b.advance(1000);a.equal(b.read('session.snapshot().seconds'),39);
 store.setItem=original;const latest=JSON.parse(store.getItem('toy-workshop.save'));latest.inventory.freeze=0;latest.revision++;store.setItem('toy-workshop.save',JSON.stringify(latest));
 b.get('#freeze').emit('click');a.equal(freezeStock(store),0);a.equal(b.read('session.snapshot().frozen'),false);a.equal(b.get('#freeze').disabled,true);
 latest.inventory.freeze=1;latest.revision++;store.setItem('toy-workshop.save',JSON.stringify(latest));b.advance(39000);b.get('#freeze').emit('click');a.equal(freezeStock(store),1);a.equal(b.read('session.snapshot().state'),'failed');
});
test('freeze controller: victory ends freeze without refund or campaign unlock; no terminal spend',()=>{
 const store=stockedFreeze(),b=boot(store);beginRound(b);b.get('#freeze').emit('click');win(b);
 a.equal(b.read('session.snapshot().state'),'won');a.equal(b.read('session.snapshot().frozen'),false);a.equal(b.get('#round-status').textContent,'LEVEL COMPLETE · SAVED');a.equal(b.get('#freeze').disabled,true);
 b.get('#freeze').emit('click');const s=JSON.parse(store.getItem('toy-workshop.save'));a.equal(s.inventory.freeze,1);a.equal(s.completedThrough,0);a.equal(s.coins,0);a.equal(s.practiceBestMoves['workshop-003'],9);
});
test('freeze controller: boundary crossed by pointer input still updates next interval paint',()=>{
 const store=stockedFreeze(),b=boot(store);beginRound(b);b.get('#freeze').emit('click');
 b.deck.emit('pointerdown',b.event(2.5,1.5));b.elapse(5000);
 b.deck.emit('pointermove',b.event(1.5,1.5));a.equal(b.read('session.snapshot().frozen'),false);a.equal(b.get('#deck').dataset.frozen,'true');
 b.advance(0);a.equal(b.get('#deck').dataset.frozen,'false');a.equal(b.get('#freeze').disabled,false);
 b.deck.emit('pointerup',b.event(1.5,1.5));a.equal(b.read('session.snapshot().moves'),1);
});

test('winter controller: both bundles apply and clear cold pose, retain frozen movement and avoid repeated animation work',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
  const store=stockedFreeze(),b=boot(store,file,{animated:true}),root=b.get('.workshop'),back=b.get('#robot-back').children[0],front=b.get('#robot-front').children[0],neutral=back.attrs.transform;
  a.equal(root.dataset.winter,'false');beginRound(b);b.get('#freeze').emit('click');
  a.equal(root.dataset.winter,'true');a.equal(root.style['--freeze-transition-ms'],'350ms');a.notEqual(back.attrs.transform,neutral);a.equal(front.attrs.transform,back.attrs.transform);
  const writes=back.writes.transform;
  b.advance(1000);a.equal(b.frameCount(),0);a.equal(back.writes.transform,writes);
  b.doc.hidden=true;b.doc.emit('visibilitychange');b.advance(30000);a.equal(root.dataset.winter,'true');
  b.doc.hidden=false;b.doc.emit('visibilitychange');b.gesture('yellow-left',-4,0);a.equal(b.read('boardEngine.snapshot().length'),4);a.equal(root.dataset.winter,'true');
  b.advance(4000);a.equal(root.dataset.winter,'false');a.equal(root.style['--freeze-transition-ms'],'480ms');a.equal(back.attrs.transform,neutral);a.equal(front.attrs.transform,neutral);
  b.get('#freeze').emit('click');a.equal(root.dataset.winter,'true');b.get('#restart').emit('click');a.equal(root.dataset.winter,'false');a.equal(freezeStock(store),0);
  a.equal(boot(store,file).get('.workshop').dataset.winter,'false');
 }
});
test('winter controller: reduced motion is instant; victory clears winter and no-stock cannot enable it',()=>{
 const b=boot(stockedFreeze(),null,{animated:true,reduced:true}),root=b.get('.workshop');
 beginRound(b);b.get('#freeze').emit('click');a.equal(root.style['--freeze-transition-ms'],'0ms');a.equal(root.dataset.winter,'true');
 win(b);a.equal(root.dataset.winter,'false');a.equal(root.style['--freeze-transition-ms'],'0ms');
 const empty=boot();beginRound(empty);empty.get('#freeze').emit('click');a.equal(empty.get('.workshop').dataset.winter,'false');
});

function stockedHammer(n=2){const store=stockedFreeze();const s=JSON.parse(store.getItem('toy-workshop.save'));s.inventory.hammer=n;store.setItem('toy-workshop.save',JSON.stringify(s));return store;}
const hammerStock=store=>JSON.parse(store.getItem('toy-workshop.save')).inventory.hammer;
function targetHammer(b,id){b.get('#hammer').emit('click');b.gesture(id,0,0);}
test('hammer controller: both bundles consume exactly one on release, never on arming, preserve touch and gate rules',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
  const store=stockedHammer(),b=boot(store,file,{animated:true}),button=b.get('#hammer');
  a.equal(button.disabled,true);button.emit('click');a.equal(hammerStock(store),2);
  beginRound(b);a.equal(button.disabled,false);button.emit('click');a.equal(button.attrs['aria-pressed'],'true');a.equal(hammerStock(store),2);
  b.deck.emit('pointerdown',b.event(2.5,1.5));a.equal(hammerStock(store),2);
  b.deck.emit('pointerup',b.event(2.5,1.5));a.equal(hammerStock(store),1);
  a.equal(b.read('boardEngine.snapshot().length'),4);a.equal(b.read('boardEngine.at(2,1)'),null);
  a.equal(b.read('session.snapshot().moves'),1);a.equal(b.read('departures.size'),0);a.equal(b.get('#pieces').children.length,5);
  a.equal(b.get('#hammer-flight').dataset.active,'true');a.equal(button.disabled,true);
  button.emit('click');b.deck.emit('pointerup',b.event(2.5,1.5));a.equal(hammerStock(store),1);
  b.advance(430);a.equal(b.get('#hammer-impact').children.length>1,true);a.equal(b.get('#hammer-flight').dataset.active,'false');
  b.advance(260);a.equal(b.get('#hammer-impact').children.length,0);a.equal(b.get('#pieces').children.length,4);a.equal(button.disabled,false);
  a.equal(b.read("gateRenderer.records.get('yellow-left-exit').state"),'active');
  a.equal(boot(store,file).get('#hammer').children[1].textContent,'1');
 }
});
test('hammer controller: empty space, off-target release, cancel, Escape, second tap, hidden and restart do not spend',()=>{
 const store=stockedHammer(),b=boot(store),btn=b.get('#hammer');beginRound(b);
 btn.emit('click');b.deck.emit('pointerdown',b.event(.5,.5));b.deck.emit('pointerup',b.event(.5,.5));a.equal(hammerStock(store),2);
 b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointerup',b.event(.5,.5));a.equal(hammerStock(store),2);
 b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointercancel',b.event(2.5,1.5));a.equal(b.read('hammerArmed'),true);
 b.doc.emit('keydown',{key:'Escape'});a.equal(b.read('hammerArmed'),false);
 btn.emit('click');btn.emit('click');a.equal(b.read('hammerArmed'),false);
 btn.emit('click');b.deck.emit('pointerdown',b.event(2.5,1.5));b.doc.hidden=true;b.doc.emit('visibilitychange');b.deck.emit('pointerup',b.event(2.5,1.5));a.equal(b.read('hammerArmed'),false);
 b.doc.hidden=false;b.doc.emit('visibilitychange');btn.emit('click');b.get('#restart').emit('click');
 a.equal(hammerStock(store),2);a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.read('hammerArmed'),false);
});
test('hammer controller: stale stock, failed save and expired release cannot destroy or charge',()=>{
 const store=stockedHammer(1),b=boot(store),btn=b.get('#hammer');beginRound(b);btn.emit('click');
 const write=store.setItem;store.setItem=(k,v)=>{if(k==='toy-workshop.save')throw Error('quota');write(k,v);};
 b.gesture('red-square',0,0);a.equal(hammerStock(store),1);a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.get('#round-status').textContent,'HAMMER NOT SAVED');
 store.setItem=write;btn.emit('click');const s=JSON.parse(store.getItem('toy-workshop.save'));s.inventory.hammer=0;s.revision++;store.setItem('toy-workshop.save',JSON.stringify(s));
 b.gesture('red-square',0,0);a.equal(hammerStock(store),0);a.equal(b.read('boardEngine.snapshot().length'),5);
 s.inventory.hammer=1;s.revision++;store.setItem('toy-workshop.save',JSON.stringify(s));b.emitWindow('storage',{key:'toy-workshop.save'});
 btn.emit('click');b.deck.emit('pointerdown',b.event(.5,4.5));b.elapse(41000);b.deck.emit('pointerup',b.event(.5,4.5));
 a.equal(b.read('session.snapshot().state'),'failed');a.equal(hammerStock(store),1);a.equal(b.read('boardEngine.snapshot().length'),5);
});
test('hammer controller: restart/background/resize/new touch finalize only committed visuals; no refunds or stale frames',()=>{
 for(const action of ['restart','hidden','resize','touch']){
  const store=stockedHammer(),b=boot(store,null,{animated:true});beginRound(b);targetHammer(b,'red-square');
  a.equal(b.frameCount(),1);a.equal(hammerStock(store),1);
  if(action==='restart')b.get('#restart').emit('click');
  if(action==='hidden'){b.doc.hidden=true;b.doc.emit('visibilitychange');}
  if(action==='resize')b.emitWindow('resize');
  if(action==='touch'){b.deck.emit('pointerdown',b.event(.5,.5));b.deck.emit('pointercancel',b.event(.5,.5));}
  a.equal(b.read('hammerBusy'),false);a.equal(b.frameCount(),action==='restart'?1:0);b.advance(1000);a.equal(b.frameCount(),0);
  a.equal(b.read('boardEngine.snapshot().length'),action==='restart'?5:4);a.equal(hammerStock(store),1);
  a.equal(b.get('#hammer-flight').dataset.active,'false');a.equal(b.get('#hammer-impact').children.length,0);
 }
});
test('hammer controller: assisted win differs from exit and never overwrites verified practice best; reduced motion and freeze coexist',()=>{
 const store=stockedHammer(5),b=boot(store,null,{animated:true,reduced:true});beginRound(b);b.get('#freeze').emit('click');
 for(const id of ['yellow-left','yellow-bar','yellow-right','orange-bar','red-square']){
  targetHammer(b,id);a.equal(b.frameCount(),0);a.equal(b.read('departures.size'),0);
 }
 a.equal(hammerStock(store),0);a.equal(b.read('session.snapshot().state'),'won');a.equal(b.read('session.snapshot().moves'),5);
 a.equal(b.read('session.snapshot().frozen'),false);a.equal(b.get('#round-status').textContent,'COMPLETE · HAMMER USED');
 a.deepEqual(JSON.parse(store.getItem('toy-workshop.save')).practiceBestMoves,{});a.equal(b.get('#pieces').children.length,0);
 a.ok(b.read("[...gateRenderer.records.values()].every(r=>r.state==='complete')"));
 b.get('#restart').emit('click');win(b);a.equal(JSON.parse(store.getItem('toy-workshop.save')).practiceBestMoves['workshop-003'],9);
});
test('hammer controller: single captured target, lost capture free, duplicate finger cannot commit, previous best preserved',()=>{
 const store=stockedHammer(5),s=JSON.parse(store.getItem('toy-workshop.save'));s.practiceBestMoves={'workshop-003':9};store.setItem('toy-workshop.save',JSON.stringify(s));
 const b=boot(store),button=b.get('#hammer');beginRound(b);button.emit('click');
 b.deck.emit('pointerdown',b.event(.5,4.5));b.deck.emit('lostpointercapture',b.event(.5,4.5));a.equal(hammerStock(store),5);
 b.deck.emit('pointerdown',b.event(.5,4.5));b.deck.emit('pointerdown',{...b.event(2.5,1.5),pointerId:2});b.deck.emit('pointerup',{...b.event(2.5,1.5),pointerId:2});a.equal(hammerStock(store),5);
 b.deck.emit('pointerup',b.event(.5,4.5));a.equal(hammerStock(store),4);
 for(const id of ['yellow-left','yellow-bar','yellow-right','orange-bar'])targetHammer(b,id);
 a.equal(b.read('session.snapshot().state'),'won');a.equal(JSON.parse(store.getItem('toy-workshop.save')).practiceBestMoves['workshop-003'],9);
});

function stockedSand(n=3){const store=stockedFreeze();const s=JSON.parse(store.getItem('toy-workshop.save'));s.inventory.sand=n;store.setItem('toy-workshop.save',JSON.stringify(s));return store;}
const sandStock=store=>JSON.parse(store.getItem('toy-workshop.save')).inventory.sand;
test('sand controller: both bundles add exactly once instantly, animate with real clock running, cooldown and stock persist',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
  const store=stockedSand(),b=boot(store,file,{animated:true}),button=b.get('#sand');
  a.equal(button.disabled,true);button.emit('click');a.equal(sandStock(store),3);beginRound(b);
  b.advance(1750);a.equal(button.disabled,false);const nodes=[...b.get('#timer-digits').children],transform=b.get('#timer-digits').attrs.transform;
  button.emit('click');a.equal(sandStock(store),2);a.equal(b.read('session.snapshot().seconds'),49);a.equal(b.read('session.snapshot().moves'),0);
  a.equal(button.disabled,true);a.equal(b.get('#sand-bonus').textContent,'+10s');a.equal(b.get('#sand-flight').dataset.active,'true');a.equal(b.get('#sand-stream').children.length,26);
  for(let i=0;i<25;i++)button.emit('click');a.equal(sandStock(store),2);
  b.advance(300);a.equal(b.read('session.snapshot().seconds'),48);a.equal(b.get('#sand-stream').children[2].attrs.opacity>0,true);
  b.advance(300);a.equal(b.get('#sand-flight').dataset.active,'false');a.equal(b.get('#sand-stream').children.length,0);a.equal(button.disabled,false);a.equal(b.get('#sand-bonus').textContent,'');
  a.deepEqual(b.get('#timer-digits').children,nodes);a.equal(b.get('#timer-digits').attrs.transform,transform);
  const restored=boot(store,file);a.equal(restored.get('#sand').children[1].textContent,'2');a.equal(restored.read('session.snapshot().seconds'),40);
 }
});
test('sand controller: configured bonus crosses minute boundary and relights actual lenses; reduced motion still blocks accidental duplicate taps',()=>{
 const store=stockedSand(),b=boot(store,null,{animated:true,reduced:true});beginRound(b);b.advance(22000);
 const button=b.get('#sand'),before=b.get('#timer-lenses').children.filter(n=>n.attrs['data-lit']==='true').length;
 b.read('workshopGameplay.sandBonusSeconds=45');button.emit('click');a.equal(b.read('session.snapshot().seconds'),63);
 a.equal(b.get('#timer-digits').children.map(n=>n.attrs['data-character']).join(''),'1:03');
 a.ok(b.get('#timer-lenses').children.filter(n=>n.attrs['data-lit']==='true').length>before);a.equal(b.frameCount(),0);a.equal(b.get('#sand-bonus').textContent,'+45s');
 button.emit('click');a.equal(sandStock(store),2);b.advance(599);a.equal(button.disabled,true);b.advance(1);a.equal(button.disabled,false);
 button.emit('click');a.equal(sandStock(store),1);a.equal(b.read('session.snapshot().seconds'),108);
});
test('sand controller: freeze and hammer may coexist, selection and moves are unchanged, time begins after thaw',()=>{
 const store=stockedSand(),b=boot(store,null,{animated:true});beginRound(b);
 b.get('#freeze').emit('click');b.advance(1000);b.get('#hammer').emit('click');b.get('#sand').emit('click');
 a.equal(b.read('hammerArmed'),true);a.equal(b.read('session.snapshot().seconds'),50);a.equal(b.read('session.snapshot().freezeRemainingMs'),4000);
 b.gesture('red-square',0,0);a.equal(b.read('boardEngine.snapshot().length'),4);a.equal(b.read('session.snapshot().moves'),1);
 a.equal(sandStock(store),2);a.equal(hammerStock(store),7);a.equal(freezeStock(store),1);
 b.advance(4000);a.equal(b.read('session.snapshot().frozen'),false);a.equal(b.read('session.snapshot().seconds'),50);
 b.advance(1000);a.equal(b.read('session.snapshot().seconds'),49);
});
test('sand controller: failed save, stale stock, invalid bonus and expired round cannot add time',()=>{
 const store=stockedSand(1),b=boot(store),button=b.get('#sand');beginRound(b);
 const write=store.setItem;store.setItem=(k,v)=>{if(k==='toy-workshop.save')throw Error('quota');write(k,v);};
 button.emit('click');a.equal(sandStock(store),1);a.equal(b.read('session.snapshot().seconds'),40);a.equal(b.get('#round-status').textContent,'TIME NOT SAVED');
 store.setItem=write;b.read('workshopGameplay.sandBonusSeconds=-5');button.emit('click');a.equal(sandStock(store),1);b.read('workshopGameplay.sandBonusSeconds=10');
 const s=JSON.parse(store.getItem('toy-workshop.save'));s.inventory.sand=0;s.revision++;store.setItem('toy-workshop.save',JSON.stringify(s));button.emit('click');a.equal(sandStock(store),0);a.equal(b.read('session.snapshot().seconds'),40);
 s.inventory.sand=1;s.revision++;store.setItem('toy-workshop.save',JSON.stringify(s));b.elapse(40000);button.emit('click');a.equal(sandStock(store),1);a.equal(b.read('session.snapshot().state'),'failed');
});
test('sand controller: restart, background, resize and scroll cancel cosmetic transfer with no refund or delayed award',()=>{
 for(const action of ['restart','hidden','resize','scroll']){
  const store=stockedSand(),b=boot(store,null,{animated:true});beginRound(b);b.get('#sand').emit('click');a.equal(b.frameCount(),1);
  if(action==='restart')b.get('#restart').emit('click');
  if(action==='hidden'){b.doc.hidden=true;b.doc.emit('visibilitychange');}
  if(action==='resize'||action==='scroll')b.emitWindow(action);
  a.equal(b.frameCount(),0);a.equal(b.get('#sand-flight').dataset.active,'false');a.equal(b.get('#sand-stream').children.length,0);a.equal(sandStock(store),2);
  b.advance(1000);a.equal(b.read('session.snapshot().seconds'),action==='restart'?40:action==='hidden'?50:49);
  if(action==='hidden'){b.doc.hidden=false;b.doc.emit('visibilitychange');a.equal(b.read('session.snapshot().seconds'),50);}
 }
});
test('sand controller: ordinary victory cancels transfer, preserves prior time-only practice policy and terminal spend rejected',()=>{
 const store=stockedSand(),b=boot(store,null,{animated:true});beginRound(b);b.get('#sand').emit('click');win(b);
 a.equal(b.read('session.snapshot().state'),'won');a.equal(b.get('#sand-flight').dataset.active,'false');a.equal(b.get('#sand-bonus').textContent,'');
 a.equal(JSON.parse(store.getItem('toy-workshop.save')).practiceBestMoves['workshop-003'],9);
 b.get('#sand').emit('click');a.equal(sandStock(store),2);b.advance(5000);a.equal(b.read('session.snapshot().seconds'),50);
});

function freshSignature(b){
 return b.read(`JSON.stringify({board:boardEngine.snapshot(),session:session.snapshot(),
   nodes:[...pieceNodes].map(([id,n])=>[id,n.wrapper.attrs,n.group.attrs]),
   gates:[...gateRenderer.records].map(([id,n])=>[id,n.state]),
   digits:document.getElementById('timer-digits').children.map(n=>n.attrs['data-character']),
   lenses:document.getElementById('timer-lenses').children.map(n=>[n.attrs['data-lit'],n.attrs.opacity]),
   robot:document.getElementById('robot-back').children[0].attrs.transform,
   winter:document.querySelector('.workshop').dataset.winter,
   history:rewindHistory.length,pointer,hammerArmed,hammerBusy,sandBusy,rewindActive,
   countdown:document.querySelector('.timer').attrs['aria-label'],
   moves:document.getElementById('moves').textContent,status:document.getElementById('round-status').textContent})`);
}
test('restart controller: both bundles rewind real exit, translation and destruction, restore exact fresh state without changing saved bytes',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
  const store=stockedHammer(2),b=boot(store,file,{animated:true}),fresh=freshSignature(b);
  b.gesture('yellow-left',-4,0);b.gesture('yellow-bar',-5,0);b.gesture('yellow-right',0,-1);
  b.get('#freeze').emit('click');b.get('#sand').emit('click');targetHammer(b,'red-square');
  a.equal(b.read('rewindHistory.length'),4);
  const saved=store.getItem('toy-workshop.save'),backup=store.getItem('toy-workshop.save.backup');
  b.get('#restart').emit('click');
  a.equal(b.read('session.snapshot().state'),'ready');a.equal(b.read('session.snapshot().seconds'),40);a.equal(b.read('session.snapshot().moves'),0);
  a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.read('rewindActive'),true);a.equal(b.frameCount(),1);
  a.equal(b.get('#round-status').textContent,'REWINDING');
  a.equal(b.read("pieceNodes.get('red-square').wrapper.attrs.opacity"),'0');
  a.equal(b.read("pieceNodes.get('yellow-bar').wrapper.attrs.opacity"),'0');
  a.equal(b.get('#hammer-flight').dataset.active,'false');a.equal(b.get('#sand-flight').dataset.active,'false');
  a.equal(b.get('.workshop').dataset.winter,'false');
  b.advance(75);a.ok(Number(b.read("pieceNodes.get('red-square').wrapper.attrs.opacity"))>0);
  b.advance(200);a.equal(b.read("pieceNodes.get('yellow-bar').wrapper.attrs['clip-path']"),b.read("gateRenderer.clipFor('yellow-left-exit')"));
  b.advance(275);a.equal(b.read('rewindActive'),false);a.equal(b.frameCount(),0);
  a.equal(freshSignature(b),fresh);a.equal(store.getItem('toy-workshop.save'),saved);a.equal(store.getItem('toy-workshop.save.backup'),backup);
  a.equal(b.get('#freeze').children[1].textContent,'1');a.equal(b.get('#hammer').children[1].textContent,'1');a.equal(b.get('#sand').children[1].textContent,'2');
  b.advance(100000);a.equal(b.read('session.snapshot().seconds'),40);
 }
});
test('restart controller: repeated restart, Escape, resize, scroll and visibility finish current rewind without stale frames or writes',()=>{
 for(const action of ['restart','Escape','resize','scroll','hidden']){
  const store=stockedHammer(),b=boot(store,null,{animated:true}),fresh=freshSignature(b);
  b.gesture('yellow-left',-4,0);b.get('#restart').emit('click');a.equal(b.frameCount(),1);
  b.advance(100);a.equal(b.read('rewindActive'),true);
  if(action==='restart')b.get('#restart').emit('click');
  if(action==='Escape')b.doc.emit('keydown',{key:'Escape'});
  if(action==='resize'||action==='scroll')b.emitWindow(action);
  if(action==='hidden'){b.doc.hidden=true;b.doc.emit('visibilitychange');b.doc.hidden=false;b.doc.emit('visibilitychange');}
  a.equal(b.read('rewindActive'),false);a.equal(b.frameCount(),0);b.advance(1000);a.equal(freshSignature(b),fresh);a.equal(hammerStock(store),2);
 }
});
test('restart controller: new touch skips visual sequence and begins from exact fresh board; late release cannot commit',()=>{
 const b=boot(storage(),null,{animated:true});
 b.gesture('yellow-left',-4,0);b.gesture('yellow-bar',-5,0);
 b.deck.emit('pointerdown',b.event(3.5,2.5));b.deck.emit('pointermove',b.event(3.5,1.5));
 b.get('#restart').emit('click');a.equal(b.read('rewindActive'),true);
 b.deck.emit('pointerup',b.event(3.5,1.5));a.equal(b.read('session.snapshot().moves'),0);
 b.gesture('yellow-left',-4,0);a.equal(b.read('rewindActive'),false);a.equal(b.read('session.snapshot().moves'),1);a.equal(b.read('boardEngine.snapshot().length'),4);
 b.advance(600);a.equal(b.read('boardEngine.snapshot().length'),4);
});
test('restart controller: full win resets all gate states and keeps saved practice, reduced motion and timeout reset exact fresh state',()=>{
 for(const reduced of [true,false]){
  const store=storage(),b=boot(store,null,{animated:true,reduced}),fresh=freshSignature(b);win(b);
  const saved=store.getItem('toy-workshop.save');b.get('#restart').emit('click');
  a.equal(b.read('rewindActive'),!reduced);a.equal(b.read('boardEngine.snapshot().length'),5);
  b.advance(2000);a.equal(freshSignature(b),fresh);a.equal(store.getItem('toy-workshop.save'),saved);
  b.gesture('yellow-left',-4,0);b.advance(41000);a.equal(b.read('session.snapshot().state'),'failed');
  b.get('#restart').emit('click');b.advance(2000);a.equal(freshSignature(b),fresh);a.equal(store.getItem('toy-workshop.save'),saved);
 }
});

test('robot motion controller: both bundles follow real collision-clamped drag, release gaze, blink independently and never alter game state',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
  const store=storage(),b=boot(store,file,{animated:true}),scene=b.get('.timer-scene'),eye=b.get('#robot-back').children[0].children.find(n=>n.attrs['data-robot-part']==='eyeLeft'),neutral=eye.attrs.transform;
  b.advance(3750);a.notEqual(eye.attrs.transform,neutral);a.equal(b.read('session.snapshot().state'),'ready');a.equal(b.frameCount(),0);
  b.advance(350);a.equal(eye.attrs.transform,neutral);
  b.deck.emit('pointerdown',b.event(2.5,1.5));a.equal(scene.dataset.robotMood,'watching');const initial=eye.attrs.transform;
  b.deck.emit('pointermove',b.event(1.5,1.5));b.advance(100);a.notEqual(eye.attrs.transform,initial);
  const gazed=eye.attrs.transform;b.deck.emit('pointermove',b.event(-10,1.5));b.advance(100);a.notEqual(eye.attrs.transform,gazed);
  b.deck.emit('pointercancel',b.event(1.5,1.5));a.equal(eye.attrs.transform,neutral);
  a.equal(b.read('session.snapshot().moves'),0);a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(store.getItem('toy-workshop.save'),null);
 }
});
test('robot motion controller: worry follows timer, freeze owns cold pose, sand relieves worry, timeout retreats and restart equals fresh',()=>{
 const store=stockedSand(),b=boot(store,null,{animated:true}),scene=b.get('.timer-scene'),back=b.get('#robot-back').children[0],front=b.get('#robot-front').children[0],fresh=freshSignature(b);
 beginRound(b);b.advance(26000);a.equal(scene.dataset.robotMood,'worried');
 b.advance(9000);a.equal(scene.dataset.robotMood,'urgent');
 b.get('#freeze').emit('click');a.equal(scene.dataset.robotMood,'cold');const frozen=back.attrs.transform;
 b.advance(3000);a.equal(back.attrs.transform,frozen);a.equal(b.get('.workshop').dataset.winter,'true');
 b.get('#sand').emit('click');a.equal(scene.dataset.robotMood,'cold');
 b.advance(2000);a.equal(scene.dataset.robotMood,'worried');a.equal(b.get('.workshop').dataset.winter,'false');
 b.advance(17000);a.equal(scene.dataset.robotMood,'failed');b.advance(400);a.equal(back.attrs.transform,front.attrs.transform);
 a.notEqual(back.attrs.transform,back.attrs.transform.replace(/translate\([^)]*\)/,'translate(0 0)'));
 b.advance(500);a.equal(back.attrs.opacity,'0');a.equal(front.attrs.opacity,'0');
 const saved=store.getItem('toy-workshop.save');b.get('#restart').emit('click');a.equal(scene.dataset.robotMood,'idle');a.equal(freshSignature(b),fresh);a.equal(store.getItem('toy-workshop.save'),saved);
});
test('robot motion controller: victory has bounded celebration, restart during it clears state, hidden terminal does not replay',()=>{
 const b=boot(storage(),null,{animated:true}),scene=b.get('.timer-scene'),back=b.get('#robot-back').children[0],fresh=freshSignature(b);
 win(b);a.equal(scene.dataset.robotMood,'won');b.advance(350);const bounce=back.attrs.transform;
 b.doc.hidden=true;b.doc.emit('visibilitychange');b.advance(90000);a.equal(back.attrs.transform,bounce);
 b.doc.hidden=false;b.doc.emit('visibilitychange');a.equal(back.attrs.transform,bounce);
 b.advance(1100);const end=back.attrs.transform;b.advance(5000);a.equal(back.attrs.transform,end);
 b.get('#restart').emit('click');a.equal(scene.dataset.robotMood,'rewinding');b.advance(1500);a.equal(scene.dataset.robotMood,'idle');a.equal(freshSignature(b),fresh);
});
test('robot motion controller: reduced motion uses static expressions and instant retreat without layout or session changes',()=>{
 const b=boot(storage(),null,{animated:true,reduced:true}),scene=b.get('.timer-scene'),back=b.get('#robot-back').children[0],eye=back.children.find(n=>n.attrs['data-robot-part']==='eyeLeft'),neutral=eye.attrs.transform;
 b.advance(3750);a.equal(eye.attrs.transform,neutral);a.equal(scene.style['--robot-pose-transition'],'0ms');
 beginRound(b);b.advance(41000);a.equal(scene.dataset.robotMood,'failed');a.equal(back.attrs.opacity,'0');a.equal(b.frameCount(),0);
 b.get('#restart').emit('click');a.equal(back.attrs.opacity,'1');a.equal(scene.dataset.robotMood,'idle');a.equal(b.read('session.snapshot().seconds'),40);
});

test('expanded controller: all three fixtures win from real scaled pointer gestures in standalone and offline bundles, then restart exactly',()=>{
 for(const file of ['dist/index.html','dist/offline/index.html']){
  for(const [w,h] of [[6,6],[7,8],[9,9]]){
   const id='fixture-'+w+'x'+h,store=stockedHammer(2),b=boot(store,file,{animated:true,hash:'#'+id,scale:.29,offsetX:18,offsetY:220});
   const fresh=freshSignature(b),initialSave=JSON.parse(store.getItem('toy-workshop.save')),replay=require('../content/fixture-solutions/'+id+'.json');
   a.equal(b.read('level.id'),id);a.equal(b.get('h1').textContent,'Practice '+w+' × '+h);a.equal(b.get('.workshop').dataset.expandedBoard,'true');
   a.equal(b.get('#deck').attrs.viewBox,'0 0 '+w*100+' '+h*100);
   // Every exit gesture stops just past the physical inner board edge,
   // rather than needing an unreachable full-piece drag off the screen.
   for(const m of replay.moves){
    const [x,y]=b.read('workshopGeometry.occupiedCells(boardEngine.snapshot().find(p=>p.id==='+JSON.stringify(m.pieceId)+'),data.shapes)[0]');
    let dx=m.dx,dy=m.dy;
    if(m.action==='exit'){if(dx<0)dx=-.02-(x+.5);if(dy<0)dy=-.02-(y+.5);if(dx>0)dx=w+.02-(x+.5);if(dy>0)dy=h+.02-(y+.5);}
    b.gesture(m.pieceId,dx,dy);
    a.ok(b.read('session.snapshot().state')!=='failed');
   }
   a.equal(b.get('#moves').textContent,'Moves '+replay.moves.length);a.equal(b.read('boardEngine.snapshot().length'),0);
   a.equal(b.read('session.snapshot().state'),'won');a.equal(b.get('.timer-scene').dataset.robotMood,'won');
   b.advance(2000);a.ok(b.read('[...gateRenderer.records.values()].every(g=>g.state==="complete")'));
   const saved=JSON.parse(store.getItem('toy-workshop.save'));a.equal(saved.practiceBestMoves[id],replay.moves.length);
   a.deepEqual(saved.inventory,initialSave.inventory);a.equal(saved.completedThrough,initialSave.completedThrough);a.equal(saved.coins,initialSave.coins);
   b.get('#restart').emit('click');b.advance(2000);
   a.equal(freshSignature(b),fresh);a.deepEqual(JSON.parse(store.getItem('toy-workshop.save')),saved);
  }
 }
});
test('expanded controller: explicit practice navigation cannot skip campaign; invalid fragment falls back, selection reloads only on change',()=>{
 const b=boot(storage(),null,{hash:'#fixture-9x9'});a.equal(b.read('level.id'),'fixture-9x9');
 b.emitWindow('hashchange');a.equal(b.doc.reloaded,undefined);
 b.read("location.hash='#fixture-6x6'");b.emitWindow('hashchange');a.equal(b.doc.reloaded,true);
 for(const hash of ['','#fixture-10x10','#constructor','#workshop-036','#sample']){
  const c=boot(storage(),null,{hash});a.equal(c.read('level.id'),'workshop-003');a.equal(c.get('.workshop').dataset.expandedBoard,'false');
 }
});
test('expanded controller: power-ups stay isolated and spend exactly once on maximum board, rewind restores fresh engine',()=>{
 const store=stockedSand(2),b=boot(store,null,{animated:true,hash:'#fixture-9x9',scale:.31,offsetX:17,offsetY:190}),fresh=freshSignature(b);
 const id=b.read('boardEngine.snapshot()[0].id');
 b.gesture(id,0,0);a.equal(b.read('session.snapshot().state'),'playing');
 b.get('#freeze').emit('click');a.equal(b.read('session.snapshot().frozen'),true);
 b.get('#sand').emit('click');a.equal(b.read('session.snapshot().seconds'),170);
 b.get('#hammer').emit('click');b.gesture(id,0,0);
 a.equal(b.read('boardEngine.snapshot().length'),22);b.get('#restart').emit('click');b.advance(2000);
 a.equal(freshSignature(b),fresh);
 const s=JSON.parse(store.getItem('toy-workshop.save'));a.equal(s.inventory.freeze,1);a.equal(s.inventory.sand,1);a.equal(s.inventory.hammer,7);
});

for (const filename of process.env.WORKSHOP_SMOKE_HTML
  ? JSON.parse(process.env.WORKSHOP_SMOKE_HTML)
  : ['dist/index.html', 'dist/offline/index.html']) {
  test('export startup smoke ' + filename, () => {
    const game = boot(storage(), filename);
    a.equal(game.read('session.snapshot().state'), 'ready');
    a.ok(game.read('boardEngine.snapshot().length') > 0);
    a.ok(game.get('#pieces').children.length > 0);
    a.match(game.get('#placard').src, /^data:image\/png;base64,/);
    a.ok(game.get('#timer-digits').children.length > 0);
    a.ok(game.get('#timer-lenses').children.length > 0);
    a.ok(game.get('#robot-back').children.length > 0);
    a.ok(game.get('#robot-front').children.length > 0);
    for (const id of ['freeze', 'hammer', 'sand', 'restart']) {
      a.match(game.get('#' + id).children[0].src, /^data:image\/png;base64,/);
    }
    const initial = game.read('JSON.stringify(boardEngine.snapshot())');
    game.get('#restart').emit('click');
    a.equal(game.read('JSON.stringify(boardEngine.snapshot())'), initial);
  });
}

test('directional controller: export cues, forbidden swipe, solution and rewind',()=>{
  for(const file of ['dist/index.html','dist/offline/index.html']){
    for(const fixture of ['fixture-arrows-intro','fixture-arrows-route']){
      const b=boot(storage(),file,{animated:true,hash:'#'+fixture,scale:.33,offsetX:13,offsetY:150});
      const original=JSON.stringify(b.read('boardEngine.snapshot()'));
      const pieces=b.get('#pieces'),cueCount=()=>pieces.children.filter(wrapper=>
        wrapper.children[0].children.some(node=>node.attrs['data-movement-cue'])).length;
      assertDirectionalCues();
      function assertDirectionalCues(){a.equal(cueCount(),b.read('boardEngine.snapshot().length'));}
      const blocked=fixture.endsWith('intro')?'oneway':'tee';
      b.gesture(blocked,fixture.endsWith('intro')?1:-1,0);
      a.equal(b.read('session.snapshot().moves'),0);
      for(const move of require('../content/fixture-solutions/'+fixture+'.json').moves){
        b.gesture(move.pieceId,move.dx,move.dy);
      }
      a.equal(b.read('boardEngine.snapshot().length'),0);
      a.equal(b.read('session.snapshot().state'),'won');
      b.get('#restart').emit('click');
      b.advance(2000);
      a.equal(JSON.stringify(b.read('boardEngine.snapshot()')),original);
      a.equal(b.read('session.snapshot().state'),'ready');
      assertDirectionalCues();
    }
  }
});

test('linked lock controller: visible feedback, independent unlocks and restart in both exports',()=>{
  for(const file of ['dist/index.html','dist/offline/index.html']){
    const b=boot(storage(),file,{animated:true,hash:'#fixture-locks-route'});
    const cue=(id)=>b.get('#pieces').children.find(node=>node.dataset.piece===id)
      .children[0].children.find(node=>node.attrs['data-piece-link']==='lock');
    a.equal(cue('latch').attrs['data-lock-state'],'locked');
    b.gesture('latch',4,0);
    a.equal(b.get('#round-status').textContent,'NEEDS KEY 1');
    a.equal(b.read('session.snapshot().moves'),0);
    b.gesture('pin',0,-2);
    a.equal(b.get('#round-status').textContent,'KEY 1 COLLECTED');
    a.equal(cue('latch').attrs['data-lock-state'],'open');
    a.equal(cue('bolt').attrs['data-lock-state'],'open');
    a.equal(cue('case').attrs['data-lock-state'],'locked');
    b.get('#restart').emit('click');
    if(b.read('rewindActive'))a.equal(cue('latch').attrs['data-lock-state'],'open');
    b.advance(2000);
    a.equal(cue('latch').attrs['data-lock-state'],'locked');
    a.equal(b.read('session.snapshot().state'),'ready');
    for(const m of require('../content/fixture-solutions/fixture-locks-route.json').moves)b.gesture(m.pieceId,m.dx,m.dy);
    a.equal(b.read('session.snapshot().state'),'won');
  }
});
