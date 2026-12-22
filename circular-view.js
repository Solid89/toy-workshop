/* Ring puzzle view: shared countdown, no tools or saves yet. */
(()=>{
  const dialog=globalThis.document?.getElementById?.('ring-lab');
  const svg=globalThis.document?.getElementById?.('ring-deck');
  if(!dialog?.showModal||!svg?.getScreenCTM)return;
  const {HUB,RING,GAP}=workshopCircular,note=document.getElementById('ring-note');
  let board,session,clock=null,selected=null,active=null,pointer=null,nodes=new Map();
  const add=(parent,tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n;};
  const at=(r,deg)=>[r*Math.sin(deg*Math.PI/180),-r*Math.cos(deg*Math.PI/180)].map(v=>v.toFixed(2)).join(' ');
  const arc=(r0,r1,a,b)=>`M${at(r1,a)}A${r1} ${r1} 0 ${b-a>180?1:0} 1 ${at(r1,b)}L${at(r0,b)}A${r0} ${r0} 0 ${b-a>180?1:0} 0 ${at(r0,a)}Z`;
  function draw(){
    svg.replaceChildren();nodes=new Map();
    const size=360/board.sectors,rim=HUB+board.rings*RING;
    add(svg,'circle',{r:HUB+board.rings*RING+10,fill:'#123b40',stroke:'#e8d3a2','stroke-width':3,'stroke-dasharray':'10 6'});
    for(let ring=0;ring<board.rings;ring++)for(let s=0;s<board.sectors;s++)
      add(svg,'path',{d:arc(HUB+ring*RING+GAP/2,HUB+(ring+1)*RING-GAP/2,s*size+.6,(s+1)*size-.6),fill:'#0d2e33'});
    add(svg,'circle',{r:HUB-8,fill:'#8a6a34',stroke:'#e0b75f','stroke-width':5});
    for(const q of board.gates)add(svg,'path',{d:arc(rim+3,rim+19,q.start*size+1,(q.start+q.span)*size-1),fill:`var(${workshopContent.colors[q.color].paint})`,stroke:'#fff8','stroke-width':2,'data-ring-gate':q.id});
    for(const p of board.snapshot()){
      const g=add(svg,'g',{'data-ring-piece':p.id}),r0=HUB+p.ring*RING+8,r1=HUB+(p.ring+1)*RING-8,a=p.start*size,b=a+p.span*size;
      const paint=`var(${workshopContent.colors[p.color].paint})`;
      add(g,'path',{d:arc(r0,r1,a+1.5,b-1.5),fill:paint,stroke:p.id===selected?'#fff':'#0006','stroke-width':p.id===selected?6:3,'stroke-linejoin':'round'});
      for(let i=0;i<p.span;i++){
        const [x,y]=at((r0+r1)/2,a+(i+.5)*size).split(' ');
        add(g,'circle',{cx:x,cy:+y+3,r:13,fill:'#0005'});
        add(g,'circle',{cx:x,cy:y,r:13,fill:paint,stroke:'#fff8','stroke-width':2});
      }
      if(p.keyId||p.lockId){
        const [x,y]=at((r0+r1)/2,a+size/2).split(' ');
        add(g,'circle',{cx:x,cy:y,r:21,fill:'#16363b',stroke:'#f5cd71','stroke-width':3});
        add(g,'text',{x,y:+y+8,'text-anchor':'middle','font-size':22,'pointer-events':'none'}).textContent=p.keyId?'🔑':'🔒';
      }
      nodes.set(p.id,g);
    }
  }
  let message='';
  function status(){
    const t=session.snapshot();
    note.textContent=(t.state==='won'?'PUZZLE COMPLETE':t.state==='failed'?'TIME UP':message)+' · '+Math.floor(t.seconds/60)+':'+String(t.seconds%60).padStart(2,'0')+' · Moves '+t.moves;
  }
  function reset(){
    board=workshopCircular.create(workshopCircular.puzzle);session=workshopSession.create({seconds:workshopCircular.puzzle.seconds});
    selected=active=pointer=null;message='Clear every block';draw();status();
  }
  function commit(action){
    if(!session.start()){status();return;}
    const locks=board.snapshot().filter(p=>p.lockId).length,result=action();
    if(result.ok){
      session.record({ok:true,dx:1},board.snapshot().length);
      message=board.snapshot().filter(p=>p.lockId).length<locks?'Lock opened':result.exited?'Block cleared':'Moved';
      if(result.exited)selected=null;
    }else message=board.locked(selected)?'Line the key up under the lock':'Blocked';
    draw();status();
  }
  const turn=steps=>selected?commit(()=>({ok:board.rotate(selected,steps)})):(message='Select a block',status());
  const shift=dr=>selected?commit(()=>board.transfer(selected,dr)):(message='Select a block',status());
  const point=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y];};
  svg.addEventListener('pointerdown',e=>{
    if(pointer!==null||e.button!==0)return;
    const [x,y]=point(e),id=board.pick(x,y);if(!id||session.tick().state==='failed')return;
    session.start();selected=id;pointer=e.pointerId;radius=Math.hypot(x,y);active=workshopCircular.drag(board,id,x,y);
    draw();svg.setPointerCapture(pointer);e.preventDefault();
  });
  svg.addEventListener('pointermove',e=>{if(e.pointerId===pointer)nodes.get(selected).setAttribute('transform',`rotate(${active.update(...point(e))})`);});
  let radius=0;
  function end(e,keep){
    if(e.pointerId!==pointer)return;
    let moved=0,dr=0;
    if(keep&&session.canCommit()){
      const [x,y]=point(e);moved=active.update(x,y);
      const radial=Math.hypot(x,y)-radius;
      if(Math.abs(radial)>RING/2&&Math.abs(moved)<180/board.sectors)dr=Math.sign(radial);
    }
    const drag=active;pointer=active=null;
    if(dr){drag.finish(false);commit(()=>board.transfer(selected,dr));return;}
    const size=360/board.sectors;
    if(Math.round(moved/size))commit(()=>({ok:drag.finish(true)!==0}));else{drag.finish(false);draw();status();}
  }
  svg.addEventListener('pointerup',e=>end(e,true));
  svg.addEventListener('pointercancel',e=>end(e,false));
  svg.addEventListener('lostpointercapture',e=>end(e,false));
  document.getElementById('ring-ccw').addEventListener('click',()=>turn(-1));
  document.getElementById('ring-cw').addEventListener('click',()=>turn(1));
  document.getElementById('ring-out').addEventListener('click',()=>shift(1));
  document.getElementById('ring-in').addEventListener('click',()=>shift(-1));
  globalThis.setInterval(()=>{if(dialog.open){session?.tick();status();}},250);
  document.addEventListener('visibilitychange',()=>{if(session)document.hidden?session.suspend():session.resume();});
  dialog.addEventListener('close',()=>session?.suspend());
  document.getElementById('ring-reset').addEventListener('click',reset);
  document.getElementById('ring-open').addEventListener('click',()=>{document.getElementById('details').close();reset();dialog.showModal();});
})();
