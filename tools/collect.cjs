/* Takes boards made by tools/forge.cpp, replays each solution in the real engine, sets its clock and stores it in the campaign.
   node tools/collect.cjs from-dir [to-dir]   Nothing that fails a check is stored. */
const fs=require('node:fs'),path=require('node:path'),{verifyReplay}=require('./replay.cjs'),shapes=require('./shapes.cjs'),clock=require('./clock.cjs'),{fair}=require('./rules.cjs');
const [from,to=path.join(__dirname,'../content/campaign')]=process.argv.slice(2);let kept=0;const bad=[];
for(const f of fs.readdirSync(from).filter(f=>/^\d+\.json$/.test(f))){
  let e;try{e=JSON.parse(fs.readFileSync(path.join(from,f),'utf8'));}catch(x){bad.push(f+' unreadable');continue;}
  const r=verifyReplay(e.level,shapes,e.replay),why=r.ok?fair(e):r.reason+' at '+r.step+' '+(r.detail??'');
  if(why){bad.push(f+' '+why);continue;}
  e.level.countdownSeconds=clock.seconds(e.level.number,e.drags.length,e.shift,e.level);kept++;
  if(from!==to&&to!=='-')fs.writeFileSync(path.join(to,f),JSON.stringify(e)+'\n');
}
console.log(kept+' boards verified'+(bad.length?', '+bad.length+' refused: '+bad.slice(0,8).join('; '):''));if(bad.length)process.exitCode=1;
module.exports={};
