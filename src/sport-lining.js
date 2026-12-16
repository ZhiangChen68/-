import {perforatedGrille} from './door-lining.js'
import {lockstitch,carbonTrim} from './upholstery.js'
import * as T from 'three'

const pi=Math.PI,mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep

// Trim parts share the metric door surface. Sections stay inside the
// outboard seat bolster when the door latches.
function card(g,m,kit,point){
 const {loft,rail,facet,steps}=kit
 function patch(material,uv,depth,radius=.0026){
  const center=[0,1].map(i=>uv.reduce((sum,p)=>sum+p[i],0)/uv.length)
  const border=uv.map(([u,v])=>point(u,v,depth))
  const inside=uv.map(([u,v])=>point(mix(u,center[0],.051),mix(v,center[1],.051),depth+.002))
  const back=uv.map(([u,v])=>point(u,v,depth-.012))
  const loop=[...border,border[0]]
  loft(g,material,loop.map((p,i)=>[back[i%uv.length],p,inside[i%uv.length]]))
  facet(g,material,inside)
  if(radius)rail(g,m.lining.shadow,loop,radius,uv.length*4)
  return inside
 }
 function grille(uv,depth){
  const border=patch(m.lining.satin,uv,depth,.0021)
  const ring=border.map(([x,y,z])=>[x-.0025*Math.sign(x),y,z])
  perforatedGrille(g,m,kit,ring)
 }
 function bezel(mat,u,v,du,dv,d,taper=0){
  const path=steps(28,0,2*pi,t=>{
   const r=x=>Math.sign(x)*Math.abs(x)**.384
   const y=r(Math.sin(t))
   return [u+du*r(Math.cos(t))+taper*y,v+dv*y]
  })
  return patch(mat,path,d,.00137)
 }
 function press(u,v,d){
  const marks=[[0,-.004],[-.004,-.001],[-.004,.005],[.004,.005],[.004,-.001],[0,-.004]]
  const [x,y,z]=point(u,v,d)
  rail(g,m.chrome,marks.map(([a,b])=>[x,y+b,z+a]),.00081,9)
 }
 return {patch,grille,bezel,press}
}

function porscheTrim(g,m,kit,p,s,carbon){
 const {rail,loft,steps,facet,box,cyl}=kit
 const {thread,card:cloth,shadow,satin,leather}=m.lining
 const {patch,grille,bezel,press}=card(g,m,kit,p)
 // Double-stitched swage rising over the speaker, then running back
 // under the narrow release handle.
 const top=u=>.45+.391*smooth(u,-.079,.428)-.021*u
 const upper=steps(52,.023,.963,u=>{
  const h=top(u)
  return [[.954,.115],[.973,.132],[.927,.146],[h+.063,.15],[h+.019,.156],
   [h+.006,.16],[h-.007,.158],[h-.031,.143],[h-.034,.117]].map(([v,d])=>p(u,v,d))
 })
 loft(g,leather,upper)
 for(const end of [upper[0],upper.at(-1)])facet(g,leather,end)
 for(const offset of [.014,.024]){
  lockstitch(kit,g,thread,steps(44,.055,.943,u=>p(u,top(u)+offset,.157)),.00495,.00071)
 }
 const pad=steps(34,.297,.954,u=>[
  p(u,.316,.113),p(u,.368,.143),p(u,.598,.148),p(u,top(u)-.015,.144),p(u,top(u),.132)
 ])
 loft(g,cloth,pad)
 // Recessed handle, safety buttons and thin carbon insert.
 patch(shadow,[[.28,.963],[.835,.959],[.892,.872],[.308,.865],[.293,.882]],.16,.0018)
 patch(carbon,[[.474,.942],[.812,.939],[.872,.881],[.461,.878]],.165,.001)
 const pull=steps(24,.333,.498,u=>{
  const t=(u-.333)/.165,k=.034*(1-t)**6+.01*t**6
  return [[.951-k,.151],[.932-k,.178],[.902-k,.183],[.881-k,.174],[.874-k,.163],[.883-k,.154]]
   .map(([v,d])=>p(u,v,d))
 })
 loft(g,satin,pull)
 for(const row of [pull[0],pull.at(-1)])facet(g,satin,row)
 rail(g,m.metal,pull.map(row=>row[2]),.0032,26)
 for(const t of [.891,.937]){
  bezel(satin,.314,t,.016,.019,.169,-.006);press(.314,t,.173)
 }
 // Separate midrange trapezoid and the woofer behind the cargo net.
 grille([[.318,.753],[.393,.785],[.424,.769],[.529,.481],[.517,.456],[.39,.477],[.313,.72]],.155)
 grille([[.072,.432],[.189,.592],[.245,.641],[.272,.614],[.333,.351],[.293,.183],[.111,.158],[.069,.19]],.15)
 const recess=steps(31,.391,.947,u=>{
  const q=.46-.066*(u-.4)-.022*Math.sin(u*pi)
  return [[q-.024,.148],[q-.011,.194],[q-.016,.207],[q-.034,.213],
   [q-.064,.212],[q-.076,.204],[q-.086,.134]].map(([v,d])=>p(u,v,d))
 })
 loft(g,leather,recess)
 for(const end of [recess[0],recess.at(-1)])facet(g,leather,end)
 for(const j of [2,3])lockstitch(kit,g,thread,recess.map(row=>row[j]),.0053,.00075)
 // Angular lightweight pull with a hollow carbon grip and end fittings.
 const tube=steps(19,0,1,t=>{
  const u=.302+.082*t,v=.753-.34*t,x=.176+.014*t
  const h=.013+.009*(t**8+(1-t)**8)
  return steps(18,0,pi*2,a=>p(u+.013*Math.sin(a),v+.012*Math.sin(a),x+h*Math.cos(a)))
 })
 loft(g,carbon,tube)
 for(const i of [0,1]){
  const end=tube[i?19:0]
  facet(g,satin,end);rail(g,m.metal,end,.0021,19)
  const [x,y,z]=p(.302+i*.082,.753-.34*i,.161)
  box(g,satin,x,y,z,.061,.034,.046,.27)
 }
 // Elastic mesh. The diamonds are actual crossing cords, trimmed at
 // the front and rear boundaries of the shallow storage pocket.
 const net=(t,v,d=0)=>p(.084+.259*t+.023*v,.164+.142*v-.03*Math.sin(t*pi),.182+.02*v+d)
 const frame=steps(20,0,1,t=>[p(.079+.264*t,.337,.131),net(t,0,-.031),net(t,0),net(t,1)])
 loft(g,shadow,frame.map(row=>row.slice(0,3)))
 rail(g,leather,frame.map(row=>row[2]),.0069,21)
 rail(g,leather,frame.map(row=>row[3]),.005,21)
 for(const end of [frame[0],frame.at(-1)])facet(g,leather,end)
 for(const dir of [-1,1])for(let j=-4;j<=18;j++){
  const run=[]
  for(let i=0;i<=8;i++){
   const t=(j+dir*i/2)/14
   if(t>=0&&t<=1)run.push(net(t,i/8,.001*dir))
  }
  if(run.length>1)rail(g,satin,run,.00126,run.length-1)
 }
 const [x,y,z]=p(.141,.339,.163)
 box(g,satin,x,y,z,.01,.019,.056)
 box(g,m.metal,x-s*.006,y,z,.002,.006,.043)
 const sw=s<0?2:1
 for(let i=0;i<sw;i++){
  const [x,y,z]=p(.41+.032*i,.446,.173)
  box(g,shadow,x,y,z,.034,.012,.031)
  box(g,satin,x,y+.006,z,.022,.011,.023,-.13)
  box(g,m.chrome,x,y+.011,z+.009,.017,.002,.003)
 }
 if(s<0){
  const [x,y,z]=p(.383,.427,.164)
  cyl(g,shadow,x,y,z,.019,.021,.025,0,0,26)
  cyl(g,satin,x,y+.014,z,.011,.013,.01,0,0,17)
 }
}

function ferrariTrim(g,m,kit,p,s,carbon){
 const {steps,rail,cyl,hoop,loft,facet}=kit
 const {card:leather,satin,shadow,thread}=m.lining
 const {patch,grille,bezel,press}=card(g,m,kit,p)
 // A high padded shoulder above the carbon scoop. A tapered pad
 // continues the arc of the instrument binnacle all the way to the latch.
 const sculpt=u=>.479+.202*smooth(u,.073,.456)+.211*smooth(u,.518,.962)
 const shell=steps(43,.033,.97,u=>{
  const t=sculpt(u)
  return [[.968,.12],[.965,.135],[.904,.141],[mix(t,.913,.37),.15],
   [t+.016,.158],[t+.002,.156],[t-.012,.149],[t-.021,.108]].map(([v,d])=>p(u,v,d))
 })
 loft(g,leather,shell)
 for(const row of [shell[0],shell.at(-1)])facet(g,leather,row)
 lockstitch(kit,g,thread,shell.map(row=>row[4]),.0048,.00085)
 const cove=steps(41,.04,.954,u=>{
  const t=sculpt(u)
  return [[.087,.1],[.124,.141],[.32,.142],[mix(.32,t,.5),.135],
   [t-.051,.143],[t-.018,.159],[t-.006,.156],[t+.014,.117]].map(([v,d])=>p(u,v,d))
 })
 loft(g,carbon,cove)
 for(const row of [cove[0],cove.at(-1)])facet(g,carbon,row)
 rail(g,shadow,cove.map(row=>row[5]),.0033,37)
 // The blade-shaped release is inset in the upper edge of the panel.
 patch(shadow,[[.265,.844],[.477,.873],[.5,.861],[.438,.772],[.325,.766],[.299,.78]],.156)
 const blade=steps(22,0,1,t=>{
  const u=.305+.175*t,v=.828+.034*t
  return [[v+.015,.146],[v+.006,.163],[v-.011,.181],[v-.022,.183],[v-.038,.154]]
   .map(([h,d])=>p(u,h,d-.014*t**6))
 })
 loft(g,m.metal,blade)
 for(const row of [blade[0],blade.at(-1)])facet(g,m.metal,row)
 rail(g,m.chrome,blade.map(r=>r[2]),.0021,21)
 grille([[.077,.39],[.143,.433],[.188,.423],[.423,.234],[.434,.197],[.381,.164],
  [.162,.15],[.103,.169],[.071,.222],[.063,.334]],.153)
 // Sculpted bridge to the armrest, curving up to the leading edge.
 const slope=t=>.359+.244*(1-t)**5+.077*t+.031*t**6
 const rest=steps(40,0,1,t=>{
  const u=.264+.674*t,h=slope(t)
  const d=.198+.014*Math.sin(pi*t)-.039*(1-t)**6-.049*t**5
  return [[h,.134],[h+.009,d-.014],[h,d],[h-.023,d+.006],[h-.046,d+.006],
   [h-.067,d+.002],[h-.094,d-.014],[h-.104,.123]].map(([v,x])=>p(u,v,x))
 })
 loft(g,leather,rest)
 for(const end of [rest[0],rest.at(-1)])facet(g,leather,end)
 loft(g,carbon,rest.map(row=>row.slice(4).map(([x,y,z])=>[x-s*.0017,y-.002,z])))
 for(const j of [2,3])lockstitch(kit,g,thread,rest.map(row=>row[j]),.0049,.00074)
 if(s<0){
  const [x,y,z]=p(.219,.651,.154)
  for(const [r,d,mat] of [[.037,.006,satin],[.028,.01,shadow],[.014,.018,m.metal],[.012,.023,satin]]){
   cyl(g,mat,x-s*d,y,z,r,r,.014,0,pi/2,28)
  }
  hoop(g,m.metal,x-s*.016,y,z,.03,.0016,0,pi/2,30)
  for(let i=-2;i<=2;i++){
   const a=.676*i
   const pts=[.02,.024].map(r=>[x-s*.018,y+r*Math.cos(a),z+r*Math.sin(a)])
   rail(g,m.chrome,pts,.0012,2)
  }
  for(let j=0;j<2;j++){
   const u=.292-.035*j,v=.397+.062*j
   bezel(satin,u,v,.018,.031,.161,-.013);press(u,v,.165)
  }
 }
}

export function sportLining(parent,m,kit,side,point,gt){
 const g=new T.Group()
 g.name=gt?'GT3 door lining':'F8 door lining'
 parent.add(g)
 const carbon=kit.std(0x393d42,.391,.289,{side:T.DoubleSide})
 if(gt)porscheTrim(g,m,kit,point,side,carbon)
 else ferrariTrim(g,m,kit,point,side,carbon)
 kit.bake(g)
 carbonTrim(g,carbon,m.lining.weave)
 for(const part of g.children){
  if(part.material===m.lining.card)part.name='door insert'
 }
}
