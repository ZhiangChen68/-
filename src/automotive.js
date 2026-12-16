import * as T from 'three'
const pi=Math.PI,tau=pi*2
const sides=[-1,1]
const tireMaps=new Map()
export function tireSidewall(mark,texture){
 if(tireMaps.has(mark))return tireMaps.get(mark)
 const map=texture(512,512,c=>{
  c.translate(256,256)
  const radial=c.createRadialGradient(0,0,168,0,0,256)
  ;[[0,'#17181b'],[.14,'#303137'],[.38,'#292a2e'],[.72,'#222529'],[.94,'#313339'],[1,'#16181a']].forEach(([p,s])=>radial.addColorStop(p,s))
  c.fillStyle=radial;c.fillRect(-257,-257,514,514)
  for(const r of [192,195,200,228,231,243]){
   c.strokeStyle='#131518';c.lineWidth=1.7;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  c.lineWidth=1.4;c.strokeStyle='#414246'
  for(let i=0;i<128;i++){
   c.rotate(tau/128);c.beginPath();c.moveTo(0,235);c.lineTo(4,249);c.stroke()
  }
  c.font='bold 15px Arial';c.textAlign='center'
  for(const label of ['P U J I A N G    S P O R T',mark]){
   c.save();c.rotate(-label.length*.021)
   for(const letter of label){
    c.fillStyle='#141516';c.fillText(letter,1,-207)
    c.fillStyle='#45474b';c.fillText(letter,0,-209);c.rotate(.043)
   }
   c.restore();c.rotate(pi)
  }
 })
 tireMaps.set(mark,map)
 return map
}
// Rounded shoulder, grooves, sidewall and independent brake calipers.
// Hub dimensions and centres are in metres. Tyre size and spoke pattern are
// selected independently for each axle.
export function roadWheels(body,m,kit,axles,style){
 const {loft,bake,cyl,hoop,box,facet,steps,std}=kit
 const ds={side:T.DoubleSide},parts=[]
 const alloy=std(style==='gt3'?0xb29465:style==='f8'?0xc9ccd2:0xa0a6af,.62,.244,ds)
 const dark=std(0x292c31,.46,.27,ds),machined=std(0xd2d4d6,.72,.213,ds)
 const rotor=std(0x6e7074,.61,.366,ds),black=std(0x18191c,.07,.82,ds)
 const caliper=std(style==='gt3'?0xffbc00:['f8','drift','gt'].includes(style)?0xd31318:0x55575d,.29,.31,ds)
 const cache=new Map()
 for(const [z,track,radius,width,rimSize,mark] of axles)for(const s of sides){
  const joint=new T.Group();body.add(joint)
  joint.position.set(s*track,radius,z)
  const key=[s,radius,width,rimSize,mark].join('/'),h=width/2,r=radius,edge=rimSize*.0127+.009
  const face=h+.011
  let hub=cache.get(key)
  if(hub)hub=hub.clone()
  else{
   hub=new T.Group();cache.set(key,hub)
   const disk=(mat,x,rad,d,n=52)=>cyl(hub,mat,s*x,0,0,rad,rad,d,0,pi/2,n)
   const ring=(mat,x,rad,d)=>hoop(hub,mat,s*x,0,0,rad,d,0,pi/2,58)
   const polar=(x,y,t)=>[s*x,y*Math.cos(t),s*y*Math.sin(t)]
   const profile=[[-h+.01,edge*.96],[-h,edge+.029],[-h-.002,r-.044],[-h+.006,r-.017],[-h+.018,r-.005],[-h+.032,r-.001]]
   for(const u of [-.57,-.2,.2,.57])profile.push([u*h-.005,r],[u*h-.003,r-.007],[u*h+.003,r-.007],[u*h+.005,r])
   profile.push([h-.028,r-.001],[h-.012,r-.007],[h-.003,r-.019],[h+.001,r-.034],[h+.002,edge+.022],[h-.004,edge*.93])
   loft(hub,black,steps(68,0,tau,t=>profile.map(([x,y])=>polar(x,y,t))),s<0)
   const lettering=new T.MeshStandardMaterial({...ds,map:tireSidewall(mark,kit.texture),roughness:.79})
   const wall=loft(hub,lettering,steps(76,0,tau,t=>[[h+.0001,r-.018],[h+.004,r-.033],[h+.005,(edge+r)/2],[h+.004,edge+.016],[h+.0001,edge-.002]].map(([x,y])=>polar(x,y,t))),s<0)
   const p=wall.geometry.attributes.position,uv=[]
   for(let i=0;i<p.count;i++)uv.push(.5-s*p.getZ(i)/(2*r),.5+p.getY(i)/(2*r))
   wall.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   disk(m.vent,.008,edge-.002,.044)
   ring(dark,h-.012,edge,.012)
   ring(alloy,h+.002,edge-.002,.006)
   ring(dark,h+.003,edge-.015,.009)
   disk(rotor,h-.061,edge*.76,.024)
   for(const scale of [.55,.602,.73,.748])ring(m.metal,h-.048,edge*scale,.00135)
   if(!['3','y','electric'].includes(style)){
    for(let j=0;j<32;j++)for(const k of [.52,.63,.705]){
     const t=j*tau/32+k*.55
     const p=polar(h-.046,k*edge,t)
     cyl(hub,m.vent,...p,.004,.004,.001,0,pi/2,5)
    }
   }
   const cap=style==='y'||style==='3'
   const count=style==='gt3'?10:style==='y'?7:style==='drift'?8:['gt','electric'].includes(style)?6:5
   function rib(mat,t,pts){
    const row=pts.map(([len,a,b,x,d])=>[polar(x,len*edge,t+a),polar(x+d,len*edge,t+b)])
    loft(hub,mat,row,s>0)
   }
   for(let j=0;j<count;j++){
    const a=j*tau/count
    if(style==='electric'){
     const blade=[[.17,-.48,.37,h,.008],[.42,-.28,.52,h+.009,.007],[.81,.02,.69,h+.012,.004],[.969,.134,.594,h+.011,.003]]
     rib(m.paint,a,blade)
     rib(m.metal,a,blade.map(([len,t,,x])=>[len,t-.045,t+.025,x,.003]))
     rib(machined,a,blade.map(([len,,t,x,d])=>[len,t,t+.067,x+d,-.007]))
    }else if(style==='drift'){
     rib(machined,a,[[.162,-.214,.215,h-.017,0],[.386,-.16,.162,h-.002,.002],[.936,-.086,.09,h+.006,.002],[.98,-.148,.15,h+.007,.002]])
     rib(dark,a,[[.16,.19,.225,h-.018,-.046],[.981,.089,.133,h+.007,-.041]])
    }else if(cap){
     const mid=style==='3'?.56:.376
     rib(dark,a,[[.18,-.36,.34,h-.017,.004],[.55,-mid,mid,h+.005,.006],[.98,-mid,mid,h+.006,.001]])
     for(const side of sides){
      rib(alloy,a,[[.266,side*.041,side*.177,h-.006,-.003],[.616,side*.026,side*.191,face,-.008],[.966,side*.115,side*.348,face,.002]])
      rib(machined,a,[[.47,side*.059,side*.081,face,-.002],[.89,side*.111,side*.141,face+.002,0],[.96,side*.118,side*.138,face+.003,0]])
     }
     if(style==='3')rib(alloy,a,[[.29,.035,.14,h,.008],[.92,.08,.37,face,.004],[.97,.12,.409,face,.004]])
    }else{
     const f=style==='f8'
     for(const g of sides){
      const flare=f?.192:.126
      const row=[[.20,-.125,.137,h-.014,.003],[.45,.021,.155,h-.003,.007],[.754,flare*.79,flare+.044,h+.008,.002],[.97,flare,flare+.081,h+.008,.004]]
      rib(alloy,a,row.map(([v,lo,hi,x,d])=>[v,g*lo,g*hi,x,d]))
      rib(dark,a,row.map(([v,lo,hi,x,d])=>[v,g*hi,g*(hi+.039),x+d,-.033]))
      rib(machined,a,row.map(([v,lo,hi,x])=>[v,g*lo,g*(lo+.017),x,.001]))
     }
    }
   }
   disk(dark,h-.01,.071,.027)
   if(!cap)for(let j=0;j<5;j++){
    const b=j*tau/5
    cyl(hub,alloy,s*(h+.006),.049*Math.cos(b),.049*Math.sin(b),.009,.009,.011,0,pi/2,6)
   }
   disk(style==='f8'?caliper:dark,h+.004,cap?.058:.034,.017,36)
   ring(alloy,h+.014,cap?.056:.034,.0035)
   if(style==='electric')ring(m.blue,h+.019,.031,.006)
   else if(cap){
    const point=(y,z)=>[s*(h+.014),y,s*z]
    facet(hub,m.chrome,[point(.012,-.024),point(.019,0),point(.012,.024),point(.007,.006),point(-.027,0),point(.007,-.006)])
   }else disk(style==='f8'?std(0xffcb24,.21,.39):alloy,h+.016,.023,.009,20)
   bake(hub)
  }
  joint.add(hub)
  box(joint,caliper,s*(h-.033),.023,edge*.595,.024,edge*.675,.067,.14)
  parts.push({joint,hub,radius,front:z<0})
 }
 return (dt,speed,steer)=>{
  for(const {joint,hub,radius,front} of parts){
   joint.rotation.y=front?-steer*.42:0
   hub.rotation.x=(hub.rotation.x-speed*dt/radius)%tau
  }
 }
}

// The cabin viewed through the exterior glazing is in vehicle space, so it
// stays behind the pillars in orbit, reverse and showroom cameras.
export function cabinDetail(body,m,kit,id){
 const {box,rail,hoop,loft,bake,steps,pod,cyl,std}=kit
 const tesla=id==='modely'||id==='model3',ev=tesla||id==='electric',suv=id==='trail'
 const sport=!ev&&!suv
 const base=suv?.765:id==='modely'?.495:ev?.371:id==='drift'?.316:.255
 const main=new T.Group();main.name='passenger compartment';body.children[0].add(main)
 const leather=std(tesla?0x535356:0x2e2c2f,.03,.75,{side:T.DoubleSide})
 const shadow=std(0x0b1015,.05,.88,{side:T.DoubleSide})
 const console=std(0x1c2229,.16,.54,{side:T.DoubleSide})
 const stitch=std(tesla?0x949497:0x775940,.19,.48)
 const height=suv?1.197:id==='modely'?1.065:ev?.937:id==='drift'?.823:.757
 const z=sport?.05:-.04
 box(main,shadow,0,base-.123,.17,1.56,.127,2.4)
 box(main,shadow,0,(height+base)*.49,sport?.70:1.34,1.52,height-base,.084)
 box(main,console,0,base+.105,.13,.287,.352,1.29)
 box(main,leather,0,base+.256,.135,.287,.091,.459)
 for(const s of sides){
  if(!sport)box(main,shadow,s*.779,(height+base)/2-.103,.861,.042,height-base+.19,.844)
  if(id==='drift'){
   rail(main,m.chrome,[[s*.693,base,.526],[s*.683,.784,.561],[s*.587,1.207,.562],[0,1.261,.554]],.027)
   rail(main,m.chrome,[[s*.69,base,.601],[-s*.581,1.213,.632]],.022)
  }
  for(const rear of sport?[false]:[false,true]){
   const x=.417*s,o=z+(rear?.81:0),y=base+(rear?.07:0)
   const full=rear?.95:1
   const profile=[
    [0,.23,.07],[.07,.264,.102],[.26,.26,.094],[.445,.248,.085],[.555,.211,.076],[.595,.138,.067]
   ]
   const center=(v,beta)=>{
    const [h,w,d]=v,c=Math.cos(beta),a=Math.sin(beta)
    return [x+w*Math.sign(c)*Math.pow(Math.abs(c),.66),y+h*full,o+.132+.223*h+d*a-.083*(Math.abs(c)**3)]
   }
   loft(main,leather,profile.map(pt=>steps(24,0,tau,b=>center(pt,b))))
   for(const u of sides)rail(main,stitch,profile.slice(1).map(([h,w,d])=>[x+u*w*.72,y+h*full,o+.094+.223*h-d*.694]),.0023)
   pod(main,leather,x,y+.074,o-.124,.26,.091,.314)
   for(const b of [-.083,.083])cyl(main,m.metal,x+b,y+.598*full,o+.266,.011,.012,.163)
   pod(main,leather,x,y+.691*full,o+.27,.161,rear?.105:.151,.079)
   if(sport)for(const u of sides)rail(main,stitch,[[x+u*.116,y+.193,o+.136],[x+u*.15,y+.49,o+.197],[x+u*.102,y+.638,o+.233]],.009)
  }
 }
 const dashZ=ev?-.79:-.664
 box(main,shadow,0,height-.094,dashZ,1.597,.194,tesla?.48:.356,-.035)
 box(main,leather,0,height-.063,dashZ+.242,1.511,.045,.042)
 box(main,console,0,height-.211,dashZ,1.491,.27,.369)
 if(ev){
  box(main,m.vent,0,height-.025,-.513,.43,.242,.033,-.12)
  box(main,m.glass,0,height-.024,-.491,.406,.22,.008,-.12)
 }
 const x=-.408,dy=height-.042,dz=tesla?-.476:-.369
 const wheel=new T.Group();main.add(wheel)
 wheel.name='steering wheel'
 wheel.position.set(x,dy,dz);wheel.rotation.x=-.25
 hoop(wheel,console,0,0,0,.174,.019)
 cyl(wheel,console,0,0,0,.082,.078,.092,pi*.5)
 box(wheel,console,0,0,0,.338,.047,.04)
 box(wheel,shadow,0,-.106,0,.046,.147,.041)
 bake(wheel)
 main.userData.seat={x,y:base+.135,z:z-.032,wheelY:dy,wheelZ:dz,scale:sport?.819:.923}
 if(ev||suv)box(main,console,0,height+.294,-.584,.249,.071,.041)
 bake(main)
 return {leather,stitch}
}

// Tinted polycarbonate and safety glass are separate from lamp lenses.
// Recessing the centre of the monocoque leaves a clear sight line to the seats.
export function glazing(){
 const mat=new T.MeshStandardMaterial({color:0x192c39,roughness:.12,metalness:.29,side:T.DoubleSide,
  transparent:true,opacity:.51,depthWrite:false,envMapIntensity:1.23})
 mat.name='glazing'
 return mat
}
export function sinkCabin(rows,front,back,width){
 for(const row of rows)for(const a of row){
  const z=a[2],x=Math.abs(a[0])
  const inset=(1-T.MathUtils.smoothstep(x,width-.16,width))*
   T.MathUtils.smoothstep(z,front,front+.12)*(1-T.MathUtils.smoothstep(z,back-.11,back))
  if(a[1]>.57)a[1]-=inset*(a[1]-.226)
 }
}
export function shapeSport(frame,id){
 // Apply the same continuous section change to lamps, vents and emblems.
 // Keep the suspension out of the transform to avoid distorting the tyres.
 const gt=id==='porsche',smooth=T.MathUtils.smoothstep
 const position=(x,y,z)=>{
  const a=Math.abs(x),u=Math.abs(z),nose=z<0
  const bumper=smooth(u,1.64,2.31)
  const sill=1-smooth(y,.155,.48)
  const lower=smooth(u,1.57,2.32)*sill
  const extra=gt?(nose?.018:.064):nose?.158:.081
  const arc=bumper*extra*Math.pow(a,2.28)
  const scale=gt?.956-.057*smooth(z,-.54,1.06):.962
  const width=scale*(1-.051*lower)
  const dx=Math.sign(x)*(gt?.069:.051)*smooth(a,.89,1.148)*(1-smooth(u,.74,1.02))
  const h=gt?(y*.951+smooth(y,.12,.81)*.005):y*.989
  const tuck=lower*(gt?.042:.048)
  let depth
  if(gt){
   depth=z-(nose?-.059:.106)*smooth(u,1.57,2.354)
   depth+=nose?arc:-arc
  }else{
   depth=z-(nose?-.072:.093)*smooth(u,1.643,2.36)
   depth+=nose?arc:-arc
  }
  return [x*width-dx,h+tuck,depth]
 }
 for(const obj of frame.children){
  if(obj.name==='stockWing'){
   obj.scale.set(gt?.956:1,gt?.979:1,gt?.974:1)
   continue
  }
  if(!obj.isMesh)continue
  if(obj.position.lengthSq()>.00001){
   obj.position.set(...position(...obj.position.toArray()))
   if(obj.name==='license')obj.scale.set(gt?.972:1,1,1)
   continue
  }
  const geo=obj.geometry,p=geo.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...position(p.getX(i),p.getY(i),p.getZ(i)))
  geo.computeVertexNormals();p.needsUpdate=true
 }
}
// The inlet perforations are one indexed mesh, including the recessed ribs.
export function grille(parent,m,pt,nx,ny){
 const positions=[],indices=[]
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const off=positions.length/3
  for(const r of [.49,.386])for(let k=0;k<6;k++){
   const t=Math.PI*k/3
   positions.push(...pt((i+.26+.46*(j%2)+r*Math.cos(t))/nx,(j+.5+r*Math.sin(t))/ny))
  }
  for(let k=0;k<6;k++){
   const a=off+k,b=off+(k+1)%6
   indices.push(a,b,b+6,b+6,a+6,a)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 parent.add(new T.Mesh(geo,m))
}
