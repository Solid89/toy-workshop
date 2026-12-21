// Fixed drawing fixture for the layout baseline. Interactive levels arrive in later checkpoints.
const fixture = [
  {color:'#eeba38', shape:'M204 104h92v100h100v92H204z', cells:[[2,1],[2,2],[3,2]]},
  {color:'#efbf43', shape:'M304 104h192v92H304z', cells:[[3,1],[4,1]]},
  {color:'#eeba38', shape:'M404 204h92v192H304v-92h100z', cells:[[4,2],[3,3],[4,3]]},
  {color:'#df8736', shape:'M204 304h92v192h-92z', cells:[[2,3],[2,4]]},
  {color:'#d8515e', shape:'M4 404h92v92H4z', cells:[[0,4]]}
];
const svgNS = 'http://www.w3.org/2000/svg';
function addShape(parent, tag, attrs) {
  const node = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  parent.append(node);
}
const pieces = document.getElementById('pieces');
for (const piece of fixture) {
  addShape(pieces,'path',{d:piece.shape,fill:piece.color,stroke:piece.color,'stroke-width':5,'stroke-linejoin':'round'});
  for (const [col,row] of piece.cells) {
    for (const dx of [25,75]) {
      for (const dy of [25,75]) {
        const cx = col*100+dx, cy = row*100+dy;
        addShape(pieces,'circle',{cx,cy:cy+2,r:12,fill:'#000',opacity:0.19});
        addShape(pieces,'circle',{cx,cy,r:12,fill:piece.color,stroke:'#fff','stroke-opacity':0.25});
      }
    }
  }
}
const details = document.getElementById('details');
document.getElementById('about').addEventListener('click', () => details.showModal());
