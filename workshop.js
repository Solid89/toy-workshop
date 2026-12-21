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
let roundSaved=null,hammerAssisted=false;
let sandBusy=false,sandFinish=null,sandCooldownUntil=0,sandAward=0,sandNotice='',lastSandLocked=false;
const sandButton=document.getElementById('sand');
function sandLocked(){return sandBusy||performance.now()<sandCooldownUntil;}
function finishSand(){sandFinish?.();}
function clearSandRound(){sandCooldownUntil=0;sandAward=0;sandNotice='';finishSand();}
function playSandTransfer(){
  sandBusy=true;
  let doneCalled=false;
  const done=()=>{if(doneCalled)return;doneCalled=true;sandBusy=false;sandFinish=null;renderSession();};
  try{
    const scale=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sand-flight-scale'));
    const finish=workshopSand.animate({root:document.querySelector('.workshop'),flight:document.getElementById('sand-flight'),
      icon:document.getElementById('sand-flight-icon'),stream:document.getElementById('sand-stream'),button:sandButton,receiver:timer,add:addShape,
      duration:motionDurationMs(workshopMotion.sandTransferMs),scale:Number.isFinite(scale)&&scale>0?scale:1.25,
      raf:globalThis.requestAnimationFrame?.bind(globalThis),caf:globalThis.cancelAnimationFrame?.bind(globalThis),now:()=>performance.now(),done});
    if(!doneCalled)sandFinish=finish;
  }catch(_){
    document.getElementById('sand-stream').replaceChildren();
    document.getElementById('sand-stream').dataset.active='false';
    document.getElementById('sand-flight').dataset.active='false';
    document.querySelector('.workshop').dataset.sandFlight='false';done();
  }
}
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
  if(hammerAssisted)return;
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
  if(s.state!=='playing'&&(sandBusy||sandAward))clearSandRound();
  timerView.render(s);
  freezeView.render(s);
  const timerLabel=`Time remaining, ${s.seconds} seconds${s.frozen?', frozen':''}`;
  if(lastTimerLabel!==timerLabel){timer.setAttribute('aria-label',timerLabel);lastTimerLabel=timerLabel;}
  toolbarView.setFreezeState(s);
  toolbarView.setHammerState({armed:hammerArmed,busy:hammerBusy});
  lastSandLocked=sandLocked();
  toolbarView.setSandState({busy:lastSandLocked,bonusSeconds:workshopGameplay.sandBonusSeconds});
  const gain=document.getElementById('sand-bonus'),feedback=s.state==='playing'&&!s.suspended&&lastSandLocked&&sandAward?('+'+sandAward+'s'):'';
  if(gain.textContent!==feedback)gain.textContent=feedback;
  if(!lastSandLocked)sandAward=0;
  if(deck.dataset.hammerArmed!==String(hammerArmed))deck.dataset.hammerArmed=String(hammerArmed);
  lastRendered=s;
  const movesText='Moves '+s.moves;
  if(movesNode.textContent!==movesText)movesNode.textContent=movesText;
  const message=s.state==='won'?(hammerAssisted?'COMPLETE · HAMMER USED':roundSaved===true?'LEVEL COMPLETE · SAVED':roundSaved===false?'LEVEL COMPLETE · NOT SAVED':'LEVEL COMPLETE'):s.state==='failed'?'TIME UP':hammerArmed?'SELECT A BLOCK':hammerNotice||sandNotice|| (s.frozen?'TIMER FROZEN':freezeNotice);
  if(status.textContent!==message)status.textContent=message;
  if(deck.dataset.state!==s.state)deck.dataset.state=s.state;
  if(deck.dataset.frozen!==String(s.frozen))deck.dataset.frozen=String(s.frozen);
}
document.querySelector('meta[name="theme-color"]').content =
  getComputedStyle(document.documentElement).getPropertyValue('--canvas-base').trim();

const details = document.getElementById('details');
document.getElementById('about').addEventListener('click', () => {
  cancelHammerSelection();finishHammer();finishSand();renderSession();
  details.showModal();
  const duration = motionDurationMs(workshopMotion.dialogRevealMs);
  if (duration > 0) details.animate([{opacity: 0}, {opacity: 1}], {duration, easing: 'ease-out'});
});

// Pointer coordinates use the actual SVG transform, including rectangular letterboxing.
const deck=document.getElementById('deck');
let drag=workshopDrag.create(boardEngine,{axisThresholdCells:workshopGameplay.dragAxisThresholdCells,edgeExitOnRelease:workshopGameplay.edgeExitOnRelease});
let originalPositions=new Map(boardEngine.snapshot().map(p=>[p.id,p]));
let pointer=null, selected=null;
let hammerArmed=false,hammerPress=null,hammerBusy=false,hammerFinish=null,hammerNotice='';
const hammerButton=document.getElementById('hammer');
function hammerStock(){
  try{return workshopSaves.open(globalThis.localStorage).load().state.inventory.hammer>0;}catch(_){return false;}
}
function cancelHammerPress(){
  if(!hammerPress)return;
  const {pointerId,id}=hammerPress;hammerPress=null;
  pieceNodes.get(id)?.wrapper.setAttribute('data-hammer-target','false');
  if(deck.hasPointerCapture(pointerId))deck.releasePointerCapture(pointerId);
}
function cancelHammerSelection(){cancelHammerPress();hammerArmed=false;hammerNotice='';}
function finishHammer(){hammerFinish?.();}
function hammerDown(e,id){
  if(!session.canCommit()){cancelHammerSelection();renderSession();return;}
  if(!boardEngine.canDestroy(id))return;
  hammerPress={id,pointerId:e.pointerId};pieceNodes.get(id).wrapper.setAttribute('data-hammer-target','true');
  deck.setPointerCapture(e.pointerId);e.preventDefault();
}
function hammerUp(e,commit){
  if(!hammerPress||e.pointerId!==hammerPress.pointerId)return;
  const {id}=hammerPress;cancelHammerPress();
  if(!commit)return;
  const [x,y]=cellPoint(e);
  if(boardEngine.at(Math.floor(x),Math.floor(y))!==id)return;
  cancelHammerSelection();
  const piece=boardEngine.snapshot().find(p=>p.id===id);
  if(!piece){renderSession();return;}
  let result;
  try{result=workshopHammer.commit({engine:boardEngine,id,session,consume:()=>workshopSaves.consumeHammer(workshopSaves.open(globalThis.localStorage))!==null});}
  catch(_){hammerNotice='HAMMER NOT SAVED';}
  if(!result?.ok){
    if(!hammerNotice)hammerNotice=result?.reason==='no-stock'?'NO HAMMER AVAILABLE':'';
    refreshToolInventory();renderSession();return;
  }
  hammerAssisted=true;hammerNotice='';freezeNotice='';sandNotice='';
  session.record(result,boardEngine.snapshot().length);
  // Occupancy has already been cleared. Keep only the visual wrapper until impact.
  const node=pieceNodes.get(id);pieceNodes.delete(id);
  const palette=data.colors[piece.color],color=`var(${piece.variant?palette.variants[piece.variant]:palette.paint})`;
  hammerBusy=true;
  let doneCalled=false;
  const done=()=>{if(doneCalled)return;doneCalled=true;node.wrapper.remove();hammerBusy=false;hammerFinish=null;syncGates();renderSession();};
  try{
    const finish=workshopHammer.animate({root:document.querySelector('.workshop'),flight:document.getElementById('hammer-flight'),
      icon:document.getElementById('hammer-flight-icon'),button:hammerButton,deck,impact:document.getElementById('hammer-impact'),
      wrapper:node.wrapper,point:[(Math.floor(x)+.5)*100,(Math.floor(y)+.5)*100],cells:workshopGeometry.occupiedCells(piece,data.shapes),color,add:addShape,
      swingMs:motionDurationMs(workshopMotion.hammerSwingMs),impactMs:motionDurationMs(workshopMotion.hammerImpactMs),
      scale:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hammer-flight-scale'))||1.35,
      raf:globalThis.requestAnimationFrame?.bind(globalThis),caf:globalThis.cancelAnimationFrame?.bind(globalThis),now:()=>performance.now(),done});
    if(!doneCalled)hammerFinish=finish;
  }catch(_){
    document.getElementById('hammer-impact').replaceChildren();
    document.getElementById('hammer-flight').dataset.active='false';document.querySelector('.workshop').dataset.hammerFlight='false';done();
  }
  refreshToolInventory();renderSession();
}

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
  if(pointer!==null || hammerPress!==null || e.button!==0)return;
  finishHammer();finishDepartures();
  const [x,y]=cellPoint(e), id=boardEngine.at(Math.floor(x),Math.floor(y));
  if(hammerArmed){hammerDown(e,id);return;}
  if(!id || !session.start() || !drag.begin(id,x,y))return;
  freezeNotice='';hammerNotice='';sandNotice='';renderSession();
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
deck.addEventListener('pointerup',e=>hammerPress?hammerUp(e,true):endDrag(e,true));
deck.addEventListener('pointercancel',e=>hammerPress?hammerUp(e,false):endDrag(e,false));
deck.addEventListener('lostpointercapture',e=>hammerPress?hammerUp(e,false):endDrag(e,false));

function restartRound(){
  clearSandRound();cancelHammerSelection();finishHammer();cancelDrag();finishDepartures();
  boardEngine=workshopGeometry.create(level,data.shapes);
  drag=workshopDrag.create(boardEngine,{axisThresholdCells:workshopGameplay.dragAxisThresholdCells,edgeExitOnRelease:workshopGameplay.edgeExitOnRelease});
  originalPositions=new Map(boardEngine.snapshot().map(p=>[p.id,p]));
  session.restart();robotView.reset();roundSaved=null;hammerAssisted=false;freezeNotice='';refreshPracticeStatus();
  if(document.hidden)session.suspend();
  renderPieces();renderSession();
}
document.getElementById('restart').addEventListener('click',restartRound);
hammerButton.addEventListener('click',()=>{
  if(hammerArmed){cancelHammerSelection();renderSession();return;}
  if(document.hidden||hammerBusy||!session.canCommit()||!hammerStock()){if(session.snapshot().state==='failed'){cancelHammerSelection();finishHammer();cancelDrag();}refreshToolInventory();renderSession();return;}
  cancelDrag();finishDepartures();hammerNotice='';freezeNotice='';hammerArmed=true;renderSession();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&hammerArmed){cancelHammerSelection();renderSession();}
});
globalThis.addEventListener?.('resize',()=>{finishHammer();finishSand();});
globalThis.addEventListener?.('scroll',finishSand);
sandButton.addEventListener('click',()=>{
  if(document.hidden||sandLocked())return;
  sandNotice='';freezeNotice='';
  const bonus=workshopGameplay.sandBonusSeconds;
  let applied=false;
  try{applied=session.addTime(bonus,()=>workshopSaves.consumeSand(workshopSaves.open(globalThis.localStorage))!==null);}
  catch(_){sandNotice='TIME NOT SAVED';}
  if(applied){
    sandAward=bonus;
    const delay=workshopGameplay.sandReuseDelayMs;
    sandCooldownUntil=performance.now()+Math.max(150,Number.isFinite(delay)?delay:600);
    hammerNotice='';refreshToolInventory();renderSession();playSandTransfer();
  }else{
    if(!sandNotice&&session.snapshot().state==='playing')sandNotice='TIME NOT ADDED';
    refreshToolInventory();
    if(session.snapshot().state==='failed'){cancelHammerSelection();finishHammer();cancelDrag();}
    renderSession();
  }
});
document.getElementById('freeze').addEventListener('click',()=>{
  if(document.hidden)return;
  freezeNotice='';sandNotice='';
  try{
    session.activateFreeze(workshopGameplay.freezePauseSeconds,()=>{
      const next=workshopSaves.consumeFreeze(workshopSaves.open(globalThis.localStorage));
      return next!==null;
    });
  }catch(_){freezeNotice='FREEZE NOT SAVED';}
  refreshToolInventory();
  if(session.snapshot().state==='failed'){cancelHammerSelection();finishHammer();cancelDrag();}
  renderSession();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancelHammerSelection();finishHammer();finishSand();cancelDrag();finishDepartures();session.suspend();}
  else {session.resume();refreshToolInventory();}
  renderSession();
});
setInterval(()=>{
  const current=session.tick();
  // Compare with the last paint, not the last input tick (which may have
  // crossed the freeze or second boundary while handling a drag).
  if(!lastRendered||lastRendered.state!==current.state||lastRendered.seconds!==current.seconds||lastRendered.frozen!==current.frozen||lastSandLocked!==sandLocked()){
    if(current.state==='failed'){cancelHammerSelection();finishHammer();cancelDrag();}
    renderSession();
  }
},100);
if(document.hidden)session.suspend();
refreshPracticeStatus();renderSession();
