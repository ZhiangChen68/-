import {MathUtils} from 'three'
import {refineBumper} from './bumper.js'

const {abs,max,sqrt}=Math
const {smoothstep}=MathUtils
const start=1.626

// A broad crush zone, a displaced corner and two converging compression
// folds. The plate and the flat face of its carrier move as a single panel.
function profile(sign,bias,plate,detail){
 const center=.674*bias
 const flat=.337-.151*abs(bias)
 return (x,y)=>{
  const u=x-center,v=y-.498
  const anchor=(1-smoothstep(abs(x),.264,.562))*(1-smoothstep(abs(y-plate),.107,.271))
  if(anchor===1)return flat
  const force=1-smoothstep(u*u+1.41*v*v,0,.919)
  const ridge=abs(u+.27*v-.045)
  const fold=abs(v+.153*u+.012)
  const creases=(.077*max(0,1-abs(fold-.093)/.089)-.064*max(0,1-fold/.091)
   +.091*max(0,1-abs(ridge-.243)/.159))*(1-smoothstep(ridge,.391,.71))
  const buckle=.061+.243*force+.024*sign*u+detail*creases*(1-.82*smoothstep(abs(x),.663,.799))
  const falloff=1-smoothstep(y,.711,1.143)
  return flat*anchor+(1-anchor)*falloff*buckle
 }
}

function zone(sign,load,bias,height,detail){
 return {load,sign,dx:-.099*bias,dy:.207+.018*sign,field:profile(sign,bias,height,detail)}
}

// The displacement is a scalar times one constant vector per end. A
// rank-one inverse transpose carries the original smooth panel normals
// through the fold without losing the hard edges around glass and trim.
function press(end,x,y,z,p,n,i){
 const distance=abs(z)-start
 if(!end.load||distance<=0)return
 const {load,sign,dx,dy,field}=end
 const t=Math.min(1,distance/.192)
 const reach=distance*t*(2-t)*load
 const k=field(x,y),d=reach*k
 p[i]=x+dx*d;p[i+1]=y+dy*d;p[i+2]=z-sign*d
 if(!n||!d)return
 const h=.0007
 const gx=(field(x+h,y)-k)*(reach/h),gy=(field(x,y+h)-k)*(reach/h)
 const gz=sign*k*load*t*(4-3*t)
 let a=n[i],b=n[i+1],c=n[i+2]
 const dot=(dx*a+dy*b-sign*c)/max(.18,1+dx*gx+dy*gy-sign*gz)
 a-=dot*gx;b-=dot*gy;c-=dot*gz
 const scale=1/sqrt(max(1e-20,a*a+b*b+c*c))
 n[i]=a*scale;n[i+1]=b*scale;n[i+2]=c*scale
}

export function crumple(frame,groups,id){
 const deform=[],mounted=[],labels=[],cache=new Map()
 const front=frame.getObjectByName('frontLicense')?.position.y||.43
 const rear=frame.getObjectByName('license').position.y
 const detail=['model3','modely','porsche','ferrari'].includes(id)?1:.294
 for(const group of [frame,...groups])for(const o of group.children){
  if(o.isMesh&&o.position.lengthSq()<1e-8)deform.push(o)
  else if((o.isMesh||o.userData.mounted)&&abs(o.position.z)>start){
   // A decal follows the steel below each texel. Keep its local origin
   // intact so a hatch can still move the entire badge as one object.
   if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.geometry.attributes.position.count>4&&
      o.name!=='license'&&o.name!=='frontLicense'){
    o.updateMatrix()
    const attr=o.geometry.attributes.position
    labels.push({node:o,source:attr.array.slice(),inverse:o.matrix.clone().invert()})
   }else mounted.push([o,o.position.clone()])
  }
 }
 let previous=0,back=0,frontAt=0,rearAt=0
 const point=[0,0,0]
 function dent(total=0,marks){
  const {rear:share=0,frontX=0,rearX=0}=marks||{}
  if(previous===total&&(!total||back===share&&frontAt===frontX&&rearAt===rearX))return
  previous=total;back=share;frontAt=frontX;rearAt=rearX
  const a=zone(-1,total-share,frontX,front,detail),b=zone(1,share,rearX,rear,detail)
  for(const [node,place] of mounted){
   place.toArray(point)
   press(place.z<0?a:b,place.x,place.y,place.z,point,null,0)
   node.position.fromArray(point)
  }
  for(const {node,source,inverse} of labels){
   const attr=node.geometry.attributes.position,p=attr.array
   p.set(source)
   const end=node.position.z<0?a:b
   if(end.load){
    attr.applyMatrix4(node.matrix)
    for(let i=0;i<p.length;i+=3)press(end,p[i],p[i+1],p[i+2],p,null,i)
    attr.applyMatrix4(inverse)
   }
   attr.needsUpdate=true
   node.geometry.boundingSphere=node.geometry.boundingBox=null
  }
  for(const mesh of deform){
   if(!cache.has(mesh)){
    if(!total)continue
    const base=mesh.geometry
    if(!base.boundingBox)base.computeBoundingBox()
    const {min,max}=base.boundingBox
    if(min.z>=-start&&max.z<=start||min.y>1.15)continue
    if(detail<1)mesh.geometry=refineBumper(base)
    const {position,normal}=mesh.geometry.attributes
    cache.set(mesh,{base,points:position.array.slice(),normals:mesh.material.isMeshBasicMaterial?null:normal?.array.slice()})
   }
   const g=mesh.geometry,{position,normal}=g.attributes
   const {base,points,normals}=cache.get(mesh)
   if(!total&&g!==base){mesh.geometry=base;g.dispose();continue}
   const p=position.array,n=normals?normal.array:null
   p.set(points);n?.set(normals)
   if(total)for(let i=0;i<p.length;i+=3){
    const z=p[i+2]
    if(abs(z)>start)press(z<0?a:b,p[i],p[i+1],z,p,n,i)
   }
   position.needsUpdate=true
   if(n)normal.needsUpdate=true
   g.boundingBox=g.boundingSphere=null
  }
  if(!total)cache.clear()
 }
 return {dent,deform}
}
