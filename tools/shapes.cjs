// The campaign's block shapes, shared by the generator, the replay checker and the build.
const MASKS={o:['X'],h2:['XX'],v2:['X','X'],h3:['XXX'],v3:['X','X','X'],a:['X.','XX'],b:['.X','XX'],c:['XX','X.'],d:['XX','.X'],q:['XX','XX'],t:['XXX','.X.'],i:['.X.','XXX'],z:['XX.','.XX'],s:['.XX','XX.'],x:['.X.','XXX','.X.']};
module.exports=Object.fromEntries(Object.entries(MASKS).map(([id,rows])=>[id,{id,rows,cells:rows.flatMap((r,y)=>[...r].flatMap((v,x)=>v==='X'?[[x,y]]:[]))}]));
