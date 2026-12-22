/* Canvas screen layer. Everything is laid out on the approved screenshot's 1024-wide stage. */
const workshopDraw = (() => {
  const PAINT={red:'#e8474d',blue:'#0f63d8',green:'#22a955',yellow:'#fbb414',orange:'#f76d0c',purple:'#94339a',cyan:'#10aebd'};
  const FONT="'Toy', 'Trebuchet MS', sans-serif";
  const images={}, cache=new Map();
  function load(art){return Promise.all(Object.entries(art).map(([k,src])=>new Promise((ok,no)=>{const i=new Image();i.onload=ok;i.onerror=no;i.src=src;images[k]=i;})));}
  function canvas(w,h){const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;}
  function memo(key,make){let v=cache.get(key);if(!v){v=make();cache.set(key,v);}return v;}
  // Draw once at double size into a stage rectangle, then reuse: glows and shadows are costly every frame.
  function baked(g,key,[x,y,w,h],draw){const c=memo('z'+key,()=>{const c=canvas(w*2,h*2),q=c.getContext('2d');q.scale(2,2);q.translate(-x,-y);draw(q);return c;});g.drawImage(c,x,y,w,h);}
  // The same at stage size, for large soft washes.
  function baked1(g,key,[x,y,w,h],draw){const c=memo('y'+key,()=>{const c=canvas(w,h),q=c.getContext('2d');q.translate(-x,-y);draw(q);return c;});g.drawImage(c,x,y,w,h);}
  function mix(hex,to,t){const a=parseInt(hex.slice(1),16),b=parseInt(to.slice(1),16);
    return '#'+[16,8,0].map(s=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t).toString(16).padStart(2,'0')).join('');}
  function round(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  function text(g,s,x,y,size,color='#fbefd2',weight=800,align='center',spacing=0){
    g.font=`${weight} ${size}px ${FONT}`;g.textAlign=align;g.textBaseline='middle';
    if('letterSpacing' in g)g.letterSpacing=spacing+'px';
    g.fillStyle='rgba(0,0,0,.45)';g.fillText(s,x,y+Math.max(2,size*.05));g.fillStyle=color;g.fillText(s,x,y);
    if('letterSpacing' in g)g.letterSpacing='0px';
  }
  // Union of a polyomino's cells as one rounded silhouette.
  function silhouette(g,cells,s,inset,radius,ox,oy){
    const has=new Set(cells.map(c=>c.join()));
    for(const [x,y] of cells){
      const X=ox+x*s,Y=oy+y*s;
      round(g,X+inset,Y+inset,s-2*inset,s-2*inset,radius);g.fill();
      if(has.has((x+1)+','+y)){g.fillRect(X+s/2,Y+inset,s,s-2*inset);}
      if(has.has(x+','+(y+1))){g.fillRect(X+inset,Y+s/2,s-2*inset,s);}
      if(has.has((x+1)+','+y)&&has.has(x+','+(y+1))&&has.has((x+1)+','+(y+1)))g.fillRect(X+s/2,Y+s/2,s,s);
    }
  }
  function layer(w,h,cells,s,inset,radius,ox,oy,fill){
    const c=canvas(w,h),g=c.getContext('2d');g.fillStyle='#000';silhouette(g,cells,s,inset,radius,ox,oy);
    g.globalCompositeOperation='source-in';g.fillStyle=fill(g);g.fillRect(0,0,w,h);return c;
  }
  function stud(g,x,y,r,color){
    g.fillStyle=mix(color,'#000000',.38);g.globalAlpha=.55;g.beginPath();g.arc(x+r*.14,y+r*.34,r*1.03,0,7);g.fill();g.globalAlpha=1;
    g.fillStyle=mix(color,'#000000',.2);g.beginPath();g.arc(x,y+r*.17,r,0,7);g.fill();
    const gr=g.createLinearGradient(x-r,y-r,x+r,y+r);gr.addColorStop(0,mix(color,'#ffffff',.42));gr.addColorStop(.55,mix(color,'#ffffff',.1));gr.addColorStop(1,color);
    g.fillStyle=gr;g.beginPath();g.arc(x,y-r*.06,r*.93,0,7);g.fill();
    g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=Math.max(1,r*.13);g.beginPath();g.arc(x,y-r*.06,r*.72,3.5,4.9);g.stroke();
  }
  // Glossy raised block: shadow, side wall, lit top face, rim light and four studs per cell.
  function block(cells,color,s){
    return memo('b'+color+s+cells.join(';'),()=>{
      const p=PAINT[color]??color,w=(Math.max(...cells.map(c=>c[0]))+1)*s,h=(Math.max(...cells.map(c=>c[1]))+1)*s,M=16;
      const W=w+2*M,H=h+2*M,c=canvas(W,H),g=c.getContext('2d'),inset=s*.035,rad=s*.15,depth=s*.085;
      const shape=(fill)=>layer(W,H,cells,s,inset,rad,M,M,fill);
      g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=s*.1;g.shadowOffsetY=s*.09;g.drawImage(shape(()=>mix(p,'#000000',.45)),0,0);g.restore();
      const face=shape(q=>{const gr=q.createLinearGradient(M,M,M+w*.3,M+h);gr.addColorStop(0,mix(p,'#ffffff',.14));gr.addColorStop(.5,p);gr.addColorStop(1,mix(p,'#000000',.08));return gr;});
      const fg=face.getContext('2d');
      const rim=(dy,dx,style)=>{const r=shape(()=>style),q=r.getContext('2d');q.globalCompositeOperation='destination-out';q.drawImage(face,dx,dy);return r;};
      const lit=rim(s*.05,s*.035,'rgba(255,255,255,.55)'),dark=rim(-depth,-s*.02,mix(p,'#000000',.3));
      fg.globalCompositeOperation='source-atop';fg.drawImage(dark,0,0);fg.drawImage(lit,0,0);
      g.drawImage(face,0,0);
      for(const [x,y] of cells)for(const dx of [.28,.72])for(const dy of [.27,.69])stud(g,M+(x+dx)*s,M+(y+dy)*s,s*.135,p);
      return {c,M};
    });
  }
  function drawBlock(g,cells,color,s,x,y){const b=block(cells,color,s);g.drawImage(b.c,x-b.M,y-b.M);}
  function tile(s,ice){
    return memo('t'+s+ice,()=>{
      const c=canvas(s,s),g=c.getContext('2d'),base=ice?'#06474f':'#033f3c';
      g.fillStyle=ice?'#032b36':'#012624';g.fillRect(0,0,s,s);
      const gr=g.createLinearGradient(0,0,s*.4,s);gr.addColorStop(0,mix(base,'#ffffff',.05));gr.addColorStop(1,mix(base,'#000000',.14));
      g.fillStyle=gr;round(g,1.5,1.5,s-3,s-3,s*.08);g.fill();
      for(const dx of [.28,.72])for(const dy of [.28,.72]){
        const x=s*dx,y=s*dy,r=s*.12;
        g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+1,y+r*.3,r,0,7);g.fill();
        g.fillStyle=mix(base,'#ffffff',.08);g.beginPath();g.arc(x,y,r*.93,0,7);g.fill();
        g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=2;g.beginPath();g.arc(x,y,r*.7,3.4,5.2);g.stroke();
      }
      return c;
    });
  }
  // Exits are built into the leather: a notch cut through the rim, a coloured tray set level with the board,
  // and a moulded bar that blocks slide beneath. Local frame: wall at x=0, outside is negative x, y runs along the opening.
  const OUT=57,BAR=24,DEPTH=OUT-BAR;
  function gateFrame(g,gt,{x,y,w,h,s}){
    const len=gt.span*s,along=gt.start*s;
    if(gt.side==='left')g.translate(x,y+along);
    else if(gt.side==='right'){g.translate(x+w,y+along+len);g.rotate(Math.PI);}
    else if(gt.side==='top'){g.translate(x+along+len,y);g.rotate(Math.PI/2);}
    else {g.translate(x+along,y+h);g.rotate(-Math.PI/2);}
    return len;
  }
  const box=len=>[-90,-30,110,len+60],turn=gt=>({left:0,right:2,top:1,bottom:3}[gt.side]);
  // Light always comes from the screen's top left, whichever way the exit faces.
  const lit=(q,gt,x0,y0,x1,y1,stops)=>{const flip=gt.side==='right'||gt.side==='bottom',v=q.createLinearGradient(...(flip?[x1,y1,x0,y0]:[x0,y0,x1,y1]));stops.forEach(([t,c])=>v.addColorStop(t,c));return v;};
  const hue=(gt,dim)=>dim?mix(PAINT[gt.color],'#0a3a3a',.82):PAINT[gt.color];
  function gateFloor(g,gt,board,{dim=false,pull=0}={}){
    const p=hue(gt,dim);g.save();const len=gateFrame(g,gt,board);
    baked(g,['tray',p,len,turn(gt)].join(),box(len),q=>{
      // the cut edge of the leather: soft shadow, dark seam, then a lit lip
      q.save();q.shadowColor='rgba(0,0,0,.75)';q.shadowBlur=14;q.fillStyle='#01211f';round(q,-OUT-2,-1,OUT+6,len+2,11);q.fill();q.restore();
      q.strokeStyle='rgba(120,190,180,.28)';q.lineWidth=2;q.save();q.beginPath();q.rect(-90,-30,86,len+60);q.clip();round(q,-OUT-3.5,-2.5,OUT+30,len+5,12);q.stroke();q.restore();
      q.save();round(q,-OUT,1.5,OUT+30,len-3,board.s*.08);q.clip();
      q.fillStyle=mix(p,'#000000',.3);q.fillRect(-OUT,0,OUT-1.5,len);
      const deep=q.createLinearGradient(-DEPTH-6,0,0,0);deep.addColorStop(0,'rgba(0,0,0,.72)');deep.addColorStop(.45,'rgba(0,0,0,.25)');deep.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=deep;q.fillRect(-OUT,0,OUT-1.5,len);
      for(const [y,d] of [[1.5,1],[len-1.5,-1]]){const e=q.createLinearGradient(0,y,0,y+9*d);e.addColorStop(0,'rgba(0,0,0,.5)');e.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=e;q.fillRect(-OUT,Math.min(y,y+9*d),OUT-1.5,9);}
      q.strokeStyle=mix(p,'#ffffff',.18);q.globalAlpha=.5;q.lineWidth=1.5;round(q,-OUT,7,OUT-7,len-14,5);q.stroke();q.restore();
    });
    if(pull>0){const l=g.createLinearGradient(-DEPTH,0,0,0);l.addColorStop(0,mix(p,'#ffffff',.55));l.addColorStop(1,p);g.globalAlpha=pull*.7;g.fillStyle=l;round(g,-DEPTH-4,2,DEPTH+2,len-4,4);g.fill();}
    g.restore();
  }
  function gateLip(g,gt,board,{dim=false,pull=0}={}){
    const p=hue(gt,dim);g.save();const len=gateFrame(g,gt,board);
    baked(g,['bar',p,len,turn(gt)].join(),box(len),q=>{
      const x=-OUT,y=2.5,h=len-5,r=10;
      q.save();q.beginPath();q.rect(-90,1.5,90,len-3);q.clip();q.shadowColor='rgba(0,0,0,.8)';q.shadowBlur=16;q.shadowOffsetX=0;q.fillStyle=mix(p,'#000000',.5);round(q,x,y,BAR,h,r);q.fill();q.restore();
      q.fillStyle=mix(p,'#000000',.45);round(q,x,y,BAR,h,r);q.fill();
      const flip=gt.side==='right'||gt.side==='bottom';
      q.fillStyle=lit(q,gt,x,0,x+BAR,0,[[0,mix(p,'#ffffff',.3)],[.3,mix(p,'#ffffff',.06)],[.7,mix(p,'#000000',.1)],[1,mix(p,'#000000',.38)]]);round(q,x+1.5,y+1.5,BAR-3,h-3,r-1.5);q.fill();
      q.lineCap='round';q.lineWidth=2.6;q.strokeStyle=dim?'rgba(255,255,255,.12)':'rgba(255,255,255,.5)';const hx=flip?x+BAR-6:x+6;q.beginPath();q.moveTo(hx,y+11);q.lineTo(hx,y+h-11);q.stroke();
    });
    if(pull>0){g.globalAlpha=pull*.55;g.shadowColor=mix(p,'#ffffff',.4);g.shadowBlur=26;g.fillStyle=mix(p,'#ffffff',.45);round(g,-OUT+1,3.5,BAR-2,len-7,9);g.fill();}
    g.restore();
  }
  // Clip region for blocks: the board plus every chute up to the middle of its lip.
  function openings(g,gates,b){
    g.beginPath();g.rect(b.x,b.y,b.w,b.h);const d=OUT-BAR/2;
    for(const t of gates){const a=t.start*b.s,l=t.span*b.s;
      if(t.side==='left')g.rect(b.x-d,b.y+a,d+1,l);else if(t.side==='right')g.rect(b.x+b.w-1,b.y+a,d+1,l);
      else if(t.side==='top')g.rect(b.x+a,b.y-d,l,d+1);else g.rect(b.x+a,b.y+b.h-1,l,d+1);}
  }
  const SRC={l:65,t:54,r:67,b:53,c:104};
  function frame(g,board,ice){
    const img=images[ice?'frame_ice':'frame'],p=ice?{l:75,t:61,r:79,b:64}:SRC,c=ice?120:SRC.c;
    const X=board.x-p.l,Y=board.y-p.t,W=board.w+p.l+p.r,H=board.h+p.t+p.b,iw=img.width,ih=img.height;
    const xs=[0,c,iw-c,iw],ys=[0,c,ih-c,ih],dx=[X,X+c,X+W-c,X+W],dy=[Y,Y+c,Y+H-c,Y+H];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){if(i===1&&j===1)continue;
      g.drawImage(img,xs[i],ys[j],xs[i+1]-xs[i],ys[j+1]-ys[j],dx[i]-.5,dy[j]-.5,dx[i+1]-dx[i]+1,dy[j+1]-dy[j]+1);}
    g.fillStyle='#012624';g.fillRect(board.x-2,board.y-7,board.w+4,board.h+15);
  }
  const boardFor=(columns,rows,cy=843)=>{const s=Math.floor(Math.min(700/columns,740/rows)),w=s*columns,h=s*rows;return {s,w,h,x:512-w/2,y:cy-h/2,columns,rows};};
  function mech(g,p,cells,s,ox,oy,state){
    const mid=()=>{let best=cells[0],score=1e9;const mx=cells.reduce((a,c)=>a+c[0],0)/cells.length,my=cells.reduce((a,c)=>a+c[1],0)/cells.length;
      for(const c of cells){const d=(c[0]-mx)**2+(c[1]-my)**2;if(d<score){score=d;best=c;}}return [ox+(best[0]+.5)*s,oy+(best[1]+.5)*s];};
    const has=new Set(cells.map(c=>c.join()));
    const centre=()=>{const w=Math.max(...cells.map(c=>c[0]))+1,h=Math.max(...cells.map(c=>c[1]))+1;
      return cells.length===w*h?[ox+w*s/2,oy+h*s/2]:mid();};
    const [cx,cy]=centre();
    if(p.inner){const inner=canvas(1,1);void inner;g.save();g.fillStyle=PAINT[p.inner];g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=4;
      for(const [x,y] of cells){round(g,ox+(x+.3)*s,oy+(y+.3)*s,s*.4,s*.4,s*.1);g.fill();g.stroke();}g.restore();}
    if(p.movement){
      const dirs={horizontal:[0,Math.PI],vertical:[-Math.PI/2,Math.PI/2],left:[Math.PI],right:[0],up:[-Math.PI/2],down:[Math.PI/2]}[p.movement];
      g.save();g.translate(cx,cy);g.fillStyle='#fff6de';g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=6;
      for(const a of dirs){g.save();g.rotate(a);g.beginPath();g.moveTo(s*.42,0);g.lineTo(s*.14,-s*.2);g.lineTo(s*.14,-s*.07);g.lineTo(-2,-s*.07);g.lineTo(-2,s*.07);g.lineTo(s*.14,s*.07);g.lineTo(s*.14,s*.2);g.closePath();g.fill();g.restore();}
      g.restore();
    }
    if(p.keyId){const k=images.key,h=s*.78,w=h*k.width/k.height;g.drawImage(k,cx-w/2,cy-h/2,w,h);}
    if(p.lockId&&state.locked){const k=images.lock,h=s*.82,w=h*k.width/k.height;g.drawImage(k,cx-w/2,cy-h/2,w,h);}
    if(p.screwed&&state.screwed)for(const [x,y] of cells){const X=ox+(x+.5)*s,Y=oy+(y+.48)*s,r=s*.13;
      g.fillStyle='#d8dde0';g.strokeStyle='#596468';g.lineWidth=3;g.beginPath();g.arc(X,Y,r,0,7);g.fill();g.stroke();
      g.beginPath();g.moveTo(X-r*.6,Y);g.lineTo(X+r*.6,Y);g.moveTo(X,Y-r*.6);g.lineTo(X,Y+r*.6);g.stroke();}
    if(p.driver){g.save();g.translate(cx,cy);g.rotate(Math.PI/4);g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=5;
      g.fillStyle='#d8dde0';g.fillRect(-s*.045,-s*.04,s*.09,s*.38);g.fillStyle='#ffd25a';round(g,-s*.12,-s*.36,s*.24,s*.34,s*.08);g.fill();g.restore();}
    if(state.thaw>0){
      g.save();const ice=layer((Math.max(...cells.map(c=>c[0]))+1)*s,(Math.max(...cells.map(c=>c[1]))+1)*s,cells,s,s*.035,s*.15,0,0,()=>'rgba(190,235,255,.45)');
      g.drawImage(ice,ox,oy);g.restore();text(g,'❄ '+state.thaw,cx,cy,s*.34,'#06466b');
    }
    void has;
  }
  function crate(g,board,c){
    const {s}=board,X=board.x+c.column*s+3,Y=board.y+c.row*s+3,w=c.width*s-6,h=c.height*s-6;
    g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=10;g.shadowOffsetY=8;g.fillStyle='#8a5526';round(g,X,Y,w,h,14);g.fill();g.restore();
    g.fillStyle='#b77a37';round(g,X+8,Y+8,w-16,h-18,8);g.fill();
    g.strokeStyle='#7a481d';g.lineWidth=9;g.beginPath();g.moveTo(X+14,Y+14);g.lineTo(X+w-14,Y+h-18);g.moveTo(X+w-14,Y+14);g.lineTo(X+14,Y+h-18);g.stroke();
    g.fillStyle='#3a220e';g.beginPath();g.arc(X+w/2,Y+h/2,Math.min(34,s*.34),0,7);g.fill();text(g,String(c.left),X+w/2,Y+h/2,Math.min(44,s*.42),'#ffd86b');
  }
  // 16 lamp segments around the clock face, clockwise from the red one at top right.
  const LAMPS=(()=>{
    const x0=334,x1=688,y0=262,y1=382,r=(y1-y0)/2,straight=x1-x0-2*r,total=2*straight+2*Math.PI*r;
    const at=d=>{d=((d%total)+total)%total;
      if(d<straight)return [x0+r+d,y0];d-=straight;
      if(d<Math.PI*r){const a=-Math.PI/2+d/r;return [x1-r+Math.cos(a)*r,y0+r+Math.sin(a)*r];}d-=Math.PI*r;
      if(d<straight)return [x1-r-d,y1];d-=straight;
      const a=Math.PI/2+d/r;return [x0+r+Math.cos(a)*r,y0+r+Math.sin(a)*r];};
    const span=total/16*.7;return Array.from({length:16},(_,i)=>{const d=straight-total/32+i*total/16-span/2;return fill=>Array.from({length:13},(_,k)=>at(d+k/12*span*fill));});
  })();
  const FACE=[300,230,420,190];
  // Each lamp is a small bar that drains smoothly before the next one starts. The red one, last to go, flashes once only it is left.
  function clock(g,{seconds,left=seconds*1000,total,frozen,failed,now=0,calm=false}){
    g.save();g.fillStyle=frozen?'#04121c':'#100d0b';round(g,314,244,392,156,78);g.fill();
    g.strokeStyle=frozen?'#0d3a52':'#2a211a';g.lineWidth=5;g.stroke();g.lineCap='round';g.lineJoin='round';
    const level=failed?0:Math.min(16,16*left/(total*1000)),last=!frozen&&level<=1; // only the red lamp is left
    const beat=calm||!last?1:.5+.5*Math.cos(now/90);
    const stroke=(q,pts,w)=>{q.lineWidth=w;q.beginPath();pts.forEach((p,k)=>k?q.lineTo(...p):q.moveTo(...p));q.stroke();};
    const lampArt=(q,i,fill,col,glow,shine,w,thin)=>{const pts=LAMPS[i](fill);q.lineCap=q.lineJoin='round';q.strokeStyle=col;q.shadowColor=col;q.shadowBlur=glow;stroke(q,pts,w*thin);
      q.shadowBlur=0;q.strokeStyle=`rgba(255,255,255,${shine})`;stroke(q,pts,5*thin);};
    baked(g,'track',FACE,q=>{q.lineCap=q.lineJoin='round';q.strokeStyle='#40372c';for(const lamp of LAMPS)stroke(q,lamp(1),15);});
    const full=Math.floor(level),ice=frozen?'#4fd8ff':'#ffbc2b';
    if(full>1)baked(g,'lamps'+ice+full,FACE,q=>{for(let i=1;i<full;i++)lampArt(q,i,1,ice,14,.45,15,1);});
    for(let i=0;i<Math.min(16,Math.ceil(level));i++){
      if(i>0&&i<full)continue;
      const fill=Math.min(1,level-i),red=i===0,thin=Math.min(1,.35+fill*6);
      if(red&&last)lampArt(g,i,fill,mix('#a3130f','#ff4a3d',beat),4+26*beat,.1+.45*beat,14+3*beat,thin);
      else if(red&&!frozen)lampArt(g,i,fill,'#f03a30',12,.4,15,thin);
      else lampArt(g,i,fill,red?'#ff4a45':ice,14,.45,15,thin);
    }
    g.shadowBlur=0;
    const label=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    if(frozen){g.strokeStyle='#9fe8ff';g.lineWidth=5;for(let i=0;i<6;i++){g.save();g.translate(378,324);g.rotate(i*Math.PI/3);
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-30);g.moveTo(0,-17);g.lineTo(-8,-26);g.moveTo(0,-17);g.lineTo(8,-26);g.stroke();g.restore();}}
    text(g,label,frozen?545:511,328,frozen?104:116,!frozen&&seconds<=10?'#ff8a75':'#fbefd2',800,'center',frozen?0:3);
    g.restore();
  }
  function badge(g,x,y,n){
    g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=6;g.shadowOffsetY=3;
    const gr=g.createLinearGradient(x,y-27,x,y+27);gr.addColorStop(0,'#ffd65c');gr.addColorStop(1,'#eea00c');g.fillStyle=gr;g.beginPath();g.arc(x,y,27,0,7);g.fill();g.restore();
    g.fillStyle='#2a1a02';g.font=`800 ${n>99?24:34}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(String(Math.min(n,999)),x,y+2);
  }
  return {PAINT,FONT,images,load,text,round,block,drawBlock,tile,gateFloor,gateLip,openings,frame,boardFor,mech,crate,clock,badge,mix,baked,baked1,memo,canvas};
})();
