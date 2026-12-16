import {BufferGeometry,Float32BufferAttribute} from 'three'

// Older body shells have a few large triangles underneath each lens,
// grille or licence plate. Only split these on impact. Use the same
// midpoint for an edge and its neighbour, including the original UV seam.
export function refineBumper(source){
 const {position,normal,uv}=source.attributes
 const p=Array.from(position.array),n=Array.from(normal.array),t=uv?Array.from(uv.array):null
 const vertices=new Map(),indices=[]
 const middle=(a,b)=>{
  const key=a<b?a*1048576+b:b*1048576+a
  if(vertices.has(key))return vertices.get(key)
  const i=p.length/3
  for(let j=0;j<3;j++){
   p.push((p[3*a+j]+p[3*b+j])*.5)
   n.push((n[3*a+j]+n[3*b+j])*.5)
  }
  if(t)t.push((t[2*a]+t[2*b])*.5,(t[2*a+1]+t[2*b+1])*.5)
  vertices.set(key,i)
  return i
 }
 // Test the endpoints alone so both incident faces agree on subdivision.
 const length=(a,b)=>{
  const span=(p[3*a]-p[3*b])**2+(p[3*a+1]-p[3*b+1])**2+.129*(p[3*a+2]-p[3*b+2])**2
  return Math.max(Math.abs(p[3*a+2]),Math.abs(p[3*b+2]))>1.89?span:span*.24
 }
 function split(a,b,c){
  const end=Math.max(Math.abs(p[3*a+2]),Math.abs(p[3*b+2]),Math.abs(p[3*c+2]))
  if(end>1.626&&Math.min(p[3*a+1],p[3*b+1],p[3*c+1])<1.147){
   const ab=length(a,b),bc=length(b,c),ca=length(c,a),long=Math.max(ab,bc,ca)
   if(long>.068**2){
    if(long===bc)return bisect(b,c,a)
    if(long===ca)return bisect(c,a,b)
    return bisect(a,b,c)
   }
  }
  indices.push(a,b,c)
 }
 function bisect(a,b,c){
  const m=middle(a,b)
  split(a,m,c);split(m,b,c)
 }
 const ix=source.index?.array
 if(ix)for(let i=0;i<ix.length;i+=3)split(ix[i],ix[i+1],ix[i+2])
 else for(let i=0;i<position.count;i+=3)split(i,i+1,i+2)
 if(!vertices.size)return source
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(p,3))
 g.setAttribute('normal',new Float32BufferAttribute(n,3))
 if(t)g.setAttribute('uv',new Float32BufferAttribute(t,2))
 g.setIndex(indices);g.normalizeNormals()
 return g
}
