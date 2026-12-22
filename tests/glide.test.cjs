const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const geometry=require('../geometry.js'),glide=require('../app/glide.js'),shapes=require('../tools/shapes.cjs');
const board=(pieces,gates=[{id:'g',side:'left',start:0,span:1,color:'red'}],columns=6,rows=6)=>{const e=geometry.create({columns,rows,pieces,gates},shapes);return [e,glide.create(e,shapes,geometry.occupiedCells)];};
const P=(id,shape,color,column,row,more={})=>({id,shape,color,column,row,...more});
test('a block follows the finger diagonally and lands on the nearest squares as one move',()=>{
  const [e,d]=board([P('x','o','blue',1,1)]);a.ok(d.begin('x',1.5,1.5));
  const u=d.update(3.9,4.8);a.ok(Math.abs(u.dx-2.4)<.02&&Math.abs(u.dy-3.3)<.02);
  a.deepEqual(d.finish(),{id:'x',dx:2,dy:3,ok:true});a.equal(e.at(3,4),'x');a.equal(e.at(1,1),null);
});
test('it slides along walls and blocks, never through them, even in one fast flick',()=>{
  const wall=[0,1,2,3,4,5].map(r=>P('w'+r,'o','blue',3,r));const [e,d]=board([P('x','o','blue',0,0),...wall]);
  d.begin('x',.5,.5);const u=d.update(5.5,3.5);a.ok(u.dx<=2.07&&Math.abs(u.dy-3)<.02);const r=d.finish();a.deepEqual([r.dx,r.dy],[2,3]);a.equal(e.at(3,3),'w3');
});
test('when a held-up block finds a way round, the update tells the whole way it went, corner by corner',()=>{
  const wall=[0,1,2,3,4].map(r=>P('w'+r,'o','blue',3,r));const [,d]=board([P('x','o','blue',1,1),...wall]);d.begin('x',1.5,1.5);
  let u=d.update(4.5,1.5);a.ok(u.dx<1.1);d.update(4.5,3);u=d.update(4.5,5.5);u=u.dx<2.5?d.update(4.6,5.5):u;
  a.ok(Math.abs(u.dx-3)<.15&&u.dy>3.8,`${u.dx} ${u.dy}`);a.ok(u.path.length>10);a.deepEqual(u.path.at(-1),[u.dx,u.dy]);
  let p=u.path[0];for(const q of u.path){a.ok(Math.hypot(q[0]-p[0],q[1]-p[1])<.2);a.ok(!(q[0]>1.1&&q[0]<2.9&&q[1]<3.8),'never through the wall');p=q;}
});
test('it eases into a one-square gap when slightly out of line, and can turn corners in one drag',()=>{
  const wall=[0,1,3,4,5].map(r=>P('w'+r,'o','blue',2,r));const [e,d]=board([P('x','o','blue',0,0),...wall]);
  d.begin('x',.5,.5);d.update(.5,2.8);d.update(4.5,2.8);d.update(4.5,5.5);const r=d.finish();a.deepEqual([r.dx,r.dy],[4,5]);a.equal(e.at(4,5),'x');
});
test('arrow blocks keep to their arrows',()=>{
  for(const [movement,want] of [['horizontal',[2,0]],['vertical',[0,2]],['right',[2,0]],['left',[0,0]],['down',[0,2]],['up',[0,0]]]){
    const [,d]=board([P('x','o','blue',2,2,{movement})]);d.begin('x',2.5,2.5);d.update(4.5,4.5);const r=d.finish();a.deepEqual([r.dx,r.dy],want,movement);}
});
test('its own exit takes it at the wall; other exits, other colours and pulling away do not',()=>{
  const go=(color,path)=>{const [e,d]=board([P('x','o',color,2,0)]);d.begin('x',2.5,.5);let u;for(const p of path)u=d.update(...p);const r=d.finish(true,u.exit?.take?u.exit:null);return [u,r,e];};
  let [u,r,e]=go('red',[[1,.7]]);a.ok(u.exit.take);a.ok(r.exited);a.equal(e.snapshot().length,0);
  [u,r]=go('blue',[[.2,.5]]);a.equal(u.exit,null);a.ok(!r.exited);
  [u,r]=go('red',[[.5,3.5]]);a.equal(u.exit,null);
  // starting against its exit, a drag along the wall is not swallowed at once
  const [,d]=board([P('x','o','red',0,0)]);d.begin('x',.5,.5);a.equal(d.update(.5,.7).exit,null);a.ok(d.update(.2,.5).exit.take);
});
test('an exit one square wide still takes a block whose finger is half a square off line, and only its own color',()=>{
  const level=color=>({columns:5,rows:5,pieces:[{id:'x',shape:'o',color,column:2,row:3}],gates:[{id:'g',side:'top',color:'blue',start:2,span:1}]});
  for(const [color,want] of [['blue',true],['red',false]])for(const off of [-.7,-.5,.5,.7]){const e=geometry.create(level(color),shapes),d=glide.create(e,shapes,geometry.occupiedCells);
    d.begin('x',2.5,3.5);let u;for(let i=1;i<=20;i++){u=d.update(2.5+off,3.5-i*.2);if(u.exit?.take)break;}a.equal(Boolean(u.exit?.take),want,`${color} ${off}`);
    if(want)a.ok(d.finish(true,u.exit).exited);}
});
const bench=(level)=>{const e=geometry.create({columns:6,rows:6,gates:[{id:'g',side:'left',start:0,span:1,color:'red'},{id:'h',side:'right',start:5,span:1,color:'blue'}],...level},shapes);return [e,glide.create(e,shapes,geometry.occupiedCells)];};
test('bare wood takes paint on the way, without letting go, and the drag carries on from there',()=>{
  const [e,d]=bench({pieces:[P('x','o','wood',0,3,{raw:true})],pots:[{column:2,row:3,color:'red'}]});d.begin('x',.5,3.5);let u,seen=0;
  for(let i=1;i<=20;i++){u=d.update(.5+i*.2,3.5);if(u.painted){seen++;a.deepEqual(u.base,[2,0]);a.equal(u.painted,'red');}}a.equal(seen,1);a.ok(Math.abs(u.dx-2)<.02);a.equal(e.snapshot()[0].color,'red');
  const r=d.finish();a.deepEqual([r.dx,r.dy],[2,0]);a.equal(e.at(4,3),'x');
  const [f,q]=bench({pieces:[P('x','o','wood',0,3,{raw:true})],pots:[{column:2,row:3,color:'red'}]});q.begin('x',.5,3.5);u=q.update(4.5,3.5);a.equal(u.painted,'red','one fast flick is dipped too');a.ok(Math.abs(u.base[0]+u.dx-4)<.02);q.finish();a.equal(f.at(4,3),'x');
});
test('a block pushes the button as it passes, and the bar goes down for the rest of the same drag',()=>{
  const [e,d]=bench({pieces:[P('x','o','red',0,1)],button:{column:2,row:1},barriers:[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5]]});d.begin('x',.5,1.5);let u=d.update(1.4,1.5);a.ok(!u.pressed);
  u=d.update(5.5,1.5);a.ok(u.pressed&&e.pressed());a.ok(Math.abs(u.base[0]+u.dx-5)<.02);d.finish();a.equal(e.at(5,1),'x');
  const [,w]=bench({pieces:[P('x','o','red',0,3)],button:{column:2,row:1},barriers:[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5]]});w.begin('x',.5,3.5);u=w.update(5.5,3.5);a.ok(u.dx<3.08,'the bar holds until the button is pushed');
});
test('a one-way square lets a block in along its arrow only',()=>{
  for(const [way,want] of [['right',4],['left',1],['up',1],['down',1]]){const wall=[0,1,2,4,5].map(r=>P('w'+r,'o','blue',2,r)),[,d]=bench({pieces:[P('x','o','red',0,3),...wall],ratchets:[{column:2,row:3,way}]});d.begin('x',.5,3.5);d.update(4.5,3.5);const r=d.finish();a.equal(r.dx,want,way);}
});
test('tied blocks travel together; the one at its exit leaves and frees the other, whichever is held',()=>{
  for(const id of ['x','y']){const [e,d]=bench({pieces:[P('x','o','red',2,0,{tied:'r1'}),P('y','o','blue',2,1,{tied:'r1'})]});d.begin(id,2.5,id==='x'?.5:1.5);const y=id==='x'?.5:1.5;let u;for(let i=1;i<=12;i++){u=d.update(2.5-i*.25,y);if(u.exit?.take)break;}
    a.ok(u.exit?.take,id);a.equal(u.exit.id,'x');const r=d.finish(true,u.exit);a.ok(r.exited);a.equal(r.gone,'x');a.equal(r.untied,'y');a.equal(e.at(0,1),'y');a.equal(e.partner('y'),null);}
  const [e,d]=bench({pieces:[P('x','o','red',2,2,{tied:'r1'}),P('y','o','blue',4,2,{tied:'r1'})]});d.begin('x',2.5,2.5);d.update(5.5,2.5);const r=d.finish();a.equal(r.dx,1,'the tied block reaches the wall first');a.equal(e.at(5,2),'y');
});
test('fuzz: 20,000 random drag samples over all 100 boards never overlap, and every release lands legally',()=>{
  let seed=7;const rnd=()=>(seed=seed*48271%2147483647)/2147483647;let samples=0,landed=0,exits=0;
  for(let n=1;n<=100;n++){const {level,replay,drags}=JSON.parse(fs.readFileSync(`content/campaign/${String(n).padStart(3,'0')}.json`));
    const e=geometry.create(level,shapes);
    // two boards in three start halfway through their solution, where ice, crates and shutters have opened
    if(n%3)for(const m of replay.moves.slice(0,drags.slice(0,drags.length>>1).reduce((x,y)=>x+y,0)))a.ok((m.action==='move'?e.move:e.exit)(m.pieceId,m.dx,m.dy).ok);
    const d=glide.create(e,shapes,geometry.occupiedCells);
    for(let k=0;k<20;k++){const all=e.snapshot();if(!all.length)break;const p=all[Math.floor(rnd()*all.length)],[c]=geometry.occupiedCells(p,shapes);
      if(!d.begin(p.id,c[0]+.5,c[1]+.5))continue;let u;
      // one drag in three heads for the block's own exit, since exits are only as wide as they need to be
      const gate=rnd()<.33&&level.gates.find(g=>g.color===p.color),cells=geometry.occupiedCells(p,shapes),flat=gate&&(gate.side==='top'||gate.side==='bottom');
      const along=gate&&gate.start+.5+c[flat?0:1]-Math.min(...cells.map(q=>q[flat?0:1])),goal=gate&&(gate.side==='left'?[-1,along]:gate.side==='right'?[level.columns+1,along]:gate.side==='top'?[along,-1]:[along,level.rows+1]);
      for(let s=0;s<10;s++){u=goal&&s>4?d.update(goal[0]+(rnd()-.5)*.3,goal[1]+(rnd()-.5)*.3):d.update(rnd()*(level.columns+2)-1,rnd()*(level.rows+2)-1);samples++;
        for(const [x,y] of geometry.occupiedCells(p,shapes))for(const fx of [.07,.93])for(const fy of [.07,.93]){
          const X=Math.floor(x+u.dx+fx),Y=Math.floor(y+u.dy+fy);a.ok(X>=0&&Y>=0&&X<level.columns&&Y<level.rows);const o=e.at(X,Y);a.ok(o===null||o===p.id,`level ${n} ${p.id} overlaps ${o}`);}
        if(u.exit?.take)break;}
      const want=[Math.round(u.dx)||0,Math.round(u.dy)||0],take=u.exit?.take?u.exit:null,r=d.finish(true,take);
      a.ok(r.ok,`level ${n} ${p.id}`);if(take){a.ok(r.exited||r.peeled);exits++;}else{a.deepEqual([r.dx,r.dy],want);landed++;}
    }}
  a.ok(samples>8000&&landed>300&&exits>40,`${samples} ${landed} ${exits}`);
});
test('a tug past a stuck partner lets the rope give; a gentle one does not, and nothing is taken off a clear road',()=>{
  // the red block stands one short of its exit because its partner is already at the wall
  const L={schemaVersion:1,id:'rope',world:'world-1',number:1,columns:6,rows:5,countdownSeconds:60,pieces:[{id:'r',shape:'v2',color:'red',column:1,row:2,tied:'r1'},{id:'b',shape:'o',color:'blue',column:3,row:1,tied:'r1'}],gates:[{id:'g-red',side:'top',start:1,span:1,color:'red'},{id:'g-blue',side:'bottom',start:0,span:1,color:'blue'}]};
  const {shapes}=require('../tools/generate.cjs'),E=geometry.create(L,shapes),g=glide.create(E,shapes,geometry.occupiedCells);g.begin('r',1.5,2.5);let d=g.update(1.5,1.5);a.equal(d.dy,-1);a.ok(!d.exit?.take);d=g.update(1.5,1.2);a.ok(!d.exit?.take);d=g.update(1.5,.7);a.ok(d.exit?.take);const r=g.finish(true,d.exit);a.ok(r.exited&&r.gone==='r');a.equal(E.partner('b'),null);
});
test('every one of the thousand stored solutions can be done by a finger that never leaves the screen, exactly as the puzzle screen handles it',()=>{
  const {shapes}=require('../tools/generate.cjs');
  for(let n=1;n<=1000;n++){const {level,replay,drags}=JSON.parse(fs.readFileSync(`content/campaign/${String(n).padStart(3,'0')}.json`)),E=geometry.create(level,shapes),g=glide.create(E,shapes,geometry.occupiedCells),keep=(v,most,room)=>Math.max(-room,Math.min(most+room,v));let k=0;
    for(const [i,count] of drags.entries()){const legs=replay.moves.slice(k,k+=count),last=legs.at(-1),q=E.snapshot().find(q=>q.id===last.pieceId);a.ok(q,`level ${n}, drag ${i+1}: ${last.pieceId} is there`);const gate=last.gateId&&level.gates.find(g=>g.id===last.gateId);if(gate?.swap&&q.color!=='rainbow'&&E.gateColor(gate.id)!==q.color)E.flip();
      if(last.action==='turn')a.ok(E.turn(q.id).ok);
      else{const cells=geometry.occupiedCells(q,shapes).sort((a,b)=>(a[0]*last.dx+a[1]*last.dy)-(b[0]*last.dx+b[1]*last.dy));let X=cells[0][0]+.5,Y=cells[0][1]+.5,r=null;a.ok(g.begin(q.id,X,Y));const step=()=>{const d=g.update(keep(X,E.columns,.55),keep(Y,E.rows,2.5));if(d?.exit?.take)r=g.finish(true,d.exit);return r;};
        for(const l of legs){X+=l.dx;Y+=l.dy;if(step())break;}if(!r&&!step())r=g.finish(true,null);a.equal(Boolean(r.exited||r.peeled),last.action!=='move',`level ${n}, drag ${i+1}`);}
      E.countDrag();a.equal(E.ringing().length,0,`level ${n}: no alarm goes off`);}
    a.equal(E.snapshot().length,0,`level ${n} is cleared`);}
});
