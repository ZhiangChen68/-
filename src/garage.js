import * as T from 'three'
import {cars,sprint} from './cars.js'
import {tuning} from './mods.js'
import {lightStudio} from './studio-stage.js'
import {makeGT} from './gt.js'
import {spawn} from './physics.js'
import {key,icon} from './hud.js'
import {makeShowcase,enlargeButton} from './showcase.js'
import {warmMaterials} from './warm-materials.js'

// The garage has a single reusable drawing surface. Render on changes only.
// Borrow the parked model so added wheels, wings and material changes are
// always identical to what the driver will see on the street.
export function makeGarage(getCar,effective,env,access,cards={}){
 const studio=new T.Scene()
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','车辆三维预览，可左右拖动旋转')
 const camera=new T.PerspectiveCamera(16.4,2,.1,50)
 const trimCam=new T.PerspectiveCamera(61,2,.016,12)
 const readingLamp=new T.PointLight(0xfff6eb,.642,2.3,1.58)
 lightStudio(studio)
 const pictures=new Map(),prepared=new WeakSet()
 const platform=new T.Group()
 studio.add(platform)
 function ring(size,width,color,opacity,arc=Math.PI*2,start=0){
  const m=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
  const node=new T.Mesh(new T.RingGeometry(size,size+width,144,1,start,arc),m)
  node.rotation.x=-Math.PI/2;platform.add(node);return m
 }
 ring(3.02,.013,0xe8faff,.23)
 ring(2.81,.009,0xe8faff,.11)
 const sweep=ring(3.013,.031,0x74ffe1,.95,1.4,1.85)
 const back=ring(3.013,.031,0x74ffe1,.76,1.4,5)
 let draft=null,interior=false,cabin
 let root,selected=0,current,air,angle=-1.02,drag=null
 const viewer=makeShowcase(renderer,studio,platform,canvas,preview,dir=>pick(selected+dir))
 function draw(i,width,height,thumb=false){
  if(!width||!height)return
  const car=cars[i],rise=Math.max(0,car.height-1.5)
  const source=getCar(car)
  source.reflections.strength.value=0
  const tuned=draft||effective(car),tone=tuned.mods.color||car.tint
  const expanded=!thumb&&viewer.active,seatView=interior==='seats'
  source.animate({dt:0,speed:0,steer:0,time:0,brake:false,boost:false,car:tuned,
   ...(expanded?viewer.demo:null),...(expanded?viewer.handles:null),
   panes:expanded?viewer.panes:undefined,
   opening:expanded&&!viewer.rearView?viewer.opening:0,rearView:seatView||expanded&&viewer.showTrim,
   rearOpening:expanded&&viewer.rearView?viewer.opening:undefined,studioNight:viewer.night,
   displayGear:expanded?viewer.displayGear:undefined,consoleClosed:expanded?viewer.consoleClosed:0,
   hatch:expanded?viewer.hatch:0,cargoFloor:expanded?viewer.cargoFloor:0,
   popup:expanded?viewer.popup:1,wipe:expanded?viewer.wipe:0,lift:expanded?viewer.lift:0,doorSide:expanded?viewer.doorSide:0,light:expanded?viewer.light:'low'})
  if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
  if(interior===true||viewer.inside){
   cabin??=makeGT()
   const visitor=spawn('car',0,0);visitor.car=tuned;visitor.rpm=3580;visitor.gear=tuned.ev?'D':'3';visitor.speed=25
   renderer.clear()
   const lighting=expanded?{...env,night:+viewer.night,lit:+viewer.night}:env
   cabin(renderer,studio,visitor,0,0,1,width/height,true,lighting)
   return
  }
  const model=source.body,parent=model.parent,pos=model.position.clone(),rot=model.rotation.clone(),visible=model.visible
  studio.add(model);model.visible=true
  model.position.set(0,0,0);model.rotation.set(0,0,0)
  sweep.color.set(tone);back.color.set(tone)
  platform.visible=!thumb&&!seatView
  const aspect=width/height,heading=thumb?-1.16:angle
  const span=Math.max(2.98+.73*rise,(thumb?5.91:6.52)/aspect)
  const dist=span/(2*Math.tan(camera.fov*Math.PI/360))
  const target=(thumb?.7:.53)+.43*rise
  camera.position.set(dist*Math.sin(heading),target+dist*(thumb?.16:.166),-dist*Math.cos(heading))
  camera.far=dist+12
  camera.aspect=aspect;camera.lookAt(0,target,0);camera.updateProjectionMatrix()
  try{
   if(seatView){
    const seatY=source.seat.y+model.children[0].position.y
    trimCam.position.set(-.14,seatY+.512,-.427)
    trimCam.lookAt(.414,seatY+.289,.132)
    trimCam.aspect=aspect
    trimCam.fov=T.MathUtils.clamp(64*Math.max(1,1.14/aspect),56,91)
    trimCam.updateProjectionMatrix()
    readingLamp.position.set(0,seatY+.704,-.192)
    studio.add(readingLamp)
    const tone=renderer.toneMapping
    try{
     renderer.toneMapping=T.NeutralToneMapping
     renderer.render(studio,trimCam)
    }finally{
     readingLamp.removeFromParent()
     renderer.toneMapping=tone
    }
   }else if(expanded)viewer.draw(camera,model,aspect)
   else{
    if(!prepared.has(model)){
     warmMaterials(renderer,studio,camera,true)
     prepared.add(model)
    }
    renderer.render(studio,camera)
   }
  }finally{
   studio.remove(model);parent?.add(model)
   model.position.copy(pos);model.rotation.copy(rot);model.visible=visible
  }
 }
 function thumbnail(i,scale=1){
  draw(i,400*scale,166*scale,true)
  const pic=document.createElement('canvas');pic.width=400;pic.height=166
  const context=pic.getContext('2d')
  context.imageSmoothingQuality='high'
  context.drawImage(canvas,0,0,400,166)
  return pic
 }
 function makeCard(i,mods){
  const url=cards[cars[i].id]
  // A tuning-only change is invisible on a stationary car. Anything
  // affecting its appearance uses the saved vehicle's live materials.
  if(!url||Object.keys(mods).some(k=>mods[k]&&!Object.hasOwn(tuning,k)))return thumbnail(i)
  const image=new Image(400,166)
  image.alt='';image.draggable=false;image.src=url
  return image
 }
 function preview(photo=false){
  if(!root)return
  const {width,height}=canvas.getBoundingClientRect()
  if(!width||!height)return
  const density=photo===true?Math.min(2560,renderer.capabilities.maxTextureSize)/Math.max(width,height):
   viewer.active?Math.min(2,2600/width,1560/height):2
  draw(selected,Math.round(width*density),Math.round(height*density))
 }
 const observer=new ResizeObserver(preview)
 function pick(index){
  selected=(index+cars.length)%cars.length
  const spec=effective(cars[selected]),same=cars[selected]===current
  root.style.setProperty('--paint',spec.mods.color||spec.tint)
  root.querySelectorAll('.carOption').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
  root.querySelector('.spec').innerHTML=
   '<div class="carType"><i></i>'+(spec.brand?spec.brand+' · ':'')+spec.label+'</div><h2 class="'+(spec.code.length>7?'long':spec.code.length>5?'medium':'')+'">'+spec.code+'</h2><p>'+spec.description+'</p>'+
   '<div class="metrics"><div><small>游戏极速</small><strong>'+Math.round(spec.max*3.6)+'</strong> km/h</div>'+
   '<div><small title="铺装路面，未使用额外加速">0–100 km/h</small><strong>'+sprint(spec)+'</strong> s</div></div>'
  const locked=access.cost(cars[selected])
  root.querySelector('.tuneBtn').disabled=!!locked
  const label=locked?'购买 ¥ '+locked.toLocaleString():(same?air?'继续飞行':'继续驾驶':air?'预选 '+spec.code:'驾驶 '+spec.code)
  root.querySelector('.driveBtn').innerHTML=label+key('Enter')
  viewer.select(selected,spec,label,cars.length)
  preview()
 }
 function close(){
  observer.disconnect();viewer.close()
  if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id)
  if(draft)getCar(cars[selected]).customize(effective(cars[selected]).mods)
  draft=null;interior=false;drag=null;root=null
 }
 function begin(node,car,model){
  root=node;selected=cars.indexOf(car);angle=2.36;draft=model
  const slot=root.querySelector('.studio');slot.appendChild(canvas)
  observer.observe(slot)
 }
 function refresh(model,inside=false,view){
  draft=model;interior=inside
  if(view!=null)angle=view
  preview()
 }
 function open(node,car,flying){
  root=node;current=car;air=flying;angle=-1.02
  root.innerHTML=
   '<div class="garageTitle">'+icon('car')+'我的车库<span>'+(access.career?'生涯余额 ¥ '+access.cash.toLocaleString():'PUJIANG　/　GARAGE')+'</span></div>'+
   '<div class="showFloor"><div class="spec" aria-live="polite"></div><div class="studio">'+enlargeButton+'<span>↔　拖动旋转</span></div></div>'+
   '<div class="carList">'+cars.map((v,i)=>
    '<button class="carOption" style="--swatch:'+(effective(v).mods.color||v.tint)+'" data-action="pick'+i+'" aria-label="'+v.name+'">'+
    '<span class="cardTop">'+key(i+1)+(access.cost(v)?'<em class="price">¥ '+access.cost(v).toLocaleString()+'</em>':v===car?'<em>'+(air?'已预选':'当前')+'</em>':'')+'</span>'+
    '<span class="cardBottom"><strong>'+v.code+'</strong><span>'+(v.brand||v.label)+'</span></span></button>'
   ).join('')+'</div><div class="garageFoot"><div>'+key('←')+key('→')+' 选车　'+key('Esc')+' 返回</div>'+
   '<button class="soft tuneBtn" data-action="workshop">改装工坊</button>'+
   '<button class="driveBtn" data-action="useCar"></button></div>'
  root.querySelectorAll('.carOption').forEach((button,i)=>{
   const mods=effective(cars[i]).mods
   if(pictures.get(i)?.mods!==mods){
    const pic=makeCard(i,mods)
    pic.mods=mods;pictures.set(i,pic)
   }
   button.insertBefore(pictures.get(i),button.lastChild)
  })
  const slot=root.querySelector('.studio')
  slot.appendChild(canvas)
  viewer.mount(root)
  pick(cars.indexOf(car));observer.observe(slot)
 }
 canvas.addEventListener('pointerdown',e=>{
  if(interior||viewer.active)return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,a:angle}
 })
 canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  angle=drag.a-(e.clientX-drag.x)*Math.PI*2/canvas.clientWidth
  preview()
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=null})
 return {open,close,pick,begin,refresh,viewer,thumbnail,step:dir=>pick(selected+dir),get choice(){return cars[selected]}}
}
