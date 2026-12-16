import assert from 'node:assert/strict'
import {launch} from './harness.mjs'
import {computePath,measure,lookAhead,nextTurn} from '../src/network.js'
import {homes,driveway,destinations} from '../src/places.js'
import {stations} from '../src/roads.js'
import {spawn,move,solids,dist} from '../src/physics.js'

const all=[...destinations,...stations,...homes.map(driveway)]
for(const a of all)for(const b of all){
 const path=computePath(a,b)
 assert(path&&path.length)
 assert(dist(a,path[0])<=13&&dist(b,path.at(-1))<=13,'entry')
 for(let i=1;i<path.length;i++){
  const v=path[i-1],q=path[i]
  assert(Math.abs(q.y-v.y)<(q.s-v.s)*.129,'impossible slope')
 }
}
console.log(all.length**2,'routes connected, checked endpoints and grades')

const {page,finish}=await launch(),world=solids()
try{
 for(const b of await page.evaluate(()=>testGame.world.blocks)){
  world.addBox((b.l+b.r)/2,(b.f+b.t)/2,b.r-b.l,b.t-b.f,b.h-b.b,b.b)
 }
 const info=await page.evaluate(()=>{
  const g=testGame,n=g.navigator
  const p=g.p,update=()=>n.update(p,null,.16)
  const ok=(v,s)=>{if(!v)throw Error(s)}
  g.action('map')
  document.querySelector('[data-action=mapTab1]').click()
  document.querySelector('[data-place="9"]').click()
  g.action('navStart');update()
  const tip=document.getElementById('navigationTip')
  ok(tip.innerText.includes('182 m')&&tip.innerText.includes('左转'),'spurious turn on parallel lane')
  const initial=n.active.path
  p.x=-502;p.z=512;update()
  const after=n.active.path
  ok(initial!==after&&after.at(-1).x===initial.at(-1).x,'reroute after taking wrong street')
  p.x=268;p.z=-452;update()
  ok(!n.active&&tip.hidden,'arrival')
  g.action('collection1');g.action('map')
  document.querySelector('[data-place="1"]').click()
  g.action('navStart')
  ok(!g.p.indoor&&g.p.kind==='car'&&n.active,'leave home on route')
  g.action('enter1')
  ok(!n.active,'challenge route priority')
  g.action('free');g.action('pad1');g.action('swap');g.action('map')
  document.querySelector('[data-place="5"]').click()
  g.action('navStart')
  ok(n.active.path.length===2,'flight direct path')
  return [initial.at(-1).s,after.at(-1).s]
 })
 console.log('Turn, reroute, arrival, garage, challenge priority and direct flight passed',info)
}finally{await finish()}

function drive(a,b){
 const p=spawn('car',a.x,a.z,a.yaw)
 const path=computePath(p,b)
 let hits=0,idx=0,d=0,furthest=0,worst=0
 const {abs,sin,cos,atan2,max,min}=Math
 const error=x=>atan2(sin(x),cos(x))
 const first=lookAhead(path,0,22)
 p.yaw=atan2(p.x-first.x,p.z-first.z)
 for(let i=0;i<90*560;i++){
  const m=measure(path,p,idx)
  idx=m.idx;d=m.remain;worst=max(worst,m.distance)
  if(m.remain<10||hits||m.distance>32)break
  if(i%900===0){
   if(i>0&&m.along<furthest+2)break
   furthest=m.along
  }
  const aim=lookAhead(path,idx,m.along+max(8,p.speed*.58))
  const yaw=atan2(p.x-aim.x,p.z-aim.z)
  const turn=error(yaw-p.yaw+p.steer*.084*1.84*p.car.turn/(1+p.speed*.034))
  const cue=nextTurn(path,p,m)
  const speed=cue.d<32&&cue.turn!=='抵达目的地'?11:min(28,Math.sqrt(11**2+29*max(0,cue.d-32)))
  move(p,k=>k==='KeyW'?p.speed<speed:k==='KeyS'?p.speed>speed+1:k==='KeyA'?turn>.018:k==='KeyD'&&turn<-.018,1/90,world,[],()=>hits++,process.env.WEATHER==='rain'?1:0)
 }
 console.log(a.name,'→',b.name??'住所',Math.round(path.at(-1).s)+' m, hits',hits,'offset',worst.toFixed(1),'remaining',d|0)
 if(hits||d>=10||worst>17){
  console.log([p.x,p.z,p.y,p.grade],path.slice(Math.max(0,idx-1),idx+2))
  process.exitCode=1
 }
}
for(const pair of [[0,1],[3,10],[0,8],[2,6],[0,9],[4,7],[5,19],[0,20],[1,21]])drive(all[pair[0]],all[pair[1]])
