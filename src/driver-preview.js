import * as T from 'three'

const actions={KeyA:'左转',KeyD:'右转',KeyW:'油门',KeyS:'刹车'}
const aliases={ArrowLeft:'KeyA',ArrowRight:'KeyD',ArrowUp:'KeyW',ArrowDown:'KeyS'}
export const pedalsPanel='<div class="viewerInputs" aria-label="原地演示" hidden>'+
 Object.entries(actions).map(([k,v])=>'<button type="button" data-pedal="'+k+'" title="按住'+v+
 '"><kbd>'+k.slice(-1)+'</kbd>'+v+'</button>').join('')+
 '<button type="button" data-studio="angle" title="切换特写 G"></button></div>'

// This state is confined to the studio. Never put an input from the demo
// into the road key set, the parked vehicle, the save file or the LAN stream.
export function driverPreview(){
 const state={occupied:true,demo:true,engine:true,time:0,hour:12,charge:1,damage:0,steer:0,throttle:0,brake:false,rpm:820,gear:'P',dt:0}
 const holds=new Map()
 let panel,enabled=false,angle=0,run=0
 function paint(){
  if(!panel)return
  panel.hidden=!enabled
  const button=panel.querySelector('[data-studio=angle]')
  button.innerHTML='<kbd>G</kbd>'+['看车手','看踏板','回车外'][angle]
  for(const input of panel.querySelectorAll('[data-pedal]')){
   input.setAttribute('aria-pressed',String(holds.has(input.dataset.pedal)))
  }
 }
 function hold(id,token){
  if(!enabled||!actions[id])return false
  if(!holds.has(id))holds.set(id,new Set())
  holds.get(id).add(token);run=.21;paint()
  return true
 }
 function release(token){
  let changed=false
  for(const [key,sources] of holds){
   if(token!==undefined&&!sources.delete(token))continue
   if(token===undefined||!sources.size)holds.delete(key)
   changed=true
  }
  if(changed){run=.22;paint()}
 }
 function mount(node){
  panel=node.querySelector('.viewerInputs')
  for(const button of panel.querySelectorAll('[data-pedal]')){
   button.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    hold(button.dataset.pedal,e.pointerId)
   }
   button.onpointercancel=button.onpointerup=button.onlostpointercapture=e=>release(e.pointerId)
   button.onkeydown=e=>{
    if(e.code!=='Space'&&e.code!=='Enter')return
    e.stopPropagation();e.preventDefault()
    if(!e.repeat)hold(button.dataset.pedal,e.code)
   }
   button.onkeyup=e=>release(e.code)
   button.onblur=()=>{release('Space');release('Enter')}
   button.oncontextmenu=e=>e.preventDefault()
  }
  paint()
 }
 addEventListener('keyup',e=>release(aliases[e.code]||e.code))
 addEventListener('blur',()=>release())
 function set(on=false,view=0){
  if(on&&enabled){angle=view;paint();return}
  release()
  enabled=on;angle=view
  state.steer=state.throttle=state.dt=state.time=0
  state.brake=false;state.rpm=820
  run=on?.2:0
  paint()
 }
 function tick(dt){
  if(!enabled)return false
  dt=T.MathUtils.clamp(dt,.001,.092)
  const steer=+holds.has('KeyD')-holds.has('KeyA')
  const gas=+(holds.has('KeyW')&&!holds.has('KeyS'))
  const brake=holds.has('KeyS')
  if(state.steer===steer&&state.throttle===gas&&state.brake===brake&&run<=0)return false
  state.steer+=T.MathUtils.clamp(steer-state.steer,-dt*3.6,dt*3.6)
  state.throttle+=T.MathUtils.clamp(gas-state.throttle,-dt*5,dt*5)
  state.rpm=820+state.throttle*6100
  state.brake=brake;state.dt=dt;state.time+=dt
  run-=dt
  return true
 }
 function look(camera,seat,aspect,zoom,heading,pitch){
  const {y,scale,floor}=seat
  camera.near=.013
  if(angle===1){
   camera.position.set(.287,y+.584*scale,-.256)
   camera.lookAt(-.425,y+.468*scale,-.173)
   camera.fov=T.MathUtils.clamp(Math.max(71,68/aspect)/zoom,31,105)
  }else{
   const high=scale>.9
   camera.near=high?.019:.076
   camera.position.set(-.448,floor+(high?.415:.351),high?-.534:-.451)
   camera.lookAt(-.448,floor+(high?.134:.135),high?-.578:-.582)
   camera.fov=T.MathUtils.clamp(Math.max(high?73:79,98/aspect)/zoom,39,132)
  }
  camera.rotateY(heading);camera.rotateX(-pitch)
 }
 return {mount,set,tick,look,release,key:id=>hold(id,id),
  close(){set(false);panel=null},
  get enabled(){return enabled},
  get angle(){return angle},
  get state(){return enabled?state:null}
 }
}
