import * as T from 'three'
import {cars,sprint} from './cars.js'
import {key,icon} from './hud.js'

// The garage has a single reusable drawing surface. Render on changes only.
// Preview clones share geometry with the cars on the street.
export function makeGarage(environment,getCar){
 const studio=new T.Scene()
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','车辆三维预览，可左右拖动旋转')
 const camera=new T.PerspectiveCamera(16.4,2,.1,50)
 studio.environment=environment
 studio.environmentIntensity=.98
 studio.add(new T.HemisphereLight(0xf0f8ff,0xa9b2d3,1.75))
 function lamp(x,y,z,color,power){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z);studio.add(light)
 }
 lamp(-4,7,-2,0xffefd7,2.04)
 lamp(4,3,5,0x80d8ff,3.1)
 lamp(-1,2,6,0xffc08e,1.35)
 const models=new Map(),pictures=new Map()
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
 let root,selected=0,current,air,angle=-1.02,drag=null
 function draw(i,width,height,thumb=false){
  if(!width||!height)return
  const car=cars[i],rise=Math.max(0,car.height-1.5)
  const source=getCar(car)
  source.animate({dt:0,speed:0,steer:0,time:0,brake:false,boost:false})
  if(!models.has(car)){
   const model=source.body.clone()
   model.position.set(0,0,0);model.rotation.set(0,0,0)
   models.set(car,model);studio.add(model)
  }
  for(const [ref,obj] of models)obj.visible=ref===car
  sweep.color.set(car.tint);back.color.set(car.tint)
  platform.visible=!thumb
  const aspect=width/height,heading=thumb?-1.16:angle
  const span=Math.max(2.98+.73*rise,(thumb?5.91:6.52)/aspect)
  const dist=span/(2*Math.tan(camera.fov*Math.PI/360))
  const target=(thumb?.7:.53)+.43*rise
  camera.position.set(dist*Math.sin(heading),target+dist*(thumb?.16:.166),-dist*Math.cos(heading))
  camera.aspect=aspect;camera.lookAt(0,target,0);camera.updateProjectionMatrix()
  if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
  renderer.render(studio,camera)
 }
 function preview(){
  if(!root)return
  const slot=root.querySelector('.studio')
  const density=2
  draw(selected,Math.round(slot.clientWidth*density),Math.round(slot.clientHeight*density))
 }
 const observer=new ResizeObserver(preview)
 function pick(index){
  selected=(index+cars.length)%cars.length
  const spec=cars[selected],same=spec===current
  root.style.setProperty('--paint',spec.tint)
  root.querySelectorAll('.carOption').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
  root.querySelector('.spec').innerHTML=
   '<div class="carType"><i></i>'+(spec.brand?spec.brand+' · ':'')+spec.label+'</div><h2 class="'+(spec.code.length>7?'long':spec.code.length>5?'medium':'')+'">'+spec.code+'</h2><p>'+spec.description+'</p>'+
   '<div class="metrics"><div><small>游戏极速</small><strong>'+Math.round(spec.max*3.6)+'</strong> km/h</div>'+
   '<div><small title="铺装路面，未使用额外加速">0–100 km/h</small><strong>'+sprint(spec)+'</strong> s</div></div>'
  root.querySelector('.driveBtn').innerHTML=(same?air?'继续飞行':'继续驾驶':air?'预选 '+spec.code:'驾驶 '+spec.code)+key('Enter')
  preview()
 }
 function close(){
  observer.disconnect()
  if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id)
  drag=null;root=null
 }
 function open(node,car,flying){
  root=node;current=car;air=flying;angle=-1.02
  root.innerHTML=
   '<div class="garageTitle">'+icon('car')+'我的车库<span>PUJIANG　/　GARAGE</span></div>'+
   '<div class="showFloor"><div class="spec" aria-live="polite"></div><div class="studio"><span>↔　拖动旋转</span></div></div>'+
   '<div class="carList">'+cars.map((v,i)=>
    '<button class="carOption" style="--swatch:'+v.tint+'" data-action="pick'+i+'" aria-label="'+v.name+'">'+
    '<span class="cardTop">'+key(i+1)+(v===car?'<em>'+(air?'已预选':'当前')+'</em>':'')+'</span>'+
    '<span class="cardBottom"><strong>'+v.code+'</strong><span>'+(v.brand||v.label)+'</span></span></button>'
   ).join('')+'</div><div class="garageFoot"><div>'+key('←')+key('→')+' 选车　'+key('Esc')+' 返回</div>'+
   '<small>'+(air?'在换乘站落稳后按 E 换车':'驾驶中按 1–8 快速换车')+'</small>'+
   '<button class="driveBtn" data-action="useCar"></button></div>'
  root.querySelectorAll('.carOption').forEach((button,i)=>{
   if(!pictures.has(i)){
    draw(i,400,166,true)
    const pic=document.createElement('canvas');pic.width=400;pic.height=166
    pic.getContext('2d').drawImage(canvas,0,0)
    pictures.set(i,pic)
   }
   button.insertBefore(pictures.get(i),button.lastChild)
  })
  const slot=root.querySelector('.studio')
  slot.appendChild(canvas)
  pick(cars.indexOf(car));observer.observe(slot)
 }
 canvas.addEventListener('pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,a:angle}
 })
 canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  angle=drag.a-(e.clientX-drag.x)*Math.PI*2/canvas.clientWidth
  preview()
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=null})
 return {open,close,pick,step:dir=>pick(selected+dir),get choice(){return cars[selected]}}
}
