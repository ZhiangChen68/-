import * as T from 'three'
import {computePath,snap,lookAhead,measure,nextTurn} from './network.js'
import {stations} from './roads.js'
import {homes,driveway,destinations} from './places.js'
import {btn,el,fmtDist,heading,icon,drawMap,mapScale} from './hud.js'
import {dist} from './physics.js'

// Every item can be a route target. Fast travel remains an explicit action.
export const places=[
 ...stations.map((s,i)=>({...s,key:'pad'+i,badge:String.fromCharCode(65+i),type:0})),
 ...destinations.map((s,i)=>({...s,key:'travel'+i,badge:String(i+1).padStart(2,'0'),type:1})),
 ...homes.map((s,i)=>({...driveway(s),name:s.name,key:'visit'+i,badge:icon('house'),type:2}))
]
const normal=p=>p.indoor?{...p,...driveway(homes[p.house])}:p

function arrows(scene){
 const m=new T.MeshBasicMaterial({color:0x63ffe1,side:T.DoubleSide,transparent:true,opacity:.83,depthWrite:false})
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1.06,0,.39,0,0,-.68,1.06,0,.39,1.06,0,.96,0,0,-.09,-1.06,0,.96],3))
 g.setIndex([0,1,4,0,4,5,1,2,3,1,3,4])
 const r=new T.InstancedMesh(g,m,18),tmp=new T.Object3D()
 r.frustumCulled=false;r.visible=false;scene.add(r)
 return (p,data)=>{
  r.visible=!!data&&p.kind!=='air'
  if(!r.visible)return
  const {path,progress}=data
  const spacing=p.kind==='foot'?6:10
  let count=0
  for(let i=0;i<18;i++){
   const s=(Math.ceil((progress.along+2.16)/spacing)+i)*spacing
   if(s>path.at(-1).s)break
   const q=lookAhead(path,progress.idx,s)
   const l=lookAhead(path,progress.idx,s+1.55)
   if(Math.hypot(q.x-p.x,q.z-p.z)<2.88)continue
   const right=p.kind==='car'?2.97:0
   tmp.position.set(q.x+Math.cos(q.angle)*right,q.y+.225,q.z-Math.sin(q.angle)*right)
   tmp.rotation.set(Math.atan2(l.y-q.y,1.55),q.angle,0,'YXZ')
   tmp.scale.setScalar(p.kind==='foot'?.55:1)
   tmp.updateMatrix();r.setMatrixAt(count++,tmp.matrix)
  }
  r.count=count;r.instanceMatrix.needsUpdate=true
 }
}

export function navigation(scene,notify){
 const routeArrows=arrows(scene)
 let active=null,preview=null,tab=0,tick=0,last=''
 const tip=el('navigationTip')
 function clear(p){
  active=preview=null;p.guide=null
  tip.hidden=true;routeArrows(p,null)
 }
 function make(p,target){
  const path=computePath(normal(p),target)
  if(!path)return null
  return {target,path,progress:{idx:0,along:0,distance:0,remain:path.at(-1).s},kind:p.kind}
 }
 function begin(p,t=preview?.target){
  if(!t)return false
  active=make(p,t);tick=0;last=''
  if(!active){notify('找不到可达路线，请改选附近的道路');return false}
  p.guide=active
  return true
 }
 function update(p,m,dt){
  if(!active||m||p.indoor){
   if(!tip.hidden)tip.hidden=true
   p.guide=null;routeArrows(p,null)
   return
  }
  tick-=dt
  if(tick<=0||p.guide!==active){
   tick=.096
   const {path,progress,target}=active
   const info=measure(path,p,progress.idx)
   const end=path.at(-1),range=p.kind==='foot'?5:p.kind==='air'?40:18
   if((dist(p,end)<range||path.length===1&&dist(p,end)<14)&&(p.kind==='air'||Math.abs(p.y-end.y)<3)){
    clear(p);notify('已到达 · '+target.name);return
   }
   if(active.kind!==p.kind||info.distance>(p.kind==='foot'?16:26)||path.length<2){
    active=make(p,target)
    if(!active){clear(p);return}
   }else active.progress=info
   const turn=nextTurn(active.path,p,active.progress)
   const cue=turn.turn==='掉头'?'请掉头':turn.turn==='飞往目标'?'飞往目标':fmtDist(turn.d)+' 后'+turn.turn
   const html='<b>'+turn.icon+'</b><span><strong>'+cue+'</strong><small>'+target.name+'　·　'+fmtDist(active.progress.remain)+'</small></span><i>×</i>'
   if(html!==last)tip.innerHTML=last=html
   tip.hidden=false
   p.guide=active
   routeArrows(p,active)
  }
 }
 function sheet(p,m){
  tab=0;preview=active?make(p,active.target):null
  return heading('PUJIANG　/　CITY MAP','城市地图')+
   '<div class="mapSheet"><div><canvas id="large" width="1060" height="1060" aria-label="点击地图选择导航地点"></canvas>'+
   '<div class="mapKey"><span>▲ 我的位置</span><span>A–H 换乘站</span><span>◆ 住所</span><span>··· 隧道</span></div></div>'+
   '<div class="mapSide"><div id="navChoice"></div><div class="mapTabs">'+
   ['换乘站','城市地标','住宅'].map((s,i)=>btn('mapTab'+i,s,'')).join('')+'</div>'+
   '<div class="routeList"></div><p class="muted">'+
   (m?'导航和直达会退出当前任务。':p.indoor?'导航会驾车离开车库。':p.kind==='air'?'飞行器沿直线导航。':'点地图选位置，或从列表选地点。')+
   '「直达」会立即传送。</p></div></div>'
 }
 function bind(root,p,m,index,ai){
  const canvas=el('large')
  const select=t=>{
   preview=make(p,t)
   paint()
  }
  function paint(){
   const t=preview?.target
   const list=root.querySelector('.routeList')
   const scroll=list.scrollTop
   el('navChoice').innerHTML=t?
    '<small>'+(p.kind==='air'?'直线距离':'道路距离')+'　'+fmtDist(preview.path.at(-1).s)+'</small><h3>'+t.name+'</h3><div>'+
    btn('navStart',active?.target===t?'继续导航':'开始导航','strong')+(active?btn('navEnd','结束导航'):btn('navClear','取消选点'))+'</div>':
    '<small>路线规划</small><h3>想去哪里？</h3><span>点选地点可预览路线和距离。</span>'
   for(const [i,v] of root.querySelectorAll('.mapTabs button').entries())v.setAttribute('aria-pressed',String(i===tab))
   list.innerHTML=places.filter(s=>s.type===tab).map(s=>'<div class="'+(t===s?'chosen':'')+'">'+
    '<button data-place="'+places.indexOf(s)+'"><b>'+s.badge+'</b><span>'+s.name+'</span><small>'+fmtDist(dist(normal(p),s))+'</small></button>'+
    btn(s.key,'直达','jump')+'</div>').join('')
   list.scrollTop=scroll
   drawMap(canvas,{...p,guide:preview},m,index,ai,true)
  }
  canvas.addEventListener('click',e=>{
   const a=canvas.getBoundingClientRect()
   const target={x:(e.clientX-a.left-a.width/2)*400/(a.width*mapScale),z:(e.clientY-a.top-a.height/2)*400/(a.height*mapScale)}
   const near=places.filter(s=>dist(s,target)<112).sort((a,b)=>dist(a,target)-dist(b,target))[0]
   if(near){tab=near.type;select(near);return}
   const q=snap(target)
   select({x:q.x,z:q.z,y:q.y,grade:q.edge.grade,name:'地图标记'})
  })
  root.querySelector('.mapSheet').addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.place!=null)select(places[Number(b.dataset.place)])
   const k=b.dataset.action
   if(k?.startsWith('mapTab')){
    tab=Number(k.at(-1));root.querySelector('.routeList').scrollTop=0;paint()
   }
   if(k==='navClear'){preview=null;paint()}
  })
  paint()
 }
 return {clear,begin,update,sheet,bind,get active(){return active},get preview(){return preview}}
}
