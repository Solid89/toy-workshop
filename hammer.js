/* One confirmed target, one synchronous inventory transaction, one destruction.
   Animation frames only present committed results; they never mutate gameplay. */
const workshopHammer=(()=>{
  function commit({engine,id,session,consume}){
    if(!engine.canDestroy(id)||!session.canCommit())return {ok:false,reason:'ineligible-target'};
    if(consume()!==true)return {ok:false,reason:'no-stock'};
    return engine.destroy(id);
  }
  function flightFrame(t,from,to,scale=1.35){
    t=Math.max(0,Math.min(1,t));
    const travel=Math.min(1,t/.74),e=travel*travel*(3-2*travel),strike=Math.max(0,(t-.74)/.26);
    const size=from.size*(1+(scale-1)*Math.sin(Math.PI*t/2));
    // Last downward stroke lands the striking face (upper left in original icon).
    const angle=24*Math.sin(Math.PI*travel/2)-124*strike*strike;
    const rad=-100*Math.PI/180,hx=-.115*size,hy=-.28*size;
    const center=[to.x-(hx*Math.cos(rad)-hy*Math.sin(rad)),to.y-(hx*Math.sin(rad)+hy*Math.cos(rad))];
    return {x:from.x+(center[0]-from.x)*e,y:from.y+(center[1]-from.y)*e-(Math.sin(Math.PI*travel)*.65+travel*(1-strike)*.45)*from.size,size,angle};
  }
  function animate({root,flight,icon,button,deck,impact,wrapper,point,cells,color,add,swingMs,impactMs,raf,caf,now,done,scale=1.35}){
    let frame=null,finished=false,hit=false,shards=[],ring=null;
    const clear=()=>{flight.dataset.active='false';root.dataset.hammerFlight='false';impact.replaceChildren();};
    function finish(){
      if(finished)return;finished=true;if(frame!==null)caf?.(frame);clear();done();
    }
    if(!raf||!(swingMs+impactMs>0)||!button.getBoundingClientRect){finish();return finish;}
    const rect=button.children[0].getBoundingClientRect(),m=deck.getScreenCTM();
    if(!m||!rect.width||!rect.height){finish();return finish;}
    const to=new DOMPoint(...point).matrixTransform(m),from={x:rect.x+rect.width/2,y:rect.y+rect.height/2,size:Math.min(rect.width,rect.height)};
    const start=now(),total=swingMs+impactMs;
    function paintFlight(p){
      flight.style.width=p.size+'px';flight.style.height=p.size+'px';
      flight.style.transform='translate('+(p.x-p.size/2)+'px,'+(p.y-p.size/2)+'px) rotate('+p.angle+'deg)';
    }
    function strike(){
      if(hit)return;hit=true;flight.dataset.active='false';root.dataset.hammerFlight='false';
      wrapper.setAttribute('opacity',0);
      const [x,y]=point;
      ring=add(impact,'circle',{cx:x,cy:y,r:8,fill:'none',stroke:'var(--hammer-impact-flash)','stroke-width':5});
      // Deterministic colored chips with dimensional bright/dark edges.
      const count=Math.min(24,Math.max(10,cells.length*3));
      for(let i=0;i<count;i++){
        const a=i*Math.PI*2/count+.17,r=36+(i%3)*13;
        const cell=cells[i%cells.length],ox=(cell[0]+.5)*100,oy=(cell[1]+.5)*100;
        const chip=add(impact,'g',{'data-hammer-chip':i});
        add(chip,'path',{d:'M-8 -5L5 -8L10 3L-3 8Z',fill:color,stroke:'#162a30','stroke-width':1.2});
        add(chip,'path',{d:'M-8 -5L5 -8L10 3',fill:'none',stroke:'#fff','stroke-opacity':.65,'stroke-width':1.6});
        shards.push({chip,ox,oy,dx:Math.cos(a)*r,dy:Math.sin(a)*r,angle:(i%2?1:-1)*(65+i*12)});
      }
    }
    function tick(time){
      if(finished)return;
      try {
      const elapsed=Math.max(0,time-start);
      if(elapsed>=total){finish();return;}
      if(elapsed<swingMs){paintFlight(flightFrame(elapsed/swingMs,from,to,scale));}
      else {
        strike();const t=Math.min(1,(elapsed-swingMs)/Math.max(1,impactMs)),e=1-(1-t)**2;
        ring.setAttribute('r',8+e*64);ring.setAttribute('opacity',1-t);
        for(const {chip,ox,oy,dx,dy,angle} of shards){
          chip.setAttribute('transform','translate('+(ox+dx*e)+' '+(oy+dy*e+18*t*t)+') rotate('+angle*e+')');
          chip.setAttribute('opacity',1-t);
        }
      }
      frame=raf(tick);
      }catch(_){finish();}
    }
    icon.src=button.children[0].src;root.dataset.hammerFlight='true';flight.dataset.active='true';
    paintFlight(flightFrame(0,from,to,scale));frame=raf(tick);
    return finish;
  }
  return Object.freeze({commit,flightFrame,animate});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopHammer;
