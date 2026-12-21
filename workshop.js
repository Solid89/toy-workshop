const svgNS = 'http://www.w3.org/2000/svg';
function addShape(parent, tag, attrs) {
  const node = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  parent.append(node);
}
// Trace each boundary loop clockwise around occupied cells; inset toward the plastic.
function pieceOutline(cells) {
  const edges = new Map();
  for (const [x, y] of cells) {
    const corners = [[x,y], [x+1,y], [x+1,y+1], [x,y+1]];
    corners.forEach((start, i) => {
      const end = corners[(i+1)%4];
      if (!edges.delete(`${end}|${start}`)) edges.set(`${start}|${end}`, {start, end, i});
    });
  }
  const paths = [];
  while (edges.size) {
    const first = edges.values().next().value;
    const loop = [];
    let edge = first;
    do {
      loop.push(edge);
      edges.delete(`${edge.start}|${edge.end}`);
      if (String(edge.end) === String(first.start)) break;
      const end = edge.end;
      const [x, y] = end;
      const steps = [[1,0], [0,1], [-1,0], [0,-1]];
      edge = [1,0,3,2].map(turn => steps[(edge.i + turn) % 4])
        .map(([dx,dy]) => edges.get(`${end}|${x+dx},${y+dy}`)).find(Boolean);
    } while (edge);
    const offsets = [[0,4], [-4,0], [0,-4], [4,0]];
    const vertices = loop.flatMap(({start: [x,y], i}, j) => {
      const previous = loop[(j+loop.length-1)%loop.length].i;
      if (previous === i) return [];
      return [[x*100+offsets[i][0]+offsets[previous][0],
        y*100+offsets[i][1]+offsets[previous][1]]];
    });
    paths.push('M' + vertices.map(point => point.join(' ')).join('L') + 'Z');
  }
  return paths.join('');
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
for (const tool of Object.values(data.tools)) {
  const image = document.createElement('img');
  image.alt = tool.label;
  setArtwork(image, tool.art);
  document.querySelector('.tools').append(image);
}

const width = level.columns * 100;
const height = level.rows * 100;
document.querySelector('#deck').setAttribute('viewBox', `0 0 ${width} ${height}`);
document.querySelector('#board-surface').setAttribute('width', width);
document.querySelector('#board-surface').setAttribute('height', height);
document.querySelector('.board').style.aspectRatio = `${level.columns} / ${level.rows}`;

const pieces = document.getElementById('pieces');
// Temporary gate indicators; dimensional ramps and completion styling are later checkpoints.
const gates = document.createElementNS(svgNS,'g');
gates.setAttribute('pointer-events','none');
pieces.before(gates);
for(const gate of level.gates){
  const horizontal=gate.side==='top'||gate.side==='bottom';
  const x=horizontal?gate.start*100:gate.side==='left'?0:width-12;
  const y=horizontal?(gate.side==='top'?0:height-12):gate.start*100;
  addShape(gates,'rect',{x,y,width:horizontal?gate.span*100:12,height:horizontal?12:gate.span*100,fill:`var(${data.colors[gate.color].paint})`});
}
const boardEngine = workshopGeometry.create(level, data.shapes);
const pieceNodes = new Map();
for (const piece of boardEngine.snapshot()) {
  const group = document.createElementNS(svgNS, "g");
  group.dataset.piece = piece.id;
  pieces.append(group);
  pieceNodes.set(piece.id, group);
  const palette = data.colors[piece.color];
  const color = `var(${piece.variant ? palette.variants[piece.variant] : palette.paint})`;
  const cells = workshopGeometry.occupiedCells(piece, data.shapes);
  addShape(group,'path',{d:pieceOutline(cells),fill:color,stroke:color,'stroke-width':5,'stroke-linejoin':'round','fill-rule':'evenodd'});
  for (const [col,row] of cells) {
    for (const dx of [25,75]) {
      for (const dy of [25,75]) {
        const cx = col*100+dx, cy = row*100+dy;
        addShape(group,'circle',{cx,cy:cy+2,r:12,fill:'var(--stud-shadow-color)',opacity:'var(--stud-shadow-opacity)'});
        addShape(group,'circle',{cx,cy,r:12,fill:color,stroke:'var(--stud-edge-color)','stroke-opacity':'var(--stud-edge-opacity)'});
      }
    }
  }
}
const seconds = level.countdownSeconds ?? workshopGameplay.startingTimeSeconds;
const timer = document.querySelector('.timer');
timer.querySelector('b').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
timer.setAttribute('aria-label', `Timer preview, ${seconds} seconds`);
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
const drag=workshopDrag.create(boardEngine,{axisThresholdCells:workshopGameplay.dragAxisThresholdCells});
const originalPositions=new Map(boardEngine.snapshot().map(p=>[p.id,p]));
let pointer=null, selected=null;
function cellPoint(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(deck.getScreenCTM().inverse());return [p.x/100,p.y/100];}
function drawOffset(id,dx,dy){const start=originalPositions.get(id), current=boardEngine.snapshot().find(p=>p.id===id);pieceNodes.get(id).setAttribute('transform',`translate(${(current.column-start.column+dx)*100} ${(current.row-start.row+dy)*100})`);}
deck.addEventListener('pointerdown',e=>{
  if(pointer!==null || e.button!==0)return;
  const [x,y]=cellPoint(e), id=boardEngine.at(Math.floor(x),Math.floor(y));
  if(!id || !drag.begin(id,x,y))return;
  pointer=e.pointerId;selected=id;deck.setPointerCapture(pointer);e.preventDefault();
});
deck.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;const d=drag.update(...cellPoint(e));if(d)drawOffset(d.id,d.dx,d.dy);});
function endDrag(e,commit){if(e.pointerId!==pointer)return; if(commit){const d=drag.update(...cellPoint(e));if(d)drawOffset(d.id,d.dx,d.dy);}const result=drag.finish(commit);pointer=null;selected=null;if(result.exited){pieceNodes.get(result.id).remove();pieceNodes.delete(result.id);}else drawOffset(result.id,0,0);if(deck.hasPointerCapture(e.pointerId))deck.releasePointerCapture(e.pointerId);}
deck.addEventListener('pointerup',e=>endDrag(e,true));
deck.addEventListener('pointercancel',e=>endDrag(e,false));
deck.addEventListener('lostpointercapture',e=>endDrag(e,false));
