// The later mechanics played with real drags: a level of each kind won from its stored solution, the resting shutter, the platform coming up,
// and a bomb left to go off. SHOTS=folder also saves pictures.
const fs=require('node:fs'),path=require('node:path'),K=require('./kit.js');
const extras=path.join(K.root,'content/extras'),SHOTS=process.env.SHOTS;
const all=fs.readdirSync(extras).sort((a,b)=>parseInt(a)-parseInt(b)).map(f=>JSON.parse(fs.readFileSync(path.join(extras,f),'utf8')));
const pick=(test,count=2)=>all.filter(e=>test(e.level)).slice(0,count).map(e=>e.level.number);
const kinds={shape:l=>l.holes,rest:l=>l.gates.some(g=>g.rests),bomb:l=>l.pieces.some(p=>p.fuse),lift:l=>l.lift,newShape:l=>l.pieces.some(p=>['t','i','z','s','x'].includes(p.shape)),mixed:l=>l.lift&&l.gates.some(g=>g.rests)};
let failed=0;const check=(ok,what)=>{console.log((ok?'ok   ':'FAIL ')+what);if(!ok)failed++;};
const begin=async(n)=>{const t=await K.open({save:K.saved(n-1),touch:false});await t.press('Play level');if(await t.dialog())await t.p.evaluate(()=>document.querySelector('#dialog-actions .go').click());await t.p.waitForFunction(()=>workshopDebug.play&&!workshopDebug.play.session.snapshot().suspended);return t;};
const shot=async(t,name)=>{if(SHOTS)await t.p.screenshot({path:`${SHOTS}/${name}.png`});};
(async()=>{
  for(const [kind,test] of Object.entries(kinds)){
    for(const n of pick(test)){
      const t=await begin(n),lifted=await t.p.evaluate(()=>workshopDebug.play.engine.lifted().length);let shutter=false,rose=false;
      const wrong=await t.solve(n,{each:async i=>{const s=await t.p.evaluate(()=>{const P=workshopDebug.play;return P&&{rest:P.level.gates.some(g=>P.engine.resting(g.id)),up:Boolean(P.rising)};});
        if(s?.rest&&!shutter){shutter=true;await t.p.waitForTimeout(400);await shot(t,`rest-${n}`);}
        if(s?.up&&!rose){rose=true;await t.p.waitForTimeout(450);await shot(t,`rise-${n}`);}}});
      await t.p.waitForTimeout(300);const result=await t.p.evaluate(()=>workshopDebug.play?.result);
      check(!wrong&&result==='won',`${kind}: level ${n} won by dragging${wrong?' — '+wrong:''} (${result})`);
      if(lifted)check(rose,`level ${n}: the platform came up (${lifted} blocks)`);
      if(kind==='rest')console.log(`     level ${n}: shutter seen ${shutter}`);
      check(!t.errors.length,`level ${n}: no errors ${t.errors.join('; ')}`);await t.close();
    }
  }
  { const n=pick(kinds.bomb,1)[0],t=await begin(n);
    await t.p.evaluate(()=>{const P=workshopDebug.play,q=P.engine.snapshot().find(q=>q.fuse);P.session.start();P.burnt=q.fuse*1000-800;});
    await t.p.waitForTimeout(1600);const s=await t.p.evaluate(()=>{const P=workshopDebug.play;return {uses:P.uses,result:P.result??null,blown:P.blown.size};});await shot(t,'boom');
    check(s.uses===1&&s.blown===1&&!s.result,`a bomb left in takes one star and play goes on ${JSON.stringify(s)}`);await t.p.waitForTimeout(1500);
    check((await t.p.evaluate(()=>workshopDebug.play.uses))===1,'and only one');check(!t.errors.length,'no errors '+t.errors.join('; '));await t.close(); }
  console.log(failed?`${failed} failed`:'all passed');process.exitCode=failed?1:0;
})();
