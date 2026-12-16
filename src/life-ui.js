import {heading,btn,icon} from './hud.js'
import {money,ranks} from './life.js'
import {jobs} from './jobs.js'
import {cars} from './cars.js'

// Lightweight riverfront panorama drawn with the same skyline cues as the game.
function panorama(){
 const skyline=[23,42,29,60,44,12,37,25,41,53,76,42,19,31,27,47,28,57,68,24,52,34,25,19,30]
 return `<svg class="panorama" aria-hidden="true" viewBox="0 0 404 155" fill="none">
 <defs><linearGradient id="skyHue" x2="0" y2="1"><stop stop-color="#d3ffdc"/><stop offset="1" stop-color="#60e5cb"/></linearGradient></defs>
 <circle cx="279" cy="90" r="57" fill="url(#skyHue)" opacity=".89"/>
 <path d="M0 120 ${skyline.map((h,i)=>'H'+i*17+'v-'+h+'h16v'+h).join(' ')}" fill="#3d9aa0"/>
 <path d="M102 120V70h15v50h6V57h17v63h23V82h14v38h18V57h16v63h14V49h7l5-12h6l6 12h5v71h6V62l36-27v85h6l6-99 13-5 8 104h12V69h16v51h5V52h12v68h31v8H102Z" fill="#145060"/>
 <path d="M266 63l22-18v18ZM308 29l13-6M203 57v63" stroke="#77d2c2" stroke-width="2"/>
 <path d="M215 15v99m-4-60v38l-12 27m20-65v38l12 27" stroke="#b5f4da" stroke-width="3"/>
 <g fill="#62dfc8" stroke="#154b5c" stroke-width="3"><circle cx="215" cy="53" r="9"/><circle cx="215" cy="88" r="16"/><circle cx="215" cy="33" r="3.5"/></g>
 <path d="M30 120h375M115 128h86m19 0h49m10 0h70m-177 9h135m-86 7h56m30-8h47" stroke="#a1efe4" stroke-width="1.25" opacity=".8"/></svg>`
}
const footer=()=>'<div class="flex">'+btn('hub','城市大厅')+btn('close','返回游戏')+'</div>'
const stat=(v,label)=>'<div><strong>'+v+'</strong><small>'+label+'</small></div>'
const hubCard=(id,symbol,title,info)=>btn(id,icon(symbol)+'<span><b>'+title+'</b><small>'+info+'</small></span><span class="chev">›</span>','hubCard')

export function cityHub(life,m,property){
 const d=life.data,on=d.active,level=life.level(),next=240*(level+1)**2,lo=240*level**2
 const total=d.jobs.reduce((a,b)=>a+b,0)
 return heading('PUJIANG　/　CITY LIFE','城市大厅')+
  '<div class="careerBanner">'+panorama()+'<div><small>'+(on?'生涯模式　·　LV. 0'+(level+1):'自由模式　/　全部车辆可用')+'</small>'+
  '<h3>'+(on?ranks[level]:'上海，随心出发')+'</h3>'+
  (on?'<div class="rankLine"><div><i style="width:'+(level===4?100:100*(d.xp-lo)/(next-lo))+'%"></i></div><small>'+d.xp+(level===4?' XP':' / '+next+' XP')+'</small></div>':'<p>进入生涯，接单赚取车款，解锁新车。</p>')+
  btn('toggleCareer',on?'切换为自由模式':total||d.owned.length>1||d.xp?'继续生涯　→':'开启生涯　→',on?'soft':'strong')+'</div></div>'+
  '<div class="lifeStats">'+stat(money(d.cash),'生涯余额')+stat(total,'完成订单')+stat(d.owned.length+' / 8','生涯车辆')+stat(money(d.earnings),'总收入')+'</div>'+
  '<div class="hubCards">'+hubCard('orders','briefcase','城市订单',on?'6 项委托 · 首单额外奖励 25%':'6 项委托 · 自由练习')+
  hubCard('race','flag','城市挑战','计时、极速与飞行挑战')+
  hubCard('garage','car',on?'购车与改装':'我的车库',on?'用生涯余额购买车辆与配件':'八款车 · 免费改装')+
  hubCard('residences','house','我的住所',on?property.owned()+' / 3 处住所 · 私人车库':'3 处住所 · 私人车库')+
  hubCard('ledger','ledger','生涯账本','收入、改装、维修与罚单')+
  hubCard('club','wheel','赛事中心','大奖赛、计时、漂移与排行')+
  hubCard('map','map','城市地图','查看路线与换乘站')+
  hubCard('party','group','双人车队','局域网邀请 · 与好友同行')+
  hubCard('photo','camera','拍照模式','自由环绕 · 无界面照片')+
  hubCard('driving','wheel','驾驶设置','交通、车辆维修与倒车影像')+'</div>'+
  '<div class="flex">'+btn('close','继续游戏','strong')+(m?btn('free',m.job!=null?'取消订单':'退出挑战'):'')+btn('help','操作说明')+'</div>'
}
export function account(life){
 const d=life.data
 const rows=d.log.map(a=>'<li><small>'+new Date(a.at).toLocaleDateString('zh-CN',{month:'2-digit',day:'2-digit'})+'</small><span>'+a.name+'</span><b class="'+(a.amount>0?'income':'outgoing')+'">'+(a.amount>0?'+':'−')+money(Math.abs(a.amount))+'</b></li>').join('')
 return heading('DRIVER　/　ACCOUNT','生涯账本')+
  '<div class="lifeStats">'+stat(money(d.cash),'可用余额')+stat(money(d.earnings),'累计收入')+stat(money(8000+d.earnings-d.cash),'累计支出')+stat(d.xp,'生涯经验')+'</div>'+
  '<p class="muted">初始资金 ¥ 8,000，赠送 Model 3。仅记录最近 24 笔收支，所有金额均为游戏币。</p>'+
  '<ul class="ledger">'+(rows||'<li>还没有交易，接下第一笔订单吧。</li>')+'</ul><div class="flex">'+btn('orders','去接单','strong')+btn('hub','城市大厅')+'</div>'
}
export function chooseMode(life,m){
 const d=life.data,on=d.active,car=cars.find(v=>v.id===d.car)
 return heading('CITY LIFE　/　PROFILE',on?'切换为自由模式':'进入生涯模式')+
  '<p class="modeDesc">'+(on?'自由模式可使用全部车型和改装。你的生涯车辆、余额和经验会保留。':
   '从 '+car.name+' 出发，完成订单与挑战获得游戏币和经验。买车、改装、车辆维修及启用执法后的罚单会使用生涯余额。自由模式的车辆和改装单独保留。')+'</p>'+
  '<p class="muted">'+(m?'切换会结束当前任务，':'切换后')+'回到出发地。存档保存在当前浏览器中。</p>'+
  '<div class="flex">'+btn('changeMode',on?'返回自由模式':'进入生涯 · '+money(d.cash),'strong')+btn('hub','取消')+'</div>'
}
export function orderBoard(life,m){
 const d=life.data
 return heading('PUJIANG　/　DISPATCH','城市订单')+
  '<p class="muted">'+(d.active?'起步计时。各类订单首次完成加奖 25%，无碰撞及快速交付另有奖励。':'自由模式可以练习全部订单。进入生涯后可以获得游戏币和经验。')+(m?' 选择新订单将替换当前任务。':'')+'</p>'+
  '<div class="tiles orders">'+jobs.map((job,i)=>btn('job'+i,
   '<strong>'+icon(job.air?'air':job.duel?'flag':job.type==='联合运输'?'map':'car')+' '+job.type+'　/　'+job.limit+' s</strong>'+
   '<b>'+job.name+'</b><span class="muted">'+job.brief+'</span>'+
   '<span class="stat"><span>'+(d.active?'基础 '+money(job.base):'自由练习')+'</span><span>'+(d.best[i]?'最快 '+d.best[i].toFixed(1)+' s　×'+d.jobs[i]:d.active?'首次 +25%':'开始　→')+'</span></span>','tile')).join('')+
   '</div>'+footer()
}
export function purchase(life,car){
 const price=life.cost(car),left=life.data.cash-price
 return heading('GARAGE　/　PURCHASE',car.name)+
  '<div class="lifeStats">'+stat(money(life.data.cash),'生涯余额')+stat(money(price),'购车价格')+stat(money(Math.abs(left)),left<0?'还差':'购买后余额')+'</div>'+
  '<p class="muted">'+(left<0?'余额不足，可以先完成城市订单。':'确认后将从生涯余额扣款，这辆车会保存在你的车库中。')+'</p>'+
  '<div class="flex">'+(left<0?btn('orders','去接单','strong'):btn('buy','确认购买','strong'))+btn('garage','返回车库')+'</div>'
}
export function settlement(reward){
 return !reward?'':'<div class="settle"><b>+'+money(reward.total)+'　+'+reward.xp+' XP</b><small>'+
  (reward.first?'首单奖励　':'')+(reward.bonus?'含加奖 '+money(reward.bonus)+'　':'')+(reward.rank?'晋升为'+reward.rank:'')+'</small></div>'
}
export function jobResult(m,result){
 const {reward,reason,v,detail}=result
 return heading('DISPATCH　/　0'+(m.job+1),m.name+' · '+(reason?'未完成':'已交付'))+
  '<div class="bigNumber">'+m.fmt(v)+'</div><p class="muted">'+(reason||'碰撞 '+m.taps+' 次　'+(detail.clean?'无碰撞 +15%　':'')+(detail.quick?'快速交付 +10%':'')+(m.loan?'　极速 '+Math.round(m.peak)+' km/h':''))+'</p>'+
  (reason?'':reward?settlement(reward):'<p>自由练习完成 · 进入生涯可领取订单报酬</p>')+
  '<div class="flex">'+btn('retry','再来一次','strong')+btn('orders','其他订单')+btn('free','继续探索')+'</div>'
}
