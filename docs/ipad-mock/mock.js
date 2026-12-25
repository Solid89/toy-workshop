async (which)=>{
const D=workshopDraw,load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(u));i.src=u;}),I={};
for(const n of ['love','gift','event','hunt','shelf','portrait','board','bot_stand','bot_win'])I[n]=await load('/mock/'+n+'.png');
for(const n of ['map_grain1','map_grain2','map_title','map_play','map_coin','map_gear','map_blocks','map_spools','map_plaque','toy_button','node_done','node_locked','node_now','placard','tile','freezeIcon','hammer','sand','restartIcon','ui_round','wood','fabric','coins','gear_a','gear_d','ui_bar','wheel','bot_car1','heart','case_foot'])I[n]=await load('/mock/art/'+n+'.webp');
for(const n of [1,2])I['st'+n]=await load(`cars/station${n}.webp`);I.car2=await load('cars/car2.webp');I.t5=await load('scenes/w01.webp');
const up=/tall/.test(which),W=up?1032:1376,H=up?1376:1032,c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.style.cssText=`position:fixed;inset:0;width:${W}px;height:${H}px;z-index:99999`;c.id='mock';document.body.append(c);const g=c.getContext('2d');g.scale(2,2);g.imageSmoothingQuality='high';
const T=(s,x,y,z,col,al='center',w=800)=>D.text(g,s,x,y,z,col,w,al),R=(x,y,w,h,r)=>D.round(g,x,y,w,h,r);
const pic=(i,x,y,w,h=w*i.height/i.width,sh=0)=>{g.save();if(sh){g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=sh*2;g.shadowOffsetY=sh;}g.drawImage(i,x,y,w,h);g.restore();};
const pat=(i,k=.5)=>{const p=g.createPattern(i,'repeat');p.setTransform(new DOMMatrix().scale(k));return p;};
const lin=(x0,y0,x1,y1,...s)=>{const v=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([a,b])=>v.addColorStop(a,b));return v;},rad=(x,y,a,b,...s)=>{const v=g.createRadialGradient(x,y,a,x,y,b);s.forEach(([o,q])=>v.addColorStop(o,q));return v;};
// ----- track -----
const wob=(x,y)=>y+Math.sin(x/118+y/90)*17;
const pathOf=(rows,xL,xR,x0)=>{const p=[];let r;rows.forEach((y,i)=>{const right=i%2===0,a=i?(right?xL:xR):x0,b=right?xR:xL;for(let k=0;k<=80;k++)p.push([a+(b-a)*k/80,y]);if(i<rows.length-1){r=(y-rows[i+1])/2;for(let k=1;k<50;k++){const t=Math.PI*k/50;p.push([b+(right?1:-1)*Math.sin(t)*r*.92,y-r+Math.cos(t)*r]);}}});
 p.forEach(q=>{const e=Math.min(1,Math.max(0,Math.min(q[0]-xL+40,xR+40-q[0])/140));q[1]+=(wob(q[0],q[1])-q[1])*e;});const o=[p[0]];let d=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=17-d;while(t<=l){o.push([a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l,Math.atan2(b[1]-a[1],b[0]-a[0])]);t+=17;}d=(d+l)%17;}o[0][2]=0;return o;};
const track=(pts,upto)=>{const near=pts.reduce((b,p,i)=>{const q=Math.hypot(p[0]-upto[0],p[1]-upto[1]);return q<b[0]?[q,i]:b;},[1e9,0])[1];
 g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=9;g.shadowOffsetY=5;pts.forEach(([x,y,a],i)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=i<=near?['#7d4c28','#8b5730','#71431f'][i%3]:['#4b3323','#553a28','#432d1f'][i%3];R(-4.5,-19,9,38,2.5);g.fill();g.restore();});g.restore();
 for(const [lo,hi,A,B,C] of [[near,pts.length-1,'#30241b','#7b6450','#a58d74'],[0,near,'#4d2f0e','#c78f35','#f6d488']])for(const s of [-11,11])for(const [w,col,dy] of [[7,A,1.2],[4.6,B,0],[1.5,C,-1.1]]){g.beginPath();for(let i=lo;i<=hi;i++){const [x,y,a]=pts[i];g[i===lo?'moveTo':'lineTo'](x-Math.sin(a)*s,y+Math.cos(a)*s+dy);}g.lineWidth=w;g.lineCap='round';g.strokeStyle=col;g.stroke();}};
const node=(n,x,y,now,z=108)=>{const k=n===now?'node_now':n<now?'node_done':'node_locked',w=n===now?z*1.28:z;if(n===now){g.fillStyle=rad(x,y,20,w*1.05,[0,'rgba(255,170,60,.75)'],[1,'rgba(255,140,30,0)']);g.fillRect(x-w*1.2,y-w*1.2,w*2.4,w*2.4);}
 pic(I[k],x-w/2,y-w/2,w,w,7);T(String(n),x,y-(n===now?0:z*.09),n===now?z*.42:z*.31,n<=now?'#fff3d4':'#cfc6b6');if(n<now)[-1,0,1].forEach(i=>workshopStars.star(g,x+i*z*.27,y+z*.5+(i?0:4),z*.135));};
const felt=(seam)=>{const base=(y0,y1,a,b,gr)=>{g.save();g.beginPath();g.rect(0,y0,W,y1-y0);g.clip();g.fillStyle=lin(0,y0,0,y1,[0,a],[1,b]);g.fillRect(0,y0,W,y1-y0);g.globalAlpha=.9;g.fillStyle=pat(gr);g.fillRect(0,y0,W,y1-y0);g.restore();};
 base(0,seam+20,'#5b4a33','#6a573c',I.map_grain2);g.save();g.beginPath();g.moveTo(0,seam);for(let x=0;x<=W+20;x+=20)g.lineTo(x,seam+Math.sin(x/170)*12);g.lineTo(W+20,H);g.lineTo(0,H);g.clip();base(seam-20,H,'#2d6347','#24573e',I.map_grain1);g.restore();
 g.save();g.beginPath();for(let x=0;x<=W+20;x+=20)g[x?'lineTo':'moveTo'](x,seam+Math.sin(x/170)*12);g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=8;g.strokeStyle='rgba(20,30,20,.5)';g.lineWidth=5;g.stroke();g.shadowBlur=2;g.translate(0,9);g.setLineDash([13,9]);g.lineWidth=3.2;g.strokeStyle='#e8d6ad';g.stroke();g.restore();
 g.fillStyle=rad(W/2,H*.45,H*.3,Math.max(W,H)*.75,[0,'rgba(0,10,10,0)'],[1,'rgba(0,8,10,.62)']);g.fillRect(0,0,W,H);};
const bench=(y,lip=52)=>{g.save();g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=30;g.shadowOffsetY=-8;g.fillStyle='#6b3d20';g.fillRect(-20,y,W+40,H-y+20);g.restore();g.fillStyle=pat(I.wood,1);g.fillRect(0,y,W,H-y);g.fillStyle=lin(0,y,0,H-lip,[0,'rgba(20,6,0,.55)'],[.25,'rgba(255,190,120,.10)'],[1,'rgba(255,200,130,.22)']);g.fillRect(0,y,W,H-lip-y);
 g.fillStyle=lin(0,H-lip,0,H,[0,'rgba(30,10,2,.45)'],[1,'rgba(12,3,0,.82)']);g.fillRect(0,H-lip,W,lip);g.fillStyle=lin(0,H-lip-3,0,H-lip+4,[0,'#ffe9a8'],[.5,'#c58b2f'],[1,'#6f4413']);g.fillRect(0,H-lip-3,W,6);g.fillStyle='rgba(255,225,170,.35)';g.fillRect(0,y,W,1.5);};
const stand=(i,x,y,w,label,ly,h=w)=>{g.save();g.fillStyle=rad(0,0,0,1,[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']);g.translate(x,y+3);g.scale(w*.62,11);g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();pic(i,x-w/2,y-h,w,h,4);if(label)T(label,x,ly,20,'#ffeec9');};
const play=(n,x,y,w)=>{const h=w*230/762;pic(I.map_play,x-w/2,y-h/2,w,h,8);T('Play Level '+n,x,y-2,w*.1,'#fff3d4');};
const pill=(x,y,w,s,icon)=>{g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=8;g.shadowOffsetY=3;g.fillStyle='rgba(5,28,34,.94)';R(x,y,w,44,22);g.fill();g.restore();g.strokeStyle='#b98a3a';g.lineWidth=1.8;R(x,y,w,44,22);g.stroke();icon(x+25,y+22);T(s,x+(w+34)/2,y+23,25);};
const heart=(x,y)=>pic(I.heart,x-20,y-17,40),coin=(x,y)=>{g.save();g.beginPath();g.arc(x,y,16,0,7);g.clip();g.drawImage(I.map_coin,8,12,48,48,x-17,y-17,34,34);g.restore();};
const top=()=>{g.fillStyle=lin(0,0,0,120,[0,'rgba(0,12,16,.7)'],[1,'rgba(0,12,16,0)']);g.fillRect(0,0,W,120);pic(I.portrait,26,18,up?104:112,undefined,6);pic(I.map_title,W/2-165,14,330,undefined,5);T('Button Bench',W/2-6,96,20,'#fff3d4');g.fillStyle='#ffd65c';g.beginPath();g.moveTo(W/2+72,91);g.lineTo(W/2+88,91);g.lineTo(W/2+80,101);g.fill();const x=W-86;pic(I.map_gear,x+8,18,62,62,5);pill(x-134,26,128,'1250',coin);pill(x-(up?134:246),up?80:26,up?128:102,'5',heart);};
const house=(i,box,x,y,w,name)=>{const [a,b,cw,ch]=box,h=w*ch/cw;g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=14;g.shadowOffsetY=8;g.drawImage(I[i],a,b,cw,ch,x-w/2,y-h,w,h);g.restore();return h;};
const bot=(i,x,feet,h)=>{const k=h/760,w=900*k;g.save();g.fillStyle=rad(0,0,0,1,[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']);g.translate(x+8*k,feet);g.scale(190*k,26*k);g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();g.drawImage(I[i],x-w/2,feet-805*k,w,w);};
const car=(i,x,y,w)=>{const [sx,sy,sw,sh]=CAR;g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=8;g.shadowOffsetY=4;g.drawImage(I[i],sx,sy,sw,sh,x-w/2,y-w*sh/sw,w,w*sh/sw);g.restore();};
const clockAt=(x,y,w,sec,tot)=>{const k=w/550;pic(I.placard,x-w/2,y-w*.2,w,w*.4,8);g.save();g.translate(x,y);g.scale(k*.93,k*.93);g.translate(-511,-322);D.clock(g,{seconds:sec,total:tot});g.restore();};
const wall=()=>{g.fillStyle='#0b3b40';g.fillRect(0,0,W,H);g.globalAlpha=.85;g.fillStyle=pat(I.fabric,.7);g.fillRect(0,0,W,H);g.globalAlpha=1;g.fillStyle=rad(W*.3,H*.2,40,H*.95,[0,'rgba(150,225,205,.30)'],[1,'rgba(0,10,14,.45)']);g.fillRect(0,0,W,H);};
const plate=(x,y,w,h,r=20)=>{g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=12;g.shadowOffsetY=5;g.fillStyle=lin(0,y,0,y+h,[0,'#0f4a4f'],[1,'#08292f']);R(x,y,w,h,r);g.fill();g.restore();g.lineWidth=2.5;g.strokeStyle=lin(0,y,0,y+h,[0,'#f3d28a'],[1,'#8d6126']);R(x,y,w,h,r);g.stroke();};
const tool=(i,x,y,w,n)=>{pic(I.tile,x-w/2,y-w/2,w,w,6);const z=w*.7;pic(I[i],x-z/2,y-z/2,z,z,3);if(n!=null){g.fillStyle=lin(0,y-w*.62,0,y-w*.3,[0,'#ffd65c'],[1,'#f0a020']);g.beginPath();g.arc(x+w*.40,y-w*.40,w*.17,0,7);g.fill();T(String(n),x+w*.40,y-w*.395,w*.2,'#3a2208');}};
const gear=(i,x,y,w,a=1)=>{g.save();g.globalAlpha=a;pic(I[i],x-w/2,y-w/2,w,w,6);g.restore();};
const CAR=[386, 490, 190, 150],NOW=9,ST1=[282,163,507,410],ST2=[575,55,470,385];
const sign=(s,x,y,z)=>T(s,x,y,z,'#fff3d4');
const drawMap=()=>{
 if(!up){felt(452);const rows=[720,545,365,195],xs=[330,515,700,885,1070],P=pathOf(rows,215,1160,150);{const i=P.findIndex(p=>p[1]<230&&p[0]<455);P.length=i;}track(P,[xs[1],545]);const x3=[455,612,768,922,1075];
  const at=n=>n<=5?[xs[n-1],720]:n<=10?[xs[10-n]+0,545]:n<=15?[x3[n-11],365]:[xs[20-n],195];
  pic(I.map_blocks,1205,610,150,undefined,4);pic(I.toy_button,52,470,74,undefined,5);pic(I.map_spools,40,175,100,undefined,5);pic(I.gear_a,1262,215,84,undefined,5);
  for(let n=1;n<=20;n++)if(n!==11&&n!==20){const [x,y]=at(n);node(n,x,wob(x,y),NOW,96);}
  let h=house('st1',ST1,150,742,232);sign('Button Bench',150,742-h*.675,16.5);h=house('st2',ST2,270,400,250);sign('Spool Street',270,400-h*.48,18);node(11,455,wob(455,365),NOW,96);
  car('bot_car1',xs[1]+92,574,104);bot('bot_stand',xs[1]-92,588,150);top();
  bench(828,56);const by=952,ly=1005;[['event','Christmas'],['hunt','Toy hunt'],['shelf','Bookcase'],['gift','Gift'],['love','Love']].forEach(([i,l],k)=>stand(I[i],96+k*150,by,104,l,ly));play(9,1105,925,470);
 }else{felt(752);const rows=[1000,840,670,500,335,172],xs=[262,412,562,712,862],x3=[392,512,632,750,868],P=pathOf(rows,225,872,130);const at=n=>{const r=Math.floor((n-1)/5),k=(n-1)%5;return [r===2?x3[k]:r%2?xs[4-k]:xs[k],rows[r]];};track(P,at(9));
  pic(I.map_blocks,884,560,130,undefined,4);pic(I.toy_button,30,752,70,undefined,5);pic(I.map_spools,30,330,92,undefined,5);
  for(let n=1;n<=29;n++)if(n!==11){const [x,y]=at(n);node(n,x,wob(x,y),NOW,90);}
  let h=house('st1',ST1,116,1032,184);sign('Button Bench',116,1032-h*.675,13);h=house('st2',ST2,232,704,215);sign('Spool Street',232,704-h*.48,15.5);node(11,392,wob(392,670),NOW,90);
  bot('bot_stand',xs[1]-76,884,128);car('bot_car1',xs[1]+80,860,88);top();
  bench(1100,56);[['event','Christmas'],['hunt','Toy hunt'],['shelf','Bookcase'],['gift','Gift'],['love','Love']].forEach(([i,l],k)=>stand(I[i],126+k*195,1212,100,l,1234));play(9,516,1306,410);}
};
const drawLevel=()=>{wall();
 if(!up){gear('gear_d',30,560,150,.8);gear('gear_a',118,650,96,.8);bench(872,46);const b=920;g.save();g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=40;g.shadowOffsetY=14;g.drawImage(I.board,W-b*1.003-26,42,b*1.003,b);g.restore();
  pic(I.ui_round,22,20,66,66,5);plate(102,20,240,66);T('Level 37',222,44,30);T('BUTTON BENCH',222,71,14,'#ffd65c');pic(I.map_gear,356,20,66,66,5);
  clockAt(222,188,400,75,90);plate(82,284,280,46,23);T('Moves 12',148,308,21,'#fff3d4');[0,1,2].forEach(i=>workshopStars.star(g,250+i*38,307,16));
  bot('bot_stand',215,838,480);const t=['freezeIcon','hammer','sand','restartIcon'];t.forEach((i,k)=>tool(i,66+k*103,934,92,k<3?3:null));
 }else{bench(1216,40);bot('bot_stand',178,352,330);const b=870;pic(I.ui_round,W-160,20,62,62,5);pic(I.map_gear,W-88,20,62,62,5);plate(340,20,500,62);T('Level 37',440,52,30);T('Moves 12',610,52,21,'#fff3d4');[0,1,2].forEach(i=>workshopStars.star(g,730+i*36,51,15));clockAt(610,200,500,75,90);
  g.save();g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=40;g.shadowOffsetY=14;g.drawImage(I.board,W/2-b/2,334,b,b/1.003);g.restore();['freezeIcon','hammer','sand','restartIcon'].forEach((i,k)=>tool(i,W/2+(k-1.5)*190,1284,122,k<3?3:null));}
};
const HD=['robot_body','robot_eye_l','robot_eye_r','robot_brow_l','robot_brow_r','robot_top','robot_side'];for(const n of HD)I[n]=await load('/mock/art/'+n+'.webp');
const free=(q,k,b,f)=>f(q),RB=workshopRobot,watch=RB.pose('watching',900,.1,[.35,.8],false),joy={...RB.pose('won',230,0,null,false)};
const station=(cx,cy,k,sec,tot)=>{g.save();g.translate(cx,cy);g.scale(k,k);g.translate(-511,-322);if(which!=='smallwin')RB.back(g,I,watch,free);g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=28*k;g.shadowOffsetY=14*k;g.drawImage(I.placard,235,210,550,220);g.restore();D.clock(g,{seconds:sec,total:tot});if(which!=='smallwin')RB.front(g,I,watch);g.restore();};
const boardAt=(x,y,b)=>{g.save();g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=40;g.shadowOffsetY=14;g.drawImage(I.board,x,y,b,b/1.003);g.restore();};
const small=()=>{wall();const t=['freezeIcon','hammer','sand','restartIcon'];
 if(!up){bench(886,40);pic(I.ui_round,22,20,66,66,5);plate(102,20,250,66);T('Level 37',227,44,30);T('BUTTON BENCH',227,71,14,'#ffd65c');pic(I.map_gear,366,20,66,66,5);
  station(200,288,.665,75,90);plate(75,392,280,46,23);T('Moves 12',141,416,21,'#fff3d4');[0,1,2].forEach(i=>workshopStars.star(g,243+i*38,415,16));boardAt(W-932,42,912);
  g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=16;g.shadowOffsetY=9;g.fillStyle='#6b3d20';g.fillRect(-10,664,436,24);g.restore();g.fillStyle=pat(I.wood,1);g.fillRect(0,664,426,24);g.fillStyle=lin(0,664,0,688,[0,'rgba(255,214,150,.35)'],[1,'rgba(20,6,0,.5)']);g.fillRect(0,664,426,24);
  t.forEach((i,k)=>tool(i,115+(k%2)*200,(k<2?584:812),160,k<3?3:null));
 }else{bench(1216,40);pic(I.ui_round,22,20,70,70,5);plate(22,108,214,66);T('Level 37',129,132,29);T('BUTTON BENCH',129,159,13.5,'#ffd65c');plate(22,192,214,50,25);T('Moves 12',129,218,22);pic(I.map_gear,W-92,20,70,70,5);[0,1,2].forEach(i=>workshopStars.star(g,W-140+i*42,218,18));
  station(505,226,.90,75,90);boardAt(W/2-437,336,874);t.forEach((i,k)=>tool(i,W/2+(k-1.5)*190,1284,122,k<3?3:null));}
};
if(which==='smallwide'||which==='smalltall'){small();return true;}
if(which==='smallwin'){small();g.fillStyle='rgba(0,10,14,.72)';g.fillRect(0,0,W,H);const w=820,h=770,x=(W-w)/2,y=196,m=W/2;
 const p={...joy,sideY:-84,sideX:50,sideA:-.35,topY:-2,lookX:0,lookY:-.3,mouth:1};const rk=.95;const seat=f=>{g.save();g.translate(x+w-170,y);g.scale(rk,rk);g.translate(-745,-229);f();g.restore();};
 seat(()=>RB.back(g,I,p,free));
 g.save();g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=60;g.shadowOffsetY=20;g.fillStyle=lin(0,y,0,y+h,[0,'#16646a'],[1,'#07282e']);R(x,y,w,h,44);g.fill();g.restore();g.lineWidth=6;g.strokeStyle=lin(0,y,0,y+h,[0,'#ffe9a8'],[.5,'#c58b2f'],[1,'#7a4c17']);R(x,y,w,h,44);g.stroke();seat(()=>RB.front(g,I,p));
 [0,1,2].forEach(i=>workshopStars.star(g,m+(i-1)*170,y+(i===1?112:130),i===1?82:68));T('Level 37 complete!',m,y+254,56);T('0:48 left on the clock',m,y+308,27,'#ffe7b0');
 pic(I.coins,m-256,y+350,124,undefined,5);T('+75',m-194,y+462,31,'#ffe27a');pic(I.hunt,m-56,y+342,112,112,5);T('Toy hunt',m,y+474,22,'#ffe7b0');pic(I.wheel,m+136,y+342,112,112,5);T('Wheel spin',m+192,y+474,22,'#ffe7b0');
 const bar=(yy,col,l,v,f)=>{g.fillStyle=col;R(m-320,yy,640,54,27);g.fill();g.strokeStyle='rgba(255,220,150,.55)';g.lineWidth=2;g.stroke();T(l,m-290,yy+28,23,'#fff3d4','left');g.fillStyle='rgba(0,0,0,.45)';R(m-20,yy+18,220,18,9);g.fill();g.fillStyle='#ffd65c';R(m-20,yy+18,220*f,18,9);g.fill();T(v,m+260,yy+28,23);};bar(y+504,'#1c5a3a','Christmas Week','27/45',.6);bar(y+570,'#7a1d24','+3 candy canes','18/20',.9);
 const btn=(bx,bw,l,a,b2)=>{g.fillStyle=lin(0,y+650,0,y+736,[0,a],[1,b2]);R(bx,y+650,bw,86,28);g.fill();g.lineWidth=3;g.strokeStyle='#ffe29a';g.stroke();T(l,bx+bw/2,y+694,33);};btn(m-320,200,'Replay','#1a6468','#0c3a40');btn(m-100,420,'Next level','#ffae3a','#e27408');return true;}
const FILM={base:null};
if(which==='film'){wall();gear('gear_d',30,560,150,.8);gear('gear_a',118,650,96,.8);bench(872,46);pic(I.ui_round,22,20,66,66,5);plate(102,20,240,66);T('Level 37',222,44,30);T('BUTTON BENCH',222,71,14,'#ffd65c');pic(I.map_gear,356,20,66,66,5);plate(82,284,280,46,23);[0,1,2].forEach(i=>workshopStars.star(g,250+i*38,307,16));['freezeIcon','hammer','sand','restartIcon'].forEach((i,k)=>tool(i,66+k*103,934,92,k<3?3:null));
 const base=document.createElement('canvas');base.width=c.width;base.height=c.height;base.getContext('2d').drawImage(c,0,0);const m=document.createElement('canvas');m.width=m.height=1840;const q=m.getContext('2d');
 const SAY=[[0,'He looks around, breathes and blinks while she thinks'],[2.6,'He follows her block with his eyes and points the way'],[5.5,'A block is out: he jumps and throws his arms up'],[7.9,'Tap him and he giggles'],[10.3,'Time is running out: hands up, eyes on the clock'],[13.3,'Level won: he dances']];
 window.film=async i=>{const t=i/20,b=t<10.3?'a'+String(Math.max(0,Math.min(62,Math.round((t-3.4)*20)))).padStart(3,'0'):'z'+String(Math.max(0,Math.min(26,Math.round((t-12.1)*20)))).padStart(3,'0');
  const [board,r]=await Promise.all([load('/mock/b/'+b+'.png'),load('/mock/f/'+String(i).padStart(4,'0')+'.png')]);g.setTransform(1,0,0,1,0,0);g.drawImage(base,0,0);g.scale(2,2);
  const left=t<10.3?76.2-t:Math.max(6.2,9.95-(t-10.3)*1.25),sec=Math.ceil(left);const k=400/550;pic(I.placard,222-200,188-80,400,160,8);g.save();g.translate(222,188);g.scale(k*.93,k*.93);g.translate(-511,-322);D.clock(g,{seconds:sec,left:left*1000,total:90,now:t*1000});g.restore();
  T('Moves '+(t<5?2:t<10.3?3:t<13?20:21),148,308,21,'#fff3d4');
  q.globalCompositeOperation='copy';q.fillStyle='#000';D.round(q,14,14,1812,1812,170);q.fill();q.globalCompositeOperation='source-in';q.drawImage(board,0,0,1840,1840);q.globalCompositeOperation='source-over';
  g.save();g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=40;g.shadowOffsetY=14;g.drawImage(m,W-920-28,42,920,920);g.restore();
  g.save();g.fillStyle=rad(0,0,0,1,[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']);g.translate(218,838);g.scale(120,17);g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();g.drawImage(r,215-305,838-542,610,610);
  const u=(t-8.05)/.6;if(u>0&&u<1){g.strokeStyle='rgba(255,255,255,'+(1-u)+')';g.lineWidth=7;g.beginPath();g.arc(232,520,20+70*u,0,7);g.stroke();g.fillStyle='rgba(255,255,255,'+.45*(1-u)+')';g.beginPath();g.arc(232,520,26,0,7);g.fill();}
  let j=SAY.length-1;while(SAY[j][0]>t)j--;g.globalAlpha=Math.min(1,(t-SAY[j][0])/.25+.05);T(SAY[j][1],W/2,1010,27,'#ffeec9');g.globalAlpha=1;};return true;}
const drawWin=()=>{drawLevel();g.fillStyle='rgba(0,10,14,.72)';g.fillRect(0,0,W,H);const x=138,y=130,w=1100,h=770;g.save();g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=60;g.shadowOffsetY=20;g.fillStyle=lin(0,y,0,y+h,[0,'#16646a'],[1,'#07282e']);R(x,y,w,h,44);g.fill();g.restore();
 g.save();R(x,y,w,h,44);g.clip();g.beginPath();g.rect(x,y,470,h);g.clip();g.fillStyle=lin(0,y,0,y+h,[0,'#ffcf5a'],[1,'#e9791c']);g.fillRect(x,y,470,h);g.translate(x+235,y+400);g.fillStyle='rgba(255,246,205,.38)';for(let i=0;i<14;i++){const a=i*Math.PI/7;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a-.11)*900,Math.sin(a-.11)*900);g.lineTo(Math.cos(a+.11)*900,Math.sin(a+.11)*900);g.fill();}g.restore();
 g.save();R(x,y,w,h,44);g.clip();g.beginPath();g.rect(x,y,470,h);g.clip();g.fillStyle=pat(I.wood,1);g.fillRect(x,y+660,470,h);g.fillStyle='rgba(20,6,0,.25)';g.fillRect(x,y+660,470,h);g.restore();bot('bot_win',x+235,y+712,600);
 g.lineWidth=6;g.strokeStyle=lin(0,y,0,y+h,[0,'#ffe9a8'],[.5,'#c58b2f'],[1,'#7a4c17']);R(x,y,w,h,44);g.stroke();g.beginPath();g.moveTo(x+470,y+4);g.lineTo(x+470,y+h-4);g.lineWidth=5;g.stroke();
 const m=x+470+315;[0,1,2].forEach(i=>workshopStars.star(g,m+(i-1)*150,y+(i===1?98:116),i===1?74:62));T('Level 37 complete!',m,y+232,50);T('0:48 left on the clock',m,y+284,25,'#ffe7b0');
 pic(I.coins,m-200,y+322,112,undefined,5);T('+75',m-142,y+424,30,'#ffe27a');pic(I.hunt,m-54,y+316,100,100,5);T('Toy hunt',m-4,y+440,20,'#ffe7b0');pic(I.wheel,m+92,y+316,104,104,5);T('Wheel spin',m+144,y+440,20,'#ffe7b0');
 const bar=(yy,col,label,v,f)=>{g.fillStyle=col;R(m-250,yy,500,54,27);g.fill();g.strokeStyle='rgba(255,220,150,.55)';g.lineWidth=2;g.stroke();T(label,m-222,yy+28,21,'#fff3d4','left');g.fillStyle='rgba(0,0,0,.45)';R(m-10,yy+18,160,18,9);g.fill();g.fillStyle='#ffd65c';R(m-10,yy+18,160*f,18,9);g.fill();T(v,m+200,yy+28,21);};bar(y+478,'#1c5a3a','Christmas Week','27/45',.6);bar(y+546,'#7a1d24','+3 candy canes','18/20',.9);
 const btn=(bx,bw,s,a,b2)=>{g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=10;g.shadowOffsetY=6;g.fillStyle=lin(0,y+638,0,y+724,[0,a],[1,b2]);R(bx,y+638,bw,86,28);g.fill();g.restore();g.lineWidth=3;g.strokeStyle='#ffe29a';R(bx,y+638,bw,86,28);g.stroke();T(s,bx+bw/2,y+682,31);};btn(m-262,170,'Replay','#1a6468','#0c3a40');btn(m-76,338,'Next level','#ffae3a','#e27408');};
({mapwide:drawMap,maptall:drawMap,levelwide:drawLevel,leveltall:drawLevel,winwide:drawWin})[which]();return true;}
