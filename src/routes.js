import * as T from 'three'
import {H} from './roads.js'
import {spawn} from './physics.js'
export const missions=[
 {name:'外滩狂飙',type:'沿江计时',brief:'沿西岸向北，全速穿过六道光门',scores:[25,31,42],start:[-255,556,0],
  path:[[-255,0,397],[-255,0,145],[-255,0,-112],[-255,0,-380],[-255,0,-659],[-255,0,-875]]},
 {name:'高架极速',type:'极速测试',brief:'向东驶过跨江高架，记录最高时速',scores:[255,235,200],start:[-1122,8.8,-Math.PI/2],
  path:[[-835,0,9],[-426,H(-426),9],[-68,35,9],[338,H(338),9],[848,0,9]]},
 {name:'九曲弯道',type:'街区计时',brief:'沿橙色路线转弯，空格键可甩尾',scores:[62,82,118],start:[-505,648,0],
  path:[[-504,0,525],[-559,0,480],[-738,0,480],[-744,0,302],[-744,0,246],[-911,0,240],[-980,0,240],[-984,0,35],[-1004,0,-1],[-1136,0,-1],[-1219,0,-1],[-1224,0,-200]]},
 {name:'摩天穿梭',type:'空中竞速',brief:'沿浦东天际线飞行，提前减速转弯',scores:[60,80,115],air:true,start:[264,192,0,82],
  path:[[264,98,38],[264,120,-210],[264,146,-475],[490,167,-480],[504,198,-700],[504,173,-960],[310,140,-960],[115,115,-960]]},
 {name:'贴水飞行',type:'低空穿桥',brief:'保持低空，沿江穿过三座跨江大桥',scores:[43,53,70],air:true,start:[0,1310,0,13],
  path:[[0,15,1020],[0,13,865],[0,16,430],[0,14,60],[0,14,-90],[0,13,-480],[0,12,-907],[0,14,-1100]]},
 {name:'云端降落',type:'精准着陆',brief:'先爬升穿环，再降落到发光的楼顶 H 区',scores:[27,45,70],air:true,landing:true,start:[310,-360,-Math.PI/2,0.08],
  path:[[389,75,-360],[498,156,-360],[625,135,-360]]}
]
for(let i=0;i<missions.length;i++){
 const m=missions[i]
 m.id=i;m.kind=m.air?'air':'car'
 m.points=m.path.map(([x,y,z])=>({x,y,z}))
 m.vehicle=()=>spawn(m.kind,...m.start)
 m.unit=i===1?'km/h':'秒'
 m.fmt=v=>i===1?Math.round(v)+' km/h':v.toFixed(2)+' 秒'
 m.better=(a,b)=>i===1?a>b:a<b
 m.grade=v=>m.scores.findIndex(s=>v===s||m.better(v,s))
}
export const colors=['#ffcc69','#e3ecff','#f19d6e','#79e8e6']
export const medals=['金牌','银牌','铜牌','完赛']
export function gates(scene){
 const group=new T.Group()
 scene.add(group)
 const ringGeo=new T.TorusGeometry(1,.033,9,52),box=new T.BoxGeometry()
 const gold=new T.MeshBasicMaterial({color:0xffb34c}),next=new T.MeshBasicMaterial({color:0xffbb74,transparent:true,opacity:.49})
 const glow=new T.MeshBasicMaterial({color:0xffac49,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false})
 const mk=(g,mat,x,y,z,sx,sy,sz)=>{const obj=new T.Mesh(g,mat);obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);return obj}
 function refresh(m,index){
  group.clear();if(!m)return
  for(let i=index;i<Math.min(m.points.length,index+3);i++){
   const v=m.points[i],prev=m.points[i-1]||{x:m.start[0],z:m.start[1]}
   const mat=i===index?gold:next
   const obj=new T.Group()
   obj.position.copy(v);obj.rotation.y=Math.atan2(v.x-prev.x,v.z-prev.z)
   if(v.stop){
    const r=v.radius||14
    obj.rotation.set(-Math.PI/2,0,0)
    obj.position.y=v.transfer?.27:.126
    obj.add(mk(ringGeo,mat,0,0,0,r,r,r))
    if(i===index)obj.add(mk(ringGeo,glow,0,0,0,r-1,r-1,r))
   }else if(v.air??m.air){
    const landing=m.landing&&i===m.points.length-1
    const r=landing?20:m.id===4?11:19
    obj.position.y+=landing?.55:1.5
    if(landing||v.x===prev.x&&v.z===prev.z)obj.rotation.set(-Math.PI/2,0,0)
    obj.add(mk(ringGeo,mat,0,0,0,r,r,r))
    if(i===index){
     obj.add(mk(ringGeo,glow,0,0,0,r*.943,r*.943,r))
     for(let j=0;j<8;j++){
      const s=new T.Group();s.rotation.z=j*Math.PI/4;s.add(mk(box,mat,0,r,0,.5,r*.19,.5));obj.add(s)
     }
    }
   }else{
    const w=m.id===2?11:9.2
    for(let dir of [-1,1]){
     obj.add(mk(box,mat,dir*w,3.8,0,.29,7.6,.29))
     if(i===index)obj.add(mk(box,glow,dir*(w-.7),3.8,0,1.45,7.6,.28))
    }
    obj.add(mk(box,mat,0,7.6,0,w*2+.29,.23,.26))
    obj.add(mk(box,mat,0,.16,0,w*2,.05,.46))
   }
   group.add(obj)
  }
 }
 return refresh
}
