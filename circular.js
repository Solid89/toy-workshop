/* Circular boards: ring + sector coordinates. Rotation only; radial transfers and
   exits are checkpoint 34. Angles are clockwise from 12 o'clock. */
const workshopCircular=(()=>{
  const int=Number.isSafeInteger;
  const HUB=60,RING=70,GAP=6;
  function create({rings,sectors,pieces,gates=[]}){
    if(!int(rings)||rings<1||rings>3||!int(sectors)||sectors<4||sectors>16)throw Error('Invalid ring board');
    const map=new Map(),occupied=new Map(),wrap=s=>((s%sectors)+sectors)%sectors;
    const cells=(p,shift=0)=>Array.from({length:p.span},(_,i)=>p.ring+':'+wrap(p.start+shift+i));
    for(const p of pieces){
      if(!p.id||map.has(p.id)||![p.ring,p.start,p.span].every(int)||p.ring<0||p.ring>=rings||p.start<0||p.start>=sectors||p.span<1||p.span>=sectors)throw Error('Invalid ring piece');
      for(const c of cells(p)){if(occupied.has(c))throw Error('Ring pieces overlap');occupied.set(c,p.id);}
      map.set(p.id,{...p});
    }
    const locked=id=>Boolean(map.get(id)?.lockId);
    // A lock opens once its key rests on an inner ring at the same start sector.
    function align(){
      const opened=[];
      for(const lock of map.values())if(lock.lockId)for(const k of map.values())
        if(k.keyId===lock.lockId&&k.ring<lock.ring&&k.start===lock.start){delete k.keyId;delete lock.lockId;opened.push(lock.id);break;}
      return opened;
    }
    for(const p of map.values())if(p.lockId&&![...map.values()].some(k=>k.keyId===p.lockId))throw Error('Lock without a key');
    if(align().length)throw Error('Lock starts aligned');
    // The outer gate a block would leave through; unused keys and locks stay in.
    function gateFor(id){
      const p=map.get(id);
      if(!p||p.ring!==rings-1||p.keyId||p.lockId)return null;
      return gates.find(g=>g.color===p.color&&wrap(p.start-g.start)+p.span<=g.span)??null;
    }
    function transfer(id,dr){
      const p=map.get(id);
      if(!p||locked(id)||(dr!==1&&dr!==-1))return {ok:false};
      const ring=p.ring+dr;
      if(ring===rings){
        const gate=gateFor(id);if(!gate)return {ok:false};
        for(const c of cells(p))occupied.delete(c);
        map.delete(id);return {ok:true,exited:true,gateId:gate.id,opened:[]};
      }
      if(ring<0||cells({...p,ring}).some(c=>occupied.has(c)))return {ok:false};
      for(const c of cells(p))occupied.delete(c);
      p.ring=ring;
      for(const c of cells(p))occupied.set(c,id);
      return {ok:true,opened:align()};
    }
    // Sectors the piece can sweep in one direction, up to one full turn.
    function free(id,direction){
      const p=map.get(id);
      if(!p||locked(id))return 0;
      for(let step=1;step<=sectors;step++)if(cells(p,direction*step).some(c=>occupied.has(c)&&occupied.get(c)!==id))return step-1;
      return sectors;
    }
    function rotate(id,steps){
      if(!map.has(id)||!int(steps)||!steps)return false;
      if(Math.abs(steps)>free(id,Math.sign(steps)))return false;
      const p=map.get(id);
      for(const c of cells(p))occupied.delete(c);
      p.start=wrap(p.start+steps);
      for(const c of cells(p))occupied.set(c,id);
      align();
      return true;
    }
    // Ring gaps, the hub and the outside of the disc select nothing.
    function pick(x,y){
      const r=Math.hypot(x,y),ring=Math.floor((r-HUB)/RING);
      if(ring<0||ring>=rings||r-HUB-ring*RING<GAP/2||r-HUB-ring*RING>RING-GAP/2)return null;
      return occupied.get(ring+':'+Math.floor(angle(x,y)/(360/sectors)))??null;
    }
    const snapshot=()=>[...map.values()].map(p=>({...p}));
    return Object.freeze({rings,sectors,gates,transfer,gateFor,locked,free,rotate,pick,snapshot});
  }
  const angle=(x,y)=>(Math.atan2(x,-y)*180/Math.PI+360)%360;
  // Unwraps the pointer angle so a drag can cross 12 o'clock without jumping.
  function drag(board,id,x,y){
    const size=360/board.sectors,max=board.free(id,1),min=-board.free(id,-1);
    let last=angle(x,y),total=0;
    const offset=()=>Math.max(min*size,Math.min(max*size,total));
    return {
      update(nx,ny){
        if(Math.hypot(nx,ny)>HUB/2){const a=angle(nx,ny);total+=((a-last+540)%360)-180;last=a;total=offset();}
        return offset();
      },
      finish(commit=true){const steps=commit?Math.round(offset()/size):0;return steps&&board.rotate(id,steps)?steps:0;}
    };
  }
  const sample=Object.freeze({rings:3,sectors:12,pieces:[
    {id:'a',ring:0,start:0,span:3,color:'red'},{id:'b',ring:0,start:6,span:2,color:'yellow'},
    {id:'c',ring:1,start:2,span:4,color:'orange'},{id:'d',ring:1,start:8,span:2,color:'red'},
    {id:'e',ring:2,start:11,span:3,color:'yellow'},{id:'f',ring:2,start:4,span:2,color:'orange'},{id:'g',ring:2,start:7,span:3,color:'red'}]});
  const puzzle=Object.freeze({rings:3,sectors:12,seconds:150,
    gates:[{id:'gr',color:'red',start:0,span:2},{id:'gy',color:'yellow',start:4,span:3},{id:'go',color:'orange',start:8,span:2}],
    pieces:[{id:'key',ring:0,start:5,span:2,color:'orange',keyId:'brass'},{id:'vault',ring:2,start:2,span:2,color:'red',lockId:'brass'},
      {id:'sun',ring:1,start:8,span:3,color:'yellow'},{id:'ember',ring:1,start:0,span:2,color:'red'},{id:'dune',ring:2,start:8,span:2,color:'yellow'}]});
  return Object.freeze({HUB,RING,GAP,create,drag,angle,sample,puzzle});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopCircular;
