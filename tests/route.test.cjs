const test=require('node:test'),a=require('node:assert/strict'),G=require('../geometry.js'),R=require('../app/route.js'),P=require('../tools/pack-levels.cjs'),shapes=require('../tools/shapes.cjs'),path=require('node:path');
for(const dir of ['campaign','daily'])test('the carried route solves every '+dir+' board',()=>{
  const fs=require('node:fs'),at=path.join(__dirname,'../content',dir),bad=[];
  for(const f of fs.readdirSync(at).filter(f=>/^\d+\.json$/.test(f))){const e=P.read(at,f),engine=G.create(e.level,shapes);
    for(const step of R.read(R.write(e)))if(!R.drag(engine,step)){bad.push(f);break;}
    if(!bad.includes(f)&&engine.snapshot().length)bad.push(f+' unfinished');}
  a.deepEqual(bad.slice(0,8),[],bad.length+' boards');
});
