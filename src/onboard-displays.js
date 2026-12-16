import * as T from 'three'
import {clock,instruments,navigationScreen,passenger} from './instrument-art.js'
import {clockText} from './climate.js'
import {disc,gradient,label,panel} from './cabin-tools.js'
import {teslaDisplay} from './tesla-display.js'

const pi=Math.PI,half=pi*.5,tau=pi*2,signs=[-1,1]

// Gauges use a local XY canvas in millimetre-scale units. Keep the planes
// independent of the static batch so a change of gear redraws only the digits.
function display(parent,name,x,y,z,scale=1,tilt=0){
 const group=new T.Group()
 group.name=name
 group.position.set(x,y,z)
 group.scale.setScalar(scale)
 group.rotation.x=tilt
 parent.add(group)
 return group
}

function dualGauges(parent,kit,m,id,x,y,z,shadow,red){
 const {cyl,hoop,box,bake,mesh,texture,led}=kit
 const needles=[]
 const maxSpeed=id==='trail'?260:320
 const start=.76*pi,span=1.49*pi
 for(const s of signs){
  const u=x+s*.079
  const face=texture(300,300,c=>{
   c.translate(150,150)
   disc(c,0,0,150,'#2a2e33')
   disc(c,0,0,144,gradient(c,0,-144,0,144,'#242733','#101115','#0b0c11'))
   const count=s===1?maxSpeed/20:10
   for(let i=0;i<=count*5;i++){
    const a=start+span*i/(5*count),major=i%5===0
    const x=Math.cos(a),y=Math.sin(a),ink=s===-1&&i>=42?'#ff3526':'#f9f5f2'
    c.beginPath();c.moveTo(x*137,y*137);c.lineTo(x*(major?123:131),y*(major?123:131))
    c.lineWidth=major?3:1.4;c.strokeStyle=ink;c.stroke()
    if(major)label(c,i*(s===1?4:.2),x*101,y*101,s===1?17:20,ink,'italic bold')
   }
   label(c,s===1?'km/h':'rpm × 1000',0,-50,15,'#c3cad5')
   label(c,s===1?'PUJIANG':id==='trail'?'RX-4':id==='drift'?'DR-86':'GT-07',0,77,17,'#f7ede9','italic 800')
   disc(c,0,0,21,'#090b12')
  })
  cyl(parent,shadow,u,y,z-.025,.069,.068,.049,half,0,40)
  hoop(parent,m.metal,u,y,z+.002,.067,.003)
  mesh(parent,new T.PlaneGeometry(.131,.131),led('#fff',{map:face,alphaTest:.5}),u,y,z+.003)
  const needle=display(parent,'speed needle',u,y,z+.006)
  box(needle,red,0,.026,0,.0028,.068,.003)
  cyl(needle,m.trim,0,0,.001,.009,.009,.006,half)
  bake(needle)
  needles.push(needle)
 }
 return (p,km)=>{
  needles[0].rotation.z=-half-start-span*Math.min(1,(p.rpm||0)/10000)
  needles[1].rotation.z=-half-start-span*Math.min(1,km/maxSpeed)
 }
}

function raceCluster(main,kit,m,f8,x,y,z,satin,shadow){
 const {cyl,hoop,box,rail,steps}=kit
 box(main,shadow,x,y,z-.016,.372,.098,.031)
 for(const s of signs){
  cyl(main,satin,x+s*.101,y,z-.026,.058,.06,.056,half,0,40)
  if(!f8){
   for(const d of [.109,.165]){
    const r=d>.14?.043:.051
    hoop(main,m.metal,x+s*d,y,z+.005,r,.0022)
    cyl(main,shadow,x+s*d,y,z-.015,r,r,.04,half,0,40)
   }
   rail(main,m.metal,steps(18,-1.17,1.17,t=>[x+s*(.165+.039*Math.cos(t)),y+.039*Math.sin(t),z+.006]),.0014,18)
  }
 }
 cyl(main,shadow,x,y,z-.019,.069,.067,.049,half,0,50)
 hoop(main,m.metal,x,y,z+.008,.067,.0031)
 const dials=display(main,'driver instruments',x,y,z+.005,.000591,-.079)
 return instruments(dials,0,0,f8)
}

function dashClock(main,kit,x,y,z,satin){
 const {loft,steps,facet}=kit
 const rows=steps(38,0,pi,a=>{
  const c=Math.cos(a),s=Math.sin(a)
  return [[x+c*.074,y-.049+s*.048,z-.148],[x+c*.063,y-.029+s*.064,z-.079],
   [x+c*.056,y-.024+s*.072,z-.031],[x+c*.054,y-.022+s*.073,z],[x+c*.048,y-.027+s*.068,z+.002]]
 })
 loft(main,satin,rows)
 facet(main,satin,rows.map(r=>r[0]));facet(main,satin,rows.map(r=>r.at(-1)))
 return clock(display(main,'sport clock',x,y,z-.002,.000706,-.056),0,0)
}

function largeScreen(main,kit,id,height,at,satin,shadow){
 const gt=id==='porsche',tesla=id==='modely'||id==='model3'
 const w=gt?.312:.385,h=gt?.133:.222
 const cy=height-(gt?.109:.047),cz=at(0)+(gt?.027:.046)
 const center=display(main,'infotainment',0,cy,cz,1,gt?-.077:-.193)
 kit.box(center,satin,0,0,0,w+.017,h+.017,.025)
 kit.box(center,shadow,0,0,.014,w,h,.006)
 const map=kit.texture(606,352,()=>{})
 const c=map.image.getContext('2d')
 const face=kit.mesh(center,new T.PlaneGeometry(w,h),kit.led('#fff',{map,alphaTest:.2}),0,0,.018)
 face.name='vehicle display'
 main.updateWorldMatrix(true,false)
 for(const child of [...center.children])main.attach(child)
 main.remove(center)
 const view=gt?display(main,'navigation panel',0,cy+.002,cz+.013,w/476,-.077):null
 const nav=view&&navigationScreen(view,-238,-102)
 let last
 return (p,km)=>{
  const paint=p.car?.paint||p.car?.tint||'#fff'
  const dark=!p.rearView||p.studioNight
  const sig=paint+dark+(p.seated?'live'+Math.floor(p.time*23):p.demo?'demo'+[p.steer,p.brake,p.opening]:p.occupied?'drive'+Math.floor(p.time*6):'')
  if(last===sig)return
  last=sig
  if(!p.car)return
  if(gt){
   const live=!!(p.seated&&p.radar)
   face.visible=!live;view.visible=live
   if(live){nav(p,p.radar,p.place||'',clockText((p.hour??12)*60));return}
  }
  c.clearRect(0,0,606,352)
  if(gt){
   c.fillStyle='#0f141d';c.fillRect(0,0,606,352)
   c.save();c.scale(1,1.66)
   for(let j=1;j<13;j++){
    c.fillStyle=j%3?'#222f40':'#3c4a60'
    c.fillRect(0,j*22,606,3);c.fillRect(j*51,0,3,213)
   }
   c.beginPath();c.moveTo(395,0);c.bezierCurveTo(561,74,287,116,415,227)
   c.strokeStyle='#1d5f87';c.lineWidth=46;c.stroke()
   c.fillStyle='#71f8d4';c.fillRect(181,77,231,6);c.fillRect(181,78,6,93)
   label(c,'911 GT3',107,39,22,'#fff','italic 800');c.restore()
  }else teslaDisplay(c,p,km,dark,p.radar,p.place)
  map.needsUpdate=true
 }
}

export function onboardDisplays(main,m,kit,id,dx,height,at,satin,shadow,red){
 const gt=id==='porsche',f8=id==='ferrari',ev=id==='model3'||id==='modely'||id==='electric'
 const {box,cyl,hoop}=kit
 const nav=ev||gt?largeScreen(main,kit,id,height,at,satin,shadow):null
 const y=height-(gt?.021:f8?.027:.028),z=at(dx)+.028
 const dial=ev?null:gt||f8?raceCluster(main,kit,m,f8,dx,y,z,satin,shadow):dualGauges(main,kit,m,id,dx,y,z,shadow,red)
 let aux,chrono
 if(f8){
  const x=.39,d=at(x)+.022
  box(main,shadow,x,height-.103,d,.323,.086,.022,-.041)
  aux=passenger(display(main,'passenger display',x,height-.103,d,.000943,-.041),-161,-42.5)
  // Two round centre vents on the driver's side of the secondary screen.
  for(const g of signs){
   const a=g*.078,d=at(a)+.016
   cyl(main,shadow,a,height-.103,d,.058,.057,.041,half)
   for(const r of [.057,.047])hoop(main,m.metal,a,height-.103,d+.022,r,.0035)
   for(let j=0;j<10;j++){
    const b=j*tau/10
    box(main,m.metal,a+.028*Math.cos(b),height-.103+.028*Math.sin(b),d+.021,.036,.0046,.01,0,0,b+.21)
   }
   cyl(main,m.trim,a,height-.103,d+.024,.014,.015,.014,half)
  }
 }else if(gt){
  chrono=dashClock(main,kit,0,height-.006,at(0)-.056,satin)
  box(main,shadow,.011,height-.217,at(0)+.012,.337,.041,.031)
  for(let i=-3;i<=3;i++){
   box(main,satin,.012+i*.045,height-.215,at(0)+.028,.041,.025,.02,-.22)
   box(main,i===0?red:m.chrome,.012+i*.045,height-.216,at(0)+.039,.013,.003,.003)
  }
 }
 let last
 const parked={engine:true,steer:0,opening:0,damage:0,gear:'P',rpm:0,charge:1,hour:12,time:0}
 return state=>{
  const live=!!state.car&&(state.seated||state.occupied&&state.engine!=null)
  const p=live?(state.displayGear?{...state,gear:state.displayGear}:state):parked
  if(!live){
   parked.gear=state.displayGear||'P'
   parked.car=state.car;parked.studioNight=state.studioNight;parked.rearView=state.rearView
  }
  const km=live?Math.round(Math.abs(state.speed)*3.6):0
  nav?.(p,km)
  const key=state.demo?'demo'+[p.rpm,p.opening,p.gear]:live?Math.floor(state.time*(state.seated?41:12)):'parked'+p.gear
  if(last===key)return
  last=key
  if(dial){
   dial(p,km)
   chrono?.(p,p)
   aux?.(p,p,km)
  }
 }
}
