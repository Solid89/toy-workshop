/* One axis per gesture; continuous rendering is bounded by the shared swept engine. */
const workshopDrag = (() => {
  function create(engine, {axisThresholdCells=0.08}={}) {
    let active=null;
    function begin(id,x,y) {
      if(active || !engine.snapshot().some(p=>p.id===id) || ![x,y].every(Number.isFinite)) return false;
      active={id,x,y,axis:null,offset:0}; return true;
    }
    function update(x,y) {
      if(!active || ![x,y].every(Number.isFinite)) return null;
      const dx=x-active.x,dy=y-active.y;
      if(!active.axis && Math.max(Math.abs(dx),Math.abs(dy))>=axisThresholdCells) active.axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
      if(active.axis){
        const raw=active.axis==='x'?dx:dy;
        const requested=Math.sign(raw)*Math.min(9,Math.ceil(Math.abs(raw)));
        const path=engine.exitPath(active.id,active.axis==='x'?Math.sign(raw):0,active.axis==='y'?Math.sign(raw):0);
        const result=engine.inspect(active.id,active.axis==='x'?requested:0,active.axis==='y'?requested:0);
        active.offset=Math.sign(raw)*Math.min(Math.abs(raw),path?.distance??result.clearSteps??0);
      }
      return {id:active.id,dx:active.axis==='x'?active.offset:0,dy:active.axis==='y'?active.offset:0};
    }
    function finish(commit=true){
      if(!active)return null;
      const {id,axis,offset}=active; active=null;
      const n=Math.sign(offset)*Math.round(Math.abs(offset));
      const dx=commit&&axis==='x'?n:0,dy=commit&&axis==='y'?n:0;
      const path=engine.exitPath(id,dx,dy);
      const result=commit&&path&&Math.abs(offset)>=path.distance-0.000001?engine.exit(id,dx,dy):engine.move(id,dx,dy);
      if(result.exited)return {id,dx,dy,...result};
      if(!result.ok&&path){const safe=engine.inspect(id,dx,dy).clearSteps??0;const x=Math.sign(dx)*safe,y=Math.sign(dy)*safe;const fallback=engine.move(id,x,y);return {id,dx:x,dy:y,ok:fallback.ok};}
      return {id,dx:result.ok?dx:0,dy:result.ok?dy:0,ok:result.ok};
    }
    return {begin,update,finish};
  }
  return {create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopDrag;
