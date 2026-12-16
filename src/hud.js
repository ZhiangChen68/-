import {stations,bridges,overBridge} from './roads.js'
import {homes,driveway} from './places.js'
import {grades,channel,decks,outer} from './region.js'
import {dist,clamp,swapStation} from './physics.js'
import {samples,entryX,raceway,center} from './circuit.js'
import {chrono} from './motorsport.js'
import {jobHint} from './jobs.js'
import {missions} from './routes.js'
export const el=id=>document.getElementById(id)
const paths={
 group:'M13 8A4 4 0 1 1 5 8A4 4 0 1 1 13 8ZM2 21V19A7 5 0 0 1 16 19V21M16 4A4 4 0 0 1 16 12M18 15Q22 16 22 20V21',
 house:'M2 11L12 3L22 11M5 9V21H19V9M9 21V14H15V21',
 camera:'M2 7H7L9 4H15L17 7H22V20H2ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13ZM18 10H19',
 hub:'M3 21V9H9V4H15V12H21V21ZM9 9V21M15 12V21M12 8V9M12 13V14M12 17V18M6 12V13M6 17V18M18 16V17',
 briefcase:'M3 7H21V20H3ZM8 7V4H16V7M3 11Q12 16 21 11M12 12V15',
 wheel:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM2 11Q12 7 22 11M12 12V22M3 12Q10 13 10 21M21 12Q14 13 14 21',
 ledger:'M4 4H20V21L16 18 12 21 8 18 4 21ZM8 9H16M8 13H13',
 sun:'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.5 6.5M17.5 17.5L19 19M5 19L6.5 17.5M17.5 6.5L19 5M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12Z',
 moon:'M20.8 14A9 9 0 0 1 10 3.2A9 9 0 1 0 20.8 14ZM17 3V8M14.5 5.5H19.5',
 dawn:'M2 17H22M5 21H19M7 17A5 5 0 0 1 17 17M12 8V2M9.5 4.5L12 2L14.5 4.5M3.5 9.5L5 11M19 11L20.5 9.5',
 dusk:'M2 17H22M5 21H19M7 17A5 5 0 0 1 17 17M12 2V8M9.5 5.5L12 8L14.5 5.5M3.5 9.5L5 11M19 11L20.5 9.5',
 cloudy:'M6 18A4.5 4.5 0 0 1 6.3 9A6.4 6.4 0 0 1 18.6 10A4 4 0 1 1 18.5 18Z',
 drizzle:'M5 15A4 4 0 0 1 6 7.5A6 6 0 0 1 18 8A3.8 3.8 0 0 1 19 15.5M10 14L8 18M16 16L14 20',
 rain:'M5 15A4 4 0 0 1 6 7.5A6 6 0 0 1 18 8A3.8 3.8 0 0 1 19 15.5M9 13L6 19M14 13L10 21M17 16L14 22',
 fog:'M4 12A4 4 0 0 1 7 6A6 6 0 0 1 18 8A4 4 0 0 1 21 12M7 12H17M2 16H20M6 20H22',
 auto:'M4 11A8 8 0 0 1 17.7 6.3L20 9M20 4V9H15M20 13A8 8 0 0 1 6.3 17.7L4 15M4 20V15H9',
 low:'M12 6Q21 6 22 12Q21 18 12 18Q9 12 12 6ZM2 10L7 7M2 15L7 12M2 20L7 17',
 high:'M12 6Q21 6 22 12Q21 18 12 18Q9 12 12 6ZM2 7H7M2 12H7M2 17H7',
 wipe:'M2 7Q12 2 22 7L18 18Q12 16 6 18ZM12 18L6 9',
 flag:'M5 21V4M5 5C9 -1 14 10 20 4V15C14 21 10 10 5 16',
 map:'M3 5L9 2 15 5 21 2V19L15 22 9 19 3 22ZM9 2V19M15 5V22',
 mute:'M11 3V21L5 15H2V9H5ZM16 9L22 15M22 9L16 15',
 sound:'M11 3V21L5 15H2V9H5ZM15 8Q19 12 15 16M18 4Q26 12 18 20',
 pause:'M6 4H9V20H6ZM15 4H18V20H15Z',close:'M5 5L19 19M19 5L5 19',
 location:'M20 10C20 16 12 22 12 22S4 16 4 10A8 8 0 0 1 20 10ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10Z',
 car:'M3 12L6 6H18L21 12V18H3ZM3 12H21M6 18V20M18 18V20M6 15H8M16 15H18',
 air:'M12 2L13 3V9L21 14V16L13 14V19L16 21V22L12 21L8 22V21L11 19V14L3 16V14L11 9V3Z'
}
export const icon=id=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>'
for(const a of document.querySelectorAll('[data-icon]'))a.innerHTML=icon(a.dataset.icon)
export const btn=(id,label,cls='soft')=>'<button class="'+cls+'" data-action="'+id+'">'+label+'</button>'
export const heading=(s,t)=>'<span class="label">'+s+'</span><h2>'+t+'</h2>'
export const key=t=>'<kbd>'+t+'</kbd>'
export const fmtDist=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'
export function zone(p){
 if(p.grade)return grades[p.grade].name
 if(raceway(p.x,p.z))return '浦江国际赛车场'
 if(p.x< -1998&&p.z< -1800)return '西北赛区'
 if(overBridge(p.x,p.z)&&p.y>1)return p.z>500?'南浦大桥':p.z< -500?'北滨大桥':'浦江大桥'
 if(channel(p.x,p.z))return '长江南支'
 if(Math.abs(p.x)<210)return '黄浦江'
 if(p.z< -2200&&p.x>0)return '崇明生态岛'
 if(p.z>2000&&p.x<0)return p.z<2480&&p.x> -2150?'武康路':'徐汇滨江'
 if(p.x>2030||p.x>0&&p.z>2000)return p.z>1400?'东港码头':'浦东外环'
 if(p.x< -2020)return p.z>740?'南浦立交':'虹桥机场'
 if(p.x<0)return p.x< -745?'静安街区':p.z< -550?'北外滩':p.z>820?'滨江公园':'外滩大道'
 return p.z<0?(p.x>1100?'浦东新区':'陆家嘴'):p.x>700?'东港新区':'滨江东路'
}
const color='#74ffe1',orange='#ffbf67',pi=Math.PI,tau=pi*2
function line(c,x,y,u,v,col,w=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function text(c,s,x,y,f,col='white'){
 c.font=f+' Arial,"Microsoft YaHei UI",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)
}
function arc(c,r,a,b,col,w){
 c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
function disk(c,x,y,r,col){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function dial(p){
 const c=el('meter').getContext('2d'),air=p.kind==='air',sp=Math.round(Math.hypot(p.speed,p.strafe)*3.6)
 c.clearRect(0,0,600,544);c.save();c.translate(300,275);c.scale(2,2)
 const start=pi*.77,end=pi*2.23,gear=p.gear
 const amt=air?sp/220:sp/260,value=air?amt:p.rpm/10000
 const g=c.createRadialGradient(0,0,30,0,0,134)
 g.addColorStop(0,'rgba(5,18,34,.82)');g.addColorStop(.72,'rgba(7,20,39,.6)');g.addColorStop(1,'rgba(7,20,39,0)')
 disk(c,0,0,135,g)
 arc(c,107,start,end,'#eaffff50',6)
 arc(c,107,start,start+Math.max(.014,value)*(end-start),p.boost?orange:color,6)
 for(let j=0;j<=40;j++){
  let a=start+j*(end-start)/40
  let r=j%5?98:93
  line(c,Math.cos(a)*r,Math.sin(a)*r,101*Math.cos(a),101*Math.sin(a),j>33?'#ff945d':j%5?'#ffffff8f':'white',j%5?1.25:2.1)
  if(!air&&j%4===0)text(c,j/4,Math.cos(a)*81,Math.sin(a)*81,'bold 11px',j>33?'#ff9d74':'#dae3eb')
 }
 text(c,air?'EV   /   X4':p.car.code,0,-49,'italic bold 13px',color)
 c.save();c.scale(.87,1);text(c,String(sp).padStart(3,'0'),0,-3,'italic 900 79px');c.restore()
 text(c,'KM/H',air?0:-12,44,'italic bold 14px','#ecf4f8')
 if(!air){c.fillStyle='#79f3dc';c.beginPath();c.roundRect(19,32,24,23,6);c.fill();text(c,gear,31,45,'italic 900 16px','#0e1a2a')}
 if(air)text(c,'ALT  '+Math.round(p.y)+' m',0,78,'bold 20px',color)
 else{
  text(c,p.boost?'BOOST':p.car.ev?'POWER':'N₂O',0,82,'italic bold 14px',p.boost?orange:color)
  c.transform(1,0,-.31,1,0,0)
  for(let j=0;j<18;j++){c.fillStyle=j/18<p.charge?(p.boost?orange:color):'#ffffff40';c.fillRect(j*8-40,98,6,6)}
 }
 c.restore()
}
function compass(p){
 const c=el('compass').getContext('2d')
 c.clearRect(0,0,600,82);c.save();c.translate(300,0)
 const heading=(-p.yaw*180/pi%360+360)%360
 for(let i=Math.floor(heading/5)-12;i<heading/5+12;i++){
  const u=(i*5-heading)*5.05
  c.globalAlpha=Math.min(1,(306-Math.abs(u))/85)*.9
  if(i%9===0)text(c,['N','NE','E','SE','S','SW','W','NW'][((i/9)%8+8)%8],u,26,'bold 25px')
  else line(c,u,22,u,i%3?31:41,'white',2.3)
 }
 c.globalAlpha=1;c.fillStyle=color;c.beginPath();c.moveTo(0,44);c.lineTo(-8,61);c.lineTo(8,61);c.fill();c.restore()
}
function tag(c,x,y,k,col,r){
 disk(c,x,y,r+1.5,'#0b1929');disk(c,x,y,r,col)
 text(c,k,x,y+.8,'bold '+Math.round(r*1.28)+'px','#12253b')
}
export const mapScale=.049
let cityPlan
export function makePlan(blocks){
 cityPlan=document.createElement('canvas');cityPlan.width=cityPlan.height=2048
 const c=cityPlan.getContext('2d')
 c.translate(1024,1024);c.scale(.25,.25)
 c.fillStyle='#233f45';c.fillRect(210,-3870,3660,1600)
 c.fillStyle='#2d4353';c.fillRect(-3400,-1650,115,2240);c.fillRect(-2900,-1510,310,2000)
 c.fillStyle='#49656c';c.fillRect(-3336,-1630,13,2190)
 for(const b of blocks){
  if(b.b>25||b.h<4||b.r-b.l<9||b.t-b.f<9||Math.abs(b.r)<207)continue
  c.fillStyle=b.h>100?'#476278':b.h>40?'#394e64':'#2d4257'
  c.fillRect(b.l,b.f,b.r-b.l,b.t-b.f)
 }
 for(let s of [-1,1]){
  c.fillStyle='#2a5853';c.fillRect(s>0?211:-245,-3840,34,7680)
 }
}
export function drawMap(canvas,p,m,index,ai,large=false,rect=false){
 const c=canvas.getContext('2d'),size=canvas.width
 c.save();c.clearRect(0,0,size,size);c.translate(size/2,size/2)
 c.scale(size/400,size/400)
 const scale=large?mapScale:m?.track?.342:.445,centerX=large?0:p.x,centerZ=large?0:p.z
 const f=(a,b)=>[(a-centerX)*scale,(b-centerZ)*scale]
 if(!large&&!rect){c.beginPath();c.arc(0,0,181,0,tau);c.clip()}
 if(!large)c.rotate(p.yaw)
 c.fillStyle=large?'#192b3f':'#0d1b2ef2';c.fillRect(-300,-300,600,600)
 const str=large?1.75:10
 if(cityPlan)c.drawImage(cityPlan,...f(-4096,-4096),8192*scale,8192*scale)
 c.fillStyle='#23566a';c.fillRect(...f(-210,-4800),420*scale,9600*scale)
 c.fillRect(...f(210,-2270),3820*scale,160*scale)
 c.fillRect(...f(2100,3690),1740*scale,460*scale)
 for(let a of [-1,1]){
  line(c,...f(a*210,-3880),...f(a*210,3880),'#4c98a6',large?1.4:3.2)
  for(let k=0;k<=7;k++){
   const px=(264+k*240)*a
   line(c,...f(px,-1944),...f(px,1944),k===0?'#bed3dc':'#808ea3',str)
  }
  for(let z=-1920;z<=1920;z+=240)line(c,...f(211*a,z),...f(1954*a,z),'#8492a6',str)
 }
 for(let z of bridges){
  line(c,...f(-716,z),...f(716,z),'#192738',str+4)
  line(c,...f(-716,z),...f(716,z),'#f4ddbd',str+1)
 }
 if(large||Math.abs(p.x)>1180||Math.abs(p.z)>1180){
  c.save();c.lineCap='round';c.lineJoin='round'
  for(const a of outer){
   if(!large&&(Math.max(a.x,a.u)<p.x-700||Math.min(a.x,a.u)>p.x+700||Math.max(a.z,a.v)<p.z-700||Math.min(a.z,a.v)>p.z+700))continue
   line(c,...f(a.x,a.z),...f(a.u,a.v),'#758a9c',large?1.35:str)
  }
  for(const a of decks){
   c.beginPath()
   a.pts.forEach((b,i)=>{if(!i)c.moveTo(...f(b.x,b.z));else if(i%3===0||b===a.pts.at(-1))c.lineTo(...f(b.x,b.z))})
   c.strokeStyle='#122738';c.lineWidth=str+(large?1.4:5);c.stroke()
   if(a.id==='tunnel')c.setLineDash(large?[3,1.8]:[14,6])
   c.strokeStyle=a.id==='tunnel'?'#a5edff':'#ebc498';c.lineWidth=str+(large?.33:1);c.stroke()
   c.setLineDash([])
  }
  c.restore()
 }
 if(large||p.x<-1440&&p.z<-1350){
  line(c,...f(-1944,-1920),...f(entryX,-1920),'#859799',str)
  line(c,...f(entryX,-1920),...f(entryX,center.z+550),'#859799',str)
  c.beginPath()
  for(let j=0;j<samples.length;j+=7){
   const a=samples[j],q=f(a.x,a.z)
   if(!j)c.moveTo(...q);else c.lineTo(...q)
  }
  c.closePath();c.strokeStyle='#778ea4';c.lineWidth=large?4:15;c.lineJoin='round';c.stroke()
  c.strokeStyle=m?.track?orange:'#caf6f5';c.lineWidth=large?2:5;c.stroke()
  const zero=f(center.x,center.z+550)
  c.fillStyle='#feffff';c.fillRect(zero[0]-2.2,zero[1]-10,4.4,20)
  if(large)text(c,'赛车场',...f(center.x,center.z),'bold 11px','#defeea')
  if(m?.track)for(const bot of m.bots)if(!bot.finished)disk(c,...f(bot.x,bot.z),large?2:6.25,'#ff6147')
   }
 if(m?.duel)disk(c,...f(-260,p.z+(m.lead||0)),6,'#3497ff')
 const route=p.guide
 if(route){
  const {path,progress}=route
  c.beginPath();c.moveTo(...f(p.x,p.z))
  for(let i=progress.idx+1;i<path.length;i++)c.lineTo(...f(path[i].x,path[i].z))
  c.lineJoin='round';c.lineCap='round';c.strokeStyle='#134458';c.lineWidth=large?5:13;c.stroke()
  c.strokeStyle='#4ff8cb';c.lineWidth=large?2.7:7;c.stroke()
 }
 if(m&&!m.track&&!route){
  c.beginPath();c.moveTo(...f(p.x,p.z));for(const v of m.points.slice(index))c.lineTo(...f(v.x,v.z))
  c.strokeStyle=orange;c.lineJoin='round';c.lineWidth=large?2:6;c.stroke()
  for(let j=index;j<m.points.length;j++)disk(c,...f(m.points[j].x,m.points[j].z),j===index?7:3.4,orange)
 }
 if(!large){
  for(let a of ai)disk(c,...f(a.x,a.z),3.9,'#e6edff')
  c.rotate(-p.yaw)
 }else{
  text(c,'浦西',...f(-1120,-1230),'bold 14px','#d4e1ee')
  text(c,'浦东',...f(1160,890),'bold 14px','#d4e1ee')
  text(c,'N',185,-187,'bold 10px')
  for(const [name,x,z] of [['虹桥机场',-2830,-785],['崇明岛',1610,-3280],['武康路',-1390,2080],['隧道',0,2860],['东港',2930,3190],['南浦立交',-2780,1460]]){
   text(c,name,...f(x,z),'bold 9px','#d4e9ee')
  }
  text(c,'滨江公园',...f(-897,1510),'bold 11px','#d4e6dd');text(c,'陆家嘴',...f(983,-727),'bold 11px','#dbdded')
 }
 function point(x,z){
  const [u,v]=f(x,z)
  return large?[u,v]:[u*Math.cos(p.yaw)-v*Math.sin(p.yaw),v*Math.cos(p.yaw)+u*Math.sin(p.yaw)]
 }
 if(!m)for(let j=0;j<missions.length;j++){
  let a=missions[j],u=point(a.start[0],a.start[1])
  if(j===5)u[0]+=large?19:39
  if(!large)tag(c,...u,j+1,orange,13)
 }
 for(const [j,o] of stations.entries())tag(c,...point(o.x,o.z),large?String.fromCharCode(65+j):'H',color,large?7.2:16)
 for(const h of homes){
  const a=driveway(h),q=point(a.x,a.z)
  c.save();c.translate(...q);c.rotate(pi*.25)
  const n=large?7.3:16
  c.fillStyle=h.finish;c.fillRect(-n/2,-n/2,n,n);c.restore()
 }
 if(route){
  const a=route.path.at(-1),q=point(a.x,a.z)
  disk(c,...q,large?7.8:16,'#123141')
  disk(c,...q,large?6.1:13.5,'#e8fff6')
  disk(c,...q,large?3.58:8.1,'#00c299')
 }
 if(p.partner)tag(c,...point(p.partner.x,p.partner.z),'友','#d0adff',large?9:16)
 if(p.parked)tag(c,...point(p.parked.x,p.parked.z),'P','#ffbd64',large?8:13)
 c.save();let pos=point(p.x,p.z)
 if(!large&&!rect){arc(c,178,0,tau,'#ffffff85',5);arc(c,171,0,tau,'#1420329a',5)}
 c.translate(...pos);if(large){c.rotate(-p.yaw);c.scale(.52,.52)}
 c.beginPath();c.moveTo(0,-22);c.lineTo(-15,18);c.lineTo(0,10);c.lineTo(15,18);c.closePath()
 c.strokeStyle='#0f2034';c.lineWidth=6;c.stroke();c.fillStyle='#ffffff';c.fill();c.restore()
 if(!large){const u=point(p.x,p.z-354);disk(c,...u,17,'#182739');text(c,'N',u[0],u[1]+1,'bold 21px')}
 c.restore()
}
const toHTML=(id,v)=>{if(el(id)._markup!==v){el(id).innerHTML=v;el(id)._markup=v}}
const ctrl=(k,l,id='')=>'<span class="ctrl">'+(id?btn(id,key(k)+l,''):key(k)+l)+'</span>'
export function hud(p,m,index,clock,score,ai,station,nearest,tagPos,selectedCar,homeCall=''){
 const gt=el('hud').classList.contains('gt')
 if(!gt){dial(p);compass(p)}
 if(el('hud').classList.contains('onboard')){
  const [km,,gear,charge]=el('seatReadout').children
  const speed=String(Math.round(Math.abs(p.speed)*3.6))
  if(km.textContent!==speed)km.textContent=speed
  if(gear.textContent!==String(p.gear))gear.textContent=p.gear
  charge.style.transform='scaleX('+p.charge+')'
  charge.style.backgroundColor=p.boost?'#ffa34d':'#82ead5'
 }
 drawMap(el('radar'),p,m,index,ai,false,el('hud').classList.contains('dashboardMap'))
 toHTML('location',icon('location')+zone(p))
 const air=p.kind==='air'
 toHTML('keys',ctrl('WASD',air?'飞行':'驾驶')+ctrl('Space',air?'上升':'手刹')+(air?ctrl('X','下降')+ctrl('Q F','平移'):'')+ctrl('Shift','加速')+ctrl('C',air?'视角':p.car.id==='gt'?'GT 座舱':'驾驶舱','cam')+(m?ctrl('R','重试','retry'):(air?'':ctrl('Q','下车','walk'))+ctrl('E','换乘','swap')))
 let v=''
 if(m)v=m.points[index]?.transfer&&station===0?btn('swap',key('E')+' 换乘 EV-X4',''):''
 else if(raceway(p.x,p.z)&&p.kind==='car'&&Math.abs(p.speed)<2)v=btn('club',key('Enter')+' 赛事中心','')
 else if(station>=0)v=btn('swap',key('E')+' '+stations[station].name+' · 换乘'+(air?selectedCar.name:'飞行器'),'')
 else if(nearest>=0)v=btn('enter'+nearest,key('Enter')+' '+missions[nearest].name,'')
 else if(air&&p.landed)v=btn('lift',key('Space')+' 垂直起飞','')
 toHTML('call',homeCall||v)
 el('racebox').hidden=!m
 el('racebox').classList.toggle('jobs',m?.job!=null)
 el('racebox').classList.toggle('club',!!m?.track)
 el('hud').classList.toggle('onTrack',!!m?.track)
 el('standings').hidden=!m?.bots?.length
 if(m?.track){
  if(m.bots.length){
   const all=[...m.bots,{me:true,spec:p.car,progress:m.progress}]
   all.sort((a,b)=>b.progress-a.progress)
   toHTML('standings',all.map((v,i)=>'<div class="'+(v.me?'me':'')+'"><b>'+(i+1)+'</b><span>'+v.spec.code+'</span><strong>'+
    (v.me?'我':v.finished?'完赛':Math.round(Math.abs(m.progress-v.progress))+' m')+'</strong></div>').join(''))
  }
  const goal=Math.round(m.advice*3.6)
  const hint=m.wrong?'<span class="warning">逆向行驶 · 请调头</span>':
   p.speed>m.advice+1.2?'<span class="warning">S 制动　建议 '+goal+' km/h</span>':
   m.discipline===2?'按住空格配合转向　×'+Math.min(4,1+.27*m.combo).toFixed(1):
   m.go>0?'出发！':Math.abs(m.curve)>.0019?(m.curve>0?'前方右弯　▶':'◀　前方左弯'):'直道加速'
  const lead=m.discipline===0?'第 '+m.position+' / 6 名':m.discipline===2?Math.floor(m.drift+m.chain)+' 分':'单圈计时'
  const title=!m.started?'按 W 准备发车':m.countdown>0?'<span class="countdown">'+Math.ceil(m.countdown)+'</span>保持油门':lead
  toHTML('racebox',title+'<em>'+chrono(clock)+'</em><i>第 '+m.lap+' / '+m.laps+' 圈　'+(!m.started?m.name:m.countdown>0?'绿灯起跑':hint)+'</i>')
 }else if(m?.job!=null){
  const remaining=Math.max(0,m.limit-clock)
  toHTML('racebox',m.name+'　'+(index+1)+' / '+m.points.length+'<em class="'+(remaining<12?'urgent':'')+'">剩余 '+remaining.toFixed(1)+' s</em><i>'+(clock?jobHint(m,index,p):air?'按 W 或空格开始 · '+m.brief:'按 W 开始 · '+m.brief)+'</i>')
 }else if(m)toHTML('racebox',m.name+'　'+Math.min(index+1,m.points.length)+' / '+m.points.length+'<em>'+m.fmt(m.id===1?score:clock)+'</em><i>'+(clock===0?(m.landing?'按住空格起飞，升至 75 米':air?'按 W 或空格开始':'按 W 开始'):m.landing&&index===2?'落在 H 区内 · X 下降':m.air?'目标高度 '+Math.round(m.points[index].y)+' m':m.brief)+'</i>')
 const way=el('way')
 way.hidden=!tagPos
 if(tagPos){
  way.style.left=tagPos.x+'px';way.style.top=(gt?Math.min(innerHeight*.37,tagPos.y):tagPos.y)+'px';way.style.color=m?orange:color
  toHTML('way','<b>'+tagPos.title+'</b><i></i>')
 }
}
