/* Presentation only: the session has already awarded the exact time.
   The renderer never reads or spends inventory and never changes the clock. */
const workshopSand=(()=>{
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  function transferFrame(t,from,to,scale=1.25){
    t=clamp(t);
    const lift=ease(t/.34),back=ease((t-.76)/.24),travel=lift*(1-back);
    const size=from.size*(1+(scale-1)*travel),angle=124*travel;
    const x=lerp(from.x,lerp(from.x,to.x,.72)+from.size*.44,travel);
    const y=lerp(from.y,to.y+from.size*1.28,travel)-Math.sin(Math.PI*lift)*from.size*.22*(1-back);
    // The upper cap of the original hourglass becomes its pouring side after tilting.
    const rad=angle*Math.PI/180,source={x:x+Math.sin(rad)*size*.32,y:y-Math.cos(rad)*size*.32};
    const flow=clamp((t-.18)/.15)*(1-clamp((t-.72)/.16));
    const bend={x:lerp(source.x,to.x,.55)-size*.34,y:lerp(source.y,to.y,.52)-size*.30};
    const grains=[];
    for(let i=0;i<24;i++){
      const u=(t*3.2+i/24)%1,v=1-u,spread=Math.sin(Math.PI*u)*size*.10;
      grains.push({x:v*v*source.x+2*v*u*bend.x+u*u*to.x+Math.sin(i*2.4)*spread,
        y:v*v*source.y+2*v*u*bend.y+u*u*to.y+Math.cos(i*1.7)*spread*.5,
        r:1.1+(i%4)*.38,opacity:flow*(.45+.55*Math.sin(Math.PI*u))});
    }
    return {x,y,size,angle,source,bend,to,flow,grains};
  }
  function animate({root,flight,icon,stream,button,receiver,add,duration,scale=1.25,raf,caf,now,done}){
    let frame=null,finished=false;
    function finish(){
      if(finished)return;finished=true;
      if(frame!==null)caf?.(frame);
      root.dataset.sandFlight='false';flight.dataset.active='false';stream.dataset.active='false';stream.replaceChildren();done();
    }
    if(!raf||!Number.isFinite(duration)||duration<=0||!button.children[0]?.getBoundingClientRect||!receiver.getBoundingClientRect){finish();return finish;}
    const b=button.children[0].getBoundingClientRect(),r=receiver.getBoundingClientRect();
    if(!(b.width>0&&b.height>0&&r.width>0&&r.height>0)){finish();return finish;}
    const from={x:b.x+b.width/2,y:b.y+b.height/2,size:Math.min(b.width,b.height)};
    // Deliver to the lower-left ring, not the countdown glyphs.
    const to={x:r.x+r.width*.26,y:r.y+r.height*.76};
    const path=add(stream,'path',{fill:'none',stroke:'var(--sand-gold)','stroke-width':3.5,'stroke-linecap':'round',opacity:0});
    const ring=add(stream,'circle',{cx:to.x,cy:to.y,r:6,stroke:'var(--sand-light)','stroke-width':2,fill:'none',opacity:0});
    const grains=Array.from({length:24},(_,i)=>add(stream,'circle',{fill:i%3===0?'var(--sand-light)':'var(--sand-gold)',opacity:0}));
    const start=now();
    function paint(t){
      const p=transferFrame(t,from,to,scale);
      flight.style.width=p.size+'px';flight.style.height=p.size+'px';
      flight.style.transform='translate('+(p.x-p.size/2)+'px,'+(p.y-p.size/2)+'px) rotate('+p.angle+'deg)';
      path.setAttribute('d',`M${p.source.x} ${p.source.y} Q${p.bend.x} ${p.bend.y} ${p.to.x} ${p.to.y}`);
      path.setAttribute('opacity',p.flow*.22);
      ring.setAttribute('r',5+7*((t*4)%1));ring.setAttribute('opacity',p.flow*.75);
      p.grains.forEach((g,i)=>{const node=grains[i];node.setAttribute('cx',g.x);node.setAttribute('cy',g.y);node.setAttribute('r',g.r);node.setAttribute('opacity',g.opacity);});
    }
    function tick(time){
      if(finished)return;
      try{const t=clamp((time-start)/duration);if(t>=1){finish();return;}paint(t);frame=raf(tick);}
      catch(_){finish();}
    }
    icon.src=button.children[0].src;root.dataset.sandFlight='true';flight.dataset.active='true';stream.dataset.active='true';
    paint(0);frame=raf(tick);return finish;
  }
  return Object.freeze({transferFrame,animate});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopSand;
