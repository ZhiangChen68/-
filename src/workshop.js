import {paintColors,labels,options,tuning,tune,changeCost,cleanPlate,modValues} from './mods.js'
import {rideHeight} from './ride.js'
import {sprint} from './cars.js'
import {btn,icon} from './hud.js'

const tabs=['漆面与拉花','车身套件','驾驶舱','性能调校']
const pages=[['color','finish','wrap','film','plate'],['rim','wing','ride','neon'],['cabin','wheel','trim'],Object.keys(tuning)]
const notes=[
 '可填 1 个字母和 5 至 6 位数字或字母。留空恢复原车标牌。',
 '低趴提升转向响应，升高增强越野能力。拖动预览可查看侧面和车尾。',
 '座舱按行驶时的实际布局预览，氛围灯随游戏时间变化。',
 '半热熔适合干地，全地形胎更适合雨天和草地。悬架会改变转弯时的侧倾。'
]
export function makeWorkshop(garage,effective,access){
 let root,car,draft,original,section=0,showSeat=false
 const node=id=>root.querySelector('#'+id)
 function open(container,v){
  root=container;car=v;section=0;showSeat=false
  original=effective(car).mods;draft={...original}
  root.innerHTML='<div class="garageTitle">'+icon('car')+'改装工坊<span>CUSTOMS　/　'+car.code+'</span></div>'+
    '<div class="tuningBody"><div class="tuneDisplay"><div class="tuneHead"><small>PUJIANG　/　CUSTOMS</small><h2>'+car.code+'</h2></div>'+
    '<div class="studio"><span>↔　拖动旋转</span><div class="trimViews" role="group" aria-label="内饰预览">'+
    btn('dashPreview','仪表')+btn('seatPreview','座椅')+'</div></div><div class="tuneReadout" id="reading"></div></div>'+
    '<div class="workControls"><div class="workTabs" id="modTabs"></div><div id="workFields"></div><p id="explain"></p></div></div>'+
    '<div class="garageFoot tuneFoot">'+btn('fromWorkshop','返回车库')+btn('factory','恢复原厂')+
    '<span id="cost"></span>'+btn('applyMods','保存改装','driveBtn')+'</div>'
  garage.begin(root,car,tune(car,draft))
  fields();draw(2.32)
 }
 function fields(){
  node('modTabs').innerHTML=tabs.map((name,i)=>btn('section'+i,name,i===section?'on':'')).join('')
  node('workFields').innerHTML=pages[section].map(k=>{
   if(k==='color')return '<div class="modRow"><label>车漆</label><div class="choices swatches">'+paintColors.map((color,i)=>
     '<button data-action="color'+i+'" title="'+(color||'出厂色')+'" style="--swatch:'+(color||car.tint)+'" class="'+(draft.color===color?'on':'')+'">'+(i?'':'原')+'</button>').join('')+
     '<input id="mixColor" type="color" aria-label="自定义车漆" title="自定义颜色" value="'+(draft.color||car.tint)+'"></div></div>'
   if(k==='plate')return '<div class="modRow"><label for="tag">自选沪牌</label><div class="choices plateInput"><span>沪</span><input id="tag" autocomplete="off" spellcheck="false" maxlength="8" placeholder="A66666" value="'+draft.plate+'"></div></div>'
   const buttons=options[k].map((s,i)=>{
    const mm=k==='ride'?Math.round(rideHeight(car.id,i)*1000):0
    const size=mm?' '+(mm>0?'+':'')+mm+' mm':''
    return btn('mod-'+k+'-'+i,s+size,draft[k]===i?'on':'')
   }).join('')
   return '<div class="modRow"><label>'+labels[k]+'</label><div class="choices">'+buttons+'</div></div>'
  }).join('')
  const tag=node('tag'),color=node('mixColor')
  if(tag)tag.oninput=()=>{
   const text=cleanPlate(tag.value)
   tag.value=text;draft={...draft,plate:text};draw(Math.PI)
  }
  if(color)color.oninput=()=>{
   draft={...draft,color:color.value}
   root.querySelectorAll('.swatches button').forEach((b,i)=>b.classList.toggle('on',draft.color===paintColors[i]))
   draw()
  }
 }
 const score=(label,value,unit,old)=>'<div><small>'+label+'</small><strong>'+value+'</strong> '+unit+
   (value!==old?'<em>原厂 '+old+'</em>':'')+'</div>'
 function draw(angle){
  const model=tune(car,draft),fee=access.career?changeCost(original,draft):0
  root.style.setProperty('--paint',draft.color||car.tint)
  root.querySelector('.tuneDisplay').classList.toggle('inside',section===2)
  node('reading').innerHTML=score('极速',Math.round(model.max*3.6),'km/h',Math.round(car.max*3.6))+
   score('零百加速',sprint(model),'s',sprint(car))+score('制动力',model.braking.toFixed(1),'m/s²',car.braking.toFixed(1))
  const valid=!draft.plate||/^[A-Z][A-Z0-9]{5,6}$/.test(draft.plate)
  node('cost').textContent=!valid?'请补全沪牌':fee?'本次 ¥ '+fee.toLocaleString()+'　余额 ¥ '+access.cash.toLocaleString():access.career?'本次免费':'自由模式 · 免费改装'
  root.querySelector('[data-action=applyMods]').disabled=!valid||fee>access.cash
  const trim=section===2
  root.querySelector('[data-action=seatPreview]').setAttribute('aria-pressed',String(showSeat))
  root.querySelector('[data-action=dashPreview]').setAttribute('aria-pressed',String(!showSeat))
  node('explain').textContent=trim&&showSeat?'内饰配色会改变座椅面料与缝线。点「仪表」查看驾驶位效果。':notes[section]
  garage.refresh(model,trim&&(showSeat?'seats':true),angle)
 }
 function handle(k){
  if(section===2&&(k==='seatPreview'||k==='dashPreview')){
   showSeat=k==='seatPreview';draw()
  }else if(/^section[0-3]$/.test(k)){
   section=Number(k.slice(-1));fields();draw(section===1?2.04:2.32)
  }else if(/^color\d+$/.test(k)){
   draft={...draft,color:paintColors[Number(k.slice(5))]}
   fields();draw()
  }else if(k.startsWith('mod-')){
   const [,part,i]=k.split('-')
   if(section===2)showSeat=part==='trim'
   draft={...draft,[part]:Number(i)}
   fields();draw(part==='film'?-1.361:part==='rim'?1.48:part==='wing'?2.63:part==='wrap'?2.3:undefined)
  }else if(k==='factory'){draft=modValues();fields();draw()}
  else if(k==='applyMods'){
   if(!root.querySelector('[data-action=applyMods]').disabled&&access.install(car,draft))return 'saved'
  }else if(k==='fromWorkshop')return 'back'
 }
 return {open,handle}
}
