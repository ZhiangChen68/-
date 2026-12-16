import * as T from 'three'

// Build an indexed part once and share it between all the nearby instances.
// Separate patches preserve hard creases. Samples within a patch have smooth
// normals. All dimensions are relative to the centre of the traffic actor.
export const range=(n,start,end,fn)=>Array.from({length:n+1},(_,i)=>fn(start+(end-start)*i/n,i))
export const sides=[-1,1]
export const {lerp,smoothstep,clamp}=T.MathUtils
export const {sin,cos,PI,abs}=Math

export function trafficMesh(){
 const pos=[],index=[],tint=[]
 const shade=new T.Color()
 const point=p=>{pos.push(...p);tint.push(shade.r,shade.g,shade.b)}
 function patch(color,rows,flip=false){
  shade.set(color)
  const stride=rows[0].length
  for(let i=0;i<rows.length;i++)for(let j=0;j<stride;j++){
   const k=pos.length/3
   point(rows[i][j])
   if(i&&j){
    const a=k-stride-1,b=k-1,d=k-stride
    if(flip)index.push(a,d,b,b,d,k)
    else index.push(a,b,d,b,k,d)
   }
  }
 }
 function cap(color,row){
  shade.set(color)
  const k=pos.length/3
  for(const p of row)point(p)
  for(let i=2;i<row.length;i++)index.push(k,k+i-1,k+i)
 }
 function quad(color,a,b,c,d){patch(color,[[a,b],[d,c]])}
 function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'ZYX'))
  mat.setPosition(x,y,z)
  const ring=k=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>new T.Vector3(a*.5,b*.5,k*d*.5).applyMatrix4(mat).toArray())
  const p=ring(1),q=ring(-1)
  cap(c,p);cap(c,[...q].reverse())
  for(let j=0;j<4;j++){const i=(j+1)%4;quad(c,q[j],q[i],p[i],p[j])}
 }
 function oval(color,x,y,z,w,h,d,n=12,k=6,power=.81){
  const u=t=>Math.sign(t)*abs(t)**power
  patch(color,range(k,-PI/2,PI/2,a=>range(n,0,2*PI,b=>
   [x+w*u(cos(a)*cos(b)),y+h*u(sin(a)),z+d*u(cos(a)*sin(b))])))
 }
 function rod(c,a,b,r,segments=6){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  const axis=end.clone().sub(start).normalize()
  const x=new T.Vector3(...(abs(axis.x)>.94?[0,1,0]:[1,0,0])).cross(axis).normalize()
  const z=x.clone().cross(axis)
  const circle=pt=>range(segments,0,PI*2,t=>pt.clone().addScaledVector(x,r*cos(t)).addScaledVector(z,r*sin(t)).toArray())
  patch(c,[circle(start),circle(end)])
 }
 function stripe(color,list,dx,dy,dz){
  patch(color,list.map(([x,y,z])=>[[x-dx,y-dy,z-dz],[x+dx,y+dy,z+dz]]))
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  g.setIndex(index);g.computeVertexNormals()
  return g
 }
 return {box,patch,cap,quad,rod,stripe,oval,geometry}
}

// Piecewise cubic interpolation with shared tangents at every section.
export function section(table,z){
 let i=0
 while(i<table.length-2&&z>table[i+1][0])i++
 const a=table[i],b=table[i+1],before=table[Math.max(0,i-1)],after=table[Math.min(table.length-1,i+2)]
 const span=b[0]-a[0],t=clamp((z-a[0])/span,0,1)
 return a.map((p,j)=>{
  const left=(b[j]-before[j])/(b[0]-before[0]),right=(after[j]-p)/(after[0]-a[0])
  return p+(b[j]-p)*t*t*(3-2*t)+span*t*(1-t)*((1-t)*left-t*right)
 })
}
