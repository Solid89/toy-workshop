/* Countdown and terminal states. Clock is injected for deterministic tests. */
const workshopSession = (() => {
  function create({seconds, now=()=>performance.now()}) {
    if (!Number.isSafeInteger(seconds) || seconds<=0) throw Error('Invalid countdown');
    let state, remaining, startedAt, moves, suspended, freezeRemaining;
    function restart() {
      state='ready'; remaining=seconds*1000; startedAt=null; moves=0; suspended=false; freezeRemaining=0;
    }
    restart();
    function tick() {
      if(state==='playing' && startedAt!==null) {
        const t=now();
        // Apply elapsed foreground time to the freeze first, then the game clock.
        // A late tick crossing the freeze boundary deducts only its excess.
        const elapsed=Math.max(0,t-startedAt),paused=Math.min(elapsed,freezeRemaining);
        freezeRemaining-=paused;
        remaining=Math.max(0,remaining-(elapsed-paused));
        startedAt=Math.max(startedAt,t);
        if(remaining===0){state='failed';startedAt=null;freezeRemaining=0;}
      }
      return snapshot();
    }
    function snapshot(){return {state,seconds:Math.ceil(remaining/1000),remainingMs:remaining,moves,suspended,frozen:freezeRemaining>0,freezeRemainingMs:freezeRemaining};}
    function start(){
      if(state==='ready'&&!suspended){state='playing';startedAt=now();}
      return state==='playing'&&!suspended&&tick().state==='playing';
    }
    // The supplied synchronous transaction must succeed before the effect begins.
    // No charges while ready, already frozen, hidden or in a terminal state.
    function activateFreeze(durationSeconds,consume){
      if(!Number.isSafeInteger(durationSeconds)||durationSeconds<=0||
         !Number.isSafeInteger(durationSeconds*1000)||typeof consume!=='function')return false;
      tick();
      if(state!=='playing'||suspended||freezeRemaining>0)return false;
      if(consume()!==true)return false;
      freezeRemaining=durationSeconds*1000;
      return true;
    }
    // Account for all elapsed time before adding an exact whole-second bonus.
    // Spending must succeed first; no revival, no reset of fractional time/freeze.
    function addTime(bonusSeconds,consume){
      if(!Number.isSafeInteger(bonusSeconds)||bonusSeconds<=0||
         !Number.isSafeInteger(bonusSeconds*1000)||typeof consume!=='function')return false;
      tick();
      if(state!=='playing'||suspended||remaining+bonusSeconds*1000>Number.MAX_SAFE_INTEGER)return false;
      if(consume()!==true)return false;
      remaining+=bonusSeconds*1000;
      return true;
    }
    // Only a clock that has run out can be wound up again, and only once the time is paid for.
    function revive(bonusSeconds,consume){
      if(!Number.isSafeInteger(bonusSeconds)||bonusSeconds<=0||typeof consume!=='function'||state!=='failed')return false;
      if(consume()!==true)return false;
      remaining=bonusSeconds*1000;state='playing';startedAt=suspended?null:now();
      return true;
    }
    // Starting over within the same round: the moves begin again, the clock does not.
    function rewind(){if(tick().state==='playing')moves=0;return snapshot();}
    function suspend(){tick();suspended=true;startedAt=null;return snapshot();}
    function resume(){suspended=false;if(state==='playing'&&startedAt===null)startedAt=now();return snapshot();}
    function canCommit(){return tick().state==='playing'&&!suspended;}
    // Call synchronously after a successful, pre-authorized drag commit.
    function record(result, remainingPieces){
      if(state!=='playing'||suspended||!result?.ok||!(result.exited||result.destroyed||result.dx||result.dy))return snapshot();
      moves++;
      if(remainingPieces===0){state='won';startedAt=null;freezeRemaining=0;}
      return snapshot();
    }
    return Object.freeze({tick,snapshot,start,suspend,resume,canCommit,record,restart,rewind,activateFreeze,addTime,revive});
  }
  return {create};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=workshopSession;
