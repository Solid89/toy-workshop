const kit=require('/home/user/tw35/repo/tests/browser/kit.js'),fs=require('fs');
(async()=>{const o=await kit.open({w:390,h:844,date:'2026-12-23T12:00:00',save:kit.saved(3,s=>{s.love.day='2026-12-23';s.daily.day='2026-12-23';},'2026-12-23T12:00:00')});await o.start();await o.p.waitForTimeout(800);
await o.p.evaluate(()=>{const D=workshopDraw,c=document.createElement('canvas');c.width=1024;c.height=1360;const g=c.getContext('2d'),S=96,X=512-3.5*S,Y=250,T=(s,x,y,z,col='#fff3d4',a='center')=>D.text(g,s,x,y,z,col,800,a),R=(x,y,w,h,r)=>D.round(g,x,y,w,h,r);
// an irregular board: 1 = floor
const MAP=['0011100','1111111','1111111','0111110','0111110','1111111','1111111','1101011','1111111'];
const on=(c,r)=>MAP[r]?.[c]==='1';const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const bd=(side,at,start)=>{const b={s:S,w:7*S,h:9*S,x:X,y:Y};if(side==='left')b.x=X+at*S;if(side==='right')b.x=X+at*S-7*S;if(side==='top')b.y=Y+at*S;if(side==='bottom')b.y=Y+at*S-9*S;return b;};
const G=[{color:'red',side:'right',at:7,start:1,span:2},{color:'blue',side:'left',at:0,start:5,span:2},{color:'green',side:'top',at:0,start:2,span:3},{color:'yellow',side:'left',at:0,start:1,span:2},{color:'purple',side:'right',at:7,start:5,span:2},{color:'green',side:'bottom',at:9,start:4,span:3}];
const rect=(w,h)=>{const a=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)a.push([x,y]);return a;};
const block=(col,cells,x,y,extra={},state={})=>D.piece(g,{color:col,...extra},cells,S,X+x*S,Y+y*S,state);
const rainbow=(cells,x,y,t)=>{const b=D.block(cells,'yellow',S),tc=document.createElement('canvas');tc.width=b.c.width;tc.height=b.c.height;const q=tc.getContext('2d');q.drawImage(b.c,0,0);q.globalCompositeOperation='source-atop';q.globalAlpha=.78;const w=70,cols=['#ff3b30','#ff9f0a','#ffd60a','#30d158','#0a84ff','#bf5af2'];q.save();q.translate(tc.width/2,tc.height/2);q.rotate(-.7);for(let i=-12;i<13;i++){q.fillStyle=cols[((i%6)+6)%6];q.fillRect(i*w+(t*140)%(w*6)-w*3,-600,w+1,1200);}q.restore();q.globalCompositeOperation='destination-in';q.drawImage(b.c,0,0);g.drawImage(tc,X+x*S-b.M,Y+y*S-b.M);
 const u=(t*.8)%1;g.save();g.globalAlpha=Math.sin(u*Math.PI)*.8;workshopStars.star(g,X+x*S+30+u*70,Y+y*S+28,11);g.restore();};
const shutter=(gt,k)=>{ // resting: a brass grille slides across, with a turning arrow
 if(k<=0)return;const b=bd(gt.side,gt.at,gt.start),up=gt.side==='left'||gt.side==='right',len=gt.span*S,x=up?(gt.side==='left'?b.x-58:b.x+b.w+2):b.x+gt.start*S,y=up?b.y+gt.start*S:(gt.side==='top'?b.y-58:b.y+b.h+2),w=up?56:len,h=up?len:56;
 g.save();R(x,y,w,h,14);g.clip();const off=(1-k)*(up?h:w);g.translate(up?0:-off,up?-off:0);g.fillStyle='#2a1c10';g.fillRect(x,y,w,h);for(let i=4;i<(up?h:w);i+=24){const v=g.createLinearGradient(0,y+i,0,y+i+18);const hz=up;g.fillStyle='#c99a45';if(hz){R(x+4,y+i,w-8,17,5);}else{R(x+i,y+4,17,h-8,5);}g.fill();g.fillStyle='rgba(255,240,190,.55)';if(hz)g.fillRect(x+7,y+i+3,w-14,3);else g.fillRect(x+i+3,y+7,3,h-14);}g.restore();
 if(k>.9){const cx=x+w/2,cy=y+h/2;g.fillStyle='#123d42';g.beginPath();g.arc(cx,cy,27,0,7);g.fill();g.lineWidth=4;g.strokeStyle='#ffd88a';g.stroke();g.strokeStyle=D.PAINT[gt.color];g.lineWidth=6;g.lineCap='round';g.beginPath();g.arc(cx,cy,14,.7,5.6);g.stroke();g.fillStyle=D.PAINT[gt.color];g.beginPath();g.moveTo(cx+19,cy-13);g.lineTo(cx+19,cy+5);g.lineTo(cx+3,cy-3);g.fill();}};
const done=(gt)=>{ // finished: sewn shut with leather and a tick
 const b=bd(gt.side,gt.at,gt.start),up=gt.side==='left'||gt.side==='right',len=gt.span*S,x=up?(gt.side==='left'?b.x-58:b.x+b.w+2):b.x+gt.start*S,y=up?b.y+gt.start*S:(gt.side==='top'?b.y-58:b.y+b.h+2),w=up?56:len,h=up?len:56;
 g.fillStyle='#0d4a4c';R(x,y,w,h,14);g.fill();g.setLineDash([9,8]);g.lineWidth=3;g.strokeStyle='#d9b777';R(x+7,y+7,w-14,h-14,9);g.stroke();g.setLineDash([]);g.strokeStyle='#e8d9b0';g.lineWidth=7;g.lineCap='round';const cx=x+w/2,cy=y+h/2;g.beginPath();g.moveTo(cx-13,cy);g.lineTo(cx-3,cy+11);g.lineTo(cx+15,cy-11);g.stroke();};
const bomb=(x,y,n,t)=>{g.save();g.translate(x,y);const p=n<4?1+.06*Math.sin(t*14):1;g.scale(p,p);g.fillStyle='#14161f';g.beginPath();g.arc(0,6,32,0,7);g.fill();g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.arc(-11,-6,9,0,7);g.fill();g.fillStyle='#8a8f9c';R(-10,-34,20,14,4);g.fill();g.strokeStyle='#d9b777';g.lineWidth=5;g.beginPath();g.moveTo(0,-34);g.quadraticCurveTo(10,-54,24,-46);g.stroke();for(let i=0;i<7;i++){const a=i*.9+t*9;g.strokeStyle=i%2?'#ffd60a':'#ff6a2a';g.lineWidth=3;g.beginPath();g.moveTo(24,-46);g.lineTo(24+Math.cos(a)*14,-46+Math.sin(a)*14);g.stroke();}T(String(n),0,8,30,n<4?'#ff8a70':'#fff');g.restore();};
window.frame=t=>{g.fillStyle='#0b3b40';g.fillRect(0,0,1024,1360);const bg=g.createRadialGradient(512,500,80,512,600,900);bg.addColorStop(0,'rgba(90,170,160,.25)');bg.addColorStop(1,'rgba(0,8,10,.6)');g.fillStyle=bg;g.fillRect(0,0,1024,1360);
 T('Mock-up · not in the game yet',512,44,26,'#9fc9c0');T('Level 120',512,100,46);
 [0,1,2].forEach(i=>workshopStars.star(g,462+i*50,152,19));
 // rim round the odd shape
 const cells=[];MAP.forEach((s,r)=>[...s].forEach((v,c)=>{if(v==='1')cells.push([c,r]);}));
 g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=26;g.shadowOffsetY=12;g.fillStyle='#13686a';for(const [c,r] of cells){R(X+c*S-26,Y+r*S-26,S+52,S+52,36);g.fill();}g.restore();
 g.fillStyle='#0a4648';for(const [c,r] of cells){R(X+c*S-9,Y+r*S-9,S+18,S+18,16);g.fill();}
 for(const [c,r] of cells)g.drawImage(D.tile(S),X+c*S,Y+r*S,S,S);
 for(const gt of G){const b=bd(gt.side,gt.at,gt.start);D.gateFloor(g,gt,b);D.gateLip(g,gt,b);}
 done(G[3]);                                   // yellow left: none left for it
 // timeline
 const red=ease((t-1.6)/1.1),blue=ease((t-4.4)/1.1),move=ease((t-6.2)/.9),lift=ease((t-7.4)/1.6);
 const shut=ease((t-2.6)/.4)*(1-ease((t-5.5)/.4)),shut2=ease((t-5.5)/.4);
 // lower platform: once its blocks are gone it sinks in shadow and comes back up with new ones
 const PX=X+1*S,PY=Y+5*S,PW=5*S,PH=2*S;
 if(t>6.9&&t<9.2){g.fillStyle='#031a1c';R(PX+4,PY+4,PW-8,PH-8,14);g.fill();g.strokeStyle='#ffd88a';g.lineWidth=4;g.setLineDash([14,10]);R(PX+4,PY+4,PW-8,PH-8,14);g.stroke();g.setLineDash([]);}
 if(t>7.4){g.save();g.beginPath();g.rect(PX,PY-20,PW,PH+20);g.clip();g.translate(0,(1-lift)*PH);if(t<9.2){g.fillStyle='#14585a';R(PX+4,PY+4,PW-8,PH-8,14);g.fill();}
   block('red',rect(2,1),1,5);block('green',[[0,0],[1,0],[1,1]],3,5);block('purple',rect(1,2),5,5);block('green',rect(2,1),1,6);g.restore();
   if(t<9.2){g.fillStyle='#ffd88a';for(let i=0;i<3;i++){const ax=PX+PW*(.25+i*.25),ay=PY+PH+22-((t*60)%24);g.beginPath();g.moveTo(ax-16,ay+14);g.lineTo(ax,ay-4);g.lineTo(ax+16,ay+14);g.fill();}}}
 // blocks
 if(red<1){g.save();g.beginPath();g.rect(0,0,X+7*S+4,1360);g.clip();block('red',rect(1,2),6+red*1.4,1);g.restore();}
 if(blue<1){g.save();g.beginPath();g.rect(X-4,0,1024,1360);g.clip();block('blue',rect(2,2),1-blue*3.2,5);g.restore();}
 if(move<1){g.globalAlpha=1-move;block('purple',rect(2,1),3+move*3,6);block('purple',rect(1,1),5,5);g.globalAlpha=1;}
 block('green',rect(3,1),2,1);block('red',[[0,0],[0,1],[1,1]],0,1);
 block('blue',rect(2,1),4,2,{inner:'green'});           // outer blue layer, yellow inside
 rainbow([[0,0],[1,0],[1,1]],1,3,t);
 block('green',rect(1,2),4,3);const n=Math.max(1,12-Math.floor(t/1.2));block('red',rect(1,2),5,3);bomb(X+5.5*S,Y+4*S,n,t);
 block('red',rect(2,1),0,7,{movement:'horizontal'});block('red',rect(2,1),5,7);block('green',[[0,0],[1,0],[2,0]],0,8);block('blue',rect(2,1),5,8);block('purple',rect(1,2),3,7);
 shutter(G[0],shut);shutter(G[1],shut2);
 // what is happening
 const say=t<1.6?'One exit is sewn shut: no yellow left for it':t<4.4?'Red goes out, and its exit rests':t<6.2?'Another colour goes out: red opens, blue rests':t<7.4?'Clear the middle floor…':'…and the platform lifts more blocks';
 g.fillStyle='rgba(4,24,28,.9)';R(72,1170,880,70,35);g.fill();T(say,512,1206,32);
 // key
 g.save();g.translate(0,1260);const kx=[150,430,720];G[0]&&(()=>{g.fillStyle='#c99a45';for(let i=0;i<4;i++){R(kx[0]-95,i*14,48,10,3);g.fill();}T('Resting',kx[0]-35,20,28,'#fff3d4','left');T('opens again',kx[0]-35,52,22,'#9fc9c0','left');g.fillStyle='#0d4a4c';R(kx[1]-70,0,48,54,10);g.fill();g.setLineDash([7,6]);g.strokeStyle='#d9b777';g.lineWidth=3;R(kx[1]-64,6,36,42,7);g.stroke();g.setLineDash([]);T('Finished',kx[1]-8,20,28,'#fff3d4','left');T('stays shut',kx[1]-8,52,22,'#9fc9c0','left');bomb(kx[2]-35,28,3,t);T('Bomb',kx[2]+15,20,28,'#fff3d4','left');T('at 0: lose a star',kx[2]+15,52,22,'#9fc9c0','left');})();g.restore();
 return c.toDataURL('image/jpeg',.9);};});
const N=132;for(let i=0;i<N;i++){const u=await o.p.evaluate(t=>frame(t),i/12);fs.writeFileSync(__dirname+`/f/${String(i).padStart(3,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'));}
console.log(o.errors);await o.close();process.exit()})();
