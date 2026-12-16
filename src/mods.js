import {rideHeight} from './ride.js'
import {cars} from './cars.js'

export const paintColors=['','#e61331','#ff9525','#ffdc15','#31cc89','#51e0e2','#386dff','#6859bc','#ff76ba','#eee9df','#8797a6','#212630']
export const lightColors=['','#00e9f6','#ff305b','#9348ff','#ffd663','#65ff91']
export const options={
 film:['原厂','清透','浅烟','深烟'],
 finish:['原厂','亮光','哑光','金属漆'],
 wrap:['无','冰白双线','碳黑双线','赛道方格','落日渐变'],
 rim:['原厂','钛银五辐','黑金密辐','涡轮白'],
 wing:['原厂','碳纤小尾翼','GT 大尾翼'],
 ride:['原厂','低趴','升高'],
 neon:['关闭','冰蓝','烈焰','电紫','琥珀','青柠'],
 cabin:['原车','竞速仪表','极简大屏'],
 wheel:['原车','赛道平底','简约圆盘','方形运动'],
 trim:['原车','赤焰','冰川','琥珀','云白','曜黑'],
 engine:['原厂','一级','二级','三级'],
 brakes:['原厂','一级','二级','三级'],
 tyres:['原厂','运动','半热熔','全地形'],
 nitro:['原厂','一级','二级','三级'],
 spring:['原厂','舒适','运动','赛道']
}
export const tuning={engine:'动力',brakes:'制动',tyres:'轮胎',nitro:'氮气',spring:'悬架'}
export const labels={color:'车漆',film:'侧窗膜',finish:'漆面',wrap:'拉花',rim:'轮毂',wing:'尾翼',ride:'车高',neon:'底盘灯',plate:'沪牌',cabin:'仪表布局',wheel:'方向盘',trim:'内饰配色',...tuning}
export const prices={color:350,film:260,finish:300,wrap:560,rim:980,wing:800,ride:740,neon:460,plate:200,cabin:1190,wheel:690,trim:360,engine:1600,brakes:900,tyres:950,nitro:1200,spring:740}
export const cleanPlate=s=>(typeof s==='string'?s:'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7)
export function modValues(o){
 const v={color:typeof o?.color==='string'&&/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'',plate:cleanPlate(o?.plate)}
 for(const [k,arr] of Object.entries(options))v[k]=Number.isInteger(o?.[k])&&o[k]>=0&&o[k]<arr.length?o[k]:0
 return v
}
export const modBook=saved=>Object.fromEntries(cars.map(car=>[car.id,modValues(saved?.[car.id])]))
export function changeCost(old,v){
 return Object.keys(prices).reduce((sum,key)=>{
  if(v[key]===old[key]||!v[key])return sum
  const extra=['engine','nitro','brakes'].includes(key)?Math.max(0,v[key]-old[key]):1
  return sum+prices[key]*extra
 },0)
}
export function tune(car,mods){
 const {engine,brakes,tyres,nitro,spring,ride,cabin}=mods
 const lift=rideHeight(car.id,ride)
 const handling=[1,1.05,1.095,.97][tyres]*[1,.97,1.04,1.085][spring]*[1,1.018,.973][ride]
 return {...car,mods,paint:mods.color||car.paint,stitch:[null,'#ff3136','#68d4ff','#ff9f2e','#f8f6ed','#87929d'][mods.trim],tesla:cabin?cabin===2:!!car.tesla,
  cabinMap:cabin?cabin===2:car.id==='porsche'||!!car.tesla,
  max:car.max*(1+engine*.041+nitro*.014),cruise:car.cruise*(1+engine*.039),
  launch:car.launch*(1+engine*.079),boost:car.boost*(1+nitro*.17),
  braking:car.braking*(1+brakes*.09+[0,.04,.073,.012][tyres]),
  slide:car.slide*[1,.9,.76,1.06][tyres],turn:car.turn*handling,rollRate:[1,1.32,.72,.51][spring],
  eye:car.eye+lift,height:car.height+lift,
  dirt:car.dirt*(tyres===3?.38:1)*(ride===2?.64:1),
  wetGrip:[1,.76,1.45,.69][tyres],capacity:1+.18*nitro}
}
