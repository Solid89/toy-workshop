/* One axis per gesture; continuous rendering is bounded by the shared swept engine. */
const workshopDrag = (() => {
  function create(engine, {axisThresholdCells=0.08,edgeExitOnRelease=false}={}) {
    let active=null;
    function begin(id,x,y) {
      if(active || engine.isLocked(id) || engine.isFrozen(id) || engine.isScrewed(id) || !engine.snapshot().some(p=>p.id===id) || ![x,y].every(Number.isFinite)) return false;
      active={id,x,y,lastX:x,lastY:y,axis:null,offset:0}; return true;
    }
    function update(x,y) {
      if(!active || ![x,y].every(Number.isFinite)) return null;
      active.lastX=x;active.lastY=y;
      const dx=x-active.x,dy=y-active.y;
      if(!active.axis){
        const constrained=engine.movementAxis(active.id);
        const magnitude=constrained==='x'?Math.abs(dx):constrained==='y'?Math.abs(dy):Math.max(Math.abs(dx),Math.abs(dy));
        if(magnitude>=axisThresholdCells) active.axis=constrained??(Math.abs(dx)>=Math.abs(dy)?'x':'y');
      }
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
      const {id,axis,offset,lastX,lastY}=active; active=null;
      const n=Math.sign(offset)*Math.round(Math.abs(offset));
      let dx=commit&&axis==='x'?n:0,dy=commit&&axis==='y'?n:0;
      let path=engine.exitPath(id,dx,dy);
      // On narrow touchscreens the finger cannot travel a full long-piece width
      // beyond the board. Releasing across the inner wall requests a full exit;
      // the shared engine must still verify the entire swept path and gate.
      if(commit&&edgeExitOnRelease&&axis&&offset!==0){
        const sign=Math.sign(offset);
        const crossed=axis==='x'?(sign<0?lastX<=0:lastX>=engine.columns):(sign<0?lastY<=0:lastY>=engine.rows);
        const valid=crossed&&engine.exitPath(id,axis==='x'?sign:0,axis==='y'?sign:0);
        if(valid){
          dx=axis==='x'?sign*valid.distance:0;dy=axis==='y'?sign*valid.distance:0;
          return {id,dx,dy,...engine.exit(id,dx,dy)};
        }
      }
      const result=commit&&path&&Math.abs(offset)>=path.distance-0.000001?engine.exit(id,dx,dy):engine.move(id,dx,dy);
      if(result.exited||result.peeled)return {id,dx,dy,...result};
      if(!result.ok&&path){const safe=engine.inspect(id,dx,dy).clearSteps??0;const x=Math.sign(dx)*safe,y=Math.sign(dy)*safe;const fallback=engine.move(id,x,y);return {id,dx:x,dy:y,ok:fallback.ok};}
      return {id,dx:result.ok?dx:0,dy:result.ok?dy:0,ok:result.ok};
    }
    return {begin,update,finish};
  }
  return {create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopDrag;
