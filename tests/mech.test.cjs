const test=require('node:test'),a=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const G=require('../geometry.js'),shapes=require('../tools/shapes.cjs'),{verifyReplay}=require('../tools/replay.cjs'),{read}=require('../tools/pack-levels.cjs');
const dir=path.join(__dirname,'../content/campaign');
const all=Array.from({length:1000},(_,i)=>read(dir,String(i+1).padStart(3,'0')+'.json'));
const has={holes:l=>l.holes,lift:l=>l.lift,rest:l=>l.gates.some(g=>g.rests),bomb:l=>l.pieces.some(p=>p.fuse),new:l=>l.pieces.some(p=>['t','i','z','s','x'].includes(p.shape))};
test('every level the game carries plays through to an empty board',()=>{
  for(const e of all){const r=verifyReplay(e.level,shapes,e.replay);a.ok(r.ok,`level ${e.level.number}: ${r.reason}`);}
});
test('new things arrive a few at a time, never before level 10, and stay in use',()=>{
  for(const e of all.slice(0,9))for(const k in has)a.ok(!has[k](e.level),`level ${e.level.number} has ${k}`);
  const first=Object.fromEntries(Object.keys(has).map(k=>[k,all.findIndex(e=>has[k](e.level))+1]));
  a.deepEqual(first,{holes:10,lift:73,rest:30,bomb:40,new:21});
  for(const k in has)a.ok(all.slice(800).filter(e=>has[k](e.level)).length>=10,`${k} still appears late on`);
});
const level=(more,pieces)=>({schemaVersion:1,id:'t',columns:5,rows:5,countdownSeconds:60,pieces,gates:[{id:'l',side:'left',start:0,span:1,color:'red'},{id:'r',side:'right',start:0,span:1,color:'blue'}],...more});
const o=(id,color,column,row,more)=>({id,shape:'o',color,column,row,...more});
test('a resting exit opens again after another is used, and never shuts her in',()=>{
  const two=[o('a','red',1,0),o('b','red',2,0),o('c','blue',3,0)],l=level({},two);l.gates[0].rests=true;
  const b=G.create(l,shapes);a.ok(b.exit('a',-2,0).ok);a.ok(b.resting('l'));a.equal(b.exitPath('b',-1,0),null);
  a.ok(b.exit('c',2,0).ok);a.ok(!b.resting('l'));a.ok(b.exitPath('b',-1,0));
  const alone=level({},two.slice(0,2));alone.gates[0].rests=true;
  const c=G.create(alone,shapes);a.ok(c.exit('a',-2,0).ok);a.ok(!c.resting('l'),'nothing else can be used, so it stays open');a.ok(c.exitPath('b',-1,0));
});
test('the platform brings its blocks up only when the floor over it is clear',()=>{
  const l=level({lift:{column:0,row:0,width:3,height:2}},[o('a','red',1,0),o('b','blue',2,0),o('u','red',1,0,{lifted:true})]),b=G.create(l,shapes);
  a.equal(b.snapshot().length,2);a.equal(b.lifted().length,1);
  a.equal(b.exit('a',-2,0).risen,undefined);a.deepEqual(b.exit('b',3,0).risen,['u']);a.equal(b.lifted().length,0);a.equal(b.snapshot().length,1);a.ok(b.exitPath('u',-1,0));
});
test('a square cut from the board blocks like a wall',()=>{
  const b=G.create(level({holes:[[2,0]]},[o('a','blue',1,0)]),shapes);a.equal(b.exitPath('a',1,0),null);a.equal(b.move('a',1,0).ok,false);
});
