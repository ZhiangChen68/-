import {DoubleSide} from 'three'
import {tesla} from './tesla-body.js'

export const modelY=(body,m,kit)=>tesla(body,m,kit,true,juniper)

function juniper({shell,stop,reflector,charge,silk,seam,m,kit,line,surf,run,deck,s,nose,tail}){
 const {paint,vent,metal,trim,white,chrome}=m
 const {box,pod,badge,steps,std}=kit
 const face=nose.at,back=tail.at
 const top=nose.top,hood=nose.hood
 const add=([x,y,z],h,d=0)=>[x,y+h,z+d]
 // The narrow central running light is flanked by two tapered blade lenses.
 // Their upper edges follow the bonnet and turn into the front quarters.
 const strip=t=>top(t)-.022-.052*t**4
 const bridge=steps(38,0,.575,t=>[
  face(t,strip(t)+.018,.003),face(t,strip(t)+.009,.009),face(t,strip(t)-.014,.012),
  face(t,strip(t)-.024,.005)
 ])
 surf(silk,bridge)
 line(white,steps(38,0,.58,t=>face(t,strip(t)-.003,.013)),.0074)
 const brow=steps(39,.562,1,(t,i)=>{
  const u=i/39,f=Math.sin(Math.PI*u*.717)**.624
  const y=strip(t)+.016*u
  return [face(t,y+.034*f,.006),face(t,y+.023*f,.009),face(t,y-.002,.012),
   face(t,y-.011-.022*f,.011),face(t,y-.012-.027*f,.006)]
 })
 // From the corner the headlamps continue into the wings above the arch.
 const lensEnd=brow.at(-1)
 brow.push(...steps(21,0,1,t=>lensEnd.map(([,y],j)=>{
  const r=t**(j<3?1.68:1.32)
  return nose.side(nose.limit+.171*t-.023*t*j/4,y+(.84-y)*r,.01)
 })).slice(1))
 surf(vent,brow)
 line(silk,brow.map(a=>a[0]),.005)
 line(white,brow.slice(0,-1).map(a=>a[2]),.0078,58)
 surf(white,brow.map((row,i)=>{
  const [x,y,z]=row[2]
  const f=Math.sin(Math.PI*i/60)
  return [[x,y-.003,z],[x,y+.018*f,z]]
 }))
 line(chrome,brow.slice(9,52).map(a=>add(a[2],.016,-.001)),.0025)
 line(white,brow.slice(10,50).map(a=>add(a[3],.011,-.002)),.0046)
 const seamAt=Math.abs(deck(nose.limit)[7][0]/deck(nose.limit).at(-1)[0])
 line(seam,steps(21,0,1,t=>hood(.574+(.872*seamAt-.574)*t,t,.002)),.0033)
 // Independent dipped projector modules under a smoked bezel.
 const recess=steps(24,0,1,t=>{
  const u=.593+t*.378,h=.583+.025*t,f=1-(1-t)**6
  return [face(u,h+.007,.006),face(u,h-.016*f,.009),face(u,h-.08*f,.012),face(u,h-.087*f,.004)]
 })
 surf(silk,recess)
 line(vent,recess.map(row=>row[0]),.0048)
 line(vent,recess.map(row=>row[3]),.0036)
 line(metal,steps(16,.693,.916,t=>face(t,.539+.018*(t-.7),.012)),.0042)
 for(const t of [.739,.838]){
  pod(shell,metal,...face(t,.559,.015),.023,.014,.011)
  pod(shell,m.glass,...face(t,.559,.021),.019,.012,.008)
  pod(shell,white,...face(t,.559,.028),.012,.004,.003)
 }
 // Corner blades and the painted ridge above the cooling inlet.
 run(silk,0,1,18,u=>{
  const t=.967-.068*u,y=.609-.295*u
  return [face(t+.007,y,.004),face(t-.013,y,.007),face(t-.019,y,.003)]
 })
 line(seam,steps(21,0,1,u=>face(.573+.326*u,.276+.039*u**2,.006)),.004)
 run(paint,0,.908,34,t=>{
  const r=(t/.908)**6
  return [face(t,.416+.039*r,.002),face(t,.393+.047*r,.014),face(t,.362+.056*r,.006)]
 })
 run(vent,0,1,41,t=>[
  face(.503*t,.369-.024*t**5,.012),face(.537*t,.338-.033*t**8,.011),
  face(.592*t,.236+.012*t**6,.016),face(.597*t,.216+.015*t**7,.007)
 ])
 for(let j=0;j<5;j++)line(trim,steps(22,0,.57-j*.017,t=>face(t,.236+j*.024,.018)),.0038)
 for(let j=1;j<=6;j++)line(trim,steps(9,0,1,t=>face(.083*j,.223+.111*t,.02)),.0027)
 run(trim,0,1,42,t=>[
  face(t,.226+.029*t**4,.005),face(t,.215+.026*t**4,.014),face(t,.184,.009),face(t,.171,-.009)
 ])
 if(s===1){
  const z=face(0,.585,.007)[2]
  box(shell,silk,0,.585,z,.071,.024,.014)
  pod(shell,m.glass,0,.585,z-.009,.011,.011,.006)
  box(shell,vent,0,.442,-2.36,.462,.142,.078)
  badge(shell,0,.442,-2.401,.447,.133,'沪A·D25907','#a9deb9','#162634',Math.PI).name='frontLicense'
 }
 // A kicked-up liftgate above a thin dark applique. The return beneath
 // the applique is wider at the centre and catches red light indirectly.
 const lip=steps(40,0,1,t=>{
  const x=.925*t,h=tail.top(x),f=1-t**6
  return [tail.hood(x,.519,.003),tail.hood(x,.146,.012*f),add(back(x,h,.025*f),.019*f),
   back(x,h-.008,.029*f),back(x,h-.057,.016*f),back(x,h-.086,.001)]
 })
 surf(paint,lip)
 line(seam,lip.map(row=>row[5]),.0039)
 const y=t=>1.014+.012*t*t
 const garnish=steps(51,0,.812,t=>{
  const k=y(t)
  return [back(t,k+.106,.006),back(t,k+.098,.017),back(t,k+.041,.03),
   back(t,k+.01,.034),back(t,k-.002,.012)]
 })
 surf(silk,garnish)
 const ribbon=steps(51,0,.821,t=>back(t,y(t),.021))
 const indirect=std(0xa71114,.15,.282,{side:DoubleSide,emissive:0x5e0000})
 surf(indirect,ribbon.map(([x,y,z])=>[[x,y+.006,z],[x,y-.021,z],[x,y-.044,z-.007]]))
 line(stop,ribbon,.0106)
 line(reflector,ribbon.map(q=>add(q,-.019,.001)),.006)
 line(metal,steps(33,0,.842,t=>back(t,y(t)-.047,.009)),.007)
 line(vent,steps(26,.559,.893,t=>back(t,y(t)-.055,.013)),.009)
 // The wraparound quarters grow shallower over the rear fender.
 const quarter=steps(22,.81,1,t=>{
  const k=y(t)
  return [back(t,k+.106,.007),back(t,k+.078,.016),back(t,k+.009,.027),back(t,k-.045,.019)]
 })
 const side=steps(18,tail.limit,1.876,(z,i)=>{
  const a=i/18
  return [tail.side(z,1.132+.002*a,.006),tail.side(z,1.102+.032*a,.013),
   tail.side(z,1.035+.1*a,.012),tail.side(z,.981+.154*a,.009)]
 })
 const corner=[...quarter,...side.slice(1)]
 surf(silk,corner)
 line(seam,corner.map(a=>a[0]),.004)
 line(vent,corner.map(a=>a[3]),.0041)
 line(stop,quarter.slice(0,13).map(a=>[a[2][0],a[2][1]-.009,a[2][2]]),.009)
 kit.signals(shell,s,brow.slice(2,49).map(row=>add(row[2],.005,-.011)),
  steps(20,.6,.843,t=>back(t,y(t)-.024,.035)),
  steps(10,.513,.634,t=>back(t,y(t)-.051,.021)))
 line(reflector,side.slice(1,14).map(a=>add(a[1],-.016)),.005)
 line(seam,[back(.741,.963,.005),back(.754,.799,.005),back(.746,.656,.005),back(.709,.6,.005),back(.607,.594,.005),
  ...steps(17,.575,0,t=>back(t,.591,.005))],.003)
 line(seam,[tail.side(1.881,1.135,.003),tail.side(1.752,1.161,.002),tail.side(1.584,1.179,.001)],.0022)
 // Deep valance, raised licence surround, short reflectors and diffuser.
 const belt=t=>.584+.031*t**4
 run(trim,0,1,54,t=>steps(19,0,1,v=>{
  const y=.169+v*(belt(t)-.169)
  return back(t,y,.004+.022*Math.sin(v*Math.PI)**1.1)
 }))
 run(trim,1.805,tail.limit,24,z=>{
  const f=(z-1.805)/(tail.limit-1.805)
  return [tail.side(z,.559+.056*f,.006),tail.side(z,.411+.119*f,.012),
   tail.side(z,.219+.037*f,.014),tail.side(z,.17,.006)]
 })
 const bezel=steps(38,0,1,u=>{
  const t=.893*u,v=u**8,h=.512-.28*v
  return [back(t,h+.021,.028),back(t,h+.013,.025),back(t,h-.015,.029),back(t,h-.037,.024)]
 })
 surf(silk,bezel);line(metal,bezel.map(a=>a[1]),.0048)
 run(vent,0,.785,33,t=>[back(t,.462-.185*(t/.785)**8,.022),back(t,.367-.081*(t/.785)**8,.024),back(t,.235,.019)])
 run(silk,0,.826,36,t=>[back(t,.267+.05*(1-(t/.826)**5),.046),back(t,.284-.073*t**4,.044),back(t,.178,.03)])
 line(metal,steps(23,0,.75,t=>back(t,.312-.097*t**4,.054)),.0045)
 line(charge,steps(23,0,.724,t=>back(t,.295-.086*t**4,.056)),.007)
 line(vent,steps(14,.521,.711,t=>back(t,.437-.26*t**7,.027)),.014)
 line(reflector,steps(14,.534,.706,t=>back(t,.437-.26*t**7,.038)),.009)
 if(s===1){
  const z=back(0,.391,.004)[2]
  box(shell,vent,0,.397,z,.496,.168,.049)
  badge(shell,0,.397,z+.026,.458,.134,'P J   •   M Y','#172237','#e2eaf2')
  const name=badge(shell,0,1.068,back(0,1.068,.041)[2],.59,.05,'T   E   S   L   A','transparent','#b5bac4')
  name.rotation.x=-.38
  name.material.transparent=true;name.material.alphaTest=.23
  const label=badge(shell,.493,.709,back(.493,.709,.015)[2],.183,.036,'M O D E L   Y','transparent','#33363c',.142)
  label.material.transparent=true;label.material.alphaTest=.25
 }
}
