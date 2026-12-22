// Renders every effect without speakers: each must be audible, must not clip, and the ones that matter must differ from each other.
const {chromium}=require('playwright'),path=require('node:path');
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://'+path.resolve(__dirname,'../../dist/index.html'));await p.waitForSelector('body[data-ready]',{timeout:9000});
  const got=await p.evaluate(async()=>{const out={};for(const n of workshopSound.names){const d=await workshopSound.render(n);let peak=0,last=0,zero=0;const shape=[];for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>peak)peak=v;if(v>.004)last=i;if(i&&(d[i]<0)!==(d[i-1]<0)&&v>.002)zero++;}
    for(let k=0;k<14;k++){let e=0,z=0;for(let i=k*2205;i<(k+1)*2205;i++){e+=d[i]*d[i];if((d[i]<0)!==(d[i-1]<0))z++;}shape.push(Math.sqrt(e/2205)*20,z/2205*4*(e>1e-4));}
    out[n]={peak:+peak.toFixed(2),secs:+(last/22050).toFixed(2),shape};}return out;});
  let bad=0;const say=(ok,t)=>{if(!ok){bad++;console.log('FAIL',t);}};
  for(const [n,s] of Object.entries(got)){console.log(n.padEnd(8),'peak',String(s.peak).padEnd(5),s.secs+'s');say(s.peak>.02&&s.peak<1,n+' level');say(s.secs<3.3,n+' ends');}
  const far=(x,y)=>Math.hypot(...x.shape.map((v,i)=>v-y.shape[i]));const main=['win','fail','freeze','hammer','sand','thaw','cheer','sad','door','crate','heartbreak','gift','prize','chest','found','rush','drop'];
  for(const x of main)for(const y of main)if(x<y)say(far(got[x],got[y])>.5,`${x} and ${y} are too alike (${far(got[x],got[y]).toFixed(2)})`);
  console.log(bad?bad+' problems':'all effects audible, unclipped and distinct');await b.close();process.exit(bad?1:0);})();
