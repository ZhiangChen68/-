import * as T from 'three'

// Physical dimensions in chassis space. Glass run is the projection of an
// arm moving up the screen. The last number wraps the cowl around the nose.
//                  z0   run   pin  helper  radius   second  bow
const fittings={
 gt:        [-.934,.843,-.402,.087,.653,.457,.048],
 drift:     [-.781,.822,-.472,.091,.726,.559,.016],
 trail:     [-1.034,.69,-.501,.117,.734,.596,.02],
 electric:  [-1.151,.863,-.412,.084,.713,.489,.043],
 model3:    [-1.104,.906,-.469,.097,.706,.568,.041],
 modely:    [-1.127,.886,-.486,.102,.76,.596,.041],
 porsche:   [-.931,.866,-.412,.073,.66,.514,.079],
 ferrari:   [-1.036,.964,-.415,.073,.682,.535,.08]
}
export const wiperFit=id=>fittings[id]
// Park angle, travel angle, inner tip and spindle offset for each blade.
export const blades=[[.059,1.733,.077,.055],[.047,1.911,.065,.038]]
// Half-width and forward depth of the dark ceramic skirt at the glass base.
const bases={
 gt:[.61,.078],drift:[.79,.023],trail:[.818,.038],electric:[.618,.083],
 model3:[.765,.032],modely:[.769,.033],porsche:[.654,.092],ferrari:[.738,.067]
}
const fits=new Map()
// Rasterise a height field from the finished windscreen triangles once for
// each model. This captures the canted pillars and the curved lower rail on
// sports cars even after the body and glazing have been deformed together.
function scanScreen(frame,id,z0,range){
 if(fits.has(id))return fits.get(id)
 const cols=41,rows=48,dx=.78/(cols-1),dz=range/(rows-1)
 const data=new Float32Array(cols*rows)
 for(const object of frame.children){
  if(object.material?.name!=='glazing')continue
  const {attributes:{position:p},index}=object.geometry
  const vertex=i=>index?index.getX(i):i
  const size=index?index.count:p.count
  for(let i=0;i<size;i+=3){
   const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
   const x=p.getX(a),u=p.getX(b),r=p.getX(c)
   const z=p.getZ(a),v=p.getZ(b),s=p.getZ(c)
   if(Math.min(z,v,s)>z0+range||Math.max(z,v,s)<z0||Math.max(x,u,r)<0)continue
   const den=(u-x)*(s-z)-(v-z)*(r-x)
   if(Math.abs(den)<1e-9)continue
   const l=Math.max(0,Math.ceil(Math.min(x,u,r)/dx)),h=Math.min(cols-1,Math.floor(Math.max(x,u,r)/dx))
   const lo=Math.max(0,Math.ceil((Math.min(z,v,s)-z0)/dz)),hi=Math.min(rows-1,Math.floor((Math.max(z,v,s)-z0)/dz))
   for(let j=lo;j<=hi;j++)for(let k=l;k<=h;k++){
    const f=k*dx-x,g=z0+j*dz-z
    const w=((s-z)*f-(r-x)*g)/den,t=((u-x)*g-(v-z)*f)/den
    if(w<-.00001||t<-.00001||w+t>1.00001)continue
    const y=p.getY(a)*(1-w-t)+p.getY(b)*w+p.getY(c)*t
    data[j*cols+k]=Math.max(data[j*cols+k],y)
   }
  }
 }
 // The outer cells of the rectangle can fall just past a curved pillar.
 for(let j=0;j<rows;j++)for(let k=1;k<cols;k++){
  const i=j*cols+k
  if(!data[i])data[i]=data[i-1]
 }
 const height=(x,z)=>{
  const x0=Math.min(cols-1,Math.abs(x)/dx),z1=T.MathUtils.clamp((z-z0)/dz,0,rows-1)
  const k=Math.min(cols-2,x0|0),j=Math.min(rows-2,z1|0),i=k+j*cols
  const a=x0-k,b=z1-j
  return (data[i]*(1-a)+data[i+1]*a)*(1-b)+(data[i+cols]*(1-a)+data[i+cols+1]*a)*b
 }
 fits.set(id,height)
 return height
}

// The dashboard lip and the outside wiper trough follow the same seal.
export function windscreenBase(frame,id){
 const [z0,run,,,reach,,bow]=fittings[id]
 const [width,depth]=bases[id]
 const height=scanScreen(frame,id,z0-depth,reach*run+.151+depth)
 const curve=x=>bow*(x/.61)**2
 const edge=x=>z0+.058*run+curve(x)*(bow>.06?1:.67)
 return {height,width,depth,curve,edge}
}

// A single dynamic mesh holds both flexible rubber strips, their pressure
// rails, metal arms, pivot caps and the two spring clips. Longitudinal
// sections are resampled on the actual glass throughout a sweep.
export function makeWiperRig(frame,id,kit){
 const [z0,run,first,second,reach,short,bow]=fittings[id]
 const {height,width,depth,curve,edge}=windscreenBase(frame,id)
 const cowl=new T.Group(),base=kit.std(0x161c21,.138,.662,{side:T.DoubleSide})
 const at=(x,z,dy)=>[x,height(x,z)+dy,z]
 const strip=kit.steps(68,-width,width,x=>{
  const bottom=z0-depth+(bow>.06?curve(x):0),back=edge(x)
  const points=kit.steps(9,bottom,back,z=>at(x,z,.0011))
  return [at(x,bottom,-.013),...points,at(x,back,-.005)]
 })
 kit.loft(cowl,base,strip)
 for(const [x,dist] of [[first,blades[0][3]],[second,blades[1][3]]]){
  const z=z0+run*dist+curve(x)*(1-dist/reach)
  kit.cyl(cowl,base,...at(x,z,.003),.018,.023,.013,-Math.acos(run),0,16)
 }
 kit.bake(cowl);frame.add(cowl)
 cowl.name='windscreen skirt'
 const params=[],indices=[],colors=[],axles=[first,second]
 const graphite=new T.Color(0x242933),bright=new T.Color(0x46505b),rubber=new T.Color(0x090c11)
 const add=(arm,r,w,h,color)=>{
  params.push(r,w,h,arm)
  colors.push(color.r,color.g,color.b)
 }
 function extrude(arm,color,sections){
  const base=params.length/4
  for(const [i,[rad,width,bottom,top,offset=0]] of sections.entries()){
   add(arm,rad,offset-width,bottom,color);add(arm,rad,offset+width,bottom,color)
   add(arm,rad,offset+width,top,color);add(arm,rad,offset-width,top,color)
   const k=base+4*i
   if(!i||i===sections.length-1)indices.push(k,k+1,k+2,k,k+2,k+3)
   if(!i)continue
   for(let j=0;j<4;j++){
    const a=k+j,b=k+((j+1)%4)
    indices.push(a-4,b-4,a,a,b-4,b)
   }
  }
 }
 for(const [arm,radius] of [reach,short].entries()){
  const near=blades[arm][2],mid=(radius+near)/2
  const rail=Array.from({length:19},(_,k)=>{
   const t=k/18,f=Math.sin(t*Math.PI)
   return [near+(radius-near)*t,.003+.005*f**.26,.006,.009+.008*f]
  })
  extrude(arm,rubber,rail.map(([r])=>[r,.0027,.0018,.0075]))
  extrude(arm,graphite,rail)
  extrude(arm,bright,rail.map(([r,,b,t])=>[r,.0019,t-.001,t+.0009,.002]))
  extrude(arm,rubber,[[mid-.031,.01,.008,.021],[mid-.022,.012,.008,.027],
   [mid+.024,.012,.008,.027],[mid+.033,.009,.008,.019]])
  extrude(arm,graphite,[[0,.012,.009,.028], [.051,.013,.008,.027,-.026],
   [mid*.46,.009,.009,.024,-.033],[mid-.076,.007,.014,.024,-.023],[mid,.008,.017,.026]])
  extrude(arm,rubber,[[-.015,.009,.002,.027],[-.006,.016,.002,.031],[.01,.016,.002,.03],[.015,.009,.002,.024]])
 }
 const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(colors.length),3)
 p.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',p)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices)
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.51,side:T.DoubleSide})
 const assembly=new T.Mesh(geo,mat)
 assembly.name='windscreen wipers'
 frame.add(assembly)
 let last=-1
 const rise=[0,0],across=[0,0]
 function pose(wipe=0){
  if(last===wipe)return
  last=wipe
  for(let j=0;j<2;j++){
   const angle=blades[j][0]+blades[j][1]*wipe
   rise[j]=Math.sin(angle);across[j]=Math.cos(angle)
  }
  for(let j=0,i=0;j<params.length;j+=4,i++){
   const r=params[j],w=params[j+1],k=params[j+3]
   const x=axles[k]+r*across[k]-w*rise[k]
   const travel=blades[k][3]+r*rise[k]+w*across[k]
   const z=z0+travel*run+curve(x)*(1-travel/reach)
   p.setXYZ(i,x,height(x,z)+params[j+2],z)
  }
  geo.computeVertexNormals();p.needsUpdate=true
 }
 pose()
 geo.computeBoundingSphere()
 geo.boundingSphere.radius+=reach
 return pose
}
