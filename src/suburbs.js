import * as T from 'three'
import {batch,sign,strip,flatRoad,pavement} from './scenery.js'
import {outer,outsideRoad,nearbyDecks} from './region.js'
import {stations} from './roads.js'
import {homes} from './places.js'

const {PI,cos,sin,abs,hypot,round}=Math
const sides=[-1,1]
function rng(n){
 return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296
}
function grove(b,solid,rnd){
 const colors=[0x597834,0x568248,0x809e42,0x698838,0x275c41,0x528151]
 return (x,z,h=9,autumn=false)=>{
  const d=h/8
  b.post(x,h*.322,z,.222*d,h*.67,0x705443)
  for(const k of sides){
   b.rod([x,h*.26,z],[x+k*d*1.29,h*.715,z+k*d*.86],.219*d,0x74513c)
   const c=autumn?[0xb46b2d,0xd5993e,0x849041,0xab7a37][rnd()*4|0]:colors[rnd()*colors.length|0]
   b.add('leaf',x+k*d,h*(.65+rnd()*.15),z+(rnd()-.5)*2*d,4.21*d,4.37*d,4.613*d,c,rnd()*PI)
  }
  solid(x,z,.44*d,.44*d,h*.77)
 }
}
function airport(root,solid,u){
 const b=batch(root),{box,post,add,rod}=b
 const white=0xf2f1e6,wall=0x51718b,steel=0x778696,orange=0xffb931
 // East terminal, a wave canopy and a double-height glazed arrivals hall.
 const x=-2650,z=-480
 box(x,13.5,z,132,27,775,wall);solid(x,z,132,775,28)
 box(x,29,z,141,5,780,0xb2c3cf)
 box(x+67.33,11.4,z,1.15,.79,771,white)
 for(let i=-32;i<=32;i++){
  const zz=z+i*12
  box(x+66.44,13,zz,.61,26.1,.67,white)
  for(let k=0;k<6;k++)box(x+66.12,k*4.49,zz,.12,.18,12,0xc9dfed)
  if(i%4===0){
   rod([x+75,0,zz],[x+80,32,zz],.93,white)
   rod([x+80,32,zz],[x+92,35,zz],.39,steel)
   box(x+64,4.57,zz,14,9.1,23,0x315165)
   box(x+71.1,8.52,zz,.78,.28,21,0x85ffec,0,true)
   box(x+75,10.88,zz,22,.54,44,0xb7c0c7)
  }
 }
 const panels=new T.MeshLambertMaterial({color:0xd1dbe3,side:T.DoubleSide})
 for(let i=-8;i<8;i++){
  const spans=Array.from({length:13},(_,j)=>{
   const dz=z+i*48+j*4,h=32.7+3*sin(j*PI/12)
   return [[x-78,h-3.5,dz],[x+7,h,dz],[x+91,h+2,dz]]
  })
  strip(root,spans,panels)
  for(let j=0;j<12;j++)rod(spans[j][2],spans[j+1][2],.73,white)
 }
 sign(root,x+68,20,z,96,12,PI/2,'上海虹桥   HONGQIAO    T2','#2d4b64','#f3ffff',94)
 box(x+101,3,z-93,16,6,6,0x234255)
 sign(root,x+109.11,3,z-93,5.82,5.52,PI/2,'T2','#184260','#85ffde',112)
 solid(x+101,z-93,16,6,6)
 // Control tower and airside hangars, separated from both taxiways.
 const tx=-2538,tz=-1054
 post(tx,42,tz,7.2,84,white);solid(tx,tz,16,16,91)
 for(const [h,r,t,c] of [[74,12,5,steel],[79,15,4,0x98a6b1],[84,14,7,0x27516e],[88,16,1,0x64edff],[89,16,1.4,white],[96,.33,14,steel],[103,.74,1.4,0xff3e35]])post(tx,h,tz,r,t,c,h===88||h===103)
 for(const zz of [-1280,-1020,126,344]){
  const xx=-2684
  box(xx,12,zz,126,24,120,white);solid(xx,zz,126,120,25)
  box(xx-63.12,10,zz,.41,19.4,94,0x526a77)
  box(xx,24,zz,130,1.4,124,0x778998)
  for(let j=-5;j<=5;j++)box(xx-63.42,10,zz+j*9,.53,19,1,white)
 }
 const runway=-3330
 box(runway,-.056,-535,96,.127,2210,0x474b51)
 box(-3120,-.059,-480,42,.121,1920,0x4e5159)
 for(const zz of [-1410,-480,463]){
  box(-3074,-.053,zz,461,.127,39,0x52565b)
  box(-3074,.019,zz,429,.014,.19,0xf5c054)
 }
 for(let j=0;j<70;j++){
  const zz=j*31-1604
  box(runway,.031,zz,1,.024,17,white)
  for(const k of sides){
   post(runway+k*44,.168,zz,.398,.19,j>61?0xff723d:0xf6feff,true)
   post(-3120+k*19,.13,zz,.278,.2,0x288eff,true)
   if(j<3||j>=67)box(runway+k*20,.029,zz,21,.018,2,white)
  }
 }
 for(const k of sides){
  box(runway+40*k,.023,-535,.54,.026,2202,white)
  for(let n=0;n<6;n++)for(const zz of [410,-1500])box(runway+k*(6+5.22*n),.021,zz,2.71,.019,36,white)
 }
 for(const [zz,txt,rot] of [[340,'36',-PI/2],[-1420,'18',PI/2]]){
  const s=sign(root,runway,.033,zz,31,39,0,txt,'#474b51','#ffffff',147)
  s.rotation.x=rot;if(rot>0)s.rotation.y=PI
 }
 // Parked original short-haul jets. Local fuselage axis is east-west.
 for(let i=-3;i<=3;i++){
  const px=-2771,zz=z+99*i
  const stripe=[0x218095,0xe3523e,0x263c7a][(i+3)%3]
  add('jet',px,4.57,zz,52,5.76,5.61,white)
  add('jet',px,4.18,zz,49,1.21,5.69,stripe)
  add('jet',px+21.16,5.45,zz,5.64,1.08,3.24,0x1a374d)
  box(px-19.5,9,zz,4.94,9.72,.67,stripe,0,false,.45)
  for(const k of sides){
   box(px-2,3.65,zz+k*10.21,6.61,.62,24,white,-k*.416)
   box(px-6.67,4.39,zz+k*21.15,2.7,1.73,.34,stripe)
   box(px-18.45,5.57,zz+k*3.31,3.83,.34,8.41,white,-k*.35)
   add('jet',px+2.07,2.35,zz+k*7.8,6.63,2.93,2.92,stripe)
   add('jet',px+4.58,2.35,zz+k*7.8,1.78,2.35,2.33,0x162939)
   post(px-3,.98,zz+k*3,.205,2.07,0x75828a)
   post(px+16,.98,zz,.22,2.3,0x75828a)
   for(let j=0;j<19;j++){
    const a=(j-9)*1.68
    add('jet',px+a,5.184,zz+k*2.783*Math.sqrt(1-a*a/676),.7,.62,.22,0x183149)
   }
   box(px-6.73,5.33,zz+21.3*k,.49,.48,.39,k===1?0x45ffcc:0xff4432,0,true)
  }
  box(px+36,5.4,zz+4.45,38,4,4.8,0x9faeba,.154)
  solid(px,zz,49,6,7);solid(px-2,zz,12,37,5)
  solid(px+34,zz+4,34,4.5,4.7,3)
 }
 b.bake()
}
function residences(root,solid){
 const rnd=rng(297),b=batch(root),{box,post}=b,tree=grove(b,solid,rnd)
 for(const [id,h] of homes.entries()){
  const {x,z,finish:c}=h
  const wall=[0xb26752,0x273b54,0xe4dbc4][id],frame=[0xf2daba,0x809aac,0x693e22][id]
  const floors=[5,23,2][id]
  box(x,2.79,z-14,47,5.6,28,0x393d41)
  box(x,5.9,z-12.2,48.3,.75,32.6,frame)
  solid(x,z-14,47,28,6+3.5*floors)
  box(x,6+1.75*floors,z-14,46,floors*3.5,27.5,wall)
  for(let i=0;i<floors;i++){
   const py=6+i*3.5
   box(x,py+3.41,z-14,47.4,.29,29.72,frame)
   for(let j=-5;j<=5;j++){
    const lit=rnd()<.14
    box(x+j*4,py+1.8,z-.16,3.02,id===1?3.12:2.34,.53,lit?0xf6d393:0x38536a,0,lit)
    box(x+j*4,py+1.8,z+.19,.105,3.19,.2,frame)
    if(id===0){
     box(x+j*4,py+.42,z+.51,3.53,.16,1.27,frame)
     box(x+j*4,py+1.46,z+1.12,3.64,.126,.108,0x573e31)
     for(let j1=-4;j1<=4;j1++)box(x+j*4+j1*.391,py+.93,z+1.12,.061,1.04,.057,0x573e31)
    }
   }
  }
  if(id===2)for(const k of sides)box(x,15,z-14+7.8*k,49,.59,16.81,0x495456,0,false,0,k*.248)
  if(id===1)for(const k of sides)box(x+k*23.29,45,z,1,83,.72,c,0,true)
  for(const k of sides){
   box(x+7.8*k,2.7,z+1.59,1.16,5.36,3.65,wall)
   box(x+7.8*k,2.81,z+3.43,.64,4.89,.067,c,0,true)
   box(x+15*k,2.59,z+.2,11,4.83,.83,0x405561)
   for(let j=-3;j<=3;j++)box(x+15*k+j*1.59,2.66,z+.67,.128,5.16,.22,frame)
   solid(x+7.8*k,z+1.59,1.18,3.75,5.36)
   for(let j=0;j<4;j++)tree(x+(17+j*.85)*k,z+6+9.34*j,7.4+rnd()*4,id===0)
   for(let j=0;j<10;j++){
    post(x+k*10.84,.38,z+4.2*j+2,.123,.79,0x484340)
    post(x+k*10.84,.79,z+4.2*j+2,.139,.19,c,true)
   }
  }
  box(x,2,z+.073,13.97,4.21,.18,0x233041)
  for(let i=0;i<12;i++)box(x,i*.333+.21,z+.2,13.56,.27,.23,0x3f525e)
  sign(root,x,4.89,z+.37,12.93,1.28,0,h.name+'　/　PRIVATE GARAGE','#172339',c,92)
  box(x,-.012,z+21.2,24,.06,42.4,0x777c81)
  for(const k of sides)box(x+9.27*k,.026,z+21.4,.16,.013,41.63,c,0,true)
  const ring=new T.Mesh(new T.RingGeometry(6.8,7.075,64),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}))
  ring.rotation.x=-PI/2;ring.position.set(x,.041,z+22);root.add(ring)
  const s=sign(root,x,.042,z+22,5.79,3.63,0,'P  0'+(id+1),'#253649',c,108)
  s.rotation.x=-PI/2
 }
 b.bake()
}
function wukang(root,solid){
 const rnd=rng(209),b=batch(root),{box,rod,post}=b,tree=grove(b,solid,rnd)
 const cream=0xead7b7,brick=0xad573a,black=0x273942,coffee=0x5a3c32
 const py=2179.8
 // Curved wedge at the intersection of Wukang and the diagonal avenue.
 const outline=[[-1440,py],[-1349,py]]
 for(let i=1;i<=14;i++){
  const a=-PI/2+2.776*i/14
  outline.push([-1349+5.48*cos(a),2185.28+5.48*sin(a)])
 }
 outline.push([-1440,2220])
 const cross=new T.Shape()
 for(const [i,[x,z]] of outline.entries())i?cross.lineTo(x,-z):cross.moveTo(x,-z)
 cross.closePath()
 const main=new T.Mesh(new T.ExtrudeGeometry(cross,{depth:29,bevelEnabled:false}),new T.MeshLambertMaterial({color:brick}))
 main.rotation.x=-PI/2;main.layers.enable(1);root.add(main)
 for(let i=0;i<12;i++){
  const x=-1436+i*8.025,d=8+(-1344-x)*.326
  solid(x,py+d*.5,7.98,d,29)
 }
 for(let i=0;i<outline.length;i++){
  const [x,z]=outline[i],[ex,ez]=outline[(i+1)%outline.length],len=hypot(ex-x,ez-z),yaw=Math.atan2(z-ez,ex-x)
  const dx=(ex-x)/len,dz=(ez-z)/len
  const panel=(s,y,a,w,h,d,c,lit=false)=>box(x+s*dx+a*dz,y,z+s*dz-a*dx,w,h,d,c,yaw,lit)
  for(const [h,t] of [[2.75,5.5],[5.74,.42],[9.61,.29],[10,.13],[24,.3],[26.22,4.09],[28.29,.5],[28.89,.35]])panel(len*.5,h,.065,len+.04,t,.6,cream)
  for(const h of [5.31,9.01,23.6,28.6])panel(len*.5,h,.27,len+.046,.114,.58,coffee)
  if(len<2.5)continue
  const bays=round(len/4.78),d=len/bays
  for(let j=0;j<bays;j++){
   const s=(j+.5)*d
   panel(s,2.47,.409,d-.62,4.79,.17,black)
   panel(s,2.2,.51,.131,4.42,.07,cream)
   panel(s,3.5,.505,d-.48,.11,.125,cream)
   panel(s+d*.5,2.6,.615,.624,5.2,.71,cream)
   for(const k of sides)panel(s+k*.25*d,4.02,.645,d*.55,.5,.22,cream)
   for(let n=0;n<6;n++){
    const y=7.743+n*3.6
    const lit=rnd()<.12
    for(const k of sides){
     panel(s+k*.732,y,.415,1.36,2.25,.187,coffee)
     panel(s+k*.732,y,.55,1.09,2.09,.143,lit?0xffd286:0x344658,lit)
     panel(s+k*.732,y,.64,.061,2.12,.09,cream)
    }
    panel(s,y+.29,.67,3,.084,.08,cream)
    panel(s,y-1.21,.56,3.17,.146,.612,cream)
    if(n===0||n===4){
     panel(s,y-1.35,.955,d,.18,1.48,cream)
     panel(s,y-.41,1.659,d,.14,.11,black)
     for(let k=-4;k<=4;k++)panel(s+k*d/9,y-.87,1.656,.047,.87,.047,black)
    }
   }
  }
 }
 for(let i=0;i<10;i++){
  const x=-1436+i*9.57
  for(let j=0;j<11;j++)box(x-3.73+j*.749,4.42,2178.38,.758,.19,2.6,j%2===1?0x91382a:0xffedbb,0,false,0,-.31)
  if(i%2===0)sign(root,x,3.31,2177.04,7.7,.9,PI,['梧 桐　 COFFEE','海 派　 里 弄','武 康 路   1924','老 城　 书 屋','淮 海　 花 店'][i/2],'#433432','#fde6b8',99)
 }
 for(let n=0;n<6;n++){
  const a=2.77*(n+.5)/6-PI/2
  for(const y of [7.7,11.3,14.9,18.5,22.1,25.7]){
   box(-1349+5.91*cos(a),y,2185.28+5.91*sin(a),1.37,2.14,.2,black,PI/2-a)
   box(-1349+5.96*cos(a),y+.09,2185.28+5.96*sin(a),1.38,.095,.19,cream,PI/2-a)
  }
 }
 for(let i=1;i<=7;i++){
  const x=-1444+i*12
  box(x,29.62,2192,1.35,1.48,1.31,coffee)
 }
 // Abutting townhouses, shops and plane trees form two continuous street walls.
 for(let j=-3;j<=3;j++){
  const mid=-1344+j*240
  for(const k of sides){
   if(k>0&&j<=0||k<0&&j===0||j>=1&&k===-1)continue
   for(let i=-3;i<=3;i++){
    const x=mid+24*i,z=2160+k*39
    const h=13+3.4*round(rnd()*3)
    box(x,h*.5,z,23,h,26,rnd()>.5?0xc68060:0xd3b190)
    box(x,h,z,24,.65,27,cream);solid(x,z,23,26,h)
    for(let a=-2;a<=2;a++){
     for(let y=6;y<h-1;y+=3.42){
      box(x+4*a,y,z-13.08*k,2.1,2.46,.26,black)
      box(x+4*a,y-1.29,z-13.16*k,2.54,.14,.54,cream)
     }
     box(x+4*a,1.97,z-13.08*k,3.65,3.87,.26,black)
    }
    box(x,3.78,z-14.3*k,22,.354,3.6,rnd()>.5?0x753224:0x1a503f)
   }
  }
 }
 for(const k of sides)for(let i=0;i<77;i++){
  const x=-2130+i*18.26,z=2160+16.36*k
  if(outsideRoad(x,z)||k<0&&abs(x+1344)<17||k>0&&x> -1440&&x< -1323)continue
  tree(x,z,9+rnd()*5,true)
  if(i%3===1){
   post(x+2,4.44,z,.11,8.88,black)
   rod([x+2,8.86,z],[x+2,9.57,z-2*k],.178,black)
   box(x+2,9.47,z-2*k,.68,.28,1.61,0xffe58c,0,true)
  }
 }
 for(const [x,z] of [[-1308,2176],[-1481,2143],[-1003,2144]]){
  post(x,2.94,z,.089,5.91,black)
  for(const k of sides)sign(root,x+k*.104,5.41,z,4.94,1.163,PI/2*k,'武康路   WUKANG RD','#174951','#e4ffec',65)
 }
 b.bake()
}
export function buildDistricts(root,solid,u){
 const plots=[]
 function site(x,z,r,fn){
  const group=new T.Group();root.add(group)
  const update=fn(group,solid,u)
  plots.push({x,z,r,group,update})
 }
 site(-2860,-533,1150,airport)
 site(2026,-3030,1710,island)
 site(3000,2636,1260,port)
 site(-1400,2160,720,wukang)
 residences(root,solid)
 return (p,env,q)=>{
  const range=[1240,1910,2580][q]
  for(const a of plots){
   a.group.visible=abs(p.x-a.x)<a.r+range&&abs(p.z-a.z)<a.r+range
   if(a.group.visible)a.update?.(env)
  }
 }
}
function island(root,solid){
 const rnd=rng(716),b=batch(root),{box,post,add,rod}=b,tree=grove(b,solid,rnd)
 const mills=[]
 for(const [x,z] of [[396,-2700],[747,-3580],[1027,-3541],[1288,-3580],[2114,-2595],[2520,-2715],[3110,-2515],[3464,-2352],[2310,-3444],[3262,-3080],[2836,-3142]]){
  const mast=new T.Mesh(new T.CylinderGeometry(1.51,3.5,95,16),new T.MeshLambertMaterial({color:0xebece9}))
  mast.position.set(x,47.5,z);root.add(mast)
  solid(x,z,6.3,6.3,96)
  add('jet',x,95,z,5.3,5.1,14,0xe5ecec)
  post(x,98,z,.43,.73,0xff523d,true)
  const hub=new T.Group()
  hub.position.set(x,95,z+6.7);root.add(hub)
  const blades=batch(hub)
  for(let j=0;j<3;j++){
   const a=2*PI*j/3
   const blade=new T.Shape()
   blade.moveTo(0,0);blade.lineTo(1.7,10)
   blade.bezierCurveTo(.3,29,-1.93,39,-3.32,45)
   blade.quadraticCurveTo(-4.16,44,-3.1,19)
   blade.lineTo(-2.41,8);blade.lineTo(-.65,.2);blade.closePath()
   const piece=new T.Mesh(new T.ExtrudeGeometry(blade,{depth:.59,bevelEnabled:false}),new T.MeshLambertMaterial({color:0xf8f8ea,side:T.DoubleSide}))
   piece.rotation.z=a;hub.add(piece)
   blades.rod([-41.2*sin(a)-2.7*cos(a),41.2*cos(a)-2.7*sin(a),.28],[-45*sin(a)-3.4*cos(a),45*cos(a)-3.4*sin(a),.29],1.11,0xf45e38)
  }
  blades.add('jet',0,0,0,5.17,5.17,7,0xf5f6ef);blades.bake()
  mills.push({hub,angle:rnd()*6})
 }
 for(const [x,z] of [[686,-2559],[1260,-2655],[1484,-3200],[1900,-2614],[2790,-3511],[3357,-3312],[3541,-3094],[2312,-3006],[925,-3037]]){
  for(let i=-2;i<=2;i++)for(const k of sides){
   const px=x+i*25+rnd()*6,zz=z+k*(19+rnd()*16)
   if(outsideRoad(px,zz)||outsideRoad(px+15,zz)||outsideRoad(px-15,zz))continue
   const c=[0xb44635,0xa4523c,0x46556b][rnd()*3|0]
   const height=4+3*round(rnd())
   box(px,height*.5,zz,17,height,12,0xf5e8cd);solid(px,zz,17,12,height+1.53)
   for(const k of sides){
    box(px,height+1.01,zz+3.33*k,18.4,.42,7.34,c,0,false,0,.32*k)
    for(const t of [-6,-3,3,6])box(px+t,2.3,zz+6.04*k,1.22,2.27,.089,0x284557)
    if(height>5)for(const t of [-5,-2,2,5])box(px+t,5.19,zz+6.04*k,1.51,1.97,.09,0x375160)
    box(px,1.43,zz+k*6.1,1.82,2.86,.15,0x763e21)
   }
   box(px,height+2.19,zz,18.4,.55,.76,c)
  }
 }
 for(let i=0;i<235;i++){
  const x=255+rnd()*3450,z=-2300-rnd()*1430
  if(outsideRoad(x,z)||hypot(x-1134,z+2934)<85||hypot(x-2250,z+2820)<108)continue
  tree(x,z,7+rnd()*10)
 }
 for(let i=0;i<15;i++){
  const x=1879+i*43
  tree(x,-2905,10);tree(x,-2855,11)
 }
 for(const x of [504,1704]){
  sign(root,x,7,-2440,16,3,0,'崇 明   C H O N G M I N G','#315642','#eaffd1',75)
  for(const s of sides)post(x+s*13.43,4,-2440,.19,8.55,0x496557)
  box(x,8.5,-2440,27.4,.39,.48,0xb6da8e)
 }
 for(const z of [-2270,-2110]){
  box(2047,-2,z,3635,4,.88,0x858887)
  for(let j=0;j<59;j++){
   const x=239+61*j
   if(abs(x-504)<39||abs(x-1704)<39)continue
   tree(x,z+(z===-2270?-17:15),7+rnd()*7)
  }
 }
 b.bake()
 return env=>{for(const m of mills)m.hub.rotation.z=m.angle+env.time*.857}
}
function port(root,solid){
 const rnd=rng(5843),b=batch(root),{box,post,rod}=b
 const shades=[0xbd443a,0x97503e,0x2d6289,0x52705e,0x487f81,0xe49940,0xbdbcaa]
 const orange=0xce5121,steel=0x5b7681
 for(const x of [2322,2844,3407])for(const z of [1591,2034,2477,2780,3120]){
  if(hypot(x-3200,z-2280)<204||outsideRoad(x,z))continue
  box(x,10,z,166,20,114,0xbabbbd);solid(x,z,166,114,22)
  for(const k of sides){
   box(x,21.63,z+k*29,173,1,60,steel,0,false,0,.068*k)
   for(let j=-3;j<=3;j++){
    box(x+j*20,5,z+57.3*k,14,10,.78,0x526475)
    box(x+j*20,10.3,z+57.52*k,15,.44,.87,0xffdd8b,0,true)
   }
   box(x,17,z+57.11*k,165,3,.88,0x284252)
  }
  for(let j=-6;j<=6;j++)for(let k=0;k<3;k++){
   const xx=x+j*13.6,zz=z+71+k*3.1
   if(outsideRoad(xx,zz))continue
   const n=1+Math.floor(rnd()*4)
   for(let h=0;h<n;h++)box(xx,1.34+2.74*h,zz,12.96,2.68,2.87,shades[rnd()*7|0])
   solid(xx,zz,13,2.91,2.74*n)
  }
 }
 for(const x of [2331,2770,3030,3380]){
  const z=3656
  for(const t of sides){
   for(const k of sides){
    const xx=x+17*k,zz=z+18*t
    rod([xx,0,zz],[x+11*k,47,z+8*t],3.59,orange)
    box(xx,1.02,zz,13,2.12,5.84,steel)
    solid(xx,zz,6,6,46)
    rod([x+11*k,44,z+8*t],[x+11*k,77,z+15],2.15,orange)
   }
   box(x+11*t,48,z+12,3.37,4.18,150,orange)
   for(const end of [-50,47,86])rod([x+11*t,77,z+15],[x+11*t,49,z+end],.42,steel)
   box(x+11*t,78,z+15,2.72,1.27,2.57,0xff5421,0,true)
   rod([x+t*4,46,z+58],[x+t*4,19,z+58],.23,steel)
  }
  box(x,49,z+8,27,5.52,34,orange)
  box(x,77,z+15,26,3.33,4.13,orange)
  box(x,21,z+58,13,3,4.66,0x244c70)
  box(x,18,z+58,12,3,3.6,0xbc6444)
  box(x,50,z-41,16,10,22,0xaebbb9)
  box(x,52,z-41,16.5,3.4,22.5,0x244259)
  solid(x,z+8,24,112,6,46)
  box(x,2,3763,187,9,37,0x30415b)
  box(x,-.78,3763,188,2.27,37.2,0xaa3826);solid(x,3763,187,38,17,-2)
  box(x-68,15,3763,21,17,32,0xf4ebb9)
  box(x-68,22,3763,25,4,34,0x3b5877)
  for(let i=0;i<10;i++)for(let k=0;k<8;k++)for(let h=0;h<3;h++){
   box(x-43+13*i,7.93+h*2.77,3752+k*3.16,12.83,2.7,3,shades[rnd()*7|0])
  }
 }
 box(2960,-1,3690,1720,2.25,2,steel)
 for(let i=0;i<120;i++)box(2120+i*14,.18,3688,7,.35,1.28,i%2===0?0x22252c:0xffc74a)
 b.bake()
}
