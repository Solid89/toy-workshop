// Mock-up only (not in the game): an exit that eats its block. node docs/mech-mock/eat.cjs <frames folder>
const kit=require('../../tests/browser/kit.js'),fs=require('fs'),out=process.argv[2];
(async()=>{const o=await kit.open({date:'2026-08-20T12:00:00',save:kit.saved(3)});await o.press('Play level');await o.p.waitForTimeout(600);
await o.p.evaluate(()=>{const D=workshopDraw,c=document.createElement('canvas');c.width=900;c.height=640;const g=c.getContext('2d'),S=120,EDGE=640,Y=230,
 clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v);},R=(x,y,w,h,r)=>D.round(g,x,y,w,h,r);
 // half a mouth: a jaw in the exit's colour with cream teeth; dir 1 = top jaw
 const jaw=(cy,dir,open,puff)=>{g.save();g.translate(EDGE+46,cy-dir*(open*92));g.rotate(dir*open*.38);const w=92+puff*16,h=112+puff*8;
   g.fillStyle=D.PAINT.red;R(-w/2,dir>0?-h:0,w,h,34);g.fill();g.fillStyle='rgba(255,255,255,.28)';R(-w/2+10,dir>0?-h+10:h-26,w-20,14,7);g.fill();
   g.fillStyle='#fff6e0';for(let i=0;i<3;i++){const x=-w/2+10+i*(w-20)/3,t=(w-20)/3;g.beginPath();g.moveTo(x,0);g.lineTo(x+t,0);g.lineTo(x+t/2,dir*26*clamp(open*4+.15));g.fill();}
   g.restore();};
 const crumbs=(t,t0)=>{const u=(t-t0)/.7;if(u<0||u>1)return;for(let i=0;i<9;i++){const a=2.2+i*.26,v=150+((i*47)%90);g.globalAlpha=1-u;g.fillStyle=D.PAINT.red;g.beginPath();g.arc(EDGE+Math.cos(a)*v*u,Y+S/2+Math.sin(a*2.3)*v*u*.7+220*u*u,11-(i%3)*2,0,7);g.fill();}g.globalAlpha=1;};
 window.frame=t=>{g.fillStyle='#06292b';g.fillRect(0,0,900,640);const tile=D.tile(S,false);for(let y=0;y<3;y++)for(let x=0;x<5;x++)g.drawImage(tile,EDGE-(x+1)*S,Y-S+y*S,S,S);
   const slide=ease((t-.5)/.8),bite=ease((t-1.15)/.65),x=EDGE-4*S+slide*2*S+bite*2.3*S;
   const opening=ease((t-.7)/.45),snap1=ease((t-1.75)/.1),chew=t>1.85&&t<2.7?Math.abs(Math.sin((t-1.85)*11))*.28:0,open=Math.max(opening*(1-snap1),chew);
   const gulp=Math.sin(Math.PI*clamp((t-2.75)/.45)),shake=t>1.78&&t<1.98?Math.sin(t*90)*6:0;
   g.save();g.beginPath();g.rect(0,0,EDGE+40,640);g.clip();if(bite<1)D.piece(g,{color:'red'},[[0,0],[1,0]],S,x,Y,{});g.restore();
   g.save();g.translate(shake,0);if(open<.02&&t<.7){g.fillStyle=D.PAINT.red;R(EDGE+8,Y-4,56,S+8,18);g.fill();}else{jaw(Y+S/2,1,open,gulp);jaw(Y+S/2,-1,open,gulp);}
   // eyes pop up while it eats
   const eyes=ease((t-.75)/.25)*(1-ease((t-3.3)/.3));if(eyes>0){for(const dx of [-24,24]){const ex=EDGE+46+dx,ey=Y+S/2-118-open*120-gulp*6;g.fillStyle='#fff';g.beginPath();g.arc(ex,ey,21*eyes,0,7);g.fill();g.fillStyle='#14161f';g.beginPath();g.arc(ex-(t<1.8?7:0),ey+(t>2.8?0:4),t>2.8&&t<3.3?2:10*eyes,0,7);g.fill();}}
   g.restore();crumbs(t,1.8);crumbs(t,2.15);
   if(t>2.95&&t<3.6){const u=(t-2.95)/.65;g.globalAlpha=1-u;D.text(g,'gulp!',EDGE-90-u*30,Y-40-u*60,56,'#ffd65c',800,'center');g.globalAlpha=1;}
   D.text(g,'Mock-up: the exit eats the block',450,60,36,'#fbefd2',800,'center');return c.toDataURL('image/jpeg',.92);};});
for(let i=0;i<120;i++){const u=await o.p.evaluate(t=>frame(t),i/30);fs.writeFileSync(`${out}/${String(i).padStart(3,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'));}
console.log(o.errors.join()||'ok');await o.close();process.exit()})();
