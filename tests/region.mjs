import assert from 'node:assert/strict'
import {launch} from './harness.mjs'
import {spawn,move,solids} from '../src/physics.js'
import {homes,driveway,destinations} from '../src/places.js'
import {stations} from '../src/roads.js'
import {decks,outer,canStep,grades,onGrade,water} from '../src/region.js'

const world=solids()
if(!process.argv.includes('--bare')){
 const {page,finish}=await launch()
 try{
  for(const b of await page.evaluate(()=>testGame.world.blocks)){
   world.addBox((b.l+b.r)/2,(b.f+b.t)/2,b.r-b.l,b.t-b.f,b.h-b.b,b.b)
  }
 }finally{await finish()}
}
const wet=process.env.WEATHER==='rain'?1:0
const {abs,sin,cos,atan2,max,min,PI}=Math
for(const s of stations){
 assert(!water(s.x,s.z)&&!world.near(s.x,s.z).some(b=>world.inside(b,s.x,s.z,4)),'Blocked landing '+s.name)
}
const blocked=(x,z,r=1.42)=>world.near(x,z).filter(b=>b.h>.08&&b.b<2.3&&world.inside(b,x,z,r))
for(const a of [...destinations,...homes.map(driveway)]){
 assert(!water(a.x,a.z)&&blocked(a.x,a.z,2.21).length===0,'Blocked driveway '+JSON.stringify(a))
}
for(const a of outer){
 const len=Math.hypot(a.u-a.x,a.v-a.z)
 let conflict=false
 for(let i=0;i<=Math.ceil(len);i++){
  for(const lane of [-8.6,-3,0,3,8.6]){
   const x=a.x+((a.u-a.x)*i-(a.v-a.z)*lane)/len,z=a.z+((a.v-a.z)*i+(a.u-a.x)*lane)/len
   const blocks=blocked(x,z,1.61)
   if(blocks.length){console.error(a.name,lane,Math.round(x),Math.round(z),blocks[0]);conflict=true;process.exitCode=1;break}
  }
  if(conflict)break
 }
}
// Rotate across the same bridge approach. Forward, backward and lateral
// slope must describe the same plane under all four tyre contacts.
for(const yaw of [0,.82,Math.PI/2,Math.PI,-Math.PI/2]){
 const q=grades.express.pts[26],p=spawn('car',q.x,q.z,yaw)
 p.grade='express';p.section=26
 move(p,()=>false,1/90,world,[],()=>{})
 const grade=onGrade(p,p.x,p.z)
 for(const lateral of [-.8,.8])for(const longitudinal of [-1.4,1.4]){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const along=grade.dx*(c*lateral-s*longitudinal)+grade.dz*(-s*lateral-c*longitudinal)
  const rise=lateral*Math.tan(p.bank)/Math.cos(p.slope)+longitudinal*Math.tan(p.slope)
  assert(abs(grade.slope*along-rise)<.00001,'Road normal rotated away from wheel contact')
 }
}
for(const road of decks)for(const dir of [1,-1]){
 const id=road.id
 const a=dir>0?road.pts[0]:road.pts.at(-1)
 const p=spawn('car',a.x-dir*a.dx*15,a.z-dir*a.dz*15,a.yaw+(dir===1?0:PI))
 let hits=0,entered=false,done=false,peak=0,deviation=0,previous=-15
 for(let i=0;i<18000;i++){
  const q=onGrade(p,p.x,p.z)
  if(!q&&entered){done=true;break}
  const chain=q?.s??a.s
  const target=road.point(max(0,min(road.len,chain+dir*max(12,p.speed*.58))))
  const yaw=atan2(p.x-target.x,p.z-target.z)
  const diff=yaw-p.yaw+p.steer*.094*1.84*p.car.turn/(1+p.speed*.034)
  const turn=atan2(sin(diff),cos(diff))
  const keys=k=>k==='KeyW'?p.speed<34:k==='KeyA'?turn>.013:k==='KeyD'&&turn<-.013
  const y=p.y
  move(p,keys,1/90,world,[],()=>hits++,wet)
  if(p.grade===id)entered=true
  if(q){
   deviation=max(deviation,q.d)
   const along=dir>0?q.s:road.len-q.s
   assert(along>=previous-.1&&along-previous<16,id+' level jump at '+along.toFixed(2))
   previous=along
  }
  peak=max(peak,abs(p.y))
  assert(abs(p.y-y)<.19,id+' altitude discontinuity at '+p.x+' '+p.z)
  if(hits)break
 }
 console.log(id,dir,Math.round(previous),'m, peak ±',peak.toFixed(1),'m, deviation',deviation.toFixed(2),'m, hits',hits)
 if(!done||previous<road.len-1||hits||deviation>5){
  console.log({x:p.x,y:p.y,z:p.z,deck:p.grade,section:p.section,block:world.near(p.x,p.z).filter(b=>world.inside(b,p.x,p.z,2))})
  process.exitCode=1
 }
}
const p=spawn('car',2440,0,-PI/2,21.08)
p.grade='express';p.section=Math.floor(grades.express.edges.length/2)
for(let i=0;i<240;i++)move(p,k=>k==='KeyW',1/90,world,[],()=>{})
assert(p.x<2452.5&&p.y>21&&!canStep(p,p.x+2,0),'expressway rail')
const bridge=spawn('air',2440,0,0,23)
for(let i=0;i<100;i++)move(bridge,k=>k==='ControlLeft',1/90,world,[],()=>{})
assert(bridge.y>21&&bridge.landed,'land on viaduct')
const bank=spawn('car',1180,-2098,0)
for(let i=0;i<220;i++)move(bank,k=>k==='KeyW',1/90,world,[],()=>{})
assert(bank.z>=-2108,'channel bank')
