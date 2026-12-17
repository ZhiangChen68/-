import * as T from 'three'

const tau=2*Math.PI
// Diameter, thickness and the inside edge of the swept track, in mm.
// The GT3 has the optional ceramic brakes. The two Teslas use the ordinary
// road equipment. On the fictional cars scale the discs to fit the rims.
const sizes={
 '3':[[320,25,191],[335,20,213]],
 y:[[355,25,202],[335,20,213]],
 gt3:[[410,36,223],[390,32,229]],
 f8:[[398,38,223],[360,32,233]]
}
// All slots on a hub share the same bolt circle, including replacement
// wheels. These are mounting points in the game, not workshop dimensions.
export function wheelBolts(id){
 if(id==='porsche')return []
 const count=id==='trail'?8:5
 const pitch=({trail:.073,ferrari:.0545,model3:.057,modely:.057})[id]||.049
 const offset=id==='ferrari'?.46+Math.PI/5:0
 return Array.from({length:count},(_,i)=>[i*tau/count+offset,pitch])
}
const tracks=new Map(),rings=new Map()
function surface(texture,ceramic){
 if(tracks.has(ceramic))return tracks.get(ceramic)
 const map=texture(768,768,(c,w)=>{
  let seed=421
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  c.fillStyle=ceramic?'#868788':'#acacaa'
  c.fillRect(0,0,w,w)
  c.translate(w/2,w/2)
  for(let r=157;r<389;r+=.75){
   c.strokeStyle=rnd()<.51?'#262323':'#e4e2de'
   c.lineWidth=rnd()*1.21+.32;c.globalAlpha=rnd()*(ceramic?.178:.316)
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  if(ceramic)for(let i=0;i<10090;i++){
   c.globalAlpha=.31*rnd()
   c.fillStyle=rnd()<.59?'#16191b':'#f2edd9'
   c.fillRect((rnd()-.5)*w,(rnd()-.5)*w,.93+rnd()*2.07,.88+rnd()*1.86)
  }
  c.globalAlpha=1
 })
 tracks.set(ceramic,map)
 return map
}

// A shared annulus with open bores, bevelled lips and recessed sidewalls.
// The hole centres are in disc space and turn with the swept track.
function frictionTrack(outer,inner,width,pattern){
 const key=[outer,inner,width,pattern].join('/')
 if(rings.has(key))return rings.get(key)
 const outline=(r,n=112,x=0,y=0)=>Array.from({length:n},(_,i)=>
  new T.Vector2(x+r*Math.cos(i*tau/n),y+r*Math.sin(i*tau/n)))
 const edge=outline(outer),bore=outline(inner),holes=[bore]
 const centres=[]
 if(pattern){
  const spokes=pattern==='gt3'?20:pattern==='f8'?18:16
  const size=pattern==='gt3'?.0033:.00365
  for(let j=0;j<spokes;j++){
   const n=pattern==='gt3'?4+(j%2):3+(j%2)
   for(let k=0;k<n;k++){
    const t=(k+.5)/n
    const r=inner+(outer-inner)*t
    const a=(j+.15+t*.638)*tau/spokes
    const u=r*Math.cos(a),v=r*Math.sin(a)
    holes.push(outline(size,9,u,v))
    centres.push([u,v])
   }
  }
 }
 const position=[],normal=[],uv=[],color=[],index=[]
 function vertex(x,u,v,nx,ny,nz,shade){
  position.push(x,u,v);normal.push(nx,ny,nz)
  uv.push(.5+.499*u/outer,.5+.499*v/outer)
  color.push(shade,shade,shade)
 }
 const faces=T.ShapeUtils.triangulateShape(edge,holes)
 for(const path of [edge,...holes])for(const {x,y} of path)vertex(0,x,y,1,0,0,1)
 for(const [a,b,c] of faces)index.push(a,b,c)
 // The inner bevel drops to the vented centre. Each drill stays open.
 for(let i=1;i<holes.length;i++){
  const [u,v]=centres[i-1],loop=holes[i],base=position.length/3
  for(const {x,y} of loop){
   const dx=u-x,dy=v-y,k=1/Math.hypot(dx,dy)
   vertex(0,x,y,.85,dx*k*.527,dy*k*.527,1.55)
   vertex(-.00071,x+dx*.211,y+dy*.211,.61,dx*k*.792,dy*k*.792,.63)
   vertex(-width*.42,x+dx*.211,y+dy*.211,0,dx*k,dy*k,.17)
  }
  for(let j=0;j<loop.length;j++)for(let i=0;i<2;i++){
   const a=base+j*3+i,b=base+((j+1)%loop.length)*3+i
   index.push(a,b,a+1,a+1,b,b+1)
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [attr,arr,n] of [['position',position,3],['normal',normal,3],['uv',uv,2],['color',color,3]]){
  geometry.setAttribute(attr,new T.Float32BufferAttribute(arr,n))
 }
 geometry.setIndex(index)
 geometry.userData.centres=centres
 rings.set(key,geometry)
 return geometry
}

// An upright, wishbones and a coil-over sit behind the ventilated rotor.
// These parts stay with the knuckle when the inspection view hides a rim.
function suspension(joint,kit,materials,params){
 const {s,h,r,plane,width,dir,lowTower}=params
 const {loft,steps,cyl,rail,strut,box,bake}=kit
 const {dark,bolt,housing,black,spring}=materials
 const group=new T.Group()
 group.name='hub carrier'
 const at=(x,y,z=0)=>[s*x,y,z*dir]
 const connect=(m,a,b,r,rb=r)=>strut(group,m,at(...a),at(...b),r,rb)
 const back=plane-width-.012
 // Backing plate, leaving the open side free for the fixed bridge.
 const shield=steps(46,-.776*Math.PI,.776*Math.PI,a=>{
  const t=a+Math.PI*.5
  return [[back,.059],[back-.006,r-.022],[back-.006,r+.003],[back-.002,r+.006]].map(([x,d])=>at(x,d*Math.cos(t),-d*Math.sin(t)))
 })
 loft(group,dark,shield)
 connect(housing,[back+.025,0],[-h+.046,0],.071,.05)
 const root=-h+.042
 connect(housing,[root,-.118],[root,.169],.036,.042)
 const stem=-h-.057
 for(const side of [-1,1]){
  connect(housing,[root,-.12],[stem-.088,-.09,side*.148],.021,.026)
  connect(dark,[root,.159],[stem-.079,.174,side*.147],.016,.019)
  connect(black,[stem-.048,.168,side*.117],[stem-.12,.179,side*.156],.022)
 }
 for(const y of [-.117,.163]){
  cyl(group,bolt,...at(root,y),.027,.027,.013,0,0,12)
  cyl(group,black,...at(root,y+.011),.018,.018,.014,0,0,10)
 }
 // The GT's bonnet drops between the front wheel arches. Tuck the top
 // mount below that trough even at full compression and steering lock.
 const top=lowTower?.235:Math.min(.327,joint.position.y-.084),bottom=.088
 connect(dark,[stem,-.073],[stem,bottom+.031],.028)
 connect(bolt,[stem,bottom],[stem,top],.014)
 connect(housing,[stem,-.057],[root,-.092],.021)
 connect(housing,[stem,top],[stem-.048,top+.043],.044,.034)
 connect(dark,[stem-.045,top+.042],[stem-(lowTower?.092:.121),top+(lowTower?.014:.037)],.037,.032)
 for(const y of [bottom,top])cyl(group,housing,...at(stem,y),.052,.049,.013,0,0,34)
 const coil=steps(108,0,1,k=>{
  const a=k*tau*5.77
  return at(stem+.041*Math.cos(a),bottom+(top-bottom)*k,.041*Math.sin(a))
 })
 rail(group,spring,coil,.0066,108)
 // Flexible brake hose runs clear of the inner barrel.
 rail(group,black,[[back,.025,r-.015],[back-.068,.079,r-.01],[stem+.016,.119,r-.045],
  [stem,.215,r-.049],[stem-.05,.248,r-.09]].map(p=>at(...p)),.005,26)
 box(group,housing,...at(stem,.213,r-.054),.021,.013,.017)
 bake(group);joint.add(group)
}

// Build the knuckle and rotating disc separately. Only the latter is in
// the hub, so steering, rolling and a custom rim never spin the calliper.
export function brakeSet(kit,style,materials){
 const {loft,facet,mesh,cyl,box,hoop,steps,bake,std}=kit
 const {dark,black,caliper,brand}=materials
 const forged=style==='gt3'||style==='f8'
 const simple=style==='3'||style==='y'||style==='electric'
 const face=std(0xe0e1e5,.548,.363,{vertexColors:true,side:T.DoubleSide,map:surface(kit.texture,forged)})
 const bolt=std(0xb1afab,.732,.285,{side:T.DoubleSide})
 const housing=std(forged?0x373737:0x56585a,.618,.325,{side:T.DoubleSide})
 const lock=style==='gt3'
 return (joint,hub,s,z,h,edge)=>{
  const rear=z>0,dir=rear?-1:1
  const [diameter,thickness,bore]=sizes[style]?.[+rear]??[edge*(rear?1360:1510),rear?22:28,edge*.856*1000]
  const r=diameter/2000,inside=bore/2000,width=thickness/1000
  const plane=h-(simple||style==='drift'?.073:lock?.061:.065)
  const point=(x,d,t)=>[s*(plane+x),d*Math.cos(t),s*d*Math.sin(t)]
  {
   const rotor=new T.Group()
   rotor.name='brake disc'
   const disk=(mat,x,size,d,n=68)=>cyl(rotor,mat,s*(plane+x),0,0,size,size,d,0,Math.PI/2,n)
   const track=mesh(rotor,frictionTrack(r,inside,width,simple?'':style),face,s*plane,0,0)
   track.scale.set(s,1,s);track.name='swept track'
   const band=(mat,profile)=>loft(rotor,mat,steps(88,0,tau,t=>profile.map(([x,y])=>point(x,y,t))))
   // The backs of the two faces are separated by radial cooling fins.
   band(housing,[[-width,r-.002],[-width+.001,r],[-width*.716,r],[-width*.716,r-.013],
    [-width*.304,r-.013],[-width*.304,r],[-.00068,r],[0,r-.00065]])
   for(let i=0;i<52;i++){
    const t=i*tau/52
    loft(rotor,housing,[-width*.717,-width*.303].map(x=>
     [point(x,r-.013,t-.064),point(x,r,t),point(x,r,t+.026),point(x,r-.013,t-.038)]))
   }
   disk(black,-width*.586,r-.012,.004)
   disk(housing,-.012,inside+.0002,.024)
   band(dark,[[.0016,inside+.001],[.002,inside*.853],[.011,inside*.776],[.012,inside*.51]])
   const size=lock?.046:.032
   disk(housing,.011,inside*.77,.007)
   disk(black,.018,size+.004,.008)
   band(housing,[[.021,size],[.031,size],[.033,size-.002],[.033,size-.006],[.021,size-.006]])
   hoop(rotor,bolt,s*(plane+.0317),0,0,size-.0018,.00095,0,Math.PI/2,44)
   disk(housing,.024,.015,.008,lock?16:6)
   disk(black,.028,.007,.002,6)
   const seats=wheelBolts(joint.parent.name)
   if(lock){
    for(let i=0;i<16;i++){
     const a=tau*i/16
     box(rotor,housing,...point(.026,size+.00075,a),.01,.0026,.006,s*a)
    }
   }else if(forged){
    for(const [a,r] of seats){
     const p=point(.0147,r,a)
     cyl(rotor,black,...p,.0086,.0086,.001,0,Math.PI/2,18)
    }
   }
   const fasteners=forged?Array.from({length:12},(_,i)=>[i*tau/12,inside*.937]):seats
   for(const [a,r] of fasteners){
    const p=point(forged?.006:.016,r,a)
    cyl(rotor,dark,...p,.0086,.0086,.005,0,Math.PI/2,14)
    cyl(rotor,bolt,p[0]+s*.003,p[1],p[2],.0058,.0058,.0054,0,Math.PI/2,6)
   }
   bake(rotor);hub.add(rotor)
  }
  const fixed=new T.Group()
  fixed.name='fixed caliper'
  // Span a shorter arc on the rear axle. The outer bridge wraps the disc
  // and the bosses are inset from the proud central rib.
  const span=(rear?.559:.681)*(forged?1:.844)
  const crown=plane+(simple?.024:.032)
  const mid=(r+inside)/2+.013
  // Work in radial coordinates. The bridge passes outside both disc
  // faces, even at the ends where the casting curves in towards the pads.
  function at(t,d,x){
   const y=Math.sin(span*t)*mid
   return [s*x,y,dir*Math.sqrt(Math.max(0,d*d-y*y))]
  }
  function section(t,f,dx){
   const roll=1-(1-t*t)**.376
   const a=inside+.005+roll*(r-inside)*.483,b=r+.019-.012*roll
   return at(t,T.MathUtils.lerp(a,b,(f+1)*.5),crown+dx-.004*t*t)
  }
  const rows=steps(38,-1,1,t=>{
   const pt=(f,x)=>section(t,f,x),link=(v,x)=>at(t,r+v,plane+x)
   return [pt(-1,-.014),pt(-.991,-.009),pt(-.879,-.004),pt(-.724,-.0014),
    pt(-.486,0),pt(.38,0),pt(.643,-.001),pt(.82,-.004),pt(.954,-.009),
    pt(1,-.015),link(.0065,.003),link(.0065,-width-.008),link(.0014,-width-.008),
    link(.0014,.003),pt(-1,-.014)]
  })
  loft(fixed,caliper,rows)
  for(const row of [rows[0],rows.at(-1)]){
   facet(fixed,caliper,[...row.slice(0,11),row[13]])
   facet(fixed,caliper,row.slice(10,14))
  }
  for(const g of [-1,1]){
   const place=(t,u,d)=>section(t*g,u,d)
   const boss=steps(7,.563,.897,t=>{
    const relief=(.0033+.0022*Math.cos((t-.733)*15))
    return [place(t,-.896,-.005),place(t,-.546,relief),place(t,.406,relief),place(t,.858,-.006)]
   })
   loft(fixed,caliper,boss);facet(fixed,caliper,boss[0]);facet(fixed,caliper,boss.at(-1))
   for(const u of forged?[-.218,.17]:[0]){
    const [x,y,z]=place(.726,u,.0072)
    cyl(fixed,dark,x,y,z,.0076,.0076,.003,0,Math.PI/2,16)
    cyl(fixed,bolt,x+.002*s,y,z,.0041,.0041,.0026,0,Math.PI/2,6)
   }
   const lip=place(.918,.597,-.002)
   box(fixed,housing,...lip,.008,.004,.016,g*dir*.43)
  }
  if(brand){
   const w=(rear?.081:.098)*(forged?1:.83),h=forged?.021:.019
   const script=mesh(fixed,new T.PlaneGeometry(w,h),brand,s*(crown+.001),0,dir*(mid-.003),0,s*Math.PI/2,-s*dir*Math.PI/2)
   script.name='caliper lettering'
  }
  bake(fixed)
  joint.add(fixed)
  joint.userData.disc=Math.round(diameter)
  suspension(joint,kit,{dark,bolt,housing,black,spring:forged?bolt:housing},{s,h,r,plane,width,dir,lowTower:style==='gt'&&!rear})
 }
}
