const svgNS = 'http://www.w3.org/2000/svg';
function addShape(parent, tag, attrs) {
  const node = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  parent.append(node);
  return node;
}
const data = workshopContent;
const level = data.levels[data.previewLevelId];
const world = data.worlds[level.world];
const levelTitle = `Level ${level.number}`;
document.querySelector('h1').textContent = levelTitle;
document.querySelector('.titleplate span').textContent = world.name;
document.querySelector('.board').setAttribute('aria-label', levelTitle + ' board layout sample');
function setArtwork(image, id) {
  image.src = workshopArtwork[data.artwork[id].file];
}
setArtwork(document.querySelector('#placard'), world.placardArt);
const robotView=workshopRobotRenderer.mount({scene:document.querySelector('.timer-scene'),back:document.getElementById('robot-back'),front:document.getElementById('robot-front'),style:workshopRobotStyle,artwork:id=>workshopArtwork[data.artwork[id].file],add:addShape});
const freezeView=workshopFreezeRenderer.mount({root:document.querySelector('.workshop'),robot:robotView,style:workshopFreezeStyle,motion:workshopMotion,duration:motionDurationMs});
const toolbarView=workshopToolbar.mount({root:document.querySelector('.tools'),tools:data.tools,artwork:id=>workshopArtwork[data.artwork[id].file],create:tag=>document.createElement(tag)});

const width = level.columns * 100;
const height = level.rows * 100;
document.querySelector('#deck').setAttribute('viewBox', `0 0 ${width} ${height}`);
document.querySelector('#board-surface').setAttribute('width', width);
document.querySelector('#board-surface').setAttribute('height', height);
// The layout uses logical cell aspect; SVG remains the sole drag coordinate system.
document.querySelector('.board').style.setProperty('--board-row-ratio', String(level.rows / level.columns));

const pieces = document.getElementById('pieces');
const surface=document.querySelector('#board-surface');
surface.setAttribute('rx',Math.min(12,width*.03));surface.setAttribute('ry',Math.min(12,height*.03));
const gateRenderer=workshopGateRenderer.mount({
  level,colors:data.colors,rimFraction:parseFloat(getComputedStyle(document.querySelector('.board')).getPropertyValue('--rim-fraction')),
  rimRadius:parseFloat(getComputedStyle(document.querySelector('.board')).getPropertyValue('--rim-radius'))/100,
  pieces,defs:document.getElementById('deck-defs'),ramps:document.getElementById('gate-ramps'),lips:document.getElementById('gate-lips'),add:addShape
});
const departures=new Map();
function syncGates(){gateRenderer.sync(boardEngine.snapshot(),[...departures.values()].map(d=>d.color));}
function finishDepartures(){for(const d of [...departures.values()])d.finish();}
let boardEngine = workshopGeometry.create(level, data.shapes);
const pieceNodes = new Map();
function renderPieces(){
  pieces.replaceChildren();pieceNodes.clear();
  for (const piece of boardEngine.snapshot()) {
  const wrapper=addShape(pieces,'g',{'clip-path':gateRenderer.clipFor(null)});
  wrapper.dataset.piece=piece.id;
  const group=addShape(wrapper,'g',{'data-piece-motion':'true'});
  pieceNodes.set(piece.id,{wrapper,group,lastClip:gateRenderer.clipFor(null),lastTransform:null});
  const palette = data.colors[piece.color];
  const color = `var(${piece.variant ? palette.variants[piece.variant] : palette.paint})`;
  const cells = workshopGeometry.occupiedCells(piece, data.shapes);
  workshopPlasticRenderer.draw(group,cells,color,workshopPlastic,addShape);
}
  syncGates();
}
renderPieces();
const seconds = level.countdownSeconds ?? workshopGameplay.startingTimeSeconds;
const timer = document.querySelector('.timer');
const timerView=workshopTimerRenderer.mount({defs:document.getElementById('timer-defs'),lenses:document.getElementById('timer-lenses'),digits:document.getElementById('timer-digits'),style:workshopTimerStyle,initialSeconds:seconds,add:addShape});
const session=workshopSession.create({seconds});
const status=document.getElementById('round-status');
const saveStatus=document.getElementById('save-status');
let roundSaved=null;
function refreshPracticeStatus(){
  try {
    const loaded=workshopSaves.open(globalThis.localStorage).load();
    toolbarView.setInventory(loaded.state.inventory);
    const best=loaded.state.practiceBestMoves[level.id];
    saveStatus.textContent=(typeof best==='number'?`Saved practice best: ${best} moves.`:'No saved practice completion yet.')+
      (loaded.recovered?' An earlier backup was recovered.':'');
  }catch(_){toolbarView.setInventory(null);saveStatus.textContent='Local progress unavailable. Your existing save has not been reset.';}
}
function refreshToolInventory(){
  try{toolbarView.setInventory(workshopSaves.open(globalThis.localStorage).load().state.inventory);}
  catch(_){toolbarView.setInventory(null);}
}
globalThis.addEventListener?.('storage',e=>{
  if(e.key===null||e.key==='toy-workshop.save'||e.key==='toy-workshop.save.backup')refreshToolInventory();
});
function savePracticeWin(round){
  try{
    workshopSaves.recordPracticeWin(workshopSaves.open(globalThis.localStorage),level.id,round);
    roundSaved=true;refreshPracticeStatus();
  }catch(_){
    roundSaved=false;saveStatus.textContent='Completion could not be saved. Your existing progress has not been reset.';
  }
}
const movesNode=document.getElementById('moves');
let lastTimerLabel=null,lastRendered=null,freezeNotice='';
function renderSession(){
  const s=session.snapshot();
  timerView.render(s);
  freezeView.render(s);
  const timerLabel=`Time remaining, ${s.seconds} seconds${s.frozen?', frozen':''}`;
  if(lastTimerLabel!==timerLabel){timer.setAttribute('aria-label',timerLabel);lastTimerLabel=timerLabel;}
  toolbarView.setFreezeState(s);
  lastRendered=s;
  const movesText='Moves '+s.moves;
  if(movesNode.textContent!==movesText)movesNode.textContent=movesText;
  const message=s.state==='won'?(roundSaved===true?'LEVEL COMPLETE · SAVED':roundSaved===false?'LEVEL COMPLETE · NOT SAVED':'LEVEL COMPLETE'):s.state==='failed'?'TIME UP':s.frozen?'TIMER FROZEN':freezeNotice;
  if(status.textContent!==message)status.textContent=message;
  if(deck.dataset.state!==s.state)deck.dataset.state=s.state;
  if(deck.dataset.frozen!==String(s.frozen))deck.dataset.frozen=String(s.frozen);
}
document.querySelector('meta[name="theme-color"]').content =
  getComputedStyle(document.documentElement).getPropertyValue('--canvas-base').trim();

const details = document.getElementById('details');
document.getElementById('about').addEventListener('click', () => {
  details.showModal();
  const duration = motionDurationMs(workshopMotion.dialogRevealMs);
  if (duration > 0) details.animate([{opacity: 0}, {opacity: 1}], {duration, easing: 'ease-out'});
});

// Pointer coordinates use the actual SVG transform, including rectangular letterboxing.
const deck=document.getElementById('deck');
let drag=workshopDrag.create(boardEngine,{axisThresholdCells:workshopGameplay.dragAxisThresholdCells,edgeExitOnRelease:workshopGameplay.edgeExitOnRelease});
let originalPositions=new Map(boardEngine.snapshot().map(p=>[p.id,p]));
let pointer=null, selected=null;
function cellPoint(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(deck.getScreenCTM().inverse());return [p.x/100,p.y/100];}
function translation(id,dx,dy){const start=originalPositions.get(id),current=boardEngine.snapshot().find(p=>p.id===id);return [(current.column-start.column+dx)*100,(current.row-start.row+dy)*100];}
// Paint only changed attributes. Preserve every pointer sample for axis locking and
// collision math; only presentation is coalesced to the display refresh.
function translatePiece(node,p){
  const value=`translate(${p[0]} ${p[1]})`;
  if(node.lastTransform!==value){node.group.setAttribute('transform',value);node.lastTransform=value;}
}
function writeClip(node,value){
  if(node.lastClip!==value){node.wrapper.setAttribute('clip-path',value);node.lastClip=value;}
}
let pendingDragFrame=null,pendingDragVisual=null;
function clearDragPaint(){
  if(pendingDragFrame!==null)globalThis.cancelAnimationFrame?.(pendingDragFrame);
  pendingDragFrame=null;pendingDragVisual=null;
}
function queueDragPaint(d){
  if(!globalThis.requestAnimationFrame){drawOffset(d.id,d.dx,d.dy);return;}
  pendingDragVisual=d;
  if(pendingDragFrame!==null)return;
  pendingDragFrame=globalThis.requestAnimationFrame(()=>{
    pendingDragFrame=null;const next=pendingDragVisual;pendingDragVisual=null;
    if(next&&pointer!==null&&next.id===selected)drawOffset(next.id,next.dx,next.dy);
  });
}
function drawOffset(id,dx,dy){
  const node=pieceNodes.get(id),path=boardEngine.exitPath(id,Math.sign(dx),Math.sign(dy));
  writeClip(node,gateRenderer.clipFor(path?.gateId));
  translatePiece(node,translation(id,dx,dy));
}
function animateDeparture(result,from,base,color){
  const node=pieceNodes.get(result.id);
  pieceNodes.delete(result.id);
  writeClip(node,gateRenderer.clipFor(result.gateId));
  const depth=gateRenderer.depthFor(result.gateId)+10;
  const to=[base[0]+result.dx*100+Math.sign(result.dx)*depth,base[1]+result.dy*100+Math.sign(result.dy)*depth];
  const entry={color,finish:()=>{}};departures.set(result.id,entry);
  entry.finish=workshopGateRenderer.animate({from,to,duration:motionDurationMs(workshopMotion.gateExitMs),
    draw:p=>translatePiece(node,p),done:()=>{node.wrapper.remove();departures.delete(result.id);syncGates();},
    raf:globalThis.requestAnimationFrame?.bind(globalThis),caf:globalThis.cancelAnimationFrame?.bind(globalThis),now:()=>performance.now()});
}
deck.addEventListener('pointerdown',e=>{
  if(pointer!==null || e.button!==0)return;
  finishDepartures();
  const [x,y]=cellPoint(e), id=boardEngine.at(Math.floor(x),Math.floor(y));
  if(!id || !session.start() || !drag.begin(id,x,y))return;
  freezeNotice='';renderSession();
  pointer=e.pointerId;selected=id;deck.setPointerCapture(pointer);e.preventDefault();
});
deck.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;if(!session.canCommit()){cancelDrag();renderSession();return;}const d=drag.update(...cellPoint(e));if(d)queueDragPaint(d);});
function cancelDrag(){
  clearDragPaint();
  if(pointer===null)return;
  const old=pointer,result=drag.finish(false);pointer=null;selected=null;
  if(result)drawOffset(result.id,0,0);
  if(deck.hasPointerCapture(old))deck.releasePointerCapture(old);
}
function endDrag(e,commit){
  if(e.pointerId!==pointer)return;
  if(!commit||!session.canCommit()){cancelDrag();renderSession();return;}
  clearDragPaint();
  const d=drag.update(...cellPoint(e));if(d)drawOffset(d.id,d.dx,d.dy);
  const from=translation(selected,d?.dx||0,d?.dy||0),base=translation(selected,0,0);
  const color=boardEngine.snapshot().find(p=>p.id===selected).color;
  const result=drag.finish(true);pointer=null;selected=null;
  if(result.exited){animateDeparture(result,from,base,color);}
  else drawOffset(result.id,0,0);
  const round=session.record(result,boardEngine.snapshot().length);
  if(round.state==='won')savePracticeWin(round);
  if(deck.hasPointerCapture(e.pointerId))deck.releasePointerCapture(e.pointerId);
  renderSession();
}
deck.addEventListener('pointerup',e=>endDrag(e,true));
deck.addEventListener('pointercancel',e=>endDrag(e,false));
deck.addEventListener('lostpointercapture',e=>endDrag(e,false));

function restartRound(){
  cancelDrag();finishDepartures();
  boardEngine=workshopGeometry.create(level,data.shapes);
  drag=workshopDrag.create(boardEngine,{axisThresholdCells:workshopGameplay.dragAxisThresholdCells,edgeExitOnRelease:workshopGameplay.edgeExitOnRelease});
  originalPositions=new Map(boardEngine.snapshot().map(p=>[p.id,p]));
  session.restart();robotView.reset();roundSaved=null;freezeNotice='';refreshPracticeStatus();
  if(document.hidden)session.suspend();
  renderPieces();renderSession();
}
document.getElementById('restart').addEventListener('click',restartRound);
document.getElementById('freeze').addEventListener('click',()=>{
  if(document.hidden)return;
  freezeNotice='';
  try{
    session.activateFreeze(workshopGameplay.freezePauseSeconds,()=>{
      const next=workshopSaves.consumeFreeze(workshopSaves.open(globalThis.localStorage));
      return next!==null;
    });
  }catch(_){freezeNotice='FREEZE NOT SAVED';}
  refreshToolInventory();
  if(session.snapshot().state==='failed')cancelDrag();
  renderSession();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancelDrag();finishDepartures();session.suspend();}
  else {session.resume();refreshToolInventory();}
  renderSession();
});
setInterval(()=>{
  const current=session.tick();
  // Compare with the last paint, not the last input tick (which may have
  // crossed the freeze or second boundary while handling a drag).
  if(!lastRendered||lastRendered.state!==current.state||lastRendered.seconds!==current.seconds||lastRendered.frozen!==current.frozen){
    if(current.state==='failed')cancelDrag();
    renderSession();
  }
},100);
if(document.hidden)session.suspend();
refreshPracticeStatus();renderSession();
