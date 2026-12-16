// Manual offer / answer signalling. This page never contacts a rendezvous,
// STUN or TURN server, and the connection has a single data channel.
export const protocol='pujiang-drive-v2'
const code=type=>type==='offer'?'PJ2-I.':'PJ2-R.'
export function encode(description){
 return code(description.type)+btoa(description.sdp)
}
export function decode(input,type){
 const fail=()=>{throw Error(type==='offer'?'请完整粘贴好友的邀请代码。':'请完整粘贴好友的应答代码。')}
 if(typeof input!=='string'||input.length>32768)fail()
 const text=input.replace(/\s/g,'')
 if(!text.startsWith(code(type)))fail()
 let sdp
 try{sdp=atob(text.slice(code(type).length))}catch{fail()}
 if(!sdp.startsWith('v=0')||!/^m=application [^\r\n]+webrtc-datachannel\s*$/m.test(sdp)||
    sdp.match(/^m=/gm)?.length!==1||!/^a=fingerprint:/m.test(sdp)||!/^a=candidate:/m.test(sdp))fail()
 return {sdp,type}
}
function candidates(pc){
 if(pc.iceGatheringState==='complete')return Promise.resolve()
 return new Promise(resolve=>{
  function done(){
   clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change)
   resolve()
  }
  function change(){if(pc.iceGatheringState==='complete'||pc.signalingState==='closed')done()}
  const timer=setTimeout(done,5000)
  pc.addEventListener('icegatheringstatechange',change)
 })
}
export function connector(onChange,onData){
 let pc=null,channel=null,timer
 let phase='idle',role='',output='',message=''
 function state(next,why=''){
  phase=next;message=why;onChange(next)
 }
 function close(reason=''){
  const dc=channel,peer=pc
  clearTimeout(timer)
  channel=pc=null
  output=role=''
  dc?.close();peer?.close()
  state('idle',reason)
 }
 const retry='未能建立直连。请检查是否在同一局域网，并让房主重新生成邀请。'
 function attach(peer,dc){
  if(peer!==pc||channel||dc.label!==protocol){dc.close();return}
  channel=dc
  const open=()=>{
   if(pc!==peer||phase==='online')return
   clearTimeout(timer);output='';state('online')
  }
  dc.onopen=open
  dc.onmessage=e=>{
   if(pc===peer&&typeof e.data==='string'&&e.data.length<2800)onData(e.data)
  }
  dc.onclose=()=>{if(pc===peer)close('好友已离开车队。')}
  dc.onerror=()=>{if(pc===peer)close(retry)}
  if(dc.readyState==='open')open()
 }
 function deadline(peer,ms,why){
  clearTimeout(timer)
  timer=setTimeout(()=>{if(pc===peer&&phase!=='online')close(why)},ms)
 }
 async function start(host,input=''){
  if(pc||phase!=='idle')return
  if(typeof RTCPeerConnection==='undefined'){state('idle','当前浏览器无法建立 WebRTC 连接。');return}
  let peer
  try{
   const invite=host?null:decode(input,'offer')
   role=host?'host':'guest'
   peer=pc=new RTCPeerConnection({iceServers:[]})
   state('collecting')
   peer.onconnectionstatechange=()=>{
    if(pc!==peer)return
    if(['failed','closed'].includes(peer.connectionState))close(retry)
    if(peer.connectionState==='disconnected'&&phase==='online'){
     clearTimeout(timer)
     timer=setTimeout(()=>{if(pc===peer&&peer.connectionState==='disconnected')close('连接已中断，可重新邀请好友。')},6500)
    }
   }
   if(host)attach(peer,peer.createDataChannel(protocol,{ordered:false,maxRetransmits:0}))
   else{
    peer.ondatachannel=e=>attach(peer,e.channel)
    await peer.setRemoteDescription(invite)
   }
   await peer.setLocalDescription(host?await peer.createOffer():await peer.createAnswer())
   await candidates(peer)
   if(pc!==peer||phase==='online')return
   if(!/^a=candidate:/m.test(peer.localDescription.sdp))throw Error('没有可用的本地网络地址。请检查设备网络或浏览器的局域网权限。')
   output=encode(peer.localDescription)
   deadline(peer,300000,'邀请已过期，请重新发起连接。')
   state(host?'invite':'reply')
  }catch(e){
   if(pc===peer||!pc&&!peer)close(e.name==='Error'?e.message:retry)
  }
 }
 async function finish(input){
  if(phase!=='invite'||!pc)return
  let answer
  try{answer=decode(input,'answer')}catch(e){state('invite',e.message);return}
  const peer=pc
  try{
   state('linking')
   deadline(peer,25000,retry)
   await peer.setRemoteDescription(answer)
  }catch{if(pc===peer)close('应答代码和邀请不匹配。请重新发起连接。')}
 }
 function send(packet){
  if(channel?.readyState!=='open'||channel.bufferedAmount>10000)return
  try{channel.send(packet)}catch{close('连接已中断。')}
 }
 return {start,finish,close,send,get phase(){return phase},get role(){return role},get output(){return output},get message(){return message}}
}
