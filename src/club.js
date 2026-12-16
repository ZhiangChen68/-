import {samples,center,km} from './circuit.js'
import {cars} from './cars.js'
import {competitions,classes,chrono,formatted} from './motorsport.js'
import {heading,btn,icon} from './hud.js'
import {settlement} from './life-ui.js'
const code=id=>cars.find(c=>c.id===id)?.code||''
const tabs=['大奖赛 · 入门','大奖赛 · 进阶','大奖赛 · 专家','单圈计时','漂移积分']
const back=()=>'<div class="flex">'+btn('club','赛事中心')+btn('close','返回游戏')+'</div>'
const outline=samples.filter((a,i)=>i%6===0).map(p=>(p.x-center.x).toFixed(1)+','+(p.z-center.z).toFixed(1)).join(' ')
export function club(car,settings){
 const items=['2 圈 / 同场 6 车','1 圈 / 计时挑战','1 圈 / 连续漂移']
 const pick=(id,i)=>btn('heat'+i,'<small>0'+(i+1)+'　/　'+items[i]+'</small><b>'+id+'</b><span>'+
  ['抢占内线，率先冲线','紧贴弯心，刷新纪录','空格甩尾，出弯回正'][i]+'　›</span>','heat')
 return heading('PUJIANG　/　CIRCUIT','赛事中心')+
  '<div class="raceBanner"><div><small>上海 · 西北赛区　 /　'+km+' KM</small><h3>浦江国际赛车场</h3><p>'+icon('car')+' '+car.name+'</p></div>'+
  '<svg viewBox="-850 -630 1700 1260" aria-label="赛道平面图"><polygon points="'+outline+'" fill="none" stroke="#071925" stroke-width="82"/><polygon points="'+outline+'" fill="none" stroke="#effbff" stroke-width="32"/><path d="M-132 550H202" stroke="#15ebbb" stroke-width="45"/><path d="M-26 485L87 550L-26 615Z" fill="#ffb750"/></svg></div>'+
  '<div class="heats">'+competitions.map(pick).join('')+'</div>'+
  '<div class="flex"><b>对手难度</b>'+classes.map((name,i)=>btn('skill'+i,name,'soft'+(i===settings.skill?' active':''))).join('')+
  btn('assist','路线辅助　'+(settings.assist?'开':'关'),'soft'+(settings.assist?' active':''))+'</div>'+
  '<p class="muted">按 W 触发发车倒计时。辅助箭头变红时按 S 减速，绿色时可以加速。比赛中锁定所选车辆。</p>'+
  '<div class="flex">'+btn('practice','自由练习')+btn('leaders','本机排行')+btn('garage','车库')+btn('race','城市挑战')+btn('close','返回游戏')+'</div>'
}
export function leaders(settings,tab){
 const table=settings.list[tab]
 return heading('CIRCUIT　/　TOP 10','本机排行')+
  '<div class="flex ranks">'+tabs.map((t,i)=>btn('board'+i,t,'soft'+(tab===i?' active':''))).join('')+'</div>'+
  '<div class="times">'+(table.length?table.map((row,i)=>
   '<div><b>#'+(i+1)+'</b><span>'+code(row.car)+'</span><small>'+new Date(row.at).toLocaleDateString('zh-CN')+'</small>'+
   (tab<=2?'<span>第 '+row.position+' 名</span>':'')+'<strong>'+formatted(tab===4?2:1,row.value)+'</strong></div>').join(''):'<p class="muted">尚无完赛记录，来跑第一圈吧。</p>')+'</div>'+back()
}
export function podium(m,result){
 if(result.reason)return heading('CIRCUIT　/　DNF','驶离赛道')+'<p>本次成绩无效，请重新起跑。</p><div class="flex">'+btn('retry','重试','strong')+btn('club','赛事中心')+'</div>'
 const score=m.discipline===2
 return heading('FINISH　/　'+(result.better?'NEW BEST':'PUJIANG CIRCUIT'),m.name+'　'+(m.bots.length?'第 '+m.position+' 名':result.better?'刷新纪录':'完赛'))+
  '<div class="bigNumber">'+formatted(m.discipline,result.v)+'</div><div class="muted">'+code(m.car)+'　'+
  (score?'最佳连段 '+Math.floor(m.bestChain)+' 分　用时 '+chrono(result.entry.time):m.lapsDone.map((t,i)=>'第 '+(i+1)+' 圈 '+chrono(t)).join('　'))+
  (result.better?'　·　本机最佳':'')+'</div>'+settlement(result.reward)+
  '<div class="flex">'+btn('retry','再跑一次','strong')+btn('leaders','本机排行')+btn('club','赛事中心')+btn('free','继续探索')+'</div>'
}
