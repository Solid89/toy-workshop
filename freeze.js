/* Freeze presentation consumes the authoritative round snapshot only.
   No clock, inventory, geometry, input hooks or animation loop. */
const workshopFreezeRenderer=(()=>{
  function mount({root,robot,style,motion,duration}){
    let active=null;
    function render(snapshot){
      const next=snapshot.state==='playing'&&snapshot.frozen===true;
      if(next===active)return;
      const previous=active;active=next;
      const ms=duration(next?motion.freezeFrostInMs:motion.freezeThawMs);
      root.style.setProperty('--freeze-transition-ms',Math.max(0,Number.isFinite(ms)?ms:0)+'ms');
      root.dataset.winter=String(next);
      // Legacy standalone renderer callers may supply a robot; the live game
      // delegates the cold pose to its single expression controller.
      if(next)robot?.setPose(style.coldPose);
      else if(previous===true)robot?.reset();
    }
    return Object.freeze({render});
  }
  return Object.freeze({mount});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopFreezeRenderer;
