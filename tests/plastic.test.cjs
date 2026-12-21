const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const plastic=require('../plastic.js');
const config=vm.runInNewContext(fs.readFileSync('settings/plastic.js','utf8')+'\nworkshopPlastic');
const connected=cells=>{
  const seen=new Set(),todo=[cells[0]],key=p=>p.join(',');
  const all=new Set(cells.map(key));
  while(todo.length){const p=todo.pop(),k=key(p);if(seen.has(k))continue;seen.add(k);for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const q=[p[0]+d[0],p[1]+d[1]];if(all.has(key(q)))todo.push(q);}}
  return seen.size===cells.length;
};
test('plastic contours: all connected 3x3 masks keep every rounded corner and edge inside occupied cells',()=>{
  let count=0;
  for(let mask=1;mask<512;mask++){
    const cells=Array.from({length:9},(_,i)=>[i%3,Math.floor(i/3)]).filter((_,i)=>mask&(1<<i));
    if(!connected(cells))continue;
    count++;
    const occupied=new Set(cells.map(c=>c.join(','))),loops=plastic.boundaryLoops(cells);
    // Verify boundary segments + quadratic corners at actual display offsets, not just vertices.
    for(const [inset,lift] of [[4,0],[6,1.5],[10,3]]){
      const inside=(x,y)=>a.ok(occupied.has([Math.floor(x/100),Math.floor((y-lift)/100)].join(',')),`mask ${mask}, inset ${inset} x ${x} y ${y}`);
      for(const loop of plastic.corners(loops,inset,14)){
        for(let i=0;i<loop.length;i++){
          const c=loop[i],next=loop[(i+1)%loop.length];
          for(let n=0;n<=20;n++){const t=n/20,u=1-t;
            inside(u*u*c.enter[0]+2*u*t*c.v.x+t*t*c.leave[0],u*u*c.enter[1]+2*u*t*c.v.y+t*t*c.leave[1]);
            inside(u*c.leave[0]+t*next.enter[0],u*c.leave[1]+t*next.enter[1]);
          }
        }
      }
      a.doesNotMatch(plastic.path(loops,inset,14),/NaN|Infinity/);
    }
  }
  a.ok(count>200);
});
test('plastic contours: holes, long bars and maximum solid board have closed clean paths',()=>{
  const ring=Array.from({length:9},(_,i)=>[i%3,Math.floor(i/3)]).filter(([x,y])=>x!==1||y!==1);
  const loops=plastic.boundaryLoops(ring);
  a.equal(loops.length,2);
  a.equal((plastic.path(loops,4,14).match(/Z/g)||[]).length,2);
  for(const cells of [Array.from({length:9},(_,i)=>[i,0]),Array.from({length:81},(_,i)=>[i%9,Math.floor(i/9)])]){
    const path=plastic.path(plastic.boundaryLoops(cells),4,14);
    a.equal((path.match(/Q/g)||[]).length,4);
    a.equal((path.match(/Z/g)||[]).length,1);
  }
});
test('plastic layers: same shape base and face, structural shading, exact stud count, variants',()=>{
  const nodes=[],cells=[[2,1],[2,2],[3,2]],group={};
  plastic.draw(group,cells,'var(--block-light-yellow)',config,(p,tag,attrs)=>{a.equal(p,group);nodes.push({tag,...attrs});});
  a.deepEqual(nodes.filter(n=>n.tag==='path').map(n=>n['data-layer']),['contact-shadow','side-base','side-shade','bevel-base','bevel-light','face','face-sheen','face-edge']);
  const face=nodes.find(n=>n['data-piece-face']);
  a.equal(face.fill,'var(--block-light-yellow)');a.equal(face['fill-rule'],'evenodd');
  const studs=nodes.filter(n=>n['data-piece-stud']);a.equal(studs.length,12);
  a.ok(studs.every(n=>n.href==='#plastic-stud'&&n.style==='color:var(--block-light-yellow)'));
  a.ok(studs.some(n=>n.transform.startsWith('translate(225 122)')));
  a.ok(!studs.some(n=>n.transform.startsWith('translate(325 122)')));
});
test('plastic offline contracts: all symbol definitions and editable settings embedded with no external graphics',()=>{
  for(const filename of ['dist/index.html','dist/offline/index.html']){
    const html=fs.readFileSync(filename,'utf8');
    for(const id of ['plastic-stud','plastic-side-shade','plastic-bevel-shade','plastic-face-sheen','plastic-contact-blur','deck-peg','peg-contact','deck-satin'])a.ok(html.includes('id="'+id+'"'));
    a.match(html,/const workshopPlastic = Object.freeze/);
    a.match(html,/workshopPlasticRenderer.draw\(group,cells,color,workshopPlastic,addShape\)/);
    a.equal((html.match(/<use href="#deck-peg"/g)||[]).length,4);
    a.match(html,/id="deck-peg" pointer-events="none"/);
  }
});
