import {DoubleSide} from 'three'
import {tesla} from './tesla-body.js'
import {lidOutline} from './tesla-luggage.js'
import {wrapLamp,lampSurface} from './tesla-optics.js'

export const modelY=(body,m,kit)=>tesla(body,m,kit,true,juniper)

function juniper({shell,running,optics,lightPanels,edges,roofAt,stop,reflector,silk,seam,m,kit,line,surf,s,nose,tail}){
 const {vent,metal,trim,chrome}=m
 const {badge,steps,std}=kit
 const face=nose.at,back=tail.at
 const top=nose.top
 // Aim the long upper blade through the actual wing, rolled bumper
 // and leading corner of the hood. Both LED guides live under one lens.
 const project=wrapLamp(lightPanels,s,true)
 const edge=(path,off=.003)=>{
  const [a,b]=path
  const x=project(a,b)+.66*off,z=a-x
  return [s*x,b+.28*(x-z),z]
 }
 const station=rows=>(u,r)=>{
  const [,w,low,high]=kit.sample(rows,u)
  return [w,low+(high-low)*r]
 }
 const tip=face(.574,top(.574))
 const first=tip[2]+s*tip[0],join=tip[1]+.28*(tip[2]-s*tip[0])
 const upper=station([
  [0,first,-.081,join-.003],[.127,-1.654,-.09,-.049],
  [.348,-1.485,-.099,-.049],[.571,-1.304,-.091,-.033],
  [.783,-1.141,-.063,.001],[.884,-1.063,-.035,.022],
  [.942,-1.015,.002,.039],[1,-.967,.053,.053]
 ])
 const blade=lampSurface(project,upper,s,steps)
 const shellLayer=(place,width,height,depth)=>{
  const backing=steps(width,0,1,u=>steps(height,0,1,v=>place(u,v,.0039)))
  const lens=steps(width,0,1,u=>steps(height,0,1,v=>{
   const roll=Math.max(0,Math.sin(Math.PI*u)*Math.sin(Math.PI*v))**.534
   return place(u,v,.0059+depth*roll)
  }))
  surf(vent,backing)
  surf(optics.smoke,lens)
  for(const k of [0,-1]){
   const points=lens.map(row=>row.at(k))
   surf(silk,points.map(([x,y,z])=>[[x,y,z],[x-s*.007,y-.00392,z+.007]]))
   line(silk,points,.0027,64)
  }
  for(const row of [lens[0],lens.at(-1)]){
   surf(silk,row.map(([x,y,z])=>[[x,y,z],[x-s*.006,y-.00336,z+.006]]))
  }
 }
 vent.name='intake and lamp liner'
 shellLayer(blade,78,22,.015)
 // Match all five edges of the short transverse lens to the first
 // cross-section of the outer blade, including both black reveals.
 const beamRow=u=>{
  const t=.574*u,h=top(t),y=h-.021-.002*u**3
  return [face(t,h,.003),face(t,y+.009,.011),face(t,y,.013),
   face(t,y-.009,.011),face(t,y-.02,.002)]
 }
 const joint=beamRow(1)
 const end=[1,.654,.432,.214,0].map((r,i)=>blade(0,r,i===0||i===4?.0059:.005))
 const bridge=steps(55,0,1,u=>{
  const f=Math.max(0,(u-.787)/.213)
  return beamRow(u).map((a,j)=>a.map((x,k)=>x+(end[j][k]-joint[j][k])*f*f*(3-2*f)))
 })
 surf(silk,bridge.map(row=>row.slice(0,2)))
 surf(running,bridge.map(row=>row.slice(1,4)))
 surf(silk,bridge.map(row=>row.slice(3)))
 const guides=steps(76,0,.946,u=>{
  const rise=Math.min(1,u/.374)
  const slit=.045*Math.min(1,Math.max(0,(u-.384)/.071))
  const high=.654+.152*rise,low=.214-.038*rise,center=.432+.069*u
  const lit=(r,d)=>blade(u,r,.005+.009*d*Math.sin(Math.PI*u)**.641)
  return [lit(high+.048,.28),lit(high,.47),lit(center+slit,.78),lit(center-slit,.78),
   lit(low,.501),lit(low-.045,.32)]
 })
 surf(metal,guides.map(row=>row.slice(0,2)))
 surf(running,guides.map(row=>row.slice(1,3)))
 surf(running,guides.map(row=>row.slice(3,5)))
 surf(chrome,guides.map(row=>row.slice(4)))
 line(seam,[blade(1,.5,.004),nose.side(-1.865,.849,.003),nose.side(-1.836,.846,.003),
  nose.side(-1.805,.821,.005),nose.side(-1.777,.775,.017),nose.side(-1.769,.751,.023)],.0018,23)
 // A broad smoked opening wraps around the side, then tapers down
 // to a narrow horizontal return above the painted lower lip.
 const lower=station([
  [0,-1.639,-.197,-.197],[.147,-1.563,-.242,-.202],
  [.242,-1.51,-.261,-.203],[.433,-1.406,-.271,-.198],
  [.633,-1.298,-.269,-.19],[.844,-1.193,-.265,-.176],[1,-1.113,-.254,-.163]
 ])
 const boxAt=(u,r)=>{
  const p=lower(u,r)
  p[0]-=.022*(1-r)*u**4
  return p
 }
 const optic=lampSurface(project,boxAt,s,steps,55,16)
 shellLayer(optic,55,16,.018)
 line(metal,steps(32,.129,.947,t=>optic(t,.872,.008)),.0015,35)
 for(const t of [.403,.646]){
  optics.projector(surf,(x,y,d)=>optic(t+.089*x,.498+.256*y,d+.002),t<.5)
 }
 const across=[
  [0,-1.136,-.245,.004],[.29,-1.159,-.315,.006],
  [.69,-1.191,-.419,.009],[.813,-1.203,-.461,.009],
  [.87,-1.228,-.48,.009],[.936,-1.376,-.497,.008],[1,-1.594,-.493,0]
 ]
 const lineEdge=steps(58,0,1,t=>{
  const [,u,v,k]=kit.sample(across,t)
  const angle=Math.max(0,Math.min(1,(t-.794)/.104))*Math.PI/2
  const p=(r,d)=>edge([u+r*k*Math.cos(angle),v-r*k*Math.sin(angle)],d)
  return [p(-1,.001),p(-.57,.005),p(0,.006),p(.46,.004),p(.99,.001)]
 })
 surf(vent,lineEdge.map(row=>row.slice(0,3)))
 surf(metal,lineEdge.map(row=>row.slice(2)))
 // The lower grille is recessed in the same painted moulding. Each
 // cross bar is clipped to the rolled ends before reaching the lip.
 const base=t=>.242+.0015*t**6
 const crest=t=>.382-.003*t*t-.12*t**8
 const intake=steps(66,0,1,t=>{
  const u=.625*t,h=crest(t),y=base(t)
  return [face(u,h+.003,-.002),face(u,h,.007),face(u,h-.004,.012),
   ...steps(15,0,1,r=>face(u,h-.009-(h-y-.014)*r,.006)),
   face(u,y,.012),face(u,y-.004,.007),face(u,y-.01,-.003)]
 })
 surf(vent,intake)
 for(const k of [2,-3])line(silk,intake.map(row=>row.at(k)),.0026,48)
 for(let i=0;i<5;i++){
  const y=.257+.024*i
  const row=steps(44,0,[.997,.962,.935,.892,.826][i],u=>{
   const t=.625*u
   return [face(t,y+.003,.006),face(t,y+.002,.013),
    face(t,y-.002,.014),face(t,y-.005,.006)]
  })
  surf(silk,row)
  line(trim,row.map(a=>a[1]),.0011,31)
 }
 for(let i=0;i<9;i++){
  const t=(i+.5)/9
  line(trim,steps(14,base(t),crest(t)-.004,y=>face(.625*t,y,.008)),.0019)
 }
 // A rounded front camera and its polished retaining ring follow
 // the broad face on either side of the vehicle centreline.
 const orbit=(w,h,d,n=1)=>steps(28,-Math.PI/2,Math.PI/2,a=>{
  const u=Math.cos(a),v=Math.sin(a)
  return face(w*u**n,.586+h*Math.sign(v)*Math.abs(v)**n,d)
 })
 surf(silk,[orbit(.026,.013,0,.523),orbit(.025,.012,.006,.554),
  orbit(.023,.011,.007,.58),orbit(.011,.01,.008)])
 surf(metal,[orbit(.011,.01,.008),orbit(.009,.009,.009),orbit(.008,.008,.008)])
 surf(m.glass,[orbit(.008,.008,.008),orbit(.005,.005,.011),orbit(0,0,.0115)])
 // The smoked trim and both side returns share a single perimeter. A
 // recessed red source illuminates a sloping shelf below the lettering.
 const y=t=>1.054+.004*t*t
 const panel=steps(72,0,1,t=>{
  const f=t**5,h=y(t)
  return [back(t,Math.min(tail.top(t)-.002,1.151-.028*f),.003),
   back(t,1.141-.03*f,.016),back(t,1.103-.018*f,.024),
   back(t,h+.009,.033-.013*f),back(t,h+.002,.03-.009*f),
   back(t,h-.021,.009+.012*f),back(t,h-.056,.014+.003*f),back(t,h-.068,.005)]
 })
 const side=steps(23,tail.limit,1.876,(z,i)=>{
  const a=i/23
  return panel.at(-1).map(([,h],j)=>tail.side(z,h+(1.135-h)*a**(1.561-j*.098),.004+.01*Math.sin(j*Math.PI/7)*(1-a**4)))
 })
 const surround=[...panel,...side.slice(1)]
 surf(silk,surround)
 line(seam,surround.map(row=>row[0]),.0035)
 line(vent,surround.map(row=>row.at(-1)),.004)
 const indirect=std(0xb61c1d,.19,.288,{side:DoubleSide,emissive:0x430005})
 const ribbon=steps(60,0,.861,t=>{
  const h=y(t),f=(t/.861)**12
  return [back(t,h+.004,.019),back(t,h-.002,.031),back(t,h-.017,.034),
   back(t,h-.029,.032),back(t,h-.049+.017*f,.024),back(t,h-.054+.018*f,.018)]
 })
 surf(indirect,ribbon.map(row=>row.slice(0,2)))
 surf(indirect,ribbon.map(row=>row.slice(2)))
 surf(stop,ribbon.map(row=>row.slice(1,3)))
 line(reflector,ribbon.map(row=>row[3]),.0037)
 for(let j=0;j<18;j++){
  const t=.526+j*.017
  line(reflector,[back(t,y(t)-.019,.034),back(t+.009,y(t)-.043,.028)],.0016,2)
 }
 line(metal,steps(44,0,.847,t=>back(t,y(t)-.06,.018)),.0042)
 line(vent,steps(26,.559,.898,t=>back(t,y(t)-.064,.019)),.008)
 line(reflector,steps(14,.895,.932,t=>back(t,1.086-1.4*(t-.895),.028)),.0058)
 kit.signals(shell,s,steps(49,.018,.921,t=>blade(t,.516,.017)),
  steps(20,.595,.847,t=>back(t,y(t)-.024,.04)),
  steps(10,.513,.634,t=>back(t,y(t)-.058,.024)))
 line(seam,[back(.742,.989,.004),back(.754,.799,.005),back(.746,.656,.005),back(.709,.6,.005),back(.607,.594,.005),
  ...steps(17,.575,0,t=>back(t,.591,.005))],.003)
 line(seam,lidOutline({s,roofAt,edges,kit,suv:true,tail}),.0021,104)
 line(seam,[tail.side(2.081,1.039,.003),tail.side(2.014,.828,.003),tail.side(1.979,.743,.003),
  tail.side(1.944,.721,.003),tail.side(1.806,.713,.003),tail.side(1.76,.707,.003)],.0024,32)
 if(s===1){
  const label=badge(shell,.493,.709,back(.493,.709,.015)[2],.183,.036,'M O D E L   Y','transparent','#33363c',.142)
  label.material.transparent=true;label.material.alphaTest=.25
 }
}
