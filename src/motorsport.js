import {point,grid,locate,targetSpeed,curvature,length,space,asphalt,gateStep,gates} from './circuit.js'
import {cars} from './cars.js'
import {clamp,spawn} from './physics.js'
export const competitions=['巡回大奖赛','单圈计时','漂移积分']
export const classes=['入门','进阶','专家']
const roster=['drift','porsche','electric','gt','ferrari','model3']
const knownCar=id=>cars.some(c=>c.id===id)
const positive=x=>Number.isFinite(x)&&x>0
export const chrono=v=>{
 const ticks=Math.round(100*v)
 return Math.floor(ticks/6000)+':'+(ticks%6000/100).toFixed(2).padStart(5,'0')
}
export const formatted=(id,v)=>id===2?Math.floor(v).toLocaleString()+' 分':chrono(v)
export function book(data){
 const list=Array.from({length:5},(_,i)=>
  (Array.isArray(data?.list?.[i])?data.list[i]:[])
   .filter(a=>knownCar(a?.car)&&Number.isFinite(a?.value)&&a.value>=0&&positive(a?.time)&&positive(a.at))
   .slice(0,10).map(({car,value,time,at,position,lap})=>({car,value,time,at,
    position:Number.isInteger(position)?clamp(position,1,6):1,lap:positive(lap)?lap:time})))
 return {list,assist:data?.assist!==false,skill:[0,1,2].includes(data?.skill)?data.skill:0}
}
function bot(id,i,skill){
 const slot=i<3?i:i+1
 const pose=grid(slot),lane=slot%2?3.75:-3.75
 const spec=cars.find(c=>c.id===id)
 const factor=[.72,.89,1.075][skill]*(1-i*.016)
 return {...pose,id,spec,slot,speed:0,y:.056,lane,aim:lane,progress:-5.5-slot*7,
  brake:false,finished:0,radius:1.014,axles:[-1.26,1.3],steer:0,
  grip:16*factor,accel:spec.launch*factor,limit:(59+spec.cruise*.132)*factor,
  brakePower:16*factor,avoid:0}
}
export function race(id,car,settings){
 const duel=id===0,slot=duel?3:0
 const bots=duel?roster.filter(a=>a!==car.id).slice(0,5).map((v,i)=>bot(v,i,settings.skill)):[]
 const pose=grid(slot),progress=-5.5-slot*7
 const player={...spawn('car',pose.x,pose.z,pose.yaw),racing:true,road:'track'}
 return {track:true,sport:true,id:20+id,discipline:id,name:competitions[id],skill:settings.skill,assist:settings.assist,
  vehicle:()=>player,bots,lap:1,laps:duel?2:1,progress,high:progress,lastS:progress,sector:0,position:slot+1,
  points:gates,start:[pose.x,pose.z],kind:'car',car:car.id,countdown:3,go:0,
  combo:0,chain:0,hold:0,drift:0,bestChain:0,taps:0,wrong:false,
  lapsDone:[],lastLap:0,started:false,advice:0,curve:0,slot:duel?settings.skill:id+2}
}
function opponents(m,car,track,dt,time,wet){
 const player={lane:track.lane,progress:m.progress,speed:car.speed}
 for(const a of m.bots){
  if(a.finished)continue
  const grip=a.grip*(1-.17*wet)
  const bend=curvature(a.progress+28)
  let want=targetSpeed(a.progress,grip,a.brakePower,a.limit)
  let lane=a.progress<130?a.slot%2?3.75:-3.75:clamp(bend*245,-4.2,4.2)+1.8*Math.sin(a.slot*1.42)
  const delta=o=>space(o.progress,a.progress)
  const rivals=[player,...m.bots.filter(b=>a!==b&&!b.finished)]
  a.avoid=Math.max(0,a.avoid-dt)
  const blocking=rivals.find(o=>delta(o)>0&&delta(o)<Math.max(8,a.speed*.64)&&Math.abs(a.lane-o.lane)<3.25)
  if(blocking){
   const free=[-6.9,-3.4,.0,3.4,6.9].filter(k=>!rivals.some(o=>Math.abs(k-o.lane)<3.13&&delta(o)>-11&&delta(o)<32))
   free.sort((x,y)=>Math.abs(x-a.lane)-Math.abs(y-a.lane))
   if(!a.avoid&&free.length){
    a.aim=free[0];a.avoid=1.45
   }
   const room=delta(blocking)
   if(room<7.6||!free.length)want=Math.min(want,Math.max(.1,blocking.speed+(room-8)*1.6))
  }
  if(a.avoid>0)lane=a.aim
  for(const o of rivals){
   if(Math.abs(delta(o))>6.34)continue
   const diff=a.lane-o.lane
   if(Math.abs(diff)<3.05||Math.abs(lane-o.lane)<2.95)lane=o.lane+(diff<0?-3.13:3.13)
  }
  const side=clamp((clamp(lane,-8.9,8.9)-a.lane)*2.55,-5.9,5.9)
  a.lane+=side*dt
  a.brake=want<a.speed-1.2
  a.speed+=clamp(want-a.speed,-a.brakePower*dt*1.3,dt*a.accel*(1-.44*a.speed/a.limit))
  let advance=Math.max(0,a.speed*dt/(1-bend*a.lane))
  // On the same line, leave enough clearance for braking including hairpins.
  for(const o of rivals)if(delta(o)>0&&Math.abs(a.lane-o.lane)<2.54){
   const room=Math.max(0,delta(o)-5.5)
   if(room<advance){advance=room;a.speed=Math.max(0,Math.min(a.speed,o.speed))}
  }
  a.progress+=advance
  const q=point(a.progress,a.lane)
  a.x=q.x;a.z=q.z;a.yaw=q.yaw-Math.atan2(side,Math.max(a.speed,8))
  a.steer=clamp(bend*a.speed/.83+side*.06,-1,1)
  if(a.progress>=length*m.laps)a.finished=time
 }
 m.position=1+m.bots.filter(a=>a.finished||a.progress>m.progress).length
}
function drift(m,p,distance,track,dt,forward){
 const slip=Math.abs(Math.atan2(p.strafe,Math.max(1,p.speed)))
 // Only reward forward progress on the marked track. Donuts, reverse and
 // revisiting the same piece of road do not generate points.
 if(p.speed>8&&slip>.186&&p.brake&&track.d<asphalt+1&&distance>0&&forward>.41&&!p.hitDelay&&m.progress>=m.high){
  m.hold=.86
  m.combo+=dt
  m.chain+=distance*slip*15*Math.min(4,1+.27*m.combo)
 }else m.hold=Math.max(0,m.hold-dt)
 if(!m.hold||p.hitDelay||track.d>asphalt+2.4){
  if(!p.hitDelay&&track.d<asphalt+2.4){
   m.drift+=m.chain;m.bestChain=Math.max(m.bestChain,m.chain)
  }
  m.chain=m.combo=m.hold=0
 }
}
export function advanceRace(m,p,dt,clock,wet){
 const track=locate(p.x,p.z)
 if(!track||track.d>20)return 'out'
 const delta=space(track.s,m.lastS)
 if(Math.abs(delta)>3.8)return 'out'
 m.lastS=track.s;m.progress+=delta
 const forward=-Math.sin(p.yaw)*track.dx-Math.cos(p.yaw)*track.dz
 m.wrong=m.progress<m.high-12||forward<-.1
 if(m.bots.length)opponents(m,p,track,dt,clock,wet)
 if(m.discipline===2)drift(m,p,delta,track,dt,forward)
 m.high=Math.max(m.high,m.progress)
 m.go=Math.max(0,m.go-dt)
 m.advice=targetSpeed(track.s,16*(1-.17*wet),18,99)
 m.curve=curvature(track.s+Math.max(29,p.speed*1.28))
 m.sector=Math.floor(Math.max(0,m.progress-(m.lap-1)*length)/gateStep)%gates.length
 if(m.progress>=length*m.lap){
  m.lapsDone.push(clock-m.lastLap);m.lastLap=clock
  if(m.lap===m.laps){
   if(m.discipline===2){
    m.drift=Math.floor(m.drift+m.chain);m.bestChain=Math.max(m.bestChain,m.chain);m.chain=0
   }
   return 'finish'
  }
  m.lap++;m.sector=0
  return 'lap'
 }
 return ''
}
export function record(m,clock,settings,life){
 const table=settings.list[m.slot],score=m.discipline===2,v=score?m.drift:clock
 const lap=Math.min(...m.lapsDone),entry={value:v,car:m.car,time:clock,position:m.position,at:Date.now(),lap}
 const better=!table.length||(score?v>table[0].value:v<table[0].value)
 table.push(entry);table.sort((a,b)=>(score?-1:1)*(a.value-b.value)||a.time-b.time);table.length=Math.min(10,table.length)
 const payout=m.discipline===0?(11800-1200*(m.position-1))*(1+.25*m.skill):score?1800+Math.min(6800,v):clock<115?6800:4500
 const reward=life.reward(m.name,Math.round(payout),m.discipline===0?280:150)
 return {tier:Math.min(3,m.position-1),better,v,reward,lap,entry}
}
