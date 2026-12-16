import * as T from 'three'
import {connector} from './peer.js'
import {packet,receive,interpolate} from './presence.js'
import {btn,heading,el,fmtDist} from './hud.js'
import {makeAvatar} from './avatar.js'
import {makeVehicle} from './vehicles.js'
import {driveway,homes} from './places.js'
import {dist} from './physics.js'

const online='online'
const label=v=>v.indoor?'私人车库':v.kind==='foot'?'步行':v.kind==='air'?'EV-X4':v.car.code
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)

function panel(peer,joining,remote,metres){
 const {phase,role,message}=peer
 const input=tip=>'<textarea id="peerInput" aria-label="'+tip+'" rows="3" maxlength="32768" spellcheck="false" placeholder="'+tip+'"></textarea>'
 const out=name=>'<div class="codeHead"><b>'+name+'</b>'+btn('copyCode','复制代码')+'</div><textarea id="peerOutput" rows="3" readonly spellcheck="false" aria-label="'+name+'"></textarea><span id="copyNote" role="status"></span>'
 let html=heading('PUJIANG　/　CONVOY','双人车队')
 if(phase===online){
  html+='<div class="partyReady"><small>● 已连接　·　'+(role==='host'?'房主':'队员')+'</small><h3>好友'+(remote?'正在'+(remote.indoor?'车库':remote.paused?'暂停':remote.kind==='foot'?'步行':'驾驶 '+label(remote)):'已加入')+'</h3>'+
   '<span>本次结伴里程　'+fmtDist(metres)+'</span></div>'+
   '<p>一起朝同一方向开车或飞行，距离在 120 m 内、双方时速超过 18 km/h 时累计里程。相距 100 m 内能听到对方鸣笛。</p>'+
   '<p class="muted">在地图上找紫色的「友」标记。「导航到好友」会退出当前任务，前往好友此刻的位置。车流、任务、天气、车库和存档各自独立，队友之间不会发生碰撞。</p>'+
   '<div class="flex">'+btn('close','继续游玩','strong')+btn('followPeer','导航到好友')+btn('endPeer','断开连接')+'</div>'
  return html
 }
 html+='<p class="muted">两台电脑连入同一个局域网，打开同一版本。通过聊天工具交换两段代码即可直连。</p>'
 if(message)html+='<div class="peerError" role="status"></div>'
 if(phase==='idle'&&!joining)html+='<div class="pairSteps"><div><b>01　房主</b><p>生成邀请，发给好友。最后粘贴好友的应答。</p>'+btn('hostPeer','创建车队','strong')+'</div>'+
  '<div><b>02　队员</b><p>粘贴房主的邀请，把生成的应答发回给房主。</p>'+btn('joinPeer','加入车队')+'</div></div>'
 if(phase==='idle'&&joining)html+='<h3>粘贴邀请</h3>'+input('以 PJ2-I. 开头的邀请代码')+'<div class="flex">'+btn('replyPeer','生成应答代码','strong')+btn('endPeer','返回')+'</div>'
 if(phase==='invite')html+=out('① 将邀请代码发给好友')+'<b>② 粘贴好友的应答</b>'+input('以 PJ2-R. 开头的应答代码')+
  '<div class="flex">'+btn('acceptPeer','建立连接','strong')+btn('endPeer','取消邀请')+'</div>'
 if(phase==='reply')html+=out('把应答代码发回给房主')+'<p>等房主粘贴代码并建立连接。可先返回游戏。</p>'+btn('endPeer','取消加入')
 if(phase==='linking'||phase==='collecting')html+='<h3>'+(phase==='linking'?'正在连接…':'正在生成本机代码…')+'</h3>'+btn('endPeer','取消')
 html+='<p class="muted">代码 5 分钟内有效，可能包含本机网络地址。只与信任的好友交换。使用 WebRTC 数据通道，不调用摄像头和麦克风。连接期间会发送位置、动作、所用车型和外观，包括自定义车牌。关闭网页会离队。</p>'
 return html
}

export function makeParty(scene,snapshot,refresh,notify){
 const peer=connector(changed,read)
 const stage=new T.Group(),cache=new Map(),labelPoint=new T.Vector3()
 const status=el('crewStatus'),tag=el('crewTag')
 scene.add(stage)
 let joining=false,latest=null,shown=null,seq=0,stamp=0,km=0
 let avatar=null,model=null,timer=0,readAt=0,blip=0,caption=''
 const distance=()=>km
 function changed(phase){
  if(phase===online){
   joining=false;latest=shown=null;seq=km=0;caption=''
   clearInterval(timer);timer=setInterval(send,68)
   send();notify('已连接 · 紫色「友」标记为队友位置')
  }
  if(phase==='idle'){
   clearInterval(timer)
   const {p}=snapshot()
   p.partner=null
   latest=shown=null;tag.hidden=status.hidden=true;stage.visible=false
   if(peer.message)notify(peer.message)
  }
  refresh()
 }
 function send(){
  const {p,light,horn,mode,wipe}=snapshot()
  peer.send(packet(p,++seq,light,horn||performance.now()<blip,!!mode,wipe))
 }
 function read(s){
  const now=performance.now()
  if(now-readAt<12)return
  const a=receive(s,latest)
  if(!a)return
  const initial=!latest
  latest=a;readAt=now
  if(initial)refresh()
 }
 function show(node){
  node.innerHTML=panel(peer,joining,latest,km)
  if(peer.output&&el('peerOutput'))el('peerOutput').value=peer.output
  const error=node.querySelector('.peerError')
  if(error)error.textContent=peer.message
 }
 async function copy(){
  const field=el('peerOutput'),note=el('copyNote')
  if(!field||!note)return
  field.select()
  try{
   if(!globalThis.navigator.clipboard?.writeText)throw Error()
   await globalThis.navigator.clipboard.writeText(field.value)
   note.textContent='已复制，请发给好友。'
  }catch{note.textContent='代码已选中，按 Ctrl + C 复制。'}
 }
 function handle(k){
  switch(k){
   case 'hostPeer':peer.start(true);break
   case 'joinPeer':joining=true;refresh();break
   case 'replyPeer':peer.start(false,el('peerInput').value);break
   case 'copyCode':copy();break
   case 'acceptPeer':peer.finish(el('peerInput').value);break
   case 'endPeer':joining=false;peer.close();break
   default:return false
  }
  return true
 }
 function vehicle(v,p,dt,time){
  const key=v?.kind==='air'?'air':v?.car?.id
  const d=v?range(p,v):Infinity
  if(model)model.body.visible=false
  if(!v||d>485||d<(p.kind==='foot'?1.1:v.kind==='air'?6.7:2.95))return
  if(!cache.has(key)){
   const rig=makeVehicle(v.kind,key)
   cache.set(key,rig);stage.add(rig.body)
  }
  model=cache.get(key)
  model.body.visible=true
  model.body.position.set(v.x,v.y,v.z)
  model.body.rotation.set(v.pitch,v.yaw,v.kind==='air'?v.roll:v.bank,'YXZ')
  model.animate({...v,speed:v.paused?0:v.speed,time,dt,occupied:!v.unoccupied,altitude:v.y})
 }
 function update(p,dt,time,photo){
  const now=performance.now()
  stage.visible=peer.phase===online&&!!latest&&now-readAt<8500
  if(!stage.visible){p.partner=null;tag.hidden=status.hidden=true;return}
  const q=shown=interpolate(shown,latest,1-Math.exp(-dt*21))
  if(now-readAt>330){q.horn=false;q.speed=0;q.paused=true}
  p.partner=q
  const d=range(p,q)
  const active=!p.indoor&&!q.indoor
  if(active&&!photo&&!q.paused&&q.kind!=='foot'&&p.kind!=='foot'&&d<120&&p.speed>5&&q.speed>5&&Math.cos(p.yaw-q.yaw)>.5){
   const lap=Math.floor(km/1000)
   km+=Math.min(q.speed,p.speed)*dt
   if(Math.floor(km/1000)>lap)notify('结伴出行已达 '+(lap+1)+' km')
  }
  stage.visible=active
  if(!active)tag.hidden=true
  if(avatar)avatar.body.visible=false
  if(active){
   vehicle(q.kind==='foot'?q.parked:q,p,dt,time)
   if(q.kind==='foot'&&d<225&&d>.82){
    if(!avatar){avatar=makeAvatar();stage.add(avatar.body)}
    avatar.body.visible=true;avatar.pose(q,dt)
   }
  }
  if(now-stamp>120||!caption){
   stamp=now
   const text=(q.paused?'已暂停':label(q))+'　'+fmtDist(d)
   if(text!==caption){caption=text;status.innerHTML='<b>友</b>'+text}
  }
  status.hidden=!!photo
 }
 function project(cam,p,photo){
  tag.hidden=true
  if(!shown||!stage.visible||photo||!p.partner)return
  const d=range(p,shown)
  if(d<3.4||d>489)return
  labelPoint.set(shown.x,shown.y+(shown.kind==='air'?4.7:2.8),shown.z).project(cam)
  if(labelPoint.z>1||labelPoint.z<0||Math.abs(labelPoint.x)>.91||Math.abs(labelPoint.y)>.85)return
  tag.hidden=false
  tag.style.left=(labelPoint.x+1)*50+'%';tag.style.top=(1-labelPoint.y)*50+'%'
  tag.textContent='好友 · '+fmtDist(d)
 }
 function location(){
  if(!latest)return null
  const {x,z,grade}=latest
  const h=latest.indoor?homes.find(h=>dist(h,latest)<50):null
  return {...(h?driveway(h):{x,z,grade}),name:'好友位置'}
 }
 window.addEventListener('pagehide',()=>{if(peer.phase!=='idle')peer.close()})
 return {update,project,show,handle,location,distance,get phase(){return peer.phase},get remote(){return latest},
  honk(){blip=performance.now()+188;if(peer.phase===online)send()}}
}
