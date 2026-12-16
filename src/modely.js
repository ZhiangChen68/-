import * as T from 'three'
import {tesla} from './tesla-body.js'

export const modelY=(body,m,kit)=>tesla(body,m,kit,true,juniper)
function juniper({profile,front,rear,shell,stop,reflector,charge,silk,seam,m,kit,pt,line,surf,run,s}){
 const {paint,vent,metal,trim,white,chrome}=m
 const {box,pod,badge,steps}=kit
 const face=(x,y,d=.007)=>{const [a,b,z]=pt(x,y,front);return [a,b,z-d]}
 const back=(x,y,d=.007)=>{const [a,b,z]=pt(x,y,rear);return [a,b,z+d]}
 const edge=x=>.746+.036*x*x+.015*x**6
 // Recessed light bridge and two separate headlamp wells below it.
 run(silk,0,.764,51,x=>[
  face(x,edge(x)+.039,.012),face(x,edge(x)+.024,.018),face(x,edge(x)-.018,.019),face(x,edge(x)-.025,.01)])
 const strip=steps(33,0,.757,x=>face(x,edge(x),.024))
 const tip=[face(.784,.784,.017),pt(.827,.796,-2.359),pt(.87,.819,-2.311),pt(.898,.839,-2.222),pt(.904,.847,-2.166)]
 const lens=strip.concat(tip)
 surf(silk,lens.map(([x,y,z],i)=>[[x+.004*s,y+.022,z+.003],[x+.005*s,y-.021,z+.003]]))
 line(white,lens,.0095,62)
 line(chrome,lens.slice(16).map(([x,y,z])=>[x+.005*s,y+.018,z+.001]),.0045)
 line(white,lens.slice(21).map(([x,y,z])=>[x+.005*s,y+.009,z-.004]),.006)
 run(silk,.611,.794,19,x=>{
  const t=(x-.611)/.183
  return [face(x,.602+.028*t,.012),face(x+.038*(1-t),.553+.011*t,.021),face(x+.061*(1-t),.527+.014*t,.021)]
 })
 line(metal,steps(12,.665,.777,x=>face(x,.574+(x-.699)*.068,.028)),.008)
 line(white,steps(12,.667,.772,x=>face(x,.553+(x-.66)*.047,.028)),.0095)
 for(const x of [.695,.747])pod(shell,chrome,...face(x,.567,.027),.018,.012,.009)
 const duct=steps(20,0,1,u=>[face(.788-.006*u,.558-.279*u,.016),face(.764-.004*u,.557-.278*u,.019)])
 surf(vent,duct)
 line(metal,duct.map(a=>a[1]),.003)
 line(paint,[face(.609,.602),face(.468,.573),face(.273,.56),face(0,.559)],.0025)
 run(vent,0,1,38,t=>[face(t*.516,.365-.041*t**6,.036),face(t*.617,.258,.052),face(t*.632,.216,.047)])
 for(let i=0;i<6;i++)line(i===5?metal:trim,steps(22,0,.59-i*.016,x=>face(x,.235+i*.021,.058)),.0037)
 for(let i=0;i<6;i++)line(trim,[face(.074+i*.09,.224,.057),face(.074+i*.09,.343-.012*(i/5),.057)],.004)
 run(trim,0,.797,20,x=>[face(x,.237+.019*x,.057),face(x,.18,.047),face(x,.165,-.046),face(x,.166,-.157)])
 if(s===1){
  box(shell,vent,0,.627,-2.355,.087,.028,.023)
  pod(shell,silk,0,.626,-2.37,.012,.012,.008)
  box(shell,vent,0,.445,-2.363,.474,.154,.046)
  badge(shell,0,.442,-2.388,.442,.142,'沪A·D25907','#a9deb9','#162634',Math.PI).name='frontLicense'
 }
 // Black glass appliqué with an indirect red bounce on the painted tailgate.
 const lower=x=>.925+.013*x*x
 run(silk,0,.776,42,x=>[back(x,1.093-.013*x*x,.016),back(x,1.081,.031),back(x,lower(x)+.031,.042),back(x,lower(x)+.01,.031)])
 run(vent,0,.775,44,x=>[back(x,lower(x)+.006,.031),back(x,lower(x)-.031,.014)])
 const ribbon=steps(38,0,.773,x=>back(x,lower(x),.035))
 line(stop,ribbon,.0115,45)
 line(reflector,ribbon.map(([x,y,z])=>[x,y-.02,z-.011]),.01)
 const quarter=[ribbon.at(-1),back(.804,.943,.033),pt(.859,.944,2.306),pt(.91,.979,2.243),pt(.925,1.035,2.14),pt(.939,1.091,2.028)]
 surf(silk,quarter.map(([x,y,z],i)=>[[x+.009*s,y+.144-i*.026,z],[x+.005*s,y-.027+i*.003,z]]))
 line(silk,quarter.map(([x,y,z],i)=>[x+.006*s,y+.101-i*.018,z+.005]),.021)
 line(stop,quarter.map(([x,y,z])=>[x+.013*s,y+.012,z+.013]),.013)
 line(reflector,quarter.map(([x,y,z],i)=>[x+.009*s,y+.069-i*.011,z+.01]),.011)
 line(seam,[back(.707,.911),back(.72,.779),back(.709,.637),back(.676,.591),back(.603,.581),back(.27,.579),back(0,.579)],.0036)
 line(seam,[back(.668,1.096),back(.578,1.115),back(.32,1.125),back(0,1.126)],.0035)
 // Sculpted lower valance, reflectors and satin insert.
 run(trim,0,.797,44,x=>[back(x,.548+.119*x**4,.011),back(x,.516+.123*x**4,.028),
  back(x,.447+.095*x**4,.033),back(x,.334+.03*x**4,.037),back(x,.197,.014),back(x,.168,-.11)])
 run(trim,1.794,rear,31,z=>{
  const f=T.MathUtils.smoothstep(z,1.83,2.3985),x=kit.sample(profile,z)[1]
  return [pt(x+.007,.238+.355*f,z),pt(x+.011,.211+.28*f,z),pt(x+.009,.173,z),pt(x-.12,.166,z)]
 })
 run(trim,.742,.836,19,x=>[back(x,.565,.035),back(x,.455,.047),back(x,.199,.013),back(x,.171,-.156)])
 run(trim,0,.817,39,x=>[back(x,.239,.056),back(x,.174,.034),back(x,.16,-.111)])
 line(seam,steps(19,0,.734,x=>back(x,.278+.104*x*x,.046)),.013)
 line(metal,steps(23,0,.745,x=>back(x,.272+.096*x*x,.048)),.0075)
 line(vent,steps(12,.609,.781,x=>back(x,.464+.081*(x-.66),.047)),.026)
 line(reflector,steps(12,.615,.779,x=>back(x,.464+.081*(x-.66),.068)),.014)
 line(charge,steps(26,0,.694,x=>back(x,.227+.068*x*x,.049)),.009)
 if(s===1){
  box(shell,vent,0,.408,2.397,.558,.183,.023)
  badge(shell,0,.408,2.41,.494,.146,'P J   •   M Y','#172237','#e2eaf2')
  const name=badge(shell,0,1.01,2.343,.607,.065,'T   E   S   L   A','transparent','#b5bac4')
  name.material.transparent=true;name.material.alphaTest=.23
  const label=badge(shell,.519,.726,2.347,.211,.046,'M O D E L   Y','transparent','#33363c',.174)
  label.material.transparent=true;label.material.alphaTest=.25
 }
}
