import {weather,times,rates,lamps,wipers,ambient,clockText} from './climate.js'
import {el,key,icon,btn} from './hud.js'

const tones={ice:'冰蓝',violet:'霓紫',amber:'琥珀',rose:'玫红',off:'关闭'}
const options=(group,choices,caption)=>'<div class="choices '+group+'">'+
 Object.entries(choices).map(([id,item])=>'<button data-choice="'+id+'" data-setting="'+group+'" aria-pressed="false">'+
  (caption?caption(id,item):item)+'</button>').join('')+'</div>'
const label=(caption,keys='')=>'<div class="settingTitle">'+caption+(keys?'<span>'+keys.split(' ').map(key).join(' ')+'</span>':'')+'</div>'

export function makeClimateUI(climate,save,notify){
 const {data,env}=climate
 let last='',panel
 function hud(air){
  const clock=clockText(data.minute),type=env.weather
  const glyph=type==='clear'?(env.night>.5?'moon':'sun'):type
  const state=[clock,type,glyph,air,env.light,env.wiper,data.weather].join(' ')
  if(last===state)return
  last=state
  el('gameTime').textContent=clock
  el('weatherIcon').innerHTML=icon(glyph)
  el('weatherName').textContent=weather[type].name+(data.weather==='auto'?' · 自动':'')
  const lamp=el('lampState'),wipe=el('wiperState')
  lamp.hidden=air||env.light==='off'
  if(!lamp.hidden){
   lamp.innerHTML=icon(env.light)
   lamp.className=env.light
   lamp.title='大灯 · '+lamps[env.light]+'　L 开关　K 远近光'
  }
  wipe.hidden=air||env.wiper==='off'
  if(!wipe.hidden){
   wipe.innerHTML=icon('wipe')
   wipe.title='雨刷 · '+wipers[env.wiper]+'　T 切换'
  }
 }
 function sync(){
  if(!panel)return
  const clock=clockText(data.minute)
  el('clockFace').textContent=clock
  el('sunTime').value=Math.floor(data.minute)
  el('sunTime').setAttribute('aria-valuetext',clock)
  el('skyGlyph').innerHTML=icon(env.night>.55?'moon':env.dusk>.52?(env.hour<12?'dawn':'dusk'):'sun')
  for(const option of panel.querySelectorAll('[data-setting]')){
   const {setting,choice}=option.dataset
   const value=setting==='minute'?Math.floor(data.minute):data[setting]
   option.setAttribute('aria-pressed',String(String(value)===choice))
  }
 }
 function change(k,v){
  climate.set(k,v)
  sync();save()
 }
 function open(target,air){
  panel=target
  target.innerHTML=
   '<div class="skyHeading"><h2>时间与天气</h2><span>调整时已暂停</span></div>'+
   '<div class="sunDial"><div class="dialTop"><span id="skyGlyph"></span><time id="clockFace"></time>'+
    '<span>切换时段 '+key('N')+'</span></div>'+
    '<input id="sunTime" type="range" min="0" max="1439" step="1" aria-label="游戏时间">'+
    '<div class="ticks"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>'+
   options('minute',Object.fromEntries(times.map(t=>[t.minute,t.name])),(id,name)=>
    icon(['dawn','sun','dusk','moon'][times.findIndex(t=>t.minute===Number(id))])+name)+
   label('昼夜周期')+options('rate',rates)+
   label('天气','Y')+options('weather',weather,(id,item)=>icon(id==='clear'?'sun':id)+item.name)+
   (air?'<p class="skyNote">换乘汽车后可调节大灯、雨刷和座舱氛围灯。</p>':
    '<div class="carSettings">'+
    label('大灯','L K')+options('lamps',lamps)+
    label('雨刷','T')+options('wipers',wipers)+
    label('夜间氛围灯')+options('ambient',tones,(id,name)=>(ambient[id]?'<i style="--tone:'+ambient[id]+'"></i>':'')+name)+'</div>')+
   '<div class="skyFoot">'+btn('cam',key('C')+' 切换视角','soft')+btn('close','完成 '+key('U'),'strong')+'</div>'
  el('sunTime').addEventListener('input',e=>change('minute',e.target.value))
  for(const button of panel.querySelectorAll('[data-setting]')){
   button.addEventListener('click',()=>change(button.dataset.setting,button.dataset.choice))
  }
  sync()
 }
 function shortcut(k,air){
  let message
  if(k==='time')message=climate.nextTime()+'　'+clockText(data.minute)
  else if(k==='weather'){
   climate.nextWeather()
   message='天气 · '+weather[data.weather].name
  }else if(air){
   if(!panel)notify('换乘汽车后可使用大灯和雨刷',1400)
   return
  }else if(k==='wipe'){
   climate.nextWiper()
   message='雨刷 · '+wipers[data.wipers]
  }else{
   climate.switchLamp(k==='beam')
   message='大灯 · '+lamps[env.light]
  }
  sync();save()
  if(!panel)notify(message,1200)
 }
 return {hud,open,shortcut,close(){panel=null}}
}
