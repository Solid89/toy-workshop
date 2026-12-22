const {test}=require('node:test');const a=require('node:assert/strict');const session=require('../session.js');
function setup(seconds=5){let t=0;const s=session.create({seconds,now:()=>t});return {s,advance:ms=>t+=ms};}
test('ready clock starts on grab, uses elapsed time, and rounds display up',()=>{const {s,advance}=setup();advance(10000);a.equal(s.tick().seconds,5);a.equal(s.start(),true);advance(1100);a.equal(s.tick().seconds,4);s.start();advance(3900);a.equal(s.tick().state,'failed');});
test('move count excludes no-op and rejected gestures, counts an exit once',()=>{const {s}=setup();s.start();s.record({ok:true,dx:0,dy:0},3);s.record({ok:false,dx:1},3);s.record({ok:true,dx:3},3);s.record({ok:true,exited:true},2);a.equal(s.snapshot().moves,2);});
test('victory latches and ignores later timeout and move',()=>{const {s,advance}=setup();s.start();s.record({ok:true,exited:true},0);advance(9000);a.equal(s.tick().state,'won');a.equal(s.canCommit(),false);s.record({ok:true,dx:1},0);a.equal(s.snapshot().moves,1);});
test('timeout latches before late exit, restart clears round',()=>{const {s,advance}=setup();s.start();advance(5000);a.equal(s.canCommit(),false);s.record({ok:true,exited:true},0);a.equal(s.snapshot().state,'failed');a.equal(s.snapshot().moves,0);s.restart();a.deepEqual(s.snapshot(),{state:'ready',seconds:5,remainingMs:5000,moves:0,suspended:false,frozen:false,freezeRemainingMs:0});});
test('background pauses, resumes without losing or gaining active time',()=>{const {s,advance}=setup();s.start();advance(1200);s.suspend();advance(100000);a.equal(s.tick().seconds,4);a.equal(s.canCommit(),false);s.resume();advance(3800);a.equal(s.tick().state,'failed');});
test('suspending ready round never starts clock; terminal state survives background',()=>{const {s,advance}=setup();s.suspend();a.equal(s.start(),false);s.resume();advance(9000);a.equal(s.tick().state,'ready');s.start();s.record({ok:true,exited:true},0);s.suspend();s.resume();a.equal(s.tick().state,'won');});

test('freeze: exactly five foreground seconds; late tick deducts only post-freeze elapsed time',()=>{
 const {s,advance}=setup(10);let charges=0;const spend=()=>{charges++;return true;};
 s.start();advance(1250);a.equal(s.activateFreeze(5,spend),true);
 a.equal(s.snapshot().seconds,9);a.equal(s.snapshot().freezeRemainingMs,5000);
 advance(4999);a.equal(s.canCommit(),true);a.equal(s.snapshot().freezeRemainingMs,1);a.equal(s.snapshot().seconds,9);
 advance(1001);a.equal(s.tick().frozen,false);a.equal(s.snapshot().seconds,8);a.equal(charges,1);
 advance(7749);a.equal(s.tick().seconds,1);advance(1);a.equal(s.tick().state,'failed');
});
test('freeze: repeated activation rejected until expiry, normal movement remains enabled',()=>{
 const {s,advance}=setup(10);let charges=0;const spend=()=>{charges++;return true;};
 s.start();a.equal(s.activateFreeze(5,spend),true);
 for(let i=0;i<20;i++)a.equal(s.activateFreeze(5,spend),false);
 a.equal(charges,1);a.equal(s.canCommit(),true);s.record({ok:true,dx:1},2);a.equal(s.snapshot().moves,1);
 advance(5000);a.equal(s.tick().frozen,false);a.equal(s.activateFreeze(5,spend),true);a.equal(charges,2);
});
test('freeze: no charge in ready, terminal, hidden, invalid-duration or rejected transaction states',()=>{
 const {s,advance}=setup();let charges=0;const spend=()=>{charges++;return true;};
 a.equal(s.activateFreeze(5,spend),false);s.start();
 for(const d of [0,-1,NaN,Infinity,1.2,Number.MAX_SAFE_INTEGER])a.equal(s.activateFreeze(d,spend),false);
 s.suspend();a.equal(s.activateFreeze(5,spend),false);s.resume();
 a.equal(s.activateFreeze(5,()=>false),false);a.equal(s.snapshot().frozen,false);
 a.throws(()=>s.activateFreeze(5,()=>{throw Error('quota');}));a.equal(s.snapshot().frozen,false);
 advance(5000);a.equal(s.activateFreeze(5,spend),false);a.equal(s.snapshot().state,'failed');
 s.restart();s.start();s.record({ok:true,exited:true},0);a.equal(s.activateFreeze(5,spend),false);a.equal(charges,0);
});
test('freeze: background and resume preserve remaining freeze and exact subsecond clock',()=>{
 const {s,advance}=setup(5);s.start();advance(4600);a.equal(s.activateFreeze(5,()=>true),true);
 advance(2100);s.suspend();a.equal(s.snapshot().freezeRemainingMs,2900);a.equal(s.snapshot().seconds,1);
 advance(900000);a.equal(s.tick().freezeRemainingMs,2900);a.equal(s.canCommit(),false);
 s.resume();advance(2900);a.equal(s.tick().frozen,false);a.equal(s.snapshot().seconds,1);advance(399);a.equal(s.tick().state,'playing');advance(1);a.equal(s.tick().state,'failed');
});
test('freeze: victory and restart immediately clear effect; no leftover pause in new round',()=>{
 const {s,advance}=setup(5);s.start();s.activateFreeze(5,()=>true);s.record({ok:true,exited:true},0);
 a.equal(s.snapshot().state,'won');a.equal(s.snapshot().frozen,false);s.restart();s.start();s.activateFreeze(5,()=>true);
 s.restart();a.equal(s.snapshot().freezeRemainingMs,0);s.start();advance(5000);a.equal(s.tick().state,'failed');
});

test('sand: exact whole-second bonus preserves fractional elapsed time and moves',()=>{
 const {s,advance}=setup(10);let count=0;s.start();advance(1750);
 a.equal(s.addTime(10,()=>{count++;return true;}),true);a.equal(s.snapshot().seconds,19);
 a.equal(s.snapshot().moves,0);advance(250);a.equal(s.tick().seconds,18);
 advance(17999);a.equal(s.tick().state,'playing');advance(1);a.equal(s.tick().state,'failed');a.equal(count,1);
});
test('sand: freeze duration and elapsed split unchanged when restoring time while frozen',()=>{
 const {s,advance}=setup(10);s.start();advance(1000);s.activateFreeze(5,()=>true);advance(1500);
 a.equal(s.addTime(10,()=>true),true);a.equal(s.snapshot().seconds,19);a.equal(s.snapshot().freezeRemainingMs,3500);
 advance(4000);a.equal(s.tick().seconds,19);a.equal(s.snapshot().frozen,false);advance(500);a.equal(s.tick().seconds,18);
});
test('sand: no charge for invalid bonus, ready, hidden, expired, overflow or finished round; failed spend changes nothing',()=>{
 const {s,advance}=setup(5);let count=0;const consume=()=>{count++;return true;};
 a.equal(s.addTime(10,consume),false);s.start();
 for(const n of [0,-1,NaN,Infinity,1.25,Number.MAX_SAFE_INTEGER])a.equal(s.addTime(n,consume),false);
 a.equal(s.addTime(Math.floor(Number.MAX_SAFE_INTEGER/1000),consume),false);
 s.suspend();a.equal(s.addTime(10,consume),false);s.resume();
 a.equal(s.addTime(10,()=>false),false);a.throws(()=>s.addTime(10,()=>{throw Error('quota');}));a.equal(s.snapshot().seconds,5);
 advance(5000);a.equal(s.addTime(10,consume),false);a.equal(s.snapshot().state,'failed');
 s.restart();s.start();s.record({ok:true,exited:true},0);a.equal(s.addTime(10,consume),false);a.equal(count,0);
});
test('starting over within a round begins the moves again and leaves the clock, a running freeze and added time alone',()=>{
  const {s,advance}=setup();a.equal(s.rewind().state,'ready');s.start();advance(1500);s.record({ok:true,dx:1,dy:0},3);s.addTime(10,()=>true);s.activateFreeze(3,()=>true);advance(1000);const was=s.tick();a.equal(was.moves,1);const now=s.rewind();
  a.equal(now.moves,0);a.equal(now.remainingMs,was.remainingMs);a.equal(now.freezeRemainingMs,was.freezeRemainingMs);a.equal(now.state,'playing');advance(60000);a.equal(s.tick().state,'failed');a.equal(s.rewind().state,'failed');
});
