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
const boardEngine = workshopGeometry.create(level, data.shapes);
for (const piece of boardEngine.snapshot()) {
  const palette = data.colors[piece.color];
  const color = `var(${piece.variant ? palette.variants[piece.variant] : palette.paint})`;
  const cells = workshopGeometry.occupiedCells(piece, data.shapes);
  addShape(pieces,'path',{d:pieceOutline(cells),fill:color,stroke:color,'stroke-width':5,'stroke-linejoin':'round','fill-rule':'evenodd'});
  for (const [col,row] of cells) {
    for (const dx of [25,75]) {
      for (const dy of [25,75]) {
        const cx = col*100+dx, cy = row*100+dy;
        addShape(pieces,'circle',{cx,cy:cy+2,r:12,fill:'var(--stud-shadow-color)',opacity:'var(--stud-shadow-opacity)'});
        addShape(pieces,'circle',{cx,cy,r:12,fill:color,stroke:'var(--stud-edge-color)','stroke-opacity':'var(--stud-edge-opacity)'});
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
