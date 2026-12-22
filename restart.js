/* Round-local presentation history, never an undo of the authoritative engine
   or saved inventory. Reverse only actions that already passed engine rules. */
const workshopRestart=(()=>{
  const MAX_HISTORY=2048;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>t*t*(3-2*t);
  const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const vector=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
  function duration(count,base,perStep,maximum){
    const b=Number.isFinite(base)?Math.max(0,base):550;
    if(b===0)return 0;
    const step=Number.isFinite(perStep)?Math.max(0,perStep):100;
    const cap=Number.isFinite(maximum)?Math.max(b,maximum):Math.max(b,1400);
    return Math.min(cap,Math.max(b,count*step));
  }
  function prepare(ids,history){
    if(!history.length||history.length>MAX_HISTORY)return null;
    const final=new Map(ids.map(id=>[id,{offset:[0,0],opacity:1,gateId:null}]));
    for(const step of history){
      const current=final.get(step.id);
      if(!current||current.opacity!==1||!vector(step.from)||!vector(step.to)||!equal(step.from,current.offset))return null;
      if(!['move','exit','destroy','peel'].includes(step.kind)||step.kind==='exit'&&typeof step.gateId!=='string')return null;
      if(step.kind==='destroy'&&!equal(step.from,step.to))return null;
      if(step.kind==='peel'&&step.from[0]!==step.to[0]&&step.from[1]!==step.to[1])return null;
      if(step.kind!=='destroy'&&step.kind!=='peel'&&(step.from[0]!==step.to[0]&&step.from[1]!==step.to[1]||equal(step.from,step.to)))return null;
      final.set(step.id,{offset:step.to.slice(),opacity:step.kind==='move'||step.kind==='peel'?1:0,gateId:step.kind==='exit'?step.gateId:null});
    }
    return {final,keys:new Set(history.map(s=>s.keyId).filter(Boolean)),drivers:new Set(history.map(s=>s.driver).filter(Boolean)),reverse:history.slice().reverse().map(s=>({...s,from:s.from.slice(),to:s.to.slice()}))};
  }
  function matches(plan,current,original){
    if(!plan)return false;
    const visible=[...plan.final].filter(([,s])=>s.opacity===1);
    if(visible.length!==current.length)return false;
    for(const p of current){
      const origin=original.get(p.id),state=plan.final.get(p.id);
      if(!origin||!state||state.opacity!==1||!equal(state.offset,[(p.column-origin.column)*100,(p.row-origin.row)*100]))return false;
    }
    return true;
  }
  // Pure presentation sample. The reverse order preserves the original swept
  // clearance; a destroyed piece appears only after subsequent moves unwind.
  function sample(plan,time){
    const t=clamp(time),steps=plan.reverse,position=t*steps.length,completed=Math.floor(position);
    const states=new Map([...plan.final].map(([id,s])=>[id,{...s,offset:s.offset.slice()}]));
    const keys=new Set(plan.keys),drivers=new Set(plan.drivers);
    for(let i=0;i<completed;i++){
      const s=steps[i];keys.delete(s.keyId);drivers.delete(s.driver);states.set(s.id,{offset:s.from.slice(),opacity:1,gateId:null});
    }
    const peeled=new Set(steps.slice(completed).filter(x=>x.kind==='peel').map(x=>x.id));
    const s=steps[completed];
    if(s){
      const progress=ease(position-completed);
      const offset=s.to.map((v,i)=>v+(s.from[i]-v)*progress);
      states.set(s.id,{offset,opacity:s.kind==='destroy'?progress:1,gateId:s.kind==='exit'?s.gateId:null});
    }
    return {states,peeled,keys,drivers,exits:steps.slice(completed).filter(x=>x.kind==='exit').length,focus:s?.id??null,turn:-360*t};
  }
  function animate({plan,duration,paint,done,raf,caf,now}){
    let frame=null,finished=false;
    function finish(){
      if(finished)return;finished=true;if(frame!==null)caf?.(frame);done();
    }
    if(!plan||!raf||!Number.isFinite(duration)||duration<=0){finish();return finish;}
    const start=now();
    function tick(time){
      if(finished)return;
      try{
        const t=clamp((time-start)/duration);
        if(t>=1){finish();return;}
        paint(sample(plan,t));frame=raf(tick);
      }catch(_){finish();}
    }
    try{paint(sample(plan,0));frame=raf(tick);}catch(_){finish();}
    return finish;
  }
  return Object.freeze({MAX_HISTORY,duration,prepare,matches,sample,animate});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopRestart;
