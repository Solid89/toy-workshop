/* The bench rules every board keeps. fair(entry) names the first one broken, or null.
   One exit per colour, exactly as long as its largest block needs; at most five colours; no block starts at its own exit;
   an alarm leaves room for a few spare drags. */
const shapes=require('./shapes.cjs'),{TURN}=require('../geometry.js');
const size=s=>[shapes[s].rows[0].length,shapes[s].rows.length];
const across=(p,side)=>{const v=side==='left'||side==='right'?1:0;let n=size(p.shape)[v];if(p.turns)for(let s=TURN[p.shape][0];s!==p.shape;s=TURN[s][0])n=Math.min(n,size(s)[v]);return n;};
const wears=(p,L)=>p.raw?L.pots.map(t=>t.color):[p.color,p.inner,p.core].filter(Boolean);
const needed=(L,colors,side)=>Math.max(0,...L.pieces.filter(p=>wears(p,L).some(c=>colors.includes(c))).map(p=>across(p,side)));
const beside=(L,p,g)=>!p.raw&&(p.color==='rainbow'||p.color===g.color||p.color===g.swap)&&shapes[p.shape].cells.some(([a,b])=>{const x=p.column+a,y=p.row+b,v=g.side==='left'||g.side==='right';
  return (g.side==='left'?x===0:g.side==='right'?x===L.columns-1:g.side==='top'?y===0:y===L.rows-1)&&(v?y:x)>=g.start&&(v?y:x)<g.start+g.span;});
function fair({level:L,replay,drags}){
  const colors=L.gates.flatMap(g=>[g.color,g.swap].filter(Boolean));
  if(new Set(colors).size!==colors.length)return 'two exits of one color';
  if(new Set([...colors,...L.pieces.flatMap(p=>wears(p,L)).filter(c=>c!=='rainbow')]).size>5)return 'more than five colors';
  for(const g of L.gates)if(g.span!==needed(L,[g.color,g.swap].filter(Boolean),g.side))return 'exit '+g.color+' is not the size of its largest block';
  for(const p of L.pieces)if(!p.crate&&L.gates.some(g=>beside(L,p,g)))return p.id+' starts at its own exit';
  const left={};let at=0;drags.forEach((n,i)=>{for(const m of replay.moves.slice(at,at+n))if(m.action==='exit')left[m.pieceId]=i+1;at+=n;});
  for(const p of L.pieces)if(p.alarm&&p.alarm<left[p.id]+3)return p.id+' rings too soon';
  return null;
}
module.exports={fair,needed,beside};
