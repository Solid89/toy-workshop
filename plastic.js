// Presentation only: contour geometry comes from occupied logical cells.
// No collision, hit testing, timers or saves are calculated here.
const workshopPlasticRenderer = (() => {
  const key = p => p.join(',');
  const step = [[1,0],[0,1],[-1,0],[0,-1]];
  const unit = 100;
  function boundaryLoops(cells) {
    const edges = new Map();
    for (const [x,y] of cells) {
      const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
      corners.forEach((start,i)=>{
        const end=corners[(i+1)%4];
        if(!edges.delete(key(end)+'|'+key(start)))edges.set(key(start)+'|'+key(end),{start,end,i});
      });
    }
    const loops=[];
    while(edges.size){
      const first=edges.values().next().value,loop=[];
      let edge=first;
      do {
        loop.push(edge);edges.delete(key(edge.start)+'|'+key(edge.end));
        if(key(edge.end)===key(first.start))break;
        const [x,y]=edge.end;
        edge=[1,0,3,2].map(turn=>step[(edge.i+turn)%4])
          .map(([dx,dy])=>edges.get(key([x,y])+'|'+key([x+dx,y+dy]))).find(Boolean);
        if(!edge)throw Error('Open plastic contour');
      }while(true);
      loops.push(loop);
    }
    return loops;
  }
  function corners(loops,inset,radius){
    const offset=[[0,inset],[-inset,0],[0,-inset],[inset,0]];
    return loops.map(loop=>{
      const vertices=loop.flatMap(({start:[x,y],i},j)=>{
        const previous=loop[(j+loop.length-1)%loop.length].i;
        if(previous===i)return [];
        return [{x:x*unit+offset[i][0]+offset[previous][0],y:y*unit+offset[i][1]+offset[previous][1],concave:(i-previous+4)%4===3}];
      });
      return vertices.map((v,j)=>{
        const a=vertices[(j+vertices.length-1)%vertices.length],b=vertices[(j+1)%vertices.length];
        const before=Math.hypot(a.x-v.x,a.y-v.y),after=Math.hypot(b.x-v.x,b.y-v.y);
        // Limit concave rounding to the inset so empty elbows stay clear.
        const r=Math.min(radius,before*.49,after*.49,v.concave?inset*2:Infinity);
        return {v,enter:[v.x+(a.x-v.x)*r/before,v.y+(a.y-v.y)*r/before],leave:[v.x+(b.x-v.x)*r/after,v.y+(b.y-v.y)*r/after]};
      });
    });
  }
  const point=p=>p.map(n=>Number(n.toFixed(3))).join(' ');
  function path(loops,inset,radius){
    return corners(loops,inset,radius).map(loop=>
      'M'+point(loop[0].enter)+loop.map((c,i)=>(i?'L'+point(c.enter):'')+'Q'+point([c.v.x,c.v.y])+' '+point(c.leave)).join('')+'Z'
    ).join('');
  }
  function draw(group,cells,paint,config,add){
    const loops=boundaryLoops(cells);
    const n=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
    const inset=n(config.baseInset,3,7,4);
    const bevel=n(config.bevelInset,inset+1,10,6);
    const face=n(config.faceInset,bevel+1,14,10);
    const radius=n(config.cornerRadius,4,20,14);
    const lift=n(config.faceLift,0,inset-1,3);
    const shadow=n(config.shadowOffset,0,5,3);
    const side=path(loops,inset,radius),rim=path(loops,bevel,radius),top=path(loops,face,Math.max(4,radius-3));
    const layer=(name,d,fill,attrs={})=>add(group,'path',{d,fill,'fill-rule':'evenodd','data-layer':name,...attrs});
    // A shared, modest blur is used only for the piece contact shadow, not each stud.
    layer('contact-shadow',side,'var(--plastic-contact-color)',{transform:`translate(1.5 ${shadow})`,filter:'url(#plastic-contact-blur)',opacity:'var(--plastic-contact-opacity)'});
    layer('side-base',side,paint);
    layer('side-shade',side,'url(#plastic-side-shade)');
    layer('bevel-base',rim,paint,{transform:`translate(0 ${-lift/2})`});
    layer('bevel-light',rim,'url(#plastic-bevel-shade)',{transform:`translate(0 ${-lift/2})`});
    const faceTransform=`translate(0 ${-lift})`;
    layer('face',top,paint,{transform:faceTransform,'data-piece-face':'true'});
    layer('face-sheen',top,'url(#plastic-face-sheen)',{transform:faceTransform});
    // Fine top lip outlines each individual silhouette, even for adjacent same colors.
    layer('face-edge',top,'none',{transform:faceTransform,stroke:'url(#plastic-edge-light)','stroke-width':'var(--plastic-edge-width)'});
    const scale=n(config.studScale,.7,1.08,1);
    for(const [col,row] of cells)for(const dx of [25,75])for(const dy of [25,75]){
      add(group,'use',{href:'#plastic-stud',transform:`translate(${col*unit+dx} ${row*unit+dy-lift}) scale(${scale})`,style:`color:${paint}`,'data-piece-stud':'true'});
    }
  }
  const arrowPaths = new Map([
    ['right','M-22 0 H22 M10 -11 L22 0 L10 11'],
    ['left','M22 0 H-22 M-10 -11 L-22 0 L-10 11'],
    ['up','M0 22 V-22 M-11 -10 L0 -22 L11 -10'],
    ['down','M0 -22 V22 M-11 10 L0 22 L11 10'],
    ['horizontal','M-22 0 H22 M-10 -11 L-22 0 L-10 11 M10 -11 L22 0 L10 11'],
    ['vertical','M0 -22 V22 M-11 -10 L0 -22 L11 -10 M-11 10 L0 22 L11 10']
  ]);
  function cueCell(cells){
    const center=cells.reduce(([x,y],[cx,cy])=>[x+cx/cells.length,y+cy/cells.length],[0,0]);
    // The cue always sits inside a filled cell, including on concave pieces.
    const distance=([x,y])=>(x-center[0])**2+(y-center[1])**2;
    return cells.reduce((closest,cell)=>distance(cell)<distance(closest)?cell:closest);
  }
  function drawMovement(group,cells,movement,add,combined=false){
    const arrow=arrowPaths.get(movement);
    if(!arrow)return;
    const [column,row]=cueCell(cells);
    const cue=add(group,'g',{transform:`translate(${column*100+(combined?29:50)} ${row*100+47})${combined?" scale(.6)":""}`,
      'data-movement-cue':movement,'pointer-events':'none'});
    add(cue,'circle',{cy:2,r:31,fill:'#101719',opacity:.85});
    add(cue,'circle',{r:30,fill:'#16363b',stroke:'#c8a76c','stroke-width':2});
    add(cue,'path',{d:arrow,fill:'none',stroke:'#07181e','stroke-width':7,transform:'translate(0 2)',
      'stroke-linecap':'round','stroke-linejoin':'round'});
    add(cue,'path',{d:arrow,fill:'none',stroke:'#fff1ca','stroke-width':5,
      'stroke-linecap':'round','stroke-linejoin':'round'});
  }
  function linkNumbers(pieces) {
    const keys=[...new Set(pieces.map(piece=>piece.keyId).filter(Boolean))].sort();
    return new Map(keys.map((key,index)=>[key,index+1]));
  }
  function drawLink(group,cells,piece,label,add){
    if(!piece.keyId&&!piece.lockId)return null;
    const [column,row]=cueCell(cells);
    const combined=Boolean(piece.movement);
    const cue=add(group,'g',{transform:`translate(${column*100+(combined?69:50)} ${row*100+47})${combined?" scale(.63)":""}`,
      'data-piece-link':piece.keyId?'key':'lock','pointer-events':'none'});
    add(cue,'circle',{cy:2,r:31,fill:'#101719',opacity:.85});
    add(cue,'circle',{r:30,fill:'#16363b',stroke:'#d7ac58','stroke-width':2});
    const icon=add(cue,'g',{});
    const gold='#f5cd71',edge='#6d4521';
    if(piece.keyId){
      add(icon,'path',{d:'M-4 -7 H17 V0 H13 V4 H7 V0 H-4Z',fill:gold,stroke:edge,'stroke-width':1.5});
      add(icon,'circle',{cx:-10,cy:-4,r:8,fill:gold,stroke:edge,'stroke-width':1.5});
      add(icon,'circle',{cx:-10,cy:-4,r:3.5,fill:'#16363b'});
    }
    let shackle=null;
    if(piece.lockId){
      shackle=add(icon,'path',{fill:'none',stroke:gold,'stroke-width':4,'stroke-linecap':'round'});
      add(icon,'rect',{x:-11,y:-7,width:22,height:14,rx:3,fill:gold,stroke:edge,'stroke-width':1.5});
      add(icon,'path',{d:'M0 -3 A2 2 0 1 0 1 1 L2 4 H-2 L-1 1 A2 2 0 0 0 0 -3Z',fill:'#432a19'});
    }
    add(cue,'text',{x:0,y:23,'text-anchor':'middle','font-family':'sans-serif','font-size':combined?23:17,
      'font-weight':'800',fill:'#fff1ca'}).textContent=String(label);
    let lastState;
    function setLocked(locked){
      if(!shackle||lastState===locked)return;
      lastState=locked;
      cue.setAttribute('data-lock-state',locked?'locked':'open');
      shackle.setAttribute('d',locked?'M-7 -7 V-12 A7 7 0 0 1 7 -12 V-7':'M-7 -7 V-12 A7 7 0 0 1 7 -12');
      icon.setAttribute('opacity',locked?'1':'.57');
    }
    setLocked(true);
    return setLocked;
  }
  // Ice follows the piece silhouette; the gold-rimmed badge counts exits left.
  function drawIce(group,cells,piece,add){
    if(!piece.thaw)return null;
    const loops=boundaryLoops(cells),ice=add(group,'g',{'data-ice':'true','pointer-events':'none'});
    add(ice,'path',{d:path(loops,5,14),fill:'#bfeaff','fill-opacity':.3,'fill-rule':'evenodd',stroke:'#f2fcff','stroke-width':4});
    add(ice,'path',{d:path(loops,13,10),fill:'none',stroke:'#fff','stroke-opacity':.55,'stroke-width':2,'stroke-dasharray':'26 13 6 17'});
    const filled=new Set(cells.map(key));
    for(const [x,y] of cells)if(!filled.has(key([x,y+1])))
      add(ice,'path',{d:`M${x*100+18} ${y*100+90}l7 19 6-19 14 0 6 13 6-13 13 0 5 16 6-16Z`,fill:'#e4f7ff','fill-opacity':.92});
    const [column,row]=cueCell(cells);
    // Move to a corner so arrows, keys and locks stay readable through the ice.
    const marked=piece.driver||piece.screwed||piece.movement||piece.keyId||piece.lockId;
    const badge=add(ice,'g',{transform:marked?`translate(${column*100+77} ${row*100+22}) scale(.6)`:`translate(${column*100+50} ${row*100+47})`,'data-thaw-badge':'true'});
    add(badge,'circle',{r:27,fill:'#0c3550',stroke:'#9fe4ff','stroke-width':4});
    add(badge,'path',{d:'M0 -24V24M-21 -12L21 12M-21 12L21 -12',stroke:'#6fbfe8','stroke-width':3,'stroke-opacity':.55,'stroke-linecap':'round'});
    const text=add(badge,'text',{x:0,y:13,'text-anchor':'middle','font-family':'sans-serif','font-size':36,'font-weight':'900',fill:'#fff'});
    let last;
    function setThaw(left){
      if(left===last)return;last=left;
      text.textContent=String(left);ice.setAttribute('opacity',left>0?'1':'0');ice.setAttribute('data-thaw-left',String(left));
    }
    setThaw(piece.thaw);
    return setThaw;
  }
  // Opaque toy-box lid: nothing about the contents shows until it opens.
  function drawCrate(group,crate,add){
    const w=crate.width*100,h=crate.height*100;
    const box=add(group,'g',{transform:`translate(${crate.column*100} ${crate.row*100})`,'data-crate':crate.id,'pointer-events':'none'});
    add(box,'rect',{x:6,y:9,width:w-12,height:h-12,rx:14,fill:'#000',opacity:.4});
    add(box,'rect',{x:4,y:3,width:w-8,height:h-10,rx:14,fill:'#8a5a30',stroke:'#4a2d16','stroke-width':4});
    for(let y=36;y<h-16;y+=34)add(box,'path',{d:`M12 ${y}H${w-12}`,stroke:'#5c3a1d','stroke-width':4});
    add(box,'rect',{x:16,y:15,width:w-32,height:h-34,rx:6,fill:'none',stroke:'#b9854b','stroke-width':12});
    for(const x of [20,w-20])for(const y of [19,h-23])add(box,'circle',{cx:x,cy:y,r:9,fill:'#e0b75f',stroke:'#6d4521','stroke-width':3});
    add(box,'circle',{cx:w/2,cy:h/2,r:34,fill:'#16363b',stroke:'#e0b75f','stroke-width':5});
    const text=add(box,'text',{x:w/2,y:h/2+15,'text-anchor':'middle','font-family':'sans-serif','font-size':44,'font-weight':'900',fill:'#fff1ca'});
    return left=>{text.textContent=String(left);box.setAttribute('opacity',left>0?'1':'0');box.setAttribute('data-crate-left',String(left));};
  }
  // Screws sit in opposite corners; the screwdriver sits where other cues do.
  function drawScrew(group,cells,piece,add){
    if(piece.driver){
      const [c,r]=cueCell(cells),shift=piece.movement?' translate(22 0) scale(.65)':'';
      const cue=add(group,'g',{transform:`translate(${c*100+50} ${r*100+47})${shift}`,'data-screwdriver':'true','pointer-events':'none'});
      add(cue,'circle',{r:30,fill:'#16363b',stroke:'#d7ac58','stroke-width':2});
      const tool=add(cue,'g',{transform:'rotate(45)'});
      add(tool,'rect',{x:-8,y:-25,width:16,height:24,rx:6,fill:'#f08a2c',stroke:'#6d4521','stroke-width':2});
      add(tool,'path',{d:'M-3 -1H3V17L6 25H-6L-3 17Z',fill:'#e8eef0',stroke:'#52646a','stroke-width':1.5});
      return null;
    }
    if(!piece.screwed)return null;
    const screws=add(group,'g',{'data-screws':'on','pointer-events':'none'});
    for(const [c,r] of cells)for(const [x,y] of [[22,22],[78,78]]){
      add(screws,'circle',{cx:c*100+x,cy:r*100+y,r:15,fill:'#dfe6e8',stroke:'#3d4d52','stroke-width':4});
      add(screws,'path',{d:`M${c*100+x-8} ${r*100+y}h16M${c*100+x} ${r*100+y-8}v16`,stroke:'#3d4d52','stroke-width':4,'stroke-linecap':'round'});
    }
    return on=>{screws.setAttribute('opacity',on?'1':'0');screws.setAttribute('data-screws',on?'on':'off');};
  }
  // The inner block lies underneath; a window on the shell previews its color.
  function drawShell(group,cells,paint,inner,config,add){
    draw(add(group,'g',{}),cells,inner,config,add);
    const shell=add(group,'g',{'data-shell':'on'});
    draw(shell,cells,paint,config,add);
    add(shell,'path',{d:path(boundaryLoops(cells),29,16),fill:inner,'fill-rule':'evenodd',stroke:'#fff','stroke-width':4,'pointer-events':'none'});
    return on=>{shell.setAttribute('display',on?'inline':'none');shell.setAttribute('data-shell',on?'on':'off');};
  }
  return Object.freeze({drawShell,drawScrew,drawCrate,drawIce,boundaryLoops,corners,path,draw,drawMovement,drawLink,linkNumbers});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopPlasticRenderer;
