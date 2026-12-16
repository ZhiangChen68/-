import {cars} from './cars.js'
import {dents} from './impact.js'
import {modBook,changeCost} from './mods.js'

export const prices=[28000,9600,11800,15300,0,18000,39600,58600]
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
const validCar=id=>cars.some(c=>c.id===id)
const keep=(items,fn)=>Array.isArray(items)?[...new Set(items.filter(fn))]:[]
export const money=n=>'¥ '+n.toLocaleString('zh-CN')
export const ranks=['见习司机','城市车手','滨江领航员','金牌车手','浦江传奇']
export function makeLife(input){
 const src=input&&typeof input==='object'?input:{}
 const owned=keep(src.owned,validCar)
 if(!owned.includes('model3'))owned.unshift('model3')
 const data={
  active:src.active===true,owned,car:owned.includes(src.car)?src.car:'model3',
  cash:src.cash==null?8000:count(src.cash),xp:count(src.xp),earnings:count(src.earnings),
  mods:modBook(src.mods),damage:{},dents:{},homes:keep(src.homes,i=>Number.isInteger(i)&&i>=0&&i<3),
  home:null,log:[],jobs:Array.from({length:6},(_,i)=>count(src.jobs?.[i])),
  best:Array.from({length:6},(_,i)=>Number.isFinite(src.best?.[i])&&src.best[i]>0?src.best[i]:null)
 }
 if(data.homes.includes(src.home))data.home=src.home
 for(const car of cars){
  const d=src.damage?.[car.id]
  data.damage[car.id]=Number.isFinite(d)?Math.max(0,Math.min(1,d)):0
  if(data.damage[car.id])data.dents[car.id]=dents(src.dents?.[car.id],data.damage[car.id])
 }
 if(Array.isArray(src.log))for(const row of src.log.slice(0,24)){
  if(Number.isSafeInteger(row?.amount)&&typeof row?.name==='string'&&Number.isFinite(row?.at))
   data.log.push({name:row.name.replace(/[<>&"']/g,'').slice(0,36),amount:row.amount,at:row.at})
 }
 function level(){return Math.min(4,Math.floor(Math.sqrt(data.xp/240)))}
 const cost=car=>!data.active||data.owned.includes(car.id)?0:prices[cars.indexOf(car)]
 function pay(name,amount){
  if(!data.active||!Number.isSafeInteger(amount)||data.cash+amount<0)return false
  data.cash+=amount
  if(amount>0)data.earnings+=amount
  if(amount!==0){
   data.log.unshift({name,amount,at:Date.now()})
   data.log.length=Math.min(24,data.log.length)
  }
  return true
 }
 function reward(label,base,xp,job=null,seconds=0){
  if(!data.active)return null
  const first=job!=null&&!data.jobs[job]
  const before=level(),bonus=Math.round(base*(before*.05+(first?.25:0)))
  if(!pay(label,base+bonus))return null
  if(job!=null){
   data.jobs[job]++
   data.best[job]=Math.min(data.best[job]||Infinity,seconds)
  }
  data.xp+=xp
  return {total:base+bonus,first,bonus,xp,rank:level()>before?ranks[level()]:''}
 }
 function buy(car){
  const price=cost(car)
  if(!price||!pay('购车 · '+car.code,-price))return false
  data.owned.push(car.id)
  return true
 }
 function install(car,draft){
  if(cost(car)||!pay('改装 · '+car.code,-changeCost(data.mods[car.id],draft)))return false
  data.mods[car.id]=draft;return true
 }
 const chargeFine=n=>{
  if(!data.active)return null
  const sum=Math.min(n,data.cash)
  pay('交通罚单',-sum)
  return sum
 }
 const serviceCost=p=>data.active&&p.kind==='car'?Math.ceil(p.damage*1900):0
 function repair(p){
  if(p.kind!=='car')return false
  if(data.active){
   // A player with an empty wallet can still get back on the road.
   if(!pay('维修 · '+p.car.code,-Math.min(data.cash,serviceCost(p))))return false
   data.damage[p.car.id]=0;delete data.dents[p.car.id]
  }
  p.damage=0;p.dents=undefined;return true
 }
 return {data,level,cost,pay,reward,buy,install,chargeFine,serviceCost,repair}
}
