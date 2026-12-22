/* Ring lab: a sandbox view for the circular model. No timer, tools or saves. */
(()=>{
  const dialog=globalThis.document?.getElementById?.('ring-lab');
  const svg=globalThis.document?.getElementById?.('ring-deck');
  if(!dialog?.showModal||!svg?.getScreenCTM)return;
  const {HUB,RING,GAP}=workshopCircular,note=document.getElementById('ring-note');
  let board,selected=null,active=null,pointer=null,nodes=new Map();
  const add=(parent,tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n;};
  const at=(r,deg)=>[r*Math.sin(deg*Math.PI/180),-r*Math.cos(deg*Math.PI/180)].map(v=>v.toFixed(2)).join(' ');
  const arc=(r0,r1,a,b)=>`M${at(r1,a)}A${r1} ${r1} 0 ${b-a>180?1:0} 1 ${at(r1,b)}L${at(r0,b)}A${r0} ${r0} 0 ${b-a>180?1:0} 0 ${at(r0,a)}Z`;
  function draw(){
    svg.replaceChildren();nodes=new Map();
    const size=360/board.sectors;
    add(svg,'circle',{r:HUB+board.rings*RING+10,fill:'#123b40',stroke:'#e8d3a2','stroke-width':3,'stroke-dasharray':'10 6'});
    for(let ring=0;ring<board.rings;ring++)for(let s=0;s<board.sectors;s++)
      add(svg,'path',{d:arc(HUB+ring*RING+GAP/2,HUB+(ring+1)*RING-GAP/2,s*size+.6,(s+1)*size-.6),fill:'#0d2e33'});
    add(svg,'circle',{r:HUB-8,fill:'#8a6a34',stroke:'#e0b75f','stroke-width':5});
    for(const p of board.snapshot()){
      const g=add(svg,'g',{'data-ring-piece':p.id}),r0=HUB+p.ring*RING+8,r1=HUB+(p.ring+1)*RING-8,a=p.start*size,b=a+p.span*size;
      const paint=`var(${workshopContent.colors[p.color].paint})`;
      add(g,'path',{d:arc(r0,r1,a+1.5,b-1.5),fill:paint,stroke:p.id===selected?'#fff':'#0006','stroke-width':p.id===selected?6:3,'stroke-linejoin':'round'});
      for(let i=0;i<p.span;i++){
        const [x,y]=at((r0+r1)/2,a+(i+.5)*size).split(' ');
        add(g,'circle',{cx:x,cy:+y+3,r:13,fill:'#0005'});
        add(g,'circle',{cx:x,cy:y,r:13,fill:paint,stroke:'#fff8','stroke-width':2});
      }
      nodes.set(p.id,g);
    }
  }
  function reset(){board=workshopCircular.create(workshopCircular.sample);selected=active=pointer=null;note.textContent='Drag a block around its ring.';draw();}
  function turn(steps){
    if(!selected){note.textContent='Select a block first.';return;}
    note.textContent=board.rotate(selected,steps)?'Turned one notch.':'Blocked.';draw();
  }
  const point=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y];};
  svg.addEventListener('pointerdown',e=>{
    if(pointer!==null||e.button!==0)return;
    const [x,y]=point(e),id=board.pick(x,y);if(!id)return;
    selected=id;pointer=e.pointerId;active=workshopCircular.drag(board,id,x,y);
    draw();svg.setPointerCapture(pointer);e.preventDefault();
  });
  svg.addEventListener('pointermove',e=>{if(e.pointerId===pointer)nodes.get(selected).setAttribute('transform',`rotate(${active.update(...point(e))})`);});
  function end(e,commit){
    if(e.pointerId!==pointer)return;
    if(commit)active.update(...point(e));
    const steps=active.finish(commit);pointer=active=null;
    if(steps)note.textContent='Snapped into place.';draw();
  }
  svg.addEventListener('pointerup',e=>end(e,true));
  svg.addEventListener('pointercancel',e=>end(e,false));
  svg.addEventListener('lostpointercapture',e=>end(e,false));
  document.getElementById('ring-ccw').addEventListener('click',()=>turn(-1));
  document.getElementById('ring-cw').addEventListener('click',()=>turn(1));
  document.getElementById('ring-reset').addEventListener('click',reset);
  document.getElementById('ring-open').addEventListener('click',()=>{document.getElementById('details').close();reset();dialog.showModal();});
})();
