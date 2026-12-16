import {canvasLayer,dynamic,gradient,radial,fill,stroke,panel,disc,label} from './cabin-tools.js'
import {clockText} from './climate.js'
import {el,zone} from './hud.js'

const pi=Math.PI,tau=2*pi
const ice='#f4f6ff',muted='#a6b1c0'
function arc(c,x,y,r,a,b,color,width){
 c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.arc(x,y,r,a,b);c.stroke()
}
function ticks(c,r,start,end,max,redline,color,font,step=10){
 for(let i=0;i<=max*step;i++){
  const t=i/(step*max),theta=start+(end-start)*t
  const a=Math.cos(theta),b=Math.sin(theta),major=i%step===0,minor=i%(step/2)===0
  const l=major?13:minor?9:5,ink=i>=redline*step?'#fc3426':color
  c.beginPath();c.moveTo(r*a,r*b);c.lineTo((r-l)*a,(r-l)*b)
  c.strokeStyle=ink;c.lineWidth=major?3:minor?2.2:1.06;c.stroke()
  if(major)label(c,i/step,(r-23)*a,(r-23)*b+1,font,ink,'italic bold')
 }
}
function needle(c,t,inner,outer,color,w){
 c.save();c.rotate(t)
 const blade='M'+inner+' '+(-w)+'L'+outer+' -1.23V1.23L'+inner+' '+w+'Z'
 c.shadowColor='#150707';c.shadowOffsetY=2;c.shadowBlur=4
 fill(c,blade,color)
 c.shadowColor='transparent';stroke(c,'M'+inner+' 0H'+outer,'#fff2db',.95);c.restore()
}
function dial(c,f8){
 const max=10,redline=f8?8:9
 const start=pi*.76,end=pi*(f8?2.24:2.20)
 if(f8){
  disc(c,0,0,110,gradient(c,-61,-110,48,110,'#292627','#f4e3c8','#56463e','#302524','#d3c1af','#413638'))
  disc(c,0,0,106,'#131114')
  disc(c,0,0,101,radial(c,1,14,109,'#ffc319','#ffcf11','#f7b408','#ffda35','#ebaa00','#86570c'))
  arc(c,0,0,97,start+(end-start)*.8,end,'#c91913',8)
  ticks(c,94,start,end,max,redline,'#1c1511',17.5)
  label(c,'RPM × 1000',0,-45,10.6,'#30220b','italic bold')
  label(c,'Ferrari',0,-28,17.5,'#131316','bold','Georgia')
  panel(c,-6,38,74,31,8,'#261b0d')
  panel(c,-1,42,65,22,3,'#0a090d')
  label(c,'AUTO',-27,38,9.8,'#302113')
 }else{
  disc(c,0,0,107,'#10121b')
  arc(c,0,0,105,0,tau,'#bfb29f',1.6)
  disc(c,0,0,102,radial(c,0,-2,100,'#08090d','#13151c','#12151b','#1b1e25','#0a0b10'))
  arc(c,0,0,97,start+(end-start)*.9,end,'#ac130f',16)
  ticks(c,98,start,end,max,redline,'#fff7ec',17.5)
  label(c,'1/min × 1000',0,-49,9.7,'#aaaebf')
  label(c,'GT3',0,-32,19,ice,'italic 900')
 }
 return rpm=>start+(end-start)*rpm/(1000*max)
}
function pressurePanel(c,p,f8,x){
 c.save();c.translate(x,0)
 // A car silhouette with open-door indication and a body-health scale.
 if(!f8){
  const body='M-13 -32Q0 -37 13 -32Q20 -20 15 31Q0 37 -15 31Q-18 -20 -13 -32'
  fill(c,body,gradient(c,-17,0,16,0,'#505661','#edeef1','#919cad','#e3e5ea','#566573'))
  stroke(c,'M-12 -18Q0 -21 12 -18L10 -7H-10Z M-12 25L-9 17H9L12 25Z','#0b1119',3.3)
  for(const s of [-1,1]){
   for(const a of [-1,1])panel(c,s*20-3,a*20-7,5,15,2,p.damage>.6?'#f54836':'#d3e0e5')
   if(p.opening>.05)stroke(c,'M'+(s*16)+' -11l'+(s*16)+' 17','#ffad41',4)
  }
  label(c,Math.round(100-p.damage*100)+'%',0,51,18,ice,700)
 }else{
  const end=pi*1.72,start=pi*.72
  arc(c,0,0,61,start,end,'#333741',6)
  arc(c,0,0,61,start,start+(end-start)*(1-p.damage),p.damage>.6?'#ff3e34':'#ffd645',6)
  label(c,'STATUS',0,-13,12.5,muted)
  label(c,Math.round(100-p.damage*100)+'%',0,12,23,ice,'italic bold')
 }
 c.restore()
}
function trip(c,p,f8,x){
 const charge=Math.round(p.charge*100),accent=p.boost?'#ff5326':f8?'#ffcc1e':'#fff6e6'
 label(c,'N₂O',x,-39,15,muted,'italic bold')
 label(c,charge+'%',x,-9,24,ice,'italic bold')
 for(let i=0;i<10;i++)panel(c,x-46+9.38*i,11,7.2,12,1,i*10<charge?accent:'#49454c')
 label(c,p.boost?'BOOST':f8?'RACE':'PDK',x,47,14.3,p.boost?'#ff6220':accent,'italic 900')
}
function turn(c,p){
 if(!p.turn||p.blink>=.4)return
 for(const s of [-1,1]){
  if(p.turn!==s&&Math.abs(p.turn)!==2)continue
  c.save();c.translate(s*136,-54);c.scale(s,1)
  fill(c,'M-11 -3H1V-10L13 0L1 10V3H-11Z','#66f892')
  c.restore()
 }
}
// The tachometer scale is immutable. Draw only changing readings, measured
// state and the needle on a small, independently updated texture.
function instruments(group,cx,cy,f8){
 const staticLayer=canvasLayer(group,612,234,cx-306,cy-117,12,1.5)
 const c=staticLayer.c
 c.translate(306,117)
 if(f8){
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   const path='M82 -78Q149 -92 277 -68L287 49L246 77H79Z'
   fill(c,path,gradient(c,0,-75,0,73,'#19191a','#07090e','#0b0d13'))
   stroke(c,path,'#665d56',2.5)
   stroke(c,'M111 -68L257 -58','#423b36',2)
   c.restore()
  }
 }else{
  for(const s of [-1,1]){
   const x=161*s
   arc(c,x,0,81,s<0?.79*pi:-.49*pi,s<0?1.41*pi:.41*pi,'#817773',3)
   arc(c,x,0,78,s<0?.79*pi:-.49*pi,s<0?1.41*pi:.41*pi,'#2a2c36',5)
  }
 }
 const angle=dial(c,f8)
 const face=dynamic(canvasLayer(group,600,228,cx-300,cy-114,13,1.4))
 const a=face.c;a.translate(300,114)
 return (p,km)=>{
  a.clearRect(-300,-114,600,228)
  if(!p.engine){
   staticLayer.mesh.visible=f8
   if(f8)needle(a,angle(0),-7,96,'#db1613',4)
   label(a,'P',f8?165:0,0,42,ice)
   if(f8)disc(a,0,0,11,'#151317')
  }else{
   staticLayer.mesh.visible=true
   pressurePanel(a,p,f8,-170);turn(a,p)
   if(f8){
    label(a,km,165,-8,47,ice,'italic 700')
    label(a,'km/h',165,22,14,muted)
    for(let i=0;i<11;i++)panel(a,129+i*8.3,39,6,9,1,p.charge*11>i?(p.boost?'#ff6224':'#ffca29'):'#49464d')
    label(a,'N₂O',170,60,11.2,muted)
    needle(a,angle(p.rpm),-19,96,'#e61510',4.8)
    disc(a,0,0,12,'#110e0b');disc(a,0,0,8,'#655039');disc(a,0,0,6,'#191514')
    label(a,p.gear,30,53,22,ice,'bold')
   }else{
    trip(a,p,false,167)
    needle(a,angle(p.rpm),57,101,'#ff3e31',4)
    label(a,km,0,-3,41,ice,'bold')
    label(a,'km/h',0,21,13,muted)
    label(a,p.gear,0,59,32,ice,'bold')
   }
  }
  face.texture.needsUpdate=true
 }
}
function clock(group){
 const l=canvasLayer(group,156,141,1282,432,13,1.5),c=l.c
 c.translate(78,76)
 const path='M-78 63Q-68 -64 -2 -68Q69 -66 78 63Z'
 fill(c,path,gradient(c,-54,-46,56,-9,'#796d65','#343033','#100f11','#28262c','#66554c'))
 disc(c,0,0,59,'#0f1013');disc(c,0,0,53,gradient(c,-24,-43,26,44,'#d2c4bb','#453932','#cdc4bc','#60514b'))
 disc(c,0,0,50,'#0b0d13')
 for(let j=0;j<60;j++){
  c.save();c.rotate(tau*j/60);panel(c,-.73,-46,1.5,j%5===0?6:3,.2,j%5===0?'#eee3d6':'#615e5b');c.restore()
  if(j%5===0)label(c,j||60,34*Math.sin(tau*j/60),-34*Math.cos(tau*j/60),9.7,ice)
 }
 const hands=dynamic(canvasLayer(group,104,104,1308,456,14,1.5)),a=hands.c;a.translate(52,52)
 return (p,env)=>{
  const hour=env.hour??12
  a.clearRect(-52,-52,104,104)
  needle(a,tau*((hour/12)-.25),0,24,'#ffd259',1.8)
  needle(a,tau*(hour-.25),-5,39,'#fff',1.3)
  needle(a,tau*(env.time/60-.25),-7,42,'#f53529',.78)
  disc(a,0,0,3,'#b3211a')
  hands.texture.needsUpdate=true
 }
}
function navigator(group){
 const layer=dynamic(canvasLayer(group,476,204,1164,571,14)),c=layer.c
 return (p,env)=>{
  c.fillStyle='#070a0f';c.fillRect(0,0,476,204)
  if(p.engine){
   const radar=el('radar')
   c.drawImage(radar,0,radar.height*.24,radar.width,radar.height*.52,66,7,398,190)
   panel(c,76,19,149,33,6,'#132034e8')
   label(c,zone(p),150,36,16,ice,'bold')
   for(const [i,s] of ['导航','车辆','驾驶','设置'].entries()){
    if(!i)panel(c,8,7,50,45,6,'#353f4f')
    label(c,s,33,30+i*47,14,i===0?'#ffbd67':ice,600)
   }
   panel(c,366,159,91,31,7,'#0b1118df')
   label(c,clockText((env.hour??12)*60),412,176,17,ice,700)
  }
  layer.texture.needsUpdate=true
 }
}
function passenger(group){
 const layer=dynamic(canvasLayer(group,322,85,1410,652,15,1.25)),c=layer.c
 return (p,env,km)=>{
  c.fillStyle='#070809';c.fillRect(0,0,322,85)
  if(p.engine){
   label(c,'F8',39,27,25,'#ffd334','italic 900')
   label(c,'TRIBUTO',39,49,9.5,ice,'italic bold')
   label(c,km,131,32,36,ice,'italic bold')
   label(c,'km/h',190,39,13.5,muted)
   label(c,p.gear,239,33,27,'#ffca36','bold')
   for(let i=0;i<28;i++)panel(c,82+i*7.55,59,5,9,1,p.rpm>i*285?i>23?'#e83613':'#ffca17':'#382f26')
  }
  layer.texture.needsUpdate=true
 }
}
export function makeCluster(group,x,f8){
 const dial=instruments(group,x,f8?619:622,f8)
 const aux=f8?passenger(group):navigator(group)
 const chrono=f8?null:clock(group)
 let frame=0,map=0
 return (p,km,env,force)=>{
  if(force||env.time>=frame){
   dial(p,km);frame=env.time+1/45
  }
  if(force||env.time>=map){
   chrono?.(p,env);aux(p,env,km);map=env.time+(force?0:f8?.05:.083)
  }
 }
}
