const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
// Minimal DOM/event adapter, exercising the actual bundled controller without a browser.
function boot(){
  class Node {
    constructor(){this.children=[];this.attrs={};this.dataset={};this.style={};this.events={};this.textContent='';this.captured=null;}
    append(n){this.children.push(n);n.parent=this;}
    before(){}
    replaceChildren(){this.children=[];}
    remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
    setAttribute(k,v){this.attrs[k]=String(v);}
    querySelector(){return this.digit??=new Node();}
    addEventListener(k,f){this.events[k]=f;}
    emit(k,e={}){this.events[k]?.(e);}
    getScreenCTM(){return {inverse(){return this;}};}
    setPointerCapture(p){this.captured=p;}
    hasPointerCapture(p){return this.captured===p;}
    releasePointerCapture(){this.captured=null;}
  }
  const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,new Node());return nodes.get(k);};
  const doc=new Node();doc.querySelector=get;doc.getElementById=id=>get('#'+id);doc.createElement=doc.createElementNS=()=>new Node();
  doc.hidden=false;
  // restart is created by controller; register on append.
  const tools=get('.tools');tools.append=function(n){Node.prototype.append.call(this,n);if(n.id)nodes.set('#'+n.id,n);};
  let clock=0,runInterval;
  const c=vm.createContext({document:doc,performance:{now:()=>clock},DOMPoint:class{constructor(x,y){this.x=x;this.y=y;}matrixTransform(){return this;}},getComputedStyle:()=>({getPropertyValue:()=>''}),setInterval:f=>{runInterval=f;}});
  for(const name of ['settings/tuning.js','dist/content.js','geometry.js','drag.js','session.js','workshop.js'])vm.runInContext(fs.readFileSync(name,'utf8'),c,{filename:name});
  const deck=get('#deck'),read=code=>vm.runInContext(code,c);
  const event=(x,y)=>({clientX:x*100,clientY:y*100,pointerId:1,button:0,preventDefault(){}});
  function gesture(id,dx,dy){const [x,y]=read('workshopGeometry.occupiedCells(boardEngine.snapshot().find(p=>p.id==='+JSON.stringify(id)+'),data.shapes)[0]');deck.emit('pointerdown',event(x+.5,y+.5));deck.emit('pointermove',event(x+.5+dx,y+.5+dy));deck.emit('pointerup',event(x+.5+dx,y+.5+dy));}
  return {get,doc,deck,read,gesture,event,advance:ms=>{clock+=ms;runInterval();}};
}
test('controller: real drag engine wins sample, updates moves, restart restores all pieces',()=>{
  const b=boot();b.advance(90000);a.equal(b.read('session.snapshot().state'),'ready');
  for(const move of [['yellow-left',-4,0],['yellow-bar',-5,0],['yellow-right',0,-1],['yellow-right',-5,0],['orange-bar',0,-2],['orange-bar',-2,0],['orange-bar',0,-3],['red-square',2,0],['red-square',0,-5]])b.gesture(...move);
  a.equal(b.read('boardEngine.snapshot().length'),0);a.equal(b.read('session.snapshot().state'),'won');a.equal(b.get('#moves').textContent,'Moves 9');
  b.advance(90000);a.equal(b.get('#round-status').textContent,'LEVEL COMPLETE');
  b.get('#restart').emit('click');a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.get('#pieces').children.length,5);a.equal(b.get('#moves').textContent,'Moves 0');
});
test('controller: timeout cancels active drag and rejects late release; restart works',()=>{
  const b=boot();b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointermove',b.event(-1.5,1.5));b.advance(41000);b.deck.emit('pointerup',b.event(-1.5,1.5));
  a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.read('pointer'),null);a.equal(b.get('#round-status').textContent,'TIME UP');b.gesture('yellow-left',-4,0);a.equal(b.read('boardEngine.snapshot().length'),5);b.get('#restart').emit('click');a.equal(b.read('session.snapshot().state'),'ready');
});
test('controller: visibility cancellation leaves block and remaining time intact',()=>{
  const b=boot();b.deck.emit('pointerdown',b.event(2.5,1.5));b.deck.emit('pointermove',b.event(-1.5,1.5));b.advance(1000);b.doc.hidden=true;b.doc.emit('visibilitychange');b.advance(80000);a.equal(b.read('boardEngine.snapshot().length'),5);a.equal(b.read('session.snapshot().seconds'),39);b.doc.hidden=false;b.doc.emit('visibilitychange');b.gesture('yellow-left',-4,0);a.equal(b.read('boardEngine.snapshot().length'),4);
});
