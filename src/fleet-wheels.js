import {trafficMesh,sides,range,sin,cos,PI} from './traffic-mesh.js'

const rubber=0x171a1e,black=0x0c1118,chrome=0xbdcad1,steel=0x666f78,machined=0x939ea8
export const runningGear=[
 {axles:[-2.568,2.651],r:.46,track:1.043,dual:.292},
 {axles:[-2.098,2.003],r:.43,track:1.012,dual:.268},
 {axles:[-.635,.642],r:.238,track:0,dual:0}
]

// One pair of shared rim meshes for the heavy vehicles and the scooter.
// The bus and truck each carry a second tyre on the inside of the rear axle.
export function serviceWheel(bike){
 const g=trafficMesh()
 const n=bike?22:30
 const pt=(a,r,x)=>[x,r*sin(a),r*cos(a)]
 const lathe=(color,strip,count=n)=>g.patch(color,range(count,0,2*PI,a=>strip.map(([r,x])=>pt(a,r,x))))
 lathe(rubber,[[.27,-.114],[.369,-.138],[.422,-.139],[.455,-.102],[.46,-.072],[.46,.072],
  [.455,.102],[.422,.139],[.369,.138],[.27,.114]])
 for(const t of [.398,.327])lathe(0x24292f,[[t,.139],[t-.007,.142],[t-.009,.138]])
 for(const s of sides)lathe(chrome,[[.295,s*.121],[.281,s*.133],[.264,s*.119]])
 lathe(steel,[[.267,.117],[.262,.081],[.262,-.079],[.267,-.119]])
 if(bike){
  for(let i=0;i<6;i++){
   const a=i*PI/3
   g.patch(chrome,range(4,0,1,t=>{
    const r=.084+.182*t,dr=.022/r,c=a+.236*t
    const p=(x,b)=>pt(c+b*dr,r,x)
    return [p(-.045,1),p(-.045,-1),p(.045,-1),p(.045,1),p(-.045,1)]
   }))
  }
  lathe(steel,[[.004,-.102],[.076,-.103],[.095,-.068],[.095,.068],[.076,.103],[.004,.102]])
  for(const s of sides)lathe(machined,[[.066,s*.097],[.158,s*.099],[.163,s*.092],[.066,s*.086]])
 }else{
  lathe(machined,[[.053,-.109],[.223,-.11],[.269,-.09],[.266,.024],[.239,.034],
   [.163,.052],[.127,.098],[.042,.106]])
  lathe(chrome,[[.124,.096],[.093,.11],[.086,.143],[.016,.143],[0,.14]],20)
  lathe(steel,[[.081,.137],[.064,.149],[0,.149]],20)
  for(let i=0;i<10;i++){
   const a=i*PI/5
   const detail=(r,h,x,y,c,k)=>{
    const edge=(b,z,t)=>[z,h*sin(a)+r*t*sin(b),h*cos(a)+r*t*cos(b)]
    const rows=range(k,0,2*PI,b=>[edge(b,x,1.1),edge(b,y,1),edge(b,y,0)])
    g.patch(c,rows)
   }
   detail(.034,.211,.042,.058,black,9)
   detail(.016,.129,.092,.119,steel,6)
  }
 }
 return g.geometry()
}

// Distant tyres stay tangent to the road at the same locations as the
// animated assemblies. Use a single solid disc when the rim is subpixel.
export function simpleWheels(g,gear){
 const {axles,r,track}=gear
 for(const z of axles){
  for(const s of sides){
   const rim=range(12,0,2*PI,a=>[[0,1],[.258,1],[.309,.862],[.304,.603]].map(([k,q])=>
    [s*(track+k*r),r*(1+q*sin(a)),z+q*r*cos(a)]))
   g.patch(rubber,rim)
   g.cap(machined,rim.map(r=>r.at(-1)))
  }
 }
}
