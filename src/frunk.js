import * as T from 'three'
import {hinge} from './compartment.js'

const mix=T.MathUtils.lerp
const sides=[-1,1],pi=Math.PI,half=pi/2
const ease=(x,p=.375)=>Math.sign(x)*Math.abs(x)**p
const blend=(p,q,f)=>p.map((v,j)=>mix(v,q[j],f))
const down=([x,y,z],h)=>[x,y-h,z]

// The painted lid and its returns use the exact fender and bumper stations.
// A polar ring joins the rectangular luggage tub to the non-planar apron.
export function frontStorage(shell,m,kit,id){
 const {bake,box,rail,loft,facet,steps,cyl,hoop,std,led,texture,mesh}=kit
 const gt=id==='porsche',suv=id==='modely'
 const lid=new T.Group(),bay=new T.Group()
 lid.userData.section=bay.userData.section=true
 bay.name='front luggage compartment'
 shell.add(lid,bay)
 const trim=std(0x272a2f,.126,.563,{side:T.DoubleSide})
 const felt=std(gt?0x24242a:0x1c1e20,.051,.861,{side:T.DoubleSide})
 const rubber=std(0x08090e,.085,.72,{side:T.DoubleSide})
 const inner=std(0x101319,.03,.851,{side:T.DoubleSide,envMapIntensity:.193})
 const chrome=std(0xb9bdc2,.58,.252,{side:T.DoubleSide})
 const seam=std(0x272830,.256,.335,{side:T.DoubleSide})
 let guides=[]
 function skin(rows,s){
  const skin=loft(lid,m.paint,rows,s<0)
  if(!gt)skin.userData.columns=rows[0].length
  if(s>0)guides.push(...rows)
  const edge=rows.map(row=>row.at(-1))
  rail(shell,seam,edge,.0031,edge.length)
  const lip=edge.map(([x,y,z])=>{
   const inset=gt||suv?0:1-smooth(z,-2.321,-2.27)
   return [[x,y,z],[x,y-.008,z+.004*inset],[x+s*.018,y-.058,z+.02*inset]]
  })
  loft(bay,m.paint,lip,s<0)
  loft(lid,m.paint,edge.map(([x,y,z])=>[[x,y,z],[x-s*.006,y-.016,z],[x-s*.046,y-.023,z]]),s>0)
 }
 function finish(){
  guides.sort((a,b)=>a[0][2]-b[0][2])
  guides=guides.filter((a,i)=>!i||a[0][2]-guides[i-1][0][2]>.00001)
  const first=guides[0][0],end=guides.at(-1)[0]
  function point(u,v,off=0){
   const z=mix(first[2],end[2],v)
   let j=0
   while(j<guides.length-2&&guides[j+1][0][2]<z)j++
   const at=row=>{
    const x=Math.abs(u)*row.at(-1)[0]
    let i=0
    while(i<row.length-2&&row[i+1][0]<x)i++
    const a=row[i],b=row[i+1]
    const p=blend(a,b,(x-a[0])/Math.max(.00001,b[0]-a[0]))
    p[0]*=Math.sign(u)
    return p
   }
   const a=guides[j],b=guides[j+1]
   return down(blend(at(a),at(b),(z-a[0][2])/(b[0][2]-a[0][2])),off)
  }
  const span=point
  // Stamped inner frame at the hinge and catch ends, with a separate seal.
  for(const v of [0,1]){
   const lip=steps(52,-1,1,u=>[span(u,v,0),span(u*.997,v,.011),span(u*.954,v?.971:.024,.029)])
   loft(lid,m.paint,lip)
   rail(lid,seam,lip.map(r=>r[0]),.0033,54)
   // The front apron turns back under the rolled nose of the sedan.
   loft(bay,trim,steps(50,-1,1,u=>{
    const a=span(u,v,.007),b=span(u,v,.062)
    if(!gt&&!suv&&!v){a[2]+=.005;b[2]+=.024}
    return [a,b,span(u*.962,v?.933:.082,.091)]
   }))
  }
  const cover=steps(52,.031,.968,v=>steps(34,-.934,.934,u=>span(u,v,.023)))
  loft(lid,m.paint,cover)
  const panel=steps(49,0,1,t=>{
   const v=.111+.773*t,w=.849*(.916+.084*Math.sin(t*pi)**.53)
   return steps(31,-1,1,u=>{
    const k=Math.min(1,t*10,(1-t)*10,(1-Math.abs(u))*10)
    return point(u*w,v,.024+.015*k)
   })
  })
  loft(lid,gt?inner:m.paint,panel)
  for(const s of sides){
   const seamPath=steps(35,0,1,t=>point((.783+.063*Math.sin(pi*t))*s,.111+.773*t,.035))
   rail(lid,gt?rubber:m.paint,seamPath,.0067,35)
   const branch=steps(34,0,1,t=>{
    const u=s*(.091+.572*t),v=.153+.567*t
    return [point(u-.061,v,.035),point(u-.042,v,.049),point(u+.039,v,.049),point(u+.065,v,.035)]
   })
   loft(lid,gt?felt:m.paint,branch)
   for(let k=0;k<5;k++){
    const pt=point(s*.876,.174+.164*k,.03)
    cyl(lid,inner,...pt,.012,.013,.016,0,0,12)
   }
  }
  for(const v of [.083,.903]){
   const path=steps(32,-.755,.755,u=>point(u,v,.038))
   rail(lid,gt?felt:m.paint,path,.012,33)
  }
  // Measured in body coordinates. A GT tub is deeper and narrower, with
  // its reinforced lip behind the duct. The EV tray widens at the front.
  const centre=gt?-1.421:suv?-1.762:-1.772
  const width=gt?.326:suv?.478:.458,depth=gt?.334:suv?.34:.296
  const y=gt?.596:suv?.826:.702,floor=gt?.221:suv?.5:.412
  const rim=(a,k,dy=0,h=0)=>{
   const d=ease(Math.sin(a)),x=ease(Math.cos(a))
   return [x*(width+dy)*(1+d*(gt?.013:.026)),mix(floor,y+.034*d,k)+h,centre+d*(depth+dy)]
  }
  const tub=steps(88,0,2*pi,a=>[rim(a,1,.034,-.041),rim(a,1,.03,-.009),
   rim(a,1,.023,.001),rim(a,1,.008,.001),rim(a,1,0,-.014),
   rim(a,.85,-.014),rim(a,.154,-.058),rim(a,.044,-.069),rim(a,.011,-.087),rim(a,.004,-.12)])
  loft(bay,trim,tub.map(r=>r.slice(0,5)))
  loft(bay,gt?felt:inner,tub.map(r=>r.slice(4)))
  facet(bay,inner,tub.slice(0,-1).map(r=>r.at(-1)))
  rail(bay,rubber,tub.map(r=>r[2]),.008,90)
  rail(bay,trim,tub.map(r=>r[8]),.005,88)
  for(let k=-4;k<=4;k++){
   const x=k*width*.162
   box(bay,gt?inner:felt,x,floor+.004,centre,.022,.004,(depth-.12)*1.9-.004*Math.abs(k))
  }
  const apron=steps(144,0,2*pi,t=>{
   const x=ease(Math.cos(t)),z=ease(Math.sin(t)),k=Math.max(Math.abs(x),Math.abs(z))
   const v=(z/k+1)/2,edge=point(x/k,v,.043),bottom=rim(t,1,.033,-.005)
   // Recess the rubber seal behind the forward face of the bumper.
   if(!gt)edge[2]+=.036*(1-smooth(v,0,.16))
   return [down(edge,.047),edge,blend(edge,bottom,.27),blend(edge,bottom,.938),bottom]
  })
  loft(bay,trim,apron)
  rail(bay,rubber,apron.map(r=>r[1]),.009,149)
  // The front latch, central release, washer cap and rear cowl.
  // Use the ramp directly under the striker on the centreline. Its slope
  // and clearance are different on all three cars, especially the low sedan.
  const [,a,,,b]=apron[108],base=blend(a,b,.578)
  const tilt=-Math.atan2(b[1]-a[1],b[2]-a[2])
  const saddle=(h,x=0)=>[x,base[1]+Math.cos(tilt)*h,base[2]+Math.sin(tilt)*h]
  box(bay,inner,...saddle(.001),.156,.016,.062,tilt)
  box(bay,m.metal,...saddle(.011),.103,.006,.045,tilt)
  box(bay,rubber,...saddle(.015),.056,.003,.016,tilt)
  for(const s of sides)cyl(bay,chrome,...saddle(.015,s*.041),.0058,.006,.003,tilt,0,6)
  const catchAt=(base[2]-first[2])/(end[2]-first[2])
  rail(lid,chrome,[point(-.034,catchAt,.016),saddle(.01,-.016),saddle(.01,.016),point(.034,catchAt,.016)],.0041,26)
  if(!gt){
   const frontZ=centre-depth+.039
   box(bay,trim,0,y-.13,frontZ,.148,.089,.019)
   cyl(bay,rubber,0,y-.127,frontZ+.009,.029,.029,.013,half)
   cyl(bay,led(0xd0e5c7),0,y-.127,frontZ+.018,.022,.022,.008,half)
   box(bay,trim,0,y-.127,frontZ+.023,.027,.006,.004)
   const cap=point(.674,.817,.041)
   cyl(bay,inner,...cap,.052,.054,.032)
   const blue=std(0x3084bf,.078,.376)
   cyl(bay,blue,cap[0],cap[1]+.017,cap[2],.044,.046,.016)
   hoop(bay,blue,cap[0],cap[1]+.025,cap[2],.037,.003,half)
  }
  const cowl=steps(37,-1,1,u=>[point(u,.892,.06),point(u,.904,.051),point(u,.989,.034),point(u,1,.023)])
  loft(bay,inner,cowl)
  for(let i=-19;i<=19;i++){
   const x=i*.038
   rail(bay,trim,[point(x,.915,.046),point(x,.941,.039),point(x,.972,.036)],.0025,5)
  }
  const warning=texture(256,128,c=>{
   c.fillStyle='#121316';c.fillRect(0,0,256,128);c.fillStyle='#fbce23';c.fillRect(14,10,228,20)
   c.fillStyle='#ccccce'
   for(let k=0;k<8;k++)c.fillRect(16,43+k*9,152+(k*17)%65,4)
  })
  const corner=point(-.581,.806,.046)
  mesh(bay,new T.PlaneGeometry(.113,.057),std(0xffffff,.125,.758,{map:warning,side:T.DoubleSide}),...corner,-half-.16)
  bake(bay);bake(lid)
  bay.children.find(o=>o.material===trim).name='storage rim'
  const pivot=point(0,.995,.023)
  const lower=point(.89,.766,.095),upper=point(.865,.338,.029)
  const correct=([x,y,z])=>gt?[x*.956,y*.951+.005,z+.027*smooth(-z,1.57,2.354)]:[x,y,z]
  return ()=>hinge(shell,lid,m,kit,correct(pivot),gt?1.192:suv?1.293:1.251,correct(lower),correct(upper))
 }
 return {lid,skin,finish}
}
function smooth(t,a,b){return T.MathUtils.smoothstep(t,a,b)}
