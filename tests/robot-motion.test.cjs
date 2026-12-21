const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const motion=require('../robot-motion.js');
const style=vm.runInNewContext(fs.readFileSync('settings/robot-motion.js','utf8')+'\nworkshopRobotMotionStyle');
const cold=vm.runInNewContext(fs.readFileSync('settings/freeze.js','utf8')+'\nworkshopFreezeStyle').coldPose;
const input=(state='playing',seconds=40,frozen=false)=>({state,seconds,frozen,suspended:false});
const pose=(state,age,target=null,reduced=false)=>motion.poseAt(state,age,target,style,cold,reduced);
test('robot mood: explicit precedence of terminal, rewind, winter and graded countdown thresholds',()=>{
 const m=(s,rewinding=false,initialSeconds=40)=>motion.mode(s,{initialSeconds,rewinding},style);
 a.equal(m(input('ready')),'idle');a.equal(m(input('playing',16)),'watching');a.equal(m(input('playing',15)),'worried');a.equal(m(input('playing',6)),'urgent');
 a.equal(m(input('playing',1,true)),'cold');a.equal(m(input('won',0,true)),'won');a.equal(m(input('failed',0,true)),'failed');a.equal(m(input('failed',0,true),true),'rewinding');
 a.equal(m(input('playing',10),false,10),'watching');a.equal(m(input('playing',3),false,10),'worried');a.equal(m(input('playing',1),false,10),'urgent');
});
test('robot idle, blink and independent concerned fingers are expressive but bounded; reduced motion skips periodic poses',()=>{
 a.deepEqual(pose('idle',0),{});a.ok(pose('idle',3750).eyeLeft.scaleY<.15);
 a.ok(pose('idle',6200).body.y>0);a.deepEqual(pose('idle',6200,null,true),{});
 const concern=pose('worried',1150),urgent=pose('urgent',1150);
 a.ok(urgent.browLeft.y<concern.browLeft.y);a.ok(Math.abs(urgent.browLeft.angle)>Math.abs(concern.browLeft.angle));
 a.ok(urgent.fingerLeft.opacity>0);a.ok(urgent.fingerRight.angle>0);a.ok(pose('urgent',1150,null,true).fingerRight.opacity===0);
 a.deepEqual(pose('cold',10000),cold);a.deepEqual(pose('rewinding',10000),{});
});
test('robot gaze follows clamped logical block position, composes with worry, stays within editable eye offset',()=>{
 const l=pose('watching',0,{x:-1,y:-1}),r=pose('watching',0,{x:1,y:1});
 a.ok(l.eyeLeft.x<0);a.ok(r.eyeLeft.x>0);a.ok(r.eyeLeft.y>l.eyeLeft.y);
 const w=pose('urgent',0,{x:100,y:100});a.equal(w.eyeLeft.x,style.tracking.eyeX);a.equal(w.eyeLeft.y,style.tracking.eyeY);a.ok(w.browLeft.angle<0);
 a.ok(Number.isFinite(pose('watching',0,{x:NaN,y:Infinity}).eyeRight.x));
 a.deepEqual(pose('cold',0,{x:-1,y:1}),cold);
});
test('robot terminal sequences settle once, retreat behind placard with foreground grips hidden before body',()=>{
 const win=pose('won',350);a.ok(win.body.y>0);a.ok(win.fingerRight.opacity>0);
 a.equal(pose('won',3000).body.y,0);a.deepEqual(pose('won',3000),pose('won',6000));
 const f=pose('failed',400);a.ok(f.body.x<0&&f.body.y>0&&f.body.scale<1);a.ok(f.topGrip.opacity<.01);a.ok(f.body.opacity>.9);
 const end=pose('failed',800);a.equal(end.body.opacity,0);a.equal(end.sideGrip.opacity,0);a.deepEqual(pose('failed',10000),end);a.deepEqual(pose('failed',0,null,true),end);
});
test('robot presentation mount is deterministic, no duplicate pose writes, pauses time across hide, instant reset',()=>{
 let now=0,reduced=false,poses=[],resets=0;
 const scene={dataset:{},style:{setProperty(){}}},view=motion.mount({robot:{setPose:p=>poses.push(p),reset:()=>resets++},scene,style,coldPose:cold,initialSeconds:40,now:()=>now,duration:ms=>reduced?0:ms});
 const ready=input('ready');view.render(ready);view.render(ready);a.equal(poses.length,1);
 now=3750;view.render(ready);a.ok(poses.at(-1).eyeLeft.scaleY<.15);
 view.render(ready,{paused:true});now=20000;view.render(ready,{paused:true});a.equal(poses.length,2);
 view.render(ready);a.equal(poses.length,2);now+=300;view.render(ready);a.deepEqual(poses.at(-1),{});
 view.render(input('failed',0));now+=400;view.render(input('failed',0));a.ok(poses.at(-1).body.y>0);
 view.reset();a.equal(resets,1);view.render(ready,{rewinding:true});a.equal(scene.dataset.robotMood,'rewinding');a.deepEqual(poses.at(-1),{});
 reduced=true;view.render(input('failed',0));a.equal(poses.at(-1).body.opacity,0);
});
test('robot motion is separately bundled with presentation-only CSS and no new animation clock',()=>{
 const css=fs.readFileSync('settings/robot-motion.css','utf8');a.match(css,/transition: transform var\(--robot-pose-transition\)/);
 a.doesNotMatch(css,/#deck|#pieces|\.board|\.timer\s*\{/);
 a.doesNotMatch(fs.readFileSync('robot-motion.js','utf8'),/setInterval\(|requestAnimationFrame\(|localStorage|boardEngine/);
 for(const file of ['dist/index.html','dist/offline/index.html']){
  const html=fs.readFileSync(file,'utf8');a.ok(html.includes('const workshopRobotMotionStyle'));a.ok(html.includes('const workshopRobotMotion='));
 }
});
