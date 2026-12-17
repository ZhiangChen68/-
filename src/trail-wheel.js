import * as T from 'three'
import {wheelBolts} from './brake-set.js'
import {truckWall} from './tyres.js'

const tau=Math.PI*2,half=Math.PI/2

// The same knobbly tyre serves on all four corners and on the swing
// gate. Build outward along +Z, then turn it outboard on the truck.
export function trailWheel(m,kit){
 const {mesh,cyl,hoop,bake,loft,steps,facet,std}=kit
 const {paint,vent,chrome}=m
 const rim=new T.Group(),shoe=new T.Group(),assembly=new T.Group()
 rim.name='off-road rim';shoe.name='tyre tread'
 const ds={side:T.DoubleSide}
 const rubber=std(0x1b1c20,0,.91,ds),tread=std(0x28292b,.014,.81,ds)
 const gunmetal=std(0x484d52,.62,.341,ds),black=std(0x202127,.34,.393,ds)
 const lathe=(parent,mat,rows)=>mesh(parent,new T.LatheGeometry(rows.map(([r,z])=>new T.Vector2(r,z)),88),mat,0,0,0,half)
 lathe(shoe,rubber,[[.25,-.145],[.332,-.155],[.38,-.15],[.411,-.13],[.428,-.111],
  [.432,-.084],[.432,.087],[.425,.116],[.404,.139],[.386,.149],[.362,.153],
  [.308,.15],[.274,.149],[.25,.137],[.25,-.145]])
 truckWall(shoe,kit)

 // Each tread block has a full-depth channel, rolled ends, angled
 // shoulders and a leading edge offset from the next row of blocks.
 const polar=(a,r,z)=>[r*Math.sin(a),r*Math.cos(a),z]
 for(let j=0;j<40;j++)for(const s of [-1,1]){
  const stagger=(j%2===0?s:-s)*.005
  const block=(offset,data)=>{
   const rows=data.map(([z,r,x,w])=>{
    const a=tau*j/40+(x+offset*s)/r
    const p=(l,h)=>polar(a+l/r,r+h,s*z)
    return [p(-w-.003,-.022),p(-w,-.004),p(-w+.003,-.0006),p(0,0),
     p(w-.003,-.0006),p(w,-.004),p(w+.003,-.022)]
   })
   loft(shoe,tread,rows)
   facet(shoe,rubber,rows[0]);facet(shoe,rubber,rows.at(-1))
  }
  block(.016,[[.004,.446,.002,.019],[.009,.448,.004,.022],
   [.028,.448,.008,.024],[.049+stagger,.448,-.003,.024],[.057+stagger,.446,-.004,.019]])
  block(-.014,[[.069+stagger,.445,-.008,.02],[.077+stagger,.447,-.005,.023],
   [.104,.446,.003,.026],[.125,.438,.005,.025],[.14,.425,.004,.022],
   [.15,.41,.007,.022],[.155,.392+stagger,.009,.017]])
 }
 // Rolled barrel, relief for the bolt heads and an outer protection ring.
 lathe(rim,black,[[.25,-.145],[.23,-.139],[.229,.122],[.224,.146],
  [.215,.152],[.219,.168],[.226,.173],[.253,.174],[.261,.168],[.263,.134]])
 const ring=(mat,r,z,d)=>hoop(rim,mat,0,0,z,r,d,0,0,80)
 ring(gunmetal,.217,.167,.004);ring(paint,.255,.173,.0048)
 ring(gunmetal,.265,.163,.004)
 const disk=(mat,z,r,h,n=48,a=0,rho=0)=>cyl(rim,mat,...polar(a,rho,z),r,r,h,half,0,n)
 for(let j=0;j<24;j++){
  const a=(j+.5)*tau/24
  disk(vent,.175,.0107,.003,14,a,.238)
  disk(chrome,.177,.0064,.005,6,a,.238)
  disk(black,.1798,.0032,.001,6,a,.238)
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  const rows=[[.068,.374,.168],[.091,.371,.171],[.112,.28,.172],
   [.139,.196,.176],[.191,.127,.177],[.205,.143,.174],[.225,.18,.162]].map(([r,b,z])=>{
    const pt=(l,d)=>polar(a+b*l,r,z+d)
    return [pt(-.96,-.035),pt(-1,-.01),pt(-.931,-.006),pt(-.736,-.002),
     pt(-.61,0),pt(-.422,-.003),pt(0,-.009),pt(.422,-.003),
     pt(.61,0),pt(.736,-.002),pt(.931,-.006),pt(1,-.01),pt(.96,-.035)]
   })
  loft(rim,black,rows.map(row=>[row[11],row[12],row[0],row[1]]))
  loft(rim,gunmetal,rows.map(row=>row.slice(1,12)))
  facet(rim,black,rows.at(-1))
 }
 for(const [a,r] of wheelBolts('trail')){
  disk(vent,.181,.0155,.004,18,a,r)
  disk(chrome,.185,.011,.011,6,a,r)
  disk(black,.191,.006,.001,6,a,r)
 }
 disk(black,.164,.094,.032)
 ring(gunmetal,.093,.176,.005)
 disk(gunmetal,.184,.051,.017)
 disk(black,.194,.044,.006)
 ring(gunmetal,.043,.197,.0018)
 disk(black,.157,.007,.035,12,.364,.206)
 disk(chrome,.176,.005,.007,10,.364,.206)
 for(const x of [-.012,.011])facet(rim,paint,[[x-.016,-.016,.1976],[x-.003,-.016,.1976],[x+.016,.016,.1976],[x+.003,.016,.1976]])
 bake(shoe);bake(rim);assembly.add(rim,shoe)
 return assembly
}
