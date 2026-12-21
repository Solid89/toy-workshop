/* Countdown and terminal states. Clock is injected for deterministic tests. */
const workshopSession = (() => {
  function create({seconds, now=()=>performance.now()}) {
    if (!Number.isSafeInteger(seconds) || seconds<=0) throw Error('Invalid countdown');
    let state, remaining, startedAt, moves, suspended;
    function restart() {
      state='ready'; remaining=seconds*1000; startedAt=null; moves=0; suspended=false;
    }
    restart();
    function tick() {
      if(state==='playing' && startedAt!==null) {
        const t=now();
        remaining=Math.max(0,remaining-Math.max(0,t-startedAt));
        startedAt=t;
        if(remaining===0){state='failed';startedAt=null;}
      }
      return snapshot();
    }
    function snapshot(){return {state,seconds:Math.ceil(remaining/1000),moves,suspended};}
    function start(){
      if(state==='ready'&&!suspended){state='playing';startedAt=now();}
      return state==='playing'&&!suspended&&tick().state==='playing';
    }
    function suspend(){tick();suspended=true;startedAt=null;return snapshot();}
    function resume(){suspended=false;if(state==='playing'&&startedAt===null)startedAt=now();return snapshot();}
    function canCommit(){return tick().state==='playing'&&!suspended;}
    // Call synchronously after a successful, pre-authorized drag commit.
    function record(result, remainingPieces){
      if(state!=='playing'||suspended||!result?.ok||!(result.exited||result.dx||result.dy))return snapshot();
      moves++;
      if(remainingPieces===0){state='won';startedAt=null;}
      return snapshot();
    }
    return Object.freeze({tick,snapshot,start,suspend,resume,canCommit,record,restart});
  }
  return {create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopSession;
