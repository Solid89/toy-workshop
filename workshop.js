const svgNS = 'http://www.w3.org/2000/svg';
function addShape(parent, tag, attrs) {
  const node = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  parent.append(node);
  return node;
}
const data = workshopContent;
// Fragment-based preview selection works offline without requesting a new file.
function selectedFixture(hash=globalThis.location?.hash){
  const match=typeof hash==='string'&&/^#(fixture-[a-z0-9-]+)$/.exec(hash);
  return match&&Object.hasOwn(data.fixtures??{},match[1])?match[1]:null;
}
const fixtureId=selectedFixture();
const level = fixtureId?data.fixtures[fixtureId]:data.levels[data.previewLevelId];
globalThis.addEventListener?.('hashchange',()=>{
  if(selectedFixture()!==fixtureId)globalThis.location?.reload();
});
const world = data.worlds[level.world];
const directionalTitle = new Map([['fixture-arrows-intro','Practice · Arrow basics'],['fixture-arrows-route','Practice · Arrow routes'],['fixture-locks-intro','Practice · Key basics'],['fixture-locks-route','Practice · Key routes'],['fixture-frost-intro','Practice · Frost basics'],['fixture-frost-route','Practice · Frost routes'],['fixture-crate-intro','Practice · Crate basics'],['fixture-crate-route','Practice · Crate routes'],['fixture-combo','Practice · Combined'],['fixture-screw-intro','Practice · Screw basics'],['fixture-screw-route','Practice · Screw routes'],['fixture-shell-intro','Practice · Shell basics'],['fixture-shell-route','Practice · Shell routes'],['fixture-master','Practice · All mechanics']]).get(fixtureId);
const levelTitle = directionalTitle ?? (fixtureId?`Practice ${level.columns} × ${level.rows}`:`Level ${level.number}`);
document.querySelector('.workshop').dataset.expandedBoard=String(Math.max(level.columns,level.rows)>=6);
document.querySelector('h1').textContent = levelTitle;
document.querySelector('.titleplate span').textContent = world.name;
document.querySelector('.board').setAttribute('aria-label', levelTitle + ' board layout sample');
function setArtwork(image, id) {
  image.src = workshopArtwork[data.artwork[id].file];
}
setArtwork(document.querySelector('#placard'), world.placardArt);
const robotView=workshopRobotRenderer.mount({scene:document.querySelector('.timer-scene'),back:document.getElementById('robot-back'),front:document.getElementById('robot-front'),style:workshopRobotStyle,artwork:id=>workshopArtwork[data.artwork[id].file],add:addShape});
const freezeView=workshopFreezeRenderer.mount({root:document.querySelector('.workshop'),style:workshopFreezeStyle,motion:workshopMotion,duration:motionDurationMs});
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
function syncGates(){const left=boardEngine.snapshot();gateRenderer.sync(left,[...departures.values()].map(d=>d.color).concat(left.map(p=>p.inner).filter(Boolean)));}
function finishDepartures(){for(const d of [...departures.values()])d.finish();}
let boardEngine = workshopGeometry.create(level, data.shapes);
const pieceNodes = new Map();
let crateViews=[];
// One place paints every exit-counted cover, during play and while rewinding.
function showExits(count){
  for(const node of pieceNodes.values()){
    if(node.thaw)node.setThaw(Math.max(0,node.thaw-count));
    if(node.crateOpen)node.wrapper.setAttribute('display',count<node.crateOpen?'none':'inline');
  }
  for(const c of crateViews)c.set(Math.max(0,c.open-count));
}
const linkNumbers=workshopPlasticRenderer.linkNumbers(level.pieces);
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
  if(piece.inner){
    const setShell=workshopPlasticRenderer.drawShell(group,cells,color,`var(${data.colors[piece.inner].paint})`,workshopPlastic,addShape);
    Object.assign(pieceNodes.get(piece.id),{setShell});
  }else workshopPlasticRenderer.draw(group,cells,color,workshopPlastic,addShape);
  const link=piece.keyId??piece.lockId;
  workshopPlasticRenderer.drawMovement(group,cells,piece.movement,addShape,Boolean(link));
  const setLocked=workshopPlasticRenderer.drawLink(group,cells,piece,linkNumbers.get(link),addShape);
  const setThaw=workshopPlasticRenderer.drawIce(group,cells,piece,addShape);
  if(setThaw)Object.assign(pieceNodes.get(piece.id),{thaw:piece.thaw,setThaw});
  if(piece.crate)pieceNodes.get(piece.id).crateOpen=level.crates.find(c=>c.id===piece.crate).open;
  const setScrewed=workshopPlasticRenderer.drawScrew(group,cells,piece,addShape);
  if(setScrewed)Object.assign(pieceNodes.get(piece.id),{screwColor:piece.color,setScrewed});
  if(piece.lockId)Object.assign(pieceNodes.get(piece.id),{lockId:piece.lockId,setLocked});
}
  crateViews=(level.crates??[]).map(c=>({open:c.open,set:workshopPlasticRenderer.drawCrate(pieces,c,addShape)}));
  showExits(0);syncGates();
}
renderPieces();
const seconds = level.countdownSeconds ?? workshopGameplay.startingTimeSeconds;
const timer = document.querySelector('.timer');
const timerView=workshopTimerRenderer.mount({defs:document.getElementById('timer-defs'),lenses:document.getElementById('timer-lenses'),digits:document.getElementById('timer-digits'),style:workshopTimerStyle,initialSeconds:seconds,add:addShape});
const session=workshopSession.create({seconds});
const robotMotionView=workshopRobotMotion.mount({robot:robotView,scene:document.querySelector('.timer-scene'),
  style:workshopRobotMotionStyle,coldPose:workshopFreezeStyle.coldPose,initialSeconds:seconds,
  now:()=>performance.now(),duration:motionDurationMs});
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
let lastTimerLabel=null,lastRendered=null,freezeNotice='',lockNotice='';
function renderSession(){
  const s=session.snapshot();
  if(s.state!=='playing'&&(sandBusy||sandAward))clearSandRound();
  timerView.render(s);
  freezeView.render(s);
  renderRobot(s);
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
  const message=rewindActive?'REWINDING':s.state==='won'?(hammerAssisted?'COMPLETE · HAMMER USED':roundSaved===true?'LEVEL COMPLETE · SAVED':roundSaved===false?'LEVEL COMPLETE · NOT SAVED':'LEVEL COMPLETE'):s.state==='failed'?'TIME UP':hammerArmed?'SELECT A BLOCK':hammerNotice||sandNotice|| (s.frozen?'TIMER FROZEN':lockNotice||freezeNotice);
  if(status.textContent!==message)status.textContent=message;
  if(deck.dataset.state!==s.state)deck.dataset.state=s.state;
  if(deck.dataset.frozen!==String(s.frozen))deck.dataset.frozen=String(s.frozen);
}
document.querySelector('meta[name="theme-color"]').content =
  getComputedStyle(document.documentElement).getPropertyValue('--canvas-base').trim();

const details = document.getElementById('details');
document.getElementById('about').addEventListener('click', () => {
  finishRewind();cancelHammerSelection();finishHammer();finishSand();renderSession();
  details.showModal();
  const duration = motionDurationMs(workshopMotion.dialogRevealMs);
  if (duration > 0) details.animate([{opacity: 0}, {opacity: 1}], {duration, easing: 'ease-out'});
});

// Pointer coordinates use the actual SVG transform, including rectangular letterboxing.
const deck=document.getElementById('deck');
let drag=workshopDrag.create(boardEngine,{axisThresholdCells:workshopGameplay.dragAxisThresholdCells,edgeExitOnRelease:workshopGameplay.edgeExitOnRelease});
let originalPositions=new Map(boardEngine.snapshot().map(p=>[p.id,p]));
let pointer=null, selected=null;
let robotTarget=null,robotGrabCenter=null;
// The gaze is computed from the selected piece's occupied cells plus the
// collision-clamped visual offset, never from an unrelated screen touch.
function trackRobot(id,dx=0,dy=0){
  if(id!==null){
    const p=boardEngine.snapshot().find(p=>p.id===id);
    if(!p)return;
    const cells=workshopGeometry.occupiedCells(p,data.shapes);
    robotGrabCenter=[cells.reduce((a,c)=>a+c[0]+.5,0)/cells.length,cells.reduce((a,c)=>a+c[1]+.5,0)/cells.length];
  }
  if(robotGrabCenter)robotTarget={x:2*(robotGrabCenter[0]+dx)/level.columns-1,y:2*(robotGrabCenter[1]+dy)/level.rows-1};
}
function clearRobotTarget(){robotGrabCenter=null;robotTarget=null;}
function renderRobot(snapshot){robotMotionView.render(snapshot,{target:robotTarget,rewinding:rewindActive,paused:document.hidden||details.open===true});}

let rewindHistory=[],rewindOverflow=false,rewindActive=false,rewindFinish=null;
document.querySelector('.workshop').dataset.rewinding='false';
document.getElementById('restart').style.setProperty('--rewind-turn','0deg');
function recordRewind(step){
  if(rewindOverflow)return;
  if(rewindHistory.length>=workshopRestart.MAX_HISTORY){rewindHistory=[];rewindOverflow=true;return;}
  rewindHistory.push(step);
}
function finishRewind(){rewindFinish?.();}
function startRewind(plan){
  const duration=motionDurationMs(workshopRestart.duration(plan?.reverse.length??0,workshopMotion.restartRewindMs,workshopMotion.restartStepMs,workshopMotion.restartMaxMs));
  if(!plan||document.hidden||!globalThis.requestAnimationFrame||!Number.isFinite(duration)||duration<=0)return;
  const root=document.querySelector('.workshop'),button=document.getElementById('restart');
  rewindActive=true;root.dataset.rewinding='true';
  function paint(frame){
    for(const [id,state] of frame.states){
      const node=pieceNodes.get(id);
      translatePiece(node,state.offset);writeClip(node,gateRenderer.clipFor(state.gateId));
      if(node.lockId)node.setLocked(!frame.keys.has(node.lockId));
      if(node.setShell)node.setShell(!frame.peeled.has(id));
      if(node.setScrewed)node.setScrewed(!frame.drivers.has(node.screwColor));
      if(node.rewindOpacity!==state.opacity){node.wrapper.setAttribute('opacity',state.opacity);node.rewindOpacity=state.opacity;}
      const focus=id===frame.focus;
      if(node.rewindFocus!==focus){node.wrapper.setAttribute('data-rewind-focus',String(focus));node.rewindFocus=focus;}
    }
    showExits(frame.exits);
    button.style.setProperty('--rewind-turn',frame.turn+'deg');
  }
  let doneCalled=false;
  function done(){
    if(doneCalled)return;doneCalled=true;rewindActive=false;rewindFinish=null;
    for(const node of pieceNodes.values()){
      // Exact fresh presentation, not a lingering zero offset/hidden wrapper.
      node.group.removeAttribute('transform');node.lastTransform=null;
      node.wrapper.removeAttribute('opacity');node.wrapper.removeAttribute('data-rewind-focus');
      delete node.rewindOpacity;delete node.rewindFocus;writeClip(node,gateRenderer.clipFor(null));
      if(node.lockId)node.setLocked(true);
      if(node.setShell)node.setShell(true);
      if(node.setScrewed)node.setScrewed(true);
    }
    showExits(0);
    button.style.setProperty('--rewind-turn','0deg');root.dataset.rewinding='false';renderSession();
  }
  try{
    const finish=workshopRestart.animate({plan,duration,paint,done,raf:globalThis.requestAnimationFrame.bind(globalThis),caf:globalThis.cancelAnimationFrame?.bind(globalThis),now:()=>performance.now()});
    if(!doneCalled)rewindFinish=finish;
  }catch(_){done();}
}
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
  const rewindOffset=translation(id,0,0);
  let result;
  try{result=workshopHammer.commit({engine:boardEngine,id,session,consume:()=>workshopSaves.consumeHammer(workshopSaves.open(globalThis.localStorage))!==null});}
  catch(_){hammerNotice='HAMMER NOT SAVED';}
  if(!result?.ok){
    if(!hammerNotice)hammerNotice=result?.reason==='no-stock'?'NO HAMMER AVAILABLE':'';
    refreshToolInventory();renderSession();return;
  }
  recordRewind({id,kind:'destroy',from:rewindOffset,to:rewindOffset.slice()});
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
  recordRewind({id:result.id,kind:'exit',from:base.slice(),to:to.slice(),gateId:result.gateId,keyId:result.keyId,driver:result.driver});
  entry.finish=workshopGateRenderer.animate({from,to,duration:motionDurationMs(workshopMotion.gateExitMs),
    draw:p=>translatePiece(node,p),done:()=>{node.wrapper.remove();departures.delete(result.id);syncGates();},
    raf:globalThis.requestAnimationFrame?.bind(globalThis),caf:globalThis.cancelAnimationFrame?.bind(globalThis),now:()=>performance.now()});
}
deck.addEventListener('pointerdown',e=>{
  if(pointer!==null || hammerPress!==null || e.button!==0)return;
  finishRewind();finishHammer();finishDepartures();
  const [x,y]=cellPoint(e), id=boardEngine.at(Math.floor(x),Math.floor(y));
  if(hammerArmed){hammerDown(e,id);return;}
  if(id&&!boardEngine.crateAt(Math.floor(x),Math.floor(y))&&boardEngine.isScrewed(id)){
    lockNotice='SCREWED DOWN · CLEAR THE SCREWDRIVER';
    renderSession();return;
  }
  if(id&&boardEngine.isLocked(id)&&!boardEngine.isFrozen(id)){
    const lock=pieceNodes.get(id).lockId;
    lockNotice='NEEDS KEY '+linkNumbers.get(lock);
    renderSession();return;
  }
  const crate=boardEngine.crateAt(Math.floor(x),Math.floor(y));
  if(crate){
    const left=crate.open-boardEngine.exitCount();
    lockNotice='CRATE · '+left+(left===1?' EXIT':' EXITS')+' TO OPEN';
    renderSession();return;
  }
  if(id&&boardEngine.isFrozen(id)){
    const left=boardEngine.thawLeft(id);
    lockNotice='FROZEN · '+left+(left===1?' EXIT':' EXITS')+' TO THAW';
    renderSession();return;
  }
  if(!id || !session.start() || !drag.begin(id,x,y))return;
  freezeNotice='';hammerNotice='';sandNotice='';lockNotice='';
  pointer=e.pointerId;selected=id;trackRobot(id);renderSession();deck.setPointerCapture(pointer);e.preventDefault();
});
deck.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;if(!session.canCommit()){cancelDrag();renderSession();return;}const d=drag.update(...cellPoint(e));if(d){trackRobot(null,d.dx,d.dy);queueDragPaint(d);}});
function cancelDrag(){
  clearDragPaint();
  if(pointer===null)return;
  const old=pointer,result=drag.finish(false);pointer=null;selected=null;clearRobotTarget();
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
  const result=drag.finish(true);pointer=null;selected=null;clearRobotTarget();
  if(result.exited){
    animateDeparture(result,from,base,color);
    showExits(boardEngine.exitCount());
    if(result.thawed)lockNotice=result.thawed.some(id=>pieceNodes.get(id)?.crateOpen)?'CRATE OPENED':'BLOCK THAWED';
    if(result.driver){
      for(const id of result.unscrewed)pieceNodes.get(id)?.setScrewed(false);
      lockNotice='UNSCREWED';
    }
    if(result.keyId){
      for(const id of result.unlocked)pieceNodes.get(id)?.setLocked(false);
      lockNotice='KEY '+linkNumbers.get(result.keyId)+' COLLECTED';
    }
  }
  else if(result.peeled){
    const to=translation(result.id,0,0),node=pieceNodes.get(result.id);
    recordRewind({id:result.id,kind:'peel',from:base.slice(),to});
    node.setShell(false);drawOffset(result.id,0,0);writeClip(node,gateRenderer.clipFor(null));syncGates();
    lockNotice='SHELL OFF';
  }
  else {
    if(result.ok&&(result.dx||result.dy))recordRewind({id:result.id,kind:'move',from:base.slice(),to:translation(result.id,0,0)});
    drawOffset(result.id,0,0);
  }
  const round=session.record(result,boardEngine.snapshot().length);
  if(round.state==='won')savePracticeWin(round);
  if(deck.hasPointerCapture(e.pointerId))deck.releasePointerCapture(e.pointerId);
  renderSession();
}
deck.addEventListener('pointerup',e=>hammerPress?hammerUp(e,true):endDrag(e,true));
deck.addEventListener('pointercancel',e=>hammerPress?hammerUp(e,false):endDrag(e,false));
deck.addEventListener('lostpointercapture',e=>hammerPress?hammerUp(e,false):endDrag(e,false));

function restartRound(){
  if(rewindActive){finishRewind();return;}
  let plan=rewindOverflow?null:workshopRestart.prepare([...originalPositions.keys()],rewindHistory);
  if(!workshopRestart.matches(plan,boardEngine.snapshot(),originalPositions))plan=null;
  rewindHistory=[];rewindOverflow=false;
  clearSandRound();cancelHammerSelection();finishHammer();cancelDrag();finishDepartures();
  boardEngine=workshopGeometry.create(level,data.shapes);
  drag=workshopDrag.create(boardEngine,{axisThresholdCells:workshopGameplay.dragAxisThresholdCells,edgeExitOnRelease:workshopGameplay.edgeExitOnRelease});
  originalPositions=new Map(boardEngine.snapshot().map(p=>[p.id,p]));
  session.restart();clearRobotTarget();robotMotionView.reset();roundSaved=null;hammerAssisted=false;freezeNotice='';lockNotice='';refreshPracticeStatus();
  if(document.hidden)session.suspend();
  renderPieces();startRewind(plan);renderSession();
}
document.getElementById('restart').addEventListener('click',restartRound);
hammerButton.addEventListener('click',()=>{
  if(hammerArmed){cancelHammerSelection();renderSession();return;}
  if(document.hidden||hammerBusy||!session.canCommit()||!hammerStock()){if(session.snapshot().state==='failed'){cancelHammerSelection();finishHammer();cancelDrag();}refreshToolInventory();renderSession();return;}
  cancelDrag();finishDepartures();hammerNotice='';freezeNotice='';hammerArmed=true;renderSession();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&rewindActive){finishRewind();return;}
  if(e.key==='Escape'&&hammerArmed){cancelHammerSelection();renderSession();}
});
globalThis.addEventListener?.('resize',()=>{finishRewind();finishHammer();finishSand();});
globalThis.addEventListener?.('scroll',()=>{finishRewind();finishSand();});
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
  if(document.hidden){finishRewind();cancelHammerSelection();finishHammer();finishSand();cancelDrag();finishDepartures();session.suspend();}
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
  }else renderRobot(current);
},100);
if(document.hidden)session.suspend();
refreshPracticeStatus();renderSession();
