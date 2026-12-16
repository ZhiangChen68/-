import {Raycaster,Vector3,MathUtils} from 'three'

const smooth=(a,b,x)=>MathUtils.smoothstep(x,a,b)
const mix=(a,b,t)=>a+(b-a)*t

// Construct each rolled arch in its own fender space, before the lower
// corners of the bumper, the sill and the wheel well are bent together.
export function teslaArches(ctx,axles,arch,r,liner,flank){
 const {s,suv,profile,floor,rearCut,m,shell,silk,seam,kit,pt,line,surf}=ctx
 const {steps,sample,facet}=kit,{paint,vent,trim}=m
 const fenders=[]
 const fender=rows=>fenders.push(surf(paint,rows))
 // The wheel arch follows the fender width and closes at both ends.
 for(const axle of axles){
  const contour=(d,dx)=>{
   const row=steps(64,0,Math.PI,t=>{
    const z=axle-d*Math.cos(t)
    return pt(sample(profile,z)[1]+dx,r+d*Math.sin(t),z)
   })
   const [a,,b]=row[0],[x,,q]=row.at(-1)
   for(let i=1;i<=6;i++){
    const t=i/6,y=mix(r,floor+.004,t)
    row.unshift([a-s*.009*t,y,b]);row.push([x-s*.009*t,y,q])
   }
   return row
  }
  // One stamped facet on the saloon, plus an unpainted return on the SUV.
  // Both the radiused corners and their straight tails use the same widths.
  const lip=contour(arch-.005,suv?.001:-.006)
  const upper=contour(arch+(suv?.032:.058),suv?.008:.005)
  const band=lip.map(([x,y,z],i)=>{
   const [a,b,q]=upper[i]
   const corner=(t,off)=>[mix(a,x,t)+s*off,mix(b,y,t),mix(q,z,t)]
   return [corner(0,-.007),corner(.015,-.001),corner(.043,0),corner(.075,.00023),
    corner(.257,.00052),corner(.893,.00051),corner(.969,.00031),corner(.992,0),
    corner(1,-.001),corner(1,-.003),corner(1,-.019),corner(1,-.043)]
  })
  if(suv)surf(trim,band)
  else{
   surf(trim,band.slice(0,3));surf(trim,band.slice(-3))
   fender(band.slice(2,-2))
  }
  const basin=lip.map(([x,y,z])=>{
   const dz=(axle-z)*.024
   return [[x-.002*s,y-.002,z],[x-.01*s,y-.009,z+dz],[s*.583,y-.009,z+dz]]
  })
  surf(liner,basin)
  for(const [i,d] of [[0,-1],[lip.length-1,1]]){
   const z=lip[i][2]
   surf(liner,steps(6,0,1,(_,j)=>{
    const [a,b,c]=lip[i+(i===0?j:-j)]
    return [[a-s*.023,b-.0001,c],[a-s*.023,b-.0001,c+.036*d],[s*.592,b-.0001,z+.036*d]]
   }))
  }
  facet(shell,liner,basin.map(row=>row[2]))
  for(const row of [band[0],band.at(-1)])facet(shell,vent,row)
  line(silk,lip,suv?.0038:.0022,112)
  if(suv){
   line(silk,upper,.0023)
   const edge=contour(arch+.093,.002)
   const flare=edge.map(([,y,z],i)=>{
    const [a,b,c]=upper[i]
    const [x]=flank(z,y,.0018)
    const corner=(t,off)=>[mix(x,a,t)+s*off,mix(y,b,t),mix(z,c,t)]
    return [corner(0,-.004),corner(.014,-.0003),corner(.05,0),
     corner(.18,.0008),corner(.648,.0009),corner(.958,.0004),corner(1,-.00015)]
   })
   if(axle>0){
    // Terminate the painted arch at the top of the dark rear valance.
    const belt=z=>mix(.615,.551,smooth(0,1,(rearCut-z)/(rearCut-axle-arch-.0003)))
    const last=flare.findLastIndex(row=>row.every(([,y,z])=>y>belt(z)))
    const join=flare[last].map((p,j)=>{
     const q=flare[last+1][j],d=p[1]-belt(p[2])
     const t=d/(d+belt(q[2])-q[1])
     const z=mix(p[2],q[2],t)
     return [mix(p[0],q[0],t),belt(z),z]
    })
    fender([...flare.slice(0,last+1),join])
    surf(trim,[join,...flare.slice(last+2)])
   }else fender(flare)
  }
 }
 // The rear door and bumper seams cross the flare. Seat them on its
 // actual surface, and stop at the inner lip or the contrasting trim.
 const ray=new Raycaster(new Vector3(),new Vector3(-s,0,0))
 function panelEdge(z,y){
  const hit=flank(z,y,.0018)
  const axle=axles[z<0?0:1]
  if(Math.abs(z-axle)>arch+.129)return hit
  ray.ray.origin.set(s*1.12,y,z)
  const face=ray.intersectObjects(fenders,false)[0]
  if(face&&face.point.x*s+.002>hit[0]*s)return [face.point.x+s*.002,y,z]
  return hit
 }
 function shoulderCut(start){
  const angle=suv?.565:.569,d=arch+(suv?.033:-.005)
  const [x,y,z]=start,end=axles[0]-d*Math.sin(angle),h=r+d*Math.cos(angle)
  const points=steps(32,0,1,t=>{
   const q=mix(z,end,t)+.008*Math.sin(Math.PI*t)
   return t===0?[x,y,z]:panelEdge(q,mix(y,h,t**1.59))
  })
  line(seam,points,.0019,49)
 }
 return {panelEdge,shoulderCut}
}
