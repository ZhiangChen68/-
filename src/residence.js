import {homes,driveway} from './places.js'
import {spawn} from './physics.js'
import {money} from './life.js'
import {btn,heading,icon} from './hud.js'

export function residence(life,freeHome){
 const data=life.data
 let free=Number.isInteger(freeHome)&&homes[freeHome]?freeHome:null
 const owns=i=>!!homes[i]&&(!data.active||data.homes.includes(i))
 const primary=()=>data.active?data.home:free
 const owned=()=>data.active?data.homes.length:homes.length
 function set(i){
  if(i!==null&&!owns(i))return false
  if(data.active)data.home=i
  else free=i
  return true
 }
 function buy(i){
  const h=homes[i]
  if(!h||owns(i)||!life.pay('购房 · '+h.name,-h.price))return false
  data.homes.push(i);return set(i)
 }
 function arrival(i){
  const d=driveway(homes[i])
  return spawn('car',d.x,d.z,d.yaw)
 }
 function start(){return primary()===null?spawn('car',-255,422):arrival(primary())}
 function list(m){
  return heading('PUJIANG　/　RESIDENCES','我的住所')+
   '<p class="muted">'+(data.active?'生涯余额 '+money(data.cash)+'。购房后可以步入私人车库，并从住所出发。':'自由模式可以使用全部住所。每处车库能停放八辆车。')+(m?' 前往住所会结束当前任务。':'')+'</p>'+
   '<div class="estateGrid">'+homes.map((h,i)=>{
    const current=primary()===i
    return '<section style="--tint:'+h.finish+'"><div><small>0'+(i+1)+'　/　'+h.district+'</small>'+icon('house')+'</div><h3>'+h.name+'</h3><p>'+h.view+'</p>'+
     '<b>'+(current?'当前出发地':owns(i)?data.active?'已拥有':'随时入住':money(h.price))+'</b>'+
     '<div class="flex">'+(owns(i)?btn('collection'+i,'进入私人车库','strong')+btn('reside'+i,current?'改从外滩出发':'设为出发地'):
      btn('bid'+i,'购买住所','strong'))+btn('visit'+i,'前往门口')+'</div></section>'
   }).join('')+'</div><p class="muted">出发地会保存在本机，下次进入游戏时生效。在门前停好车后按 Enter 也能进入车库。</p>'+
   '<div class="flex">'+btn('hub','城市大厅')+btn('ledger','生涯账本')+btn('close','返回游戏')+'</div>'
 }
 function confirm(i){
  const h=homes[i],left=data.cash-h.price
  return heading('RESIDENCES　/　PURCHASE',h.name)+
   '<p>'+h.district+'　·　'+h.view+'</p><p class="modeDesc">房价 '+money(h.price)+'　·　'+(left<0?'还差 '+money(-left):'购买后余额 '+money(left))+'</p>'+
   '<p class="muted">使用本机生涯的游戏币购买。确认后将此处设为出发地，其他住所和车辆会保留。</p>'+
   '<div class="flex">'+(left<0?btn('orders','去接单','strong'):btn('payHome'+i,'确认购买','strong'))+btn('residences','返回住所')+'</div>'
 }
 return {owns,buy,owned,primary,arrival,start,set,list,confirm,get free(){return free}}
}
