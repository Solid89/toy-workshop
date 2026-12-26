/* Canvas screen layer. Everything is laid out on the approved screenshot's 1024-wide stage. */
const workshopDraw = (() => {
  const PAINT={wood:'#c48a50',rainbow:'#efe9ff',white:'#efe9ff',red:'#e8474d',blue:'#0f63d8',green:'#22a955',yellow:'#fbb414',orange:'#f76d0c',purple:'#94339a',cyan:'#10aebd',black:'#34333d'};
  const FONT="'Toy', 'Trebuchet MS', sans-serif";
  const images={}, cache=new Map();
  // All the art that is always on screen. A picture that fails is asked for three times more. `arrived` hears how much is there, from 0 to 1.
  function load(art,arrived=()=>{}){const all=Object.entries(art);let n=0;
    const one=(k,src,left=3)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{images[k]=i;arrived(++n/all.length);ok();};i.onerror=()=>left?setTimeout(()=>one(k,src,left-1).then(ok,no),900*(4-left)):no(Error(k));workshopFiles.image(i,src);});
    return Promise.all(all.map(([k,src])=>one(k,src)));}
  // Let go of what is over the limit, now and then, also when nothing new is made.
  const trim=()=>{if(kept>LIMIT)tidy(performance.now());};
  // A while after a change of screens: what only the one before needed goes, down to a small stock for the way back.
  const settle=()=>tidy(performance.now(),STOCK);
  function canvas(w,h){const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;}
  // Pictures made once and kept. A phone gives a page only so much picture memory, so when they fill LIMIT bytes, those that have not been
  // drawn for a while are let go, oldest first; they are simply made again if they are needed.
  const LIMIT=80e6,STOCK=40e6,REST=1500;let kept=0;
  function memo(key,make){let e=cache.get(key);const t=performance.now();if(!e){const v=make(),c=v.c??v;e={v,c,t,size:c.getContext?c.width*c.height*4:0};cache.set(key,e);kept+=e.size;if(kept>LIMIT)tidy(t);}e.t=t;return e.v;}
  function tidy(t,to=LIMIT*.7){for(const [k,e] of [...cache].filter(([,e])=>e.size&&t-e.t>REST).sort((a,b)=>a[1].t-b[1].t)){if(kept<to)break;cache.delete(k);kept-=e.size;e.c.width=e.c.height=0;}}
  // Draw once into a stage rectangle, then reuse: glows and shadows are costly every frame. Double size stays sharp on every phone; large
  // panels make do with one and a half, which is still more than a phone's screen shows.
  function baked(g,key,[x,y,w,h],draw,ox=0,oy=0){const c=memo('z'+key,()=>{const k=w*h>6e5?1.5:2,c=canvas(w*k,h*k),q=c.getContext('2d');q.scale(k,k);q.translate(-x,-y);draw(q,k);return c;});g.drawImage(c,x+ox,y+oy,w,h);}
  // The same at stage size, for large soft washes.
  function baked1(g,key,[x,y,w,h],draw,ox=0,oy=0){const c=memo('y'+key,()=>{const c=canvas(w,h),q=c.getContext('2d');q.translate(-x,-y);draw(q);return c;});g.drawImage(c,x+ox,y+oy,w,h);}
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
    // where three squares meet at a point, the inside corner is filled in as a curve
    const R=Math.min(s*.22,radius*1.5),done=new Set();
    for(const [x,y] of cells)for(const [vx,vy] of [[x,y],[x+1,y],[x,y+1],[x+1,y+1]]){
      if(done.has(vx+','+vy))continue;done.add(vx+','+vy);const gone=[[-1,-1],[0,-1],[-1,0],[0,0]].filter(([i,j])=>!has.has((vx+i)+','+(vy+j)));if(gone.length!==1)continue;
      const sx=gone[0][0]?-1:1,sy=gone[0][1]?-1:1,cx=ox+vx*s-sx*inset,cy=oy+vy*s-sy*inset;
      g.beginPath();g.moveTo(cx-sx,cy-sy);g.lineTo(cx+sx*R,cy-sy);g.lineTo(cx+sx*R,cy);g.arcTo(cx,cy,cx,cy+sy*R,R);g.lineTo(cx-sx,cy+sy*R);g.closePath();g.fill();
    }
  }
  function layer(w,h,cells,s,inset,radius,ox,oy,fill){
    const c=canvas(w,h),g=c.getContext('2d');g.fillStyle='#000';silhouette(g,cells,s,inset,radius,ox,oy);
    g.globalCompositeOperation='source-in';g.fillStyle=fill(g);g.fillRect(0,0,w,h);return c;
  }
  function stud(g,x,y,r,color){
    const soft=(cx,cy,r0,r1,c0,c1)=>{const v=g.createRadialGradient(cx,cy,r0,cx,cy,r1);v.addColorStop(0,c0);v.addColorStop(1,c1);g.fillStyle=v;g.beginPath();g.arc(cx,cy,r1,0,7);g.fill();};
    soft(x+r*.34,y+r*.5,r*.7,r*1.45,'rgba(0,0,0,.42)','rgba(0,0,0,0)');
    g.fillStyle=mix(color,'#000000',.24);g.beginPath();g.arc(x+r*.08,y+r*.2,r,0,7);g.fill();   // the side of the peg
    const gr=g.createLinearGradient(x-r*.7,y-r*.7,x+r*.7,y+r*.8);gr.addColorStop(0,mix(color,'#ffffff',.24));gr.addColorStop(.5,mix(color,'#ffffff',.05));gr.addColorStop(1,mix(color,'#000000',.14));
    g.fillStyle=gr;g.beginPath();g.arc(x-r*.03,y-r*.06,r*.93,0,7);g.fill();
    soft(x-r*.32,y-r*.36,0,r*.6,'rgba(255,255,255,.34)','rgba(255,255,255,0)');
  }
  // Glossy raised block: shadow, side wall, lit top face, rim light and four studs per cell.
  // `bare`: areas [x0,y0,x1,y1] in cells that are moulded without studs, to carry an emblem.
  function block(cells,color,s,bare=[]){
    return memo('b'+color+s+cells.join(';')+'|'+bare.join(';'),()=>{
      const p=PAINT[color]??color,w=(Math.max(...cells.map(c=>c[0]))+1)*s,h=(Math.max(...cells.map(c=>c[1]))+1)*s,M=16;
      const W=w+2*M,H=h+2*M,c=canvas(W,H),g=c.getContext('2d'),inset=s*.035,rad=s*.19,depth=s*.085;
      const shape=(fill)=>layer(W,H,cells,s,inset,rad,M,M,fill);
      g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=s*.1;g.shadowOffsetY=s*.09;g.drawImage(shape(()=>mix(p,'#000000',.45)),0,0);g.restore();
      const face=shape(q=>{const gr=q.createLinearGradient(M,M,M+w*.3,M+h);gr.addColorStop(0,mix(p,'#ffffff',.14));gr.addColorStop(.5,p);gr.addColorStop(1,mix(p,'#000000',.08));return gr;});
      const fg=face.getContext('2d');
      const rim=(dy,dx,style)=>{const r=shape(()=>style),q=r.getContext('2d');q.globalCompositeOperation='destination-out';q.drawImage(face,dx,dy);return r;};
      const shade=[1.5,1.2,.9,.65,.45,.25].map(k=>rim(-depth*k,-depth*k*.6,mix(p,'#000000',.62))),glow=[1.1,.85,.6,.4,.2].map(k=>rim(depth*k,depth*k*.75,'#ffffff'));
      fg.globalCompositeOperation='source-atop';for(const r of shade){fg.globalAlpha=.2;fg.drawImage(r,0,0);}for(const r of glow){fg.globalAlpha=.15;fg.drawImage(r,0,0);}fg.globalAlpha=1;
      g.drawImage(face,0,0);
      for(const [x,y] of cells)for(const dx of [.28,.72])for(const dy of [.27,.69])if(!bare.some(b=>x+dx>b[0]&&x+dx<b[2]&&y+dy>b[1]&&y+dy<b[3]))stud(g,M+(x+dx)*s,M+(y+dy)*s,s*.135,p);
      if(typeof workshopLook==='object')workshopLook.grime(g,W,H,cells.length*31+cells.join('').length+color.length,s);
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
  const IRON='#4d585b',hue=(gt,dim)=>dim?IRON:PAINT[gt.color];   // an exit with no blocks left goes cold and grey
  // The exits are the pictures in art/exit_*, in two parts: a flat piece lying on the floor and, further out, a longer raised bar resting on
  // the leather and throwing a heavy shadow. Ends keep their shape and the middle stretches, so an exit of any length looks right.
  // Where each part is in the picture, as fractions of the picture from the board side outward; and where it lies, from the board's edge outward.
  const EXIT_SRC={left:[[.38,.62],[0,.4]],right:[[0,.62],[.6,.4]],top:[[.28,.72],[0,.3]],bottom:[[0,.56],[.54,.46]]},LIE=[[-3,44],[35,28]],EXIT_OVER=[-3,12],EXIT_CAP=[.3,.16];
  // The wall is cut away down to the floor where an exit is, so the flat part lies at floor level between two rounded leather ends.
  // Light comes from the upper left: one end shades what lies in the gap, the other catches the light.
  const DEEP=43,CURL=11,PAD=1;
  function notch(g,gt,{x,y,w,h,s}){   // drawn along the board's edge: `a` runs along it, `d` outward from it
    const side=gt.side,a0=gt.start*s-PAD,a1=(gt.start+gt.span)*s+PAD,up=side==='left'||side==='right';
    const P=(a,d)=>side==='left'?[x-d,y+a]:side==='right'?[x+w+d,y+a]:side==='top'?[x+a,y-d]:[x+a,y+h+d];
    const to=(a,d)=>g.lineTo(...P(a,d)),bend=(a,d,b,e)=>g.quadraticCurveTo(...P(a,d),...P(b,e));
    const end=(first)=>{const a=first?a0:a1,o=first?-1:1;if(first){g.moveTo(...P(a+o*CURL,0));bend(a,0,a,CURL);to(a,DEEP-6);bend(a,DEEP,a-o*6,DEEP);}
      else{to(a-o*6,DEEP);bend(a,DEEP,a,DEEP-6);to(a,CURL);bend(a,0,a+o*CURL,0);}};
    return {up,a0,a1,P,path(){g.beginPath();end(true);end(false);},end(first){g.beginPath();end(first);if(!first){g.beginPath();g.moveTo(...P(a1,DEEP-6));to(a1,CURL);bend(a1,0,a1+CURL,0);}}};
  }
  function gap(g,gt,board){   // the floor running into the gap
    const n=notch(g,gt,board);g.save();n.path();const v=g.createLinearGradient(...n.P(n.a0,-2),...n.P(n.a0,DEEP));v.addColorStop(0,'#0b3433');v.addColorStop(1,'#041a1a');g.fillStyle=v;g.fill();g.restore();
  }
  function walls(g,gt,board){
    const n=notch(g,gt,board),{a0,a1,P}=n;g.save();
    g.save();n.path();g.clip();
    // the near end throws its shadow across the flat part, and every wall has a dark seam at its foot
    const shade=(from,to,a)=>{const v=g.createLinearGradient(...P(from,0),...P(to,0));v.addColorStop(0,`rgba(0,0,0,${a})`);v.addColorStop(.45,`rgba(0,0,0,${a*.55})`);v.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=v;n.path();g.fill();};
    shade(a0,a0+24,.9);shade(a1,a1-9,.55);
    n.path();g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=7;g.stroke();
    g.restore();
    g.restore();
  }
  function exitArt(g,gt,{x,y,w,h,s},dim,rail){
    const name=dim?'iron':gt.color,img=images['exit_'+gt.side+'_'+name];if(!img)return;const side=gt.side,up=side==='left'||side==='right',part=rail?1:0;
    const len=gt.span*s+EXIT_OVER[part],at=gt.start*s-EXIT_OVER[part]/2,[from,deep]=LIE[part],[s0,sd]=EXIT_SRC[side][part];
    const r=side==='left'?[x-from-deep,y+at,deep,len]:side==='right'?[x+w+from,y+at,deep,len]:side==='top'?[x+at,y-from-deep,len,deep]:[x+at,y+h+from,len,deep];
    baked(g,['exit',side,name,len,part].join(),[-14,-10,r[2]+44,r[3]+44],q=>{
      const [W,H]=[r[2],r[3]],c=canvas(W*2,H*2),t=c.getContext('2d');t.scale(2,2);
      const whole=up?img.height:img.width,skip=rail?0:.09*whole,long=whole-skip*2,across=up?img.width:img.height,cap=EXIT_CAP[part]*long,end=Math.min(cap*deep/(sd*across),len/2);
      const put=(a0,an,d0,dn)=>up?t.drawImage(img,s0*across,a0+=skip,sd*across,an,0,d0,W,dn):t.drawImage(img,a0+skip,s0*across,an,sd*across,d0,0,dn,H);
      put(0,cap,0,end);if(len>end*2)put(cap,long-cap*2,end-.5,len-end*2+1);put(long-cap,cap,len-end,end);
      if(!rail){t.globalCompositeOperation='source-atop';t.fillStyle='rgba(20,6,0,.24)';t.fillRect(0,0,W,H);}
      if(typeof workshopLook==='object')workshopLook.age(t,W,H,name.length*7+part+len);
      if(rail){q.shadowColor='rgba(0,0,0,.85)';q.shadowBlur=16;q.shadowOffsetX=9;q.shadowOffsetY=13;}q.drawImage(c,0,0,W,H);   // only the raised bar stands above anything
    },r[0],r[1]);
  }
  function gateFloor(g,gt,board,{dim=false}={}){gap(g,gt,board);exitArt(g,gt,board,dim,false);walls(g,gt,board);}
  // A closed exit: a slatted door in the exit's own colour, with the number of blocks still to leave on a brass dial.
  // `open` runs 0-1 while the two halves slide apart.
  function shutter(g,gt,board,left,open=0){
    if(open>=1)return;const p=PAINT[gt.color]??gt.color;g.save();const len=gateFrame(g,gt,board),half=len/2;
    g.save();g.beginPath();g.rect(-DEPTH-3,1.5,DEPTH+2,len-3);g.clip();
    for(const side of [0,1]){g.save();g.translate(0,(side?1:-1)*open*half);
      baked(g,['door',gt.color,len,turn(gt),side].join(),[-DEPTH-8,-4,DEPTH+14,len+8],q=>{q.beginPath();q.rect(-DEPTH-3,side?half:0,DEPTH+2,half);q.clip();
        const n=4,w=(DEPTH+2)/n;for(let i=0;i<n;i++){const x=-DEPTH-3+i*w;q.fillStyle=mix(p,'#1a0f08',.72);q.fillRect(x,0,w,len);q.fillStyle=lit(q,gt,x,0,x+w,0,[[0,mix(p,'#ffffff',.12)],[.35,mix(p,'#1a0f08',.34)],[1,mix(p,'#1a0f08',.62)]]);round(q,x+.8,3,w-1.8,len-6,3);q.fill();}
        q.fillStyle='#140b06';q.fillRect(-DEPTH-3,half-1,DEPTH+2,2);for(const y of [9,len-9])for(const x of [-DEPTH+4,-7]){q.fillStyle='#4a2e0c';q.beginPath();q.arc(x,y,3.4,0,7);q.fill();q.fillStyle='#e9ba62';q.beginPath();q.arc(x,y-.6,2.4,0,7);q.fill();}});
      g.restore();}
    g.restore();
    if(left>0){g.translate(-DEPTH*.8,half);g.rotate(-[0,Math.PI/2,Math.PI,-Math.PI/2][turn(gt)]);const r=29;baked(g,'dial'+r+left,[-r*1.4,-r*1.4,r*2.8,r*2.9],q=>dial(q,0,0,r,left));}
    g.restore();
  }
  function gateLip(g,gt,board,{dim=false,pull=0}={}){
    exitArt(g,gt,board,dim,true);const p=hue(gt,dim);g.save();const len=gateFrame(g,gt,board);
    if(pull>0){g.globalAlpha=pull*.55;g.shadowColor=mix(p,'#ffffff',.4);g.shadowBlur=26;g.fillStyle=mix(p,'#ffffff',.45);round(g,-OUT-2,-5,BAR+2,len+10,12);g.fill();}
    g.restore();
  }
  // An exit whose last block has left: the color drains to iron and a steel door rolls shut. `k` runs 0-1.
  function retire(g,gt,board,k){
    if(k<=0)return;g.save();g.globalAlpha*=Math.min(1,k*1.6);gateFloor(g,gt,board,{dim:true});gateLip(g,gt,board,{dim:true});g.restore();shutter(g,{...gt,color:'#69767a'},board,0,1-k);
    if(k<1)warn(g,gt,board,k);
  }
  // Smoke and sparks off a shutting exit. `u` runs 0-1 from the moment it starts to close; the door meets at about halfway.
  function fume(g,gt,board,u){
    if(u<=0||u>=1)return;const {s,x,y,w,h}=board,side=gt.side,up=side==='left'||side==='right',len=gt.span*s;
    const n=side==='left'?[1,0]:side==='right'?[-1,0]:side==='top'?[0,1]:[0,-1];   // towards the board
    const at=a=>[up?(side==='left'?x-14:x+w+14):x+gt.start*s+a,up?y+gt.start*s+a:(side==='top'?y-14:y+h+14)];
    let seed=gt.start*97+gt.span*13+7;const R=()=>(seed=seed*16807%2147483647)/2147483647;g.save();
    for(let i=0;i<24*gt.span;i++){const born=R()*.45,life=.4+R()*.35,t=(u-born)/life,a=R()*len,drift=R()-.5,go=8+R()*34;if(t<=0||t>=1)continue;
      const [px,py]=at(a),cx=px+n[0]*go*t+drift*40*t,cy=py+n[1]*go*t-48*t*t-10*t,r=14+34*t,v=g.createRadialGradient(cx,cy,0,cx,cy,r),o=.55*Math.min(1,t*5)*(1-t);
      v.addColorStop(0,`rgba(215,218,214,${o})`);v.addColorStop(1,'rgba(150,155,152,0)');g.fillStyle=v;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();}
    g.globalCompositeOperation='lighter';g.lineCap='round';
    // grinding off the two closing edges, then a burst where they meet
    for(let i=0;i<70*gt.span;i++){const burst=i%2===0,born=burst?.48+R()*.04:R()*.48,life=.14+R()*.2,t=(u-born)/life,half=len/2*Math.min(1,born/.5),a=burst?len/2+(R()-.5)*14:(R()<.5?half:len-half);
      const fan=(R()-.5)*2.6,speed=(burst?90:55)+R()*90;if(t<=0||t>=1)continue;
      const [px,py]=at(a),dx=(n[0]*Math.cos(fan)-n[1]*Math.sin(fan))*speed,dy=(n[1]*Math.cos(fan)+n[0]*Math.sin(fan))*speed,pos=q=>[px+dx*q,py+dy*q+120*q*q];
      const [ax,ay]=pos(t),[bx,by]=pos(Math.max(0,t-.16));g.strokeStyle=`rgba(255,${Math.round(235-150*t)},${Math.round(150-140*t)},${1-t*t})`;g.lineWidth=3.4*(1-t)+.8;g.beginPath();g.moveTo(bx,by);g.lineTo(ax,ay);g.stroke();}
    if(u>.47&&u<.62){const [px,py]=at(len/2),o=1-Math.abs(u-.52)/.1,v=g.createRadialGradient(px,py,0,px,py,54);v.addColorStop(0,`rgba(255,236,190,${.9*Math.max(0,o)})`);v.addColorStop(1,'rgba(255,140,30,0)');g.fillStyle=v;g.beginPath();g.arc(px,py,54,0,7);g.fill();}
    g.restore();
  }
  // While an exit shuts, small red lamps inside it blink.
  function warn(g,gt,board,k){
    if(Math.sin(k*Math.PI*7)<=0)return;g.save();const len=gateFrame(g,gt,board),n=2*gt.span;g.globalCompositeOperation='lighter';
    for(let i=0;i<n;i++){const x=-DEPTH*.5,y=len*(i+.5)/n,v=g.createRadialGradient(x,y,0,x,y,15);v.addColorStop(0,'rgba(255,190,170,.95)');v.addColorStop(.22,'rgba(255,40,20,.85)');v.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=v;g.beginPath();g.arc(x,y,15,0,7);g.fill();}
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
  // ----- special blocks: every mark is moulded into the block itself -----
  const centreOf=cells=>{const w=Math.max(...cells.map(c=>c[0]))+1,h=Math.max(...cells.map(c=>c[1]))+1;if(cells.length===w*h)return [w/2,h/2];
    const mx=cells.reduce((a,c)=>a+c[0],0)/cells.length,my=cells.reduce((a,c)=>a+c[1],0)/cells.length;
    const c=cells.reduce((b,c)=>(c[0]-mx)**2+(c[1]-my)**2<(b[0]-mx)**2+(b[1]-my)**2-1e-9?c:b);return [c[0]+.5,c[1]+.5];};
  const size=cells=>[Math.max(...cells.map(c=>c[0]))+1,Math.max(...cells.map(c=>c[1]))+1];
  const HALF=.4,plate=(cells,h=HALF)=>{const [x,y]=centreOf(cells);return [x-h,y-h,x+h,y+h];};
  // A smooth sunken field, as pressed by the mould.
  function sunken(q,color,x,y,w,h,r){
    q.fillStyle='rgba(255,255,255,.34)';round(q,x,y+2,w,h,r);q.fill();q.fillStyle=mix(color,'#000000',.5);round(q,x,y,w,h,r);q.fill();
    const v=q.createLinearGradient(x,y,x,y+h);v.addColorStop(0,mix(color,'#000000',.38));v.addColorStop(.3,mix(color,'#000000',.24));v.addColorStop(1,mix(color,'#000000',.16));q.fillStyle=v;round(q,x+2,y+3.5,w-4,h-4.5,r-2);q.fill();
  }
  // Raised plastic: a lit edge above, a wall and shadow below, all in the block's own colour. `paint(dx,dy)` fills the shape.
  function raised(q,color,s,y0,y1,paint){
    const u=s/80;q.save();q.shadowColor='rgba(0,0,0,.45)';q.shadowBlur=5*u;q.shadowOffsetY=3*u;q.fillStyle=mix(color,'#000000',.52);paint(1.2*u,4*u);q.restore();
    for(let k=4;k>0;k--){q.fillStyle=mix(color,'#000000',.5-.03*(4-k));paint(.3*k*u,k*u);}
    q.fillStyle=mix(color,'#ffffff',.86);paint(-1*u,-1.3*u);
    const v=q.createLinearGradient(0,y0,0,y1);v.addColorStop(0,mix(color,'#ffffff',.56));v.addColorStop(1,mix(color,'#ffffff',.24));q.fillStyle=v;paint(0,0);
  }
  // Cut into a surface: dark above, a lit lip below.
  function carved(q,s,face,light,paint){const u=s/80;q.fillStyle=light;paint(1*u,2.2*u);q.fillStyle='rgba(0,0,0,.7)';paint(-.8*u,-1.4*u);q.fillStyle=face;paint(0,0);}
  const lettering=(q,t,x,y,px)=>{q.font=`800 ${px}px ${FONT}`;q.textAlign='center';q.textBaseline='middle';return (dx,dy)=>q.fillText(t,x+dx,y+px*.06+dy);};
  const DIRS={horizontal:[0,Math.PI],vertical:[-Math.PI/2,Math.PI/2],left:[Math.PI],right:[0],up:[-Math.PI/2],down:[Math.PI/2]};
  function arrow(q,cx,cy,s,kind){
    const dirs=DIRS[kind],two=dirs.length===2;q.lineJoin='round';
    return (dx,dy)=>{for(const a of dirs){q.save();q.translate(cx+dx,cy+dy);q.rotate(a);q.beginPath();
      if(two)[[.34,0],[.13,-.2],[.13,-.075],[-.01,-.075],[-.01,.075],[.13,.075],[.13,.2]].forEach(([x,y])=>q.lineTo(x*s,y*s));
      else [[.31,0],[.02,-.27],[.02,-.105],[-.3,-.105],[-.3,.105],[.02,.105],[.02,.27]].forEach(([x,y])=>q.lineTo(x*s,y*s));
      q.closePath();q.fill();q.strokeStyle=q.fillStyle;q.lineWidth=s*.035;q.stroke();q.restore();}};
  }
  const onBlock=(g,key,cells,s,x,y,draw)=>{const [w,h]=size(cells);baked(g,key+cells.join(';')+s,[-22,-22,w*s+44,h*s+56],draw,x,y);};
  function screwHead(q,x,y,r){
    q.fillStyle='rgba(0,0,0,.5)';q.beginPath();q.arc(x,y,r*1.22,0,7);q.fill();q.fillStyle='rgba(255,255,255,.3)';q.beginPath();q.arc(x,y+r*.12,r*1.22,.3,2.84);q.arc(x,y,r*1.12,2.84,.3,true);q.fill();
    const v=q.createLinearGradient(x-r,y-r,x+r,y+r);v.addColorStop(0,'#f4f7f8');v.addColorStop(.45,'#aeb9bd');v.addColorStop(1,'#59666b');q.fillStyle=v;q.beginPath();q.arc(x,y,r,0,7);q.fill();
    q.save();q.translate(x,y);q.rotate(.5);for(const [o,c] of [[1.4,'rgba(255,255,255,.75)'],[0,'#26343a']]){q.fillStyle=c;for(const a of [0,Math.PI/2]){q.save();q.translate(0,o);q.rotate(a);round(q,-r*.68,-r*.16,r*1.36,r*.32,r*.08);q.fill();q.restore();}}q.restore();
  }
  // Ice around a block: the colour shows through, frost grows in from the rim, icicles hang below, the count is cut into the ice.
  function iced(q,cells,color,s,left){
    const [w,h]=size(cells),W=w*s+44,H=h*s+56,O=22,shape=(inset,fill)=>layer(W,H,cells,s,inset,s*.17,O,O,fill),put=c=>q.drawImage(c,-O,-O);
    // icicles first, so they hang from behind the lower edge
    const hang=canvas(W*2,H*2),n=hang.getContext('2d'),ice=images.icicles;n.scale(2,2);n.translate(O,O);
    for(const [x,y] of cells){if(cells.some(c=>c[0]===x&&c[1]===y+1))continue;n.drawImage(ice,((x*37+y*61)*83+140)%500,0,250,ice.height*.94,x*s+s*.05,(y+1)*s-s*.2,s*.9,s*.5);}
    n.globalCompositeOperation='source-atop';n.fillStyle='rgba(176,226,255,.5)';n.fillRect(-O,-O,W,H);
    const deep=shape(s*.03,()=>mix(color,'#0c3f78',.28));put(deep);
    const b=block(cells,mix(color,'#5aa6dd',.12),s,[plate(cells,.36)]);q.globalAlpha=.94;q.drawImage(b.c,-b.M,-b.M);q.globalAlpha=1;
    const shell=shape(s*.015,k=>{const v=k.createLinearGradient(0,0,W*.5,H);v.addColorStop(0,'rgba(232,248,255,.5)');v.addColorStop(.3,'rgba(170,224,250,.16)');v.addColorStop(.65,'rgba(140,208,242,.12)');v.addColorStop(1,'rgba(206,238,253,.42)');return v;}),k=shell.getContext('2d');
    k.globalCompositeOperation='source-atop';const fern=images.ferns,frost=canvas(W*2,H*2),f2=frost.getContext('2d');f2.scale(2,2);f2.translate(O,O);
    // frost creeps in from every outer side
    for(const [x,y] of cells){const has=(a,b)=>cells.some(c=>c[0]===x+a&&c[1]===y+b);
      for(const [a,b,rot] of [[0,-1,0],[1,0,Math.PI/2],[0,1,Math.PI],[-1,0,-Math.PI/2]]){if(has(a,b))continue;const f=((x*53+y*97+rot*31)%7+7)%7*70;
        f2.save();f2.translate((x+.5)*s,(y+.5)*s);f2.rotate(rot);f2.drawImage(fern,f,14,330,fern.height*.9,-s*.52,-s*.5,s*1.04,s*(b===-1?.5:b===1?.34:.4));f2.restore();}}
    f2.setTransform(1,0,0,1,0,0);f2.globalCompositeOperation='destination-in';f2.drawImage(shape(s*.02,()=>'#000'),0,0,W*2,H*2);
    f2.globalCompositeOperation='source-atop';f2.fillStyle='rgba(214,242,255,.3)';f2.fillRect(0,0,W*2,H*2);
    k.globalAlpha=1;k.lineCap='round';
    for(let i=0;i<3+cells.length;i++){const v=Math.sin(i*91.7+w*13+h*7)*.5+.5,u=Math.sin(i*47.3+5)*.5+.5,x=O+v*w*s,y=O+u*h*s,l=s*(.16+.16*v);k.strokeStyle='rgba(255,255,255,.5)';k.lineWidth=1.6;k.beginPath();k.moveTo(x,y);k.lineTo(x+l,y-l*.55);k.lineTo(x+l*1.35,y-l*1.3);k.stroke();}
    if(left<=1){k.strokeStyle='rgba(255,255,255,.9)';k.lineWidth=2.2;const [cx,cy]=centreOf(cells);for(let i=0;i<7;i++){const a=i*.9+.3,r=s*(.55+.25*Math.sin(i*5));let x=O+cx*s+Math.cos(a)*s*.3,y=O+cy*s+Math.sin(a)*s*.3;k.beginPath();k.moveTo(x,y);for(let j=1;j<4;j++)k.lineTo(x+Math.cos(a+(j%2?.35:-.35))*r*j/3,y+Math.sin(a+(j%2?.35:-.35))*r*j/3);k.stroke();}}
    put(shell);q.drawImage(frost,-O,-O,W,H);
    // glassy rim, bright where the light falls
    const rim=shape(s*.015,()=>'rgba(236,250,255,.9)'),m=rim.getContext('2d');m.globalCompositeOperation='destination-out';m.drawImage(shape(s*.035,()=>'#000'),1,1.5);put(rim);q.drawImage(hang,-O,-O,W,H);
    const [cx,cy]=centreOf(cells);
    carved(q,s,mix(color,'#06284a',.72),'rgba(255,255,255,.95)',lettering(q,String(left),cx*s,cy*s,s*.66));
  }
  // ----- a sign for every colour, for whoever finds colours hard to tell apart: a switch in the settings -----
  const SIGNS={red:'heart',blue:'ring',green:'triangle',yellow:'star',purple:'diamond'};let signs=false;
  function sign(q,color,x,y,r){
    q.beginPath();const k=SIGNS[color];if(k==='ring'){q.arc(x,y,r*.82,0,7);q.arc(x,y,r*.40,0,7,true);}
    else if(k==='triangle'){q.moveTo(x,y-r*.92);q.lineTo(x+r*.98,y+r*.76);q.lineTo(x-r*.98,y+r*.76);}
    else if(k==='diamond'){q.moveTo(x,y-r);q.lineTo(x+r*.74,y);q.lineTo(x,y+r);q.lineTo(x-r*.74,y);}
    else if(k==='star'){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,l=i%2?r*.45:r*1.05;q.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l+r*.06);}}
    else {q.moveTo(x,y+r*.92);q.bezierCurveTo(x-r*1.5,y-r*.1,x-r*.75,y-r*1.15,x,y-r*.42);q.bezierCurveTo(x+r*.75,y-r*1.15,x+r*1.5,y-r*.1,x,y+r*.92);}
    q.closePath();q.fill();
  }
  // A small enamel button with the sign on it, for exits and for blocks that carry something else already.
  const pin=(g,color,x,y,r)=>{if(SIGNS[color])baked(g,'pin'+color+Math.round(r),[-r-8,-r-6,2*r+16,2*r+18],q=>{q.shadowColor='rgba(0,0,0,.6)';q.shadowBlur=5;q.shadowOffsetY=3;q.fillStyle='#fffaf0';q.beginPath();q.arc(0,0,r,0,7);q.fill();q.shadowColor='transparent';q.strokeStyle='rgba(20,12,4,.55)';q.lineWidth=1.6;q.stroke();q.fillStyle=mix(PAINT[color],'#000000',.28);sign(q,color,0,0,r*.66);},x,y);};
  const EXTRA=['inner','core','movement','order','raw','turns','alarm','bonus','gold','driver','keyId'];
  function piece(g,p,cells,s,x,y,state={}){
    if(!signs||!SIGNS[p.color])return moulded(g,p,cells,s,x,y,state);
    const bare=!EXTRA.some(k=>p[k])&&!(state.thaw>0)&&!(state.wrap>0)&&!state.screwed&&!state.locked;
    if(bare&&!(state.token&&cells.length===1)){const color=PAINT[p.color];return onBlock(g,'sign'+p.color,cells,s,x,y,q=>{const b=block(cells,p.color,s,[[-1,-1,9,9]]);q.drawImage(b.c,-b.M,-b.M);for(const [a,c] of cells)raised(q,color,s,(c+.2)*s,(c+.8)*s,(dx,dy)=>sign(q,p.color,(a+.5)*s+dx,(c+.49)*s+dy,s*.27));});}
    moulded(g,p,cells,s,x,y,state);const c=[...cells].sort((a,b)=>a[1]-b[1]||a[0]-b[0])[0];pin(g,p.color,x+(c[0]+.215)*s,y+(c[1]+.205)*s,s*.185);
  }
  // In the middle of an exit, or at its first end where the middle carries a dial, a padlock or the sign of two colours.
  function gatePin(g,gt,board){if(!signs)return;g.save();const busy=gt.opens||gt.swap||gt.lockId;const len=gateFrame(g,gt,board);g.translate(-OUT*.52,busy?gt.span>1?24:15:len/2);g.rotate(-[0,Math.PI/2,Math.PI,-Math.PI/2][turn(gt)]);pin(g,gt.color,0,0,busy&&gt.span<2?15:20);g.restore();}
  // One block with everything it carries. The count or arrow is part of the moulding, so it never looks added on.
  function moulded(g,p,cells,s,x,y,state={}){
    if(!(state.thaw>0)&&workshopFittings.piece(g,p,cells,s,x,y,state))return;
    const color=PAINT[p.color]??p.color,[cx,cy]=centreOf(cells),X=cx*s,Y=cy*s;
    if(state.thaw>0)return onBlock(g,'ice'+p.color+state.thaw,cells,s,x,y,q=>iced(q,cells,color,s,state.thaw));
    const all=[[-1,-1,9,9]];
    if(p.inner)return onBlock(g,'shell'+p.color+p.inner,cells,s,x,y,q=>{const b=block(cells,p.color,s,all);q.drawImage(b.c,-b.M,-b.M);
      const [w,h]=size(cells),W=w*s+44,H=h*s+56,core=PAINT[p.inner],at=(inset,fill,dy=0)=>q.drawImage(layer(W,H,cells,s,inset,s*.12,22,22,fill),-22,-22+dy);
      at(s*.17,()=>'rgba(255,255,255,.45)',2.5);at(s*.17,()=>mix(color,'#000000',.6));at(s*.2,k=>{const v=k.createLinearGradient(0,0,W*.4,H);v.addColorStop(0,mix(core,'#000000',.12));v.addColorStop(1,core);return v;},2);
      for(const [a,b2] of cells)for(const dx of [.35,.65])for(const dy of [.35,.65])stud(q,(a+dx)*s,(b2+dy)*s,s*.095,core);});
    if(p.movement)return onBlock(g,'arrow'+p.color+p.movement,cells,s,x,y,q=>{const b=block(cells,p.color,s,[plate(cells)]);q.drawImage(b.c,-b.M,-b.M);if(p.color==='rainbow'){const [w,h]=size(cells),v=q.createLinearGradient(0,0,w*s,h*s*.6);['#ff3b30','#ff9f0a','#ffd60a','#30d158','#0a84ff','#bf5af2'].forEach((c,n)=>{v.addColorStop(n/6+.012,c);v.addColorStop((n+1)/6-.012,c);});q.save();q.globalCompositeOperation='source-atop';q.globalAlpha=.78;q.fillStyle=v;q.fillRect(-b.M,-b.M,b.c.width,b.c.height);q.restore();}/* a rainbow block with an arrow still wears every colour */sunken(q,color,X-HALF*s,Y-HALF*s,2*HALF*s,2*HALF*s,s*.13);raised(q,color,s,Y-s*.3,Y+s*.3,arrow(q,X,Y,s,p.movement));});
    if(p.screwed&&state.screwed)return onBlock(g,'screw'+p.color,cells,s,x,y,q=>{const b=block(cells,p.color,s,cells.map(c=>[c[0],c[1],c[0]+1,c[1]+1]));q.drawImage(b.c,-b.M,-b.M);for(const [a,b2] of cells)screwHead(q,(a+.5)*s,(b2+.48)*s,s*.21);});
    if(p.driver)return onBlock(g,'driver'+p.color,cells,s,x,y,q=>{const b=block(cells,p.color,s,[plate(cells)]);q.drawImage(b.c,-b.M,-b.M);sunken(q,color,X-HALF*s,Y-HALF*s,2*HALF*s,2*HALF*s,s*.13);
      q.save();q.translate(X,Y);q.rotate(Math.PI/4);const tool=(dx,dy)=>{round(q,-s*.13+dx,-s*.36+dy,s*.26,s*.36,s*.1);q.fill();q.fillRect(-s*.05+dx,-s*.02+dy,s*.1,s*.3);q.beginPath();q.moveTo(-s*.085+dx,s*.26+dy);q.lineTo(s*.085+dx,s*.26+dy);q.lineTo(s*.05+dx,s*.37+dy);q.lineTo(-s*.05+dx,s*.37+dy);q.fill();};raised(q,color,s,-s*.36,s*.36,tool);q.restore();});
    drawBlock(g,cells,p.color,s,x,y);
    const img=p.keyId?images.key:p.lockId&&state.locked?images.lock:null;if(img){const h=s*(p.keyId?.78:.82),w=h*img.width/img.height;g.drawImage(img,x+X-w/2,y+Y-h/2,w,h);}
  }
  // Brass dial with a number cut into it, shared by crates and shuttered exits.
  function dial(q,x,y,r,n){
    q.save();q.shadowColor='rgba(0,0,0,.6)';q.shadowBlur=r*.3;q.shadowOffsetY=r*.12;q.fillStyle='#5a3a10';q.beginPath();q.arc(x,y,r,0,7);q.fill();q.restore();
    let v=q.createLinearGradient(x-r,y-r,x+r,y+r);v.addColorStop(0,'#ffe9ad');v.addColorStop(.4,'#d29a41');v.addColorStop(1,'#7a4c15');q.fillStyle=v;q.beginPath();q.arc(x,y,r*.96,0,7);q.fill();
    v=q.createLinearGradient(x-r,y-r,x+r,y+r);v.addColorStop(0,'#8a5a1c');v.addColorStop(1,'#f0c46c');q.fillStyle=v;q.beginPath();q.arc(x,y,r*.8,0,7);q.fill();
    v=q.createRadialGradient(x-r*.25,y-r*.3,r*.1,x,y,r*.8);v.addColorStop(0,'#eebf68');v.addColorStop(1,'#b87d2c');q.fillStyle=v;q.beginPath();q.arc(x,y,r*.75,0,7);q.fill();
    carved(q,r*2.1,'#3b2208','rgba(255,240,200,.75)',lettering(q,String(n),x,y,r*1.22));
  }
  function plank(q,x,y,w,h,seed,shade=0,upright=false){
    const wood=images.wood,sx=(seed*137)%180,sy=(seed*71)%(wood.height-70);q.save();round(q,x,y,w,h,3.5);q.clip();
    if(upright){q.translate(x+w,y);q.rotate(Math.PI/2);q.drawImage(wood,sx,sy,Math.min(330,h*1.6),64,0,0,h,w);}else q.drawImage(wood,sx,sy,Math.min(330,w*1.6),64,x,y,w,h);
    q.restore();q.save();round(q,x,y,w,h,3.5);q.clip();if(shade){q.fillStyle=`rgba(0,0,0,${shade})`;q.fillRect(x,y,w,h);}
    q.lineWidth=2.4;q.strokeStyle='rgba(255,214,160,.42)';q.beginPath();q.moveTo(x+1,y+h);q.lineTo(x+1,y+1);q.lineTo(x+w,y+1);q.stroke();q.lineWidth=4;q.strokeStyle='rgba(0,0,0,.5)';q.beginPath();q.moveTo(x+w-1,y);q.lineTo(x+w-1,y+h-1);q.lineTo(x,y+h-1);q.stroke();q.restore();
  }
  // Walnut crate with brass corners, from the same workbench as the drawers on the map.
  function crateArt(q,w,h,s,seed){
    q.save();q.shadowColor='rgba(0,0,0,.65)';q.shadowBlur=s*.16;q.shadowOffsetY=s*.12;q.fillStyle='#1c0f08';round(q,0,0,w,h,10);q.fill();q.restore();
    const e=s*.21,n=Math.max(3,Math.round((h-2*e)/(s*.36))),ph=(h-2*e)/n;for(let i=0;i<n;i++)plank(q,e-2,e+i*ph+1,w-2*e+4,ph-2.5,seed+i*3+1,.1+.08*(i%2));
    let v=q.createLinearGradient(0,e,0,e+16);v.addColorStop(0,'rgba(0,0,0,.6)');v.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=v;q.fillRect(e,e,w-2*e,16);
    v=q.createLinearGradient(e,0,e+12,0);v.addColorStop(0,'rgba(0,0,0,.45)');v.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=v;q.fillRect(e,e,12,h-2*e);
    plank(q,1,1,e,h-2,seed+20,0,true);plank(q,w-e-1,1,e,h-2,seed+27,.06,true);plank(q,1,1,w-2,e,seed+31);plank(q,1,h-e-1,w-2,e,seed+38,.08);
    const c=s*.36;for(const [x,y,a,b] of [[0,0,1,1],[w,0,-1,1],[0,h,1,-1],[w,h,-1,-1]]){q.save();q.translate(x,y);q.scale(a,b);
      const L=o=>{q.beginPath();q.moveTo(o,o+7);q.quadraticCurveTo(o,o,o+7,o);q.lineTo(c,o);q.lineTo(c-5,e-o);q.lineTo(e-o+4,e-o);q.quadraticCurveTo(e-o,e-o,e-o,e-o+4);q.lineTo(e-o,c-5);q.lineTo(o,c);q.closePath();};
      q.shadowColor='rgba(0,0,0,.6)';q.shadowBlur=5;q.shadowOffsetY=3*b;q.fillStyle='#6e4513';L(0);q.fill();q.shadowColor='transparent';q.restore();q.save();const g2=q.createLinearGradient(x-c,y-c,x+c,y+c);g2.addColorStop(0,'#ffe3a0');g2.addColorStop(.5,'#c98f38');g2.addColorStop(1,'#81511a');q.translate(x,y);q.scale(a,b);q.scale(1,1);q.fillStyle='#c98f38';L(1.6);q.fill();q.globalAlpha=.55;q.fillStyle=b>0?'#ffe3a0':'#7a4c15';L(1.6);q.save();q.clip();q.fillRect(0,0,c,3.4);q.restore();q.globalAlpha=1;
      for(const [m,k] of [[c*.74,e*.5],[e*.5,c*.74]]){q.fillStyle='#5a380f';q.beginPath();q.arc(m,k,s*.043,0,7);q.fill();q.fillStyle='#ffdf98';q.beginPath();q.arc(m,k-1*b,s*.03,0,7);q.fill();}q.restore();}
  }
  // The opened crate comes apart along its planks.
  function crateBreak(g,board,c,t){
    const {s}=board,X=board.x+c.column*s+3,Y=board.y+c.row*s+3,w=c.width*s-6,h=c.height*s-6,rows=3;g.save();g.globalAlpha=Math.min(1,2.2*(1-t));
    for(let i=0;i<rows;i++)for(const d of [-1,1]){const cx=X+w/2+d*w/4,cy=Y+(i+.5)*h/rows;g.save();g.translate(cx+d*t*s*(1.1+.3*i),cy+(i-1)*t*s*.7+t*t*s*2.2-t*s*.8);g.rotate(d*(i-.6)*t*1.5+d*t*.4);
      g.beginPath();g.rect(-w/4,-h/rows/2,w/2,h/rows);g.clip();baked(g,['crate',w,h,s].join(),[-20,-20,w+40,h+46],q=>crateArt(q,w,h,s,c.width*5+c.height),X-cx,Y-cy);g.restore();}
    g.restore();
  }
  function crate(g,board,c){
    const {s}=board,X=board.x+c.column*s+3,Y=board.y+c.row*s+3,w=c.width*s-6,h=c.height*s-6,r=Math.min(s*.4,40);
    baked(g,['crate',w,h,s].join(),[-20,-20,w+40,h+46],q=>crateArt(q,w,h,s,c.width*5+c.height),X,Y);
    baked(g,'dial'+r+c.left,[-r*1.4,-r*1.4,r*2.8,r*2.9],q=>dial(q,0,0,r,c.left),X+w/2,Y+h/2);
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
  function clock(g,{seconds,left=seconds*1000,total,frozen,failed,now=0,calm=false,rise=0}){
    g.save();g.fillStyle=frozen?'#04121c':'#100d0b';round(g,314,244,392,156,78);g.fill();
    g.strokeStyle=frozen?'#0d3a52':'#2a211a';g.lineWidth=5;g.stroke();g.lineCap='round';g.lineJoin='round';
    const level=failed?0:Math.min(16,16*left/(total*1000)),last=!frozen&&level<=1; // only the red lamp is left
    const beat=calm||!last?1:.5+.5*Math.cos(now/90);
    const stroke=(q,pts,w)=>{q.lineWidth=w;q.beginPath();pts.forEach((p,k)=>k?q.lineTo(...p):q.moveTo(...p));q.stroke();};
    const lampArt=(q,i,fill,col,glow,shine,w,thin)=>{const pts=LAMPS[i](fill);q.lineCap=q.lineJoin='round';q.strokeStyle=col;q.shadowColor=col;q.shadowBlur=glow;stroke(q,pts,w*thin);
      q.shadowBlur=0;q.strokeStyle=`rgba(255,255,255,${shine})`;stroke(q,pts,5*thin);};
    baked(g,'track',FACE,q=>{q.lineCap=q.lineJoin='round';q.strokeStyle='#40372c';for(const lamp of LAMPS)stroke(q,lamp(1),15);});
    const full=Math.floor(level),ice=frozen?'#4fd8ff':seconds<=10?'#f03a30':'#ffbc2b';
    if(full>1)baked(g,'lamps'+ice+full,FACE,q=>{for(let i=1;i<full;i++)lampArt(q,i,1,ice,14,.45,15,1);});
    for(let i=0;i<Math.min(16,Math.ceil(level));i++){
      if(i>0&&i<full)continue;
      const fill=Math.min(1,level-i),red=i===0,thin=Math.min(1,.35+fill*6);
      if(red&&last)lampArt(g,i,fill,mix('#a3130f','#ff4a3d',beat),4+26*beat,.1+.45*beat,14+3*beat,thin);
      else if(red&&!frozen)lampArt(g,i,fill,'#f03a30',12,.4,15,thin);
      else lampArt(g,i,fill,red?'#ff4a45':ice,14,.45,15,thin);
    }
    if(rise>0&&level>0){const i=Math.min(15,Math.ceil(level)-1),pts=LAMPS[i](Math.max(.05,Math.min(1,level-i)));g.globalAlpha=rise;g.strokeStyle='#fffbe6';g.shadowColor='#ffe9a0';g.shadowBlur=26;stroke(g,pts,17);g.globalAlpha=1;}
    g.shadowBlur=0;
    const label=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    if(frozen){g.strokeStyle='#9fe8ff';g.lineWidth=5;for(let i=0;i<6;i++){g.save();g.translate(378,324);g.rotate(i*Math.PI/3);
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-30);g.moveTo(0,-17);g.lineTo(-8,-26);g.moveTo(0,-17);g.lineTo(8,-26);g.stroke();g.restore();}}
    // in the last ten seconds the digits jump with every tick, harder toward the end
    const hurry=!frozen&&!failed&&seconds<=10&&seconds>0,kick=hurry&&!calm?(.06+.012*(10-seconds))*Math.max(0,1-((1-left/1000%1)%1)*3.2):0;
    g.translate(frozen?545:511,328);g.scale(1+kick,1+kick);
    text(g,label,0,0,frozen?104:116,!frozen&&seconds<=10?mix('#ff8a75','#ff4a3d',hurry?(10-seconds)/10:0):'#fbefd2',800,'center',frozen?0:3);
    g.restore();
  }
  function badge(g,x,y,n){
    g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=6;g.shadowOffsetY=3;
    const gr=g.createLinearGradient(x,y-27,x,y+27);gr.addColorStop(0,'#ffd65c');gr.addColorStop(1,'#eea00c');g.fillStyle=gr;g.beginPath();g.arc(x,y,27,0,7);g.fill();g.restore();
    g.fillStyle='#2a1a02';g.font=`800 ${n>99?24:34}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(String(n>999?999:n),x,y+2);
  }
  const kit={sunken,raised,carved,lettering,plate,HALF,layer,onBlock,stud,gateFrame,dial,plank,spin:turn};
  return {gatePin,SIGNS,get signs(){return signs;},set signs(v){signs=Boolean(v);},kit,PAINT,FONT,images,load,text,round,block,drawBlock,tile,gateFloor,gateLip,fume,openings,frame,boardFor,piece,crate,crateBreak,shutter,retire,centreOf,size,clock,badge,mix,baked,baked1,memo,canvas,trim,settle};
})();
