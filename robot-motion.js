/* Expressive, read-only presentation. One writer of robot poses; driven by
   the existing foreground session heartbeat and committed drag samples. */
const workshopRobotMotion=(()=>{
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const period=(age,ms)=>ms>0?((Math.max(0,age)%ms)/ms):0;
  const pulse=t=>Math.sin(Math.PI*clamp(t))**2;
  const positive=(v,fallback)=>Number.isFinite(v)&&v>0?v:fallback;
  function mode(snapshot,{initialSeconds,rewinding=false},style){
    if(rewinding)return 'rewinding';
    if(snapshot.state==='won')return 'won';
    if(snapshot.state==='failed')return 'failed';
    if(snapshot.state==='playing'&&snapshot.frozen)return 'cold';
    if(snapshot.state!=='playing')return 'idle';
    const w=style.worry;
    if(snapshot.seconds<=Math.min(w.urgentSeconds,initialSeconds*w.urgentFraction))return 'urgent';
    if(snapshot.seconds<=Math.min(w.seconds,initialSeconds*w.fraction))return 'worried';
    return 'watching';
  }
  function poseAt(state,age,target,style,coldPose,reduced=false){
    const t=style.timing;
    if(state==='rewinding')return {};
    if(state==='cold')return coldPose;
    if(state==='failed'){
      const p=reduced?1:smooth(age/positive(t.retreatMs,800)),r=style.retreat;
      // Move the rear shell into the opaque housing; release the foreground
      // grips first. The final opacity prevents a protruding or doubled limb.
      const grip=1-smooth(p*4.5);
      return {body:{x:r.x*p,y:r.y*p,scale:1+(r.scale-1)*p,angle:r.angle*p,opacity:1-smooth((p-.78)/.22)},
        eyeLeft:{scaleY:1-.65*p},eyeRight:{scaleY:1-.65*p},browLeft:{y:-8,angle:-13},browRight:{y:-8,angle:13},
        topGrip:{angle:-8*p,opacity:grip},sideGrip:{angle:8*p,opacity:grip}};
    }
    if(state==='won'){
      const c=style.celebration,progress=reduced?1:clamp(age/positive(t.winMs,1400));
      const bounce=progress===1?0:Math.sin(2*Math.PI*progress)**2;
      return {body:{y:c.bodyY*bounce,angle:c.bodyAngle*Math.sin(4*Math.PI*progress)*bounce},
        eyeLeft:{scaleY:.82},eyeRight:{scaleY:.82},browLeft:{y:-c.browY,angle:-5},browRight:{y:-c.browY,angle:5},
        topGrip:{angle:-c.gripAngle*bounce},sideGrip:{angle:c.gripAngle*bounce},
        fingerLeft:{angle:-c.fingerAngle*bounce,opacity:bounce*.9},fingerRight:{angle:c.fingerAngle*bounce,opacity:bounce*.9}};
    }
    const pose={};
    if(state==='worried'||state==='urgent'){
      const c=state==='urgent'?style.urgent:style.concern;
      const flutter=reduced||age<t.worryPulseDelayMs?0:pulse(period(age-t.worryPulseDelayMs,positive(t.worryPulseMs,1800)));
      Object.assign(pose,{eyeLeft:{scaleY:c.eyeScale},eyeRight:{scaleY:c.eyeScale},
        browLeft:{y:-c.browY,angle:-c.browAngle},browRight:{y:-c.browY,angle:c.browAngle},
        topGrip:{angle:-c.gripAngle*(.5+.5*flutter)},sideGrip:{angle:c.gripAngle*(.5+.5*flutter)},
        fingerLeft:{opacity:flutter*.8,angle:-c.fingerAngle*flutter},
        fingerRight:{opacity:flutter*.8,angle:c.fingerAngle*flutter}});
    }
    if(state==='idle'&&!reduced&&age>=t.idleEveryMs){
      const elapsed=age%positive(t.idleEveryMs,5600),p=elapsed<t.idlePulseMs?pulse(elapsed/positive(t.idlePulseMs,1200)):0,c=style.idle;
      if(p>0)Object.assign(pose,{body:{y:c.bodyY*p,angle:c.bodyAngle*p},topGrip:{angle:-c.gripAngle*p},sideGrip:{angle:c.gripAngle*p}});
    }
    if(target&&state!=='idle'){
      const x=clamp(Number.isFinite(target.x)?target.x:0,-1,1),y=clamp(Number.isFinite(target.y)?target.y:0,-1,1),g=style.tracking;
      for(const id of ['eyeLeft','eyeRight'])pose[id]={...pose[id],x:g.eyeX*x,y:g.eyeY*(.55+.45*y)};
      for(const id of ['browLeft','browRight'])pose[id]={...pose[id],x:g.browX*x};
    }
    if(!reduced&&age>=t.blinkEveryMs){
      const elapsed=age%positive(t.blinkEveryMs,3600);
      if(elapsed<t.blinkMs){
        const close=pulse(elapsed/positive(t.blinkMs,300));
        for(const id of ['eyeLeft','eyeRight'])pose[id]={...pose[id],scaleY:(pose[id]?.scaleY??1)*(1-.88*close)};
      }
    }
    return pose;
  }
  function mount({robot,scene,style,coldPose,initialSeconds,now,duration}){
    let current=null,entered=now(),last=null,lastTransition=null,hiddenAt=null;
    function reset(){
      current=null;entered=now();last=null;hiddenAt=null;scene.dataset.robotMood='idle';
      scene.style.setProperty('--robot-pose-transition','0ms');lastTransition=0;
      robot.reset();
    }
    function render(snapshot,{target=null,rewinding=false,paused=false}={}){
      const time=now(),next=mode(snapshot,{initialSeconds,rewinding},style);
      if(paused||snapshot.suspended){if(hiddenAt===null)hiddenAt=time;return;}
      if(hiddenAt!==null){entered+=Math.max(0,time-hiddenAt);hiddenAt=null;}
      const changed=next!==current;
      if(changed){current=next;entered=time;scene.dataset.robotMood=next;}
      const reduced=duration(1)===0;
      const ms=next==='rewinding'||(changed&&next==='idle')||reduced?0:Math.max(0,duration(positive(style.timing.transitionMs,100)));
      if(ms!==lastTransition){scene.style.setProperty('--robot-pose-transition',ms+'ms');lastTransition=ms;}
      const pose=poseAt(next,Math.max(0,time-entered),target,style,coldPose,reduced),key=JSON.stringify(pose);
      if(key!==last){last=key;robot.setPose(pose);}
    }
    return Object.freeze({render,reset});
  }
  return Object.freeze({mode,poseAt,mount});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopRobotMotion;
