import {sportLining} from './sport-lining.js'
import {teslaLining} from './door-lining.js'

// Door edge functions are shared by the exterior cut, jambs and interior trim.
// Coordinates are in the final body space, including the coupe's roof taper.
export const driftOpening=[.952,-.798,.641,.211,.813]
export const sportOpenings={
 porsche:[.913,-.683,.478,.233,.865],
 ferrari:[.934,-.871,.271,.224,.869]
}
export const teslaOpenings={
 model3:[.891,-.936,.272,.25,.977],
 modely:[.937,-.945,.317,.261,1.131]
}
const clamp=t=>Math.max(0,Math.min(1,t))
const mix=(a,b,t)=>a+(b-a)*t
export function doorLayout(id,shape){
 const [w,z1,z2,sill,belt]=shape
 const gt=id==='porsche',f8=id==='ferrari',tesla=id==='model3'||id==='modely'
 const coupe=id==='gt',drift=id==='drift',trail=id==='trail',ev=id==='electric'
 const slope=tesla?.049:f8?.079:gt?.024:trail?.011:ev?.056:drift?.032:.034
 const height=z=>belt+slope*z
 const span=belt-sill
 const ends=h=>{
  const k=clamp((h-sill)/span)
  if(tesla)return [z1-.016*k-.025*Math.sin(Math.PI*k),z2-.042*(1-k)-.032*Math.sin(Math.PI*k)]
  if(gt){
   const radius=Math.sqrt(1-(1-clamp(k/.724))**2)
   return [z1-.031*Math.sin(Math.PI*k)+.101*k**7,z2-.367*(1-radius)+.079*Math.sin(Math.PI*k**1.57)]
  }
  if(f8)return [z1-.021*Math.sin(Math.PI*k),z2-.041*(1-k)+.14*Math.sin(Math.PI*k)]
  if(drift)return [z1+.018-.026*Math.sin(Math.PI*k),z2-.155*(1-clamp(k/.34))**2+.01*k]
  if(coupe)return [z1+.011-.026*Math.sin(Math.PI*k),z2-.23*(1-clamp(k/.68))**2-.04*k]
  if(trail)return [z1-.03*(1-k),z2-.03*(1-k)]
  return [z1,z2]
 }
 // The lower profile follows the tuck of the rocker panel.
 const width=(z,t)=>{
  if(coupe)return .978+.074*z*z+.046*Math.max(z,0)-.032*(1-t)-.017*Math.sin(t*Math.PI)
  if(drift)return .949+.036*Math.max(-.71-z,z-.475,0)-.014*(1-t)
  if(trail)return .985+.005*z-.014*(1-clamp((t-.84)/.07))
  if(ev)return .971+.009*z*z-.031*Math.sin(Math.PI*clamp((1-t)*.91))-.011*(1-t)
  return w-(gt?.023:f8?.029:.017)*(1-t)**.68-
   (gt?.036+.011*z:f8?.035+.04*z:.002)-
   (tesla?.028:f8?.025:.009)*Math.exp(-(((t-.24)/.135)**2))
 }
 const planes=s=>[
  p=>p[0]*s-w*.512,p=>p[1]-sill,p=>height(p[2])+.022-p[1],
  p=>p[2]-ends(p[1])[0],p=>ends(p[1])[1]-p[2]
 ]
 const inner=s=>p=>p[0]*s-width(p[2],clamp((p[1]-sill)/span))+.074
 return {planes,inner,ends,height,width,tesla,gt,f8}
}

// Both rear doors rise over the wheel arch. The Y follows its outer
// moulding, the sedan shuts ahead of the arch with a longer diagonal edge.
// Heights and distances are relative to the same origin as the front door.
const secondRow={
 modely:[[.261,.905],[.352,.905],[.446,.915],[.554,.945],[.661,1.008],[.739,1.084],
  [.79,1.157],[.833,1.246],[.89,1.278],[.977,1.31],[1.095,1.308],[1.147,1.283],[1.197,1.238]],
 model3:[[.25,.66],[.304,.805],[.419,.925],[.66,1.117],[.811,1.238],[.956,1.334],
  [1.027,1.293],[1.059,1.255]]
}
export function rearDoor(id,front,sample){
 const shape=teslaOpenings[id]
 if(!shape)return null
 const [w,,hinge,sill,belt]=shape
 const table=secondRow[id],count=512
 const top=table.at(-1)[0],quarter=table.at(-1)[1]
 const edge=Array.from({length:count+1},(_,i)=>sample(table,mix(sill,top,i/count))[1])
 const rearAt=h=>{
  const n=count*clamp((h-sill)/(top-sill)),i=Math.min(count-1,Math.floor(n))
  return mix(edge[i],edge[i+1],n-i)
 }
 const ends=h=>[front.ends(h)[1],rearAt(h)]
 const height=z=>front.height(z)+.031*clamp((z-.7)/.57)**2
 const width=(z,t)=>front.width(z,t)+(id==='modely'?.015:.021)*clamp((z-.467)/.67)**2
 const planes=s=>[
  p=>p[0]*s-w*.624,p=>p[1]-sill,p=>height(p[2])+.009-p[1],
  p=>p[2]-ends(p[1])[0],p=>rearAt(p[1])-p[2]
 ]
 return {...front,shape:[w,hinge,quarter,sill,belt],planes,ends,width,height,quarter,rearAt,rear:true}
}

export function doorTrim(s,shape,layout,panel,jamb,m,kit){
 const {box,rail,loft,hoop,cyl,steps,facet,bake}=kit
 const {ends,height,width,tesla,gt,f8}=layout
 const [,,,sill,belt]=shape,span=belt-sill
 // The two edges curve independently between the threshold and window rail.
 function point(u,t,dx=0,dy=0,dz=0){
  let z=mix(...ends(sill+t*span),u)
  if(layout.rear||f8||gt)for(let i=0;i<3;i++)z=mix(...ends(mix(sill,height(z),t)),u)
  const taper=layout.rear?clamp((t-.916)/.084)*clamp((z-.918)/.308):0
  const h=mix(sill,height(z),t)-taper*(belt>1?.057:.049)
  return [s*(width(z,t)-dx-.026*taper),h+dy,z+dz]
 }
 const seam=(g,mat,a,b,fn,r)=>rail(g,mat,steps(22,a,b,fn),r,22)
 // Both the interior return and the jamb use these stations. Low on
 // the GT3 the rounded corner turns almost horizontally into the sill.
 const stations=[0,.001,.003,.006,.01,.016,.021,.032,.044,.054,
  ...steps(29,.063,.953,h=>h),.958,.973,.981,.991,1]
 const skin=t=>t<=.054?mix(.086,.109,Math.sqrt(t/.054)):t<.341?
  mix(.109,.129,(t-.054)/.287):mix(.129,.114,clamp((t-.341)/.617))
 const outer=steps(30,0,1,u=>[
  point(u,0,.019),point(u,0,.054),...stations.map(t=>point(u,t,skin(t))),
  point(u,1,.09),point(u,.975,.054),point(u,.952,.016)
 ])
 loft(panel,m.trim,outer,s<0)
 // Painted door returns are visible at the hinge and along the trailing edge.
 for(const edge of [0,1]){
  const tl=stations.map(t=>[
   point(edge,t,.001),point(edge,t,.057,0,edge?.002:-.002),
   point(edge,t,.077),point(edge,t,.083,0,edge?-.003:.003)
  ])
  loft(panel,m.paint,tl,s>0)
  const seal=tl.map((row,i)=>{
   const t=stations[i]
   return [row.at(-1),point(edge,t,skin(t))]
  })
  loft(panel,m.rubber,seal,s<0)
  rail(panel,m.rubber,seal.map(r=>r[1]),.0046,51)
  const inset=edge?.009:-.009
  const wall=stations.map(t=>[
   point(edge,t,.015,0,inset),point(edge,t,.047,0,inset*2),point(edge,t,.082,0,inset*2),
   point(edge,t,.137,0,inset),point(edge,t,.226,0,inset*1.6)
  ])
  loft(jamb,m.paint,wall.map(a=>a.slice(0,3)),s>0)
  loft(jamb,m.vent,wall.map(a=>a.slice(2)),s<0)
  rail(jamb,m.rubber,stations.map(t=>point(edge,t,.11,0,inset)),.0085,48)
 }
 loft(panel,m.paint,steps(25,0,1,u=>[
  point(u,.998,.017),point(u,.993,.038),point(u,1,.077),point(u,.976,.097)
 ]),s>0)
 // The painted return lies outboard of the interior window sweep.
 const sweep=steps(36,.008,.994,u=>{
  const dy=gt?.008:f8?.004:.001
  return [point(u,.993,.03),point(u,1,.039,dy),point(u,1,.075,dy+.004),
   point(u,1,.111,dy+.002),point(u,.978,.123),point(u,.942,.119)]
 })
 loft(panel,m.rubber,sweep,s<0)
 for(const i of [0,sweep.length-1])facet(panel,m.trim,sweep[i])
 rail(panel,m.trim,sweep.map(r=>r[3]),.0047,31)
 rail(panel,m.rubber,sweep.map(r=>r[1]),.0053,31)
 loft(panel,m.vent,steps(22,0,1,u=>[
  point(u,0,.002),point(u,0,.019),point(u,.008,.084)
 ]))
 if(tesla)teslaLining(panel,m,kit,s,point,layout.rear,belt>1)
 else if(gt||f8)sportLining(panel,m,kit,s,point,gt)
 else{
  // Upholstery insert, swept armrest, grip and chrome release.
  const insert=steps(24,0,1,k=>{
   const u=.061+.886*k
   const high=.845+.051*k,low=.495+.135*k
   return [point(u,low,.129),point(u,low+.016,.135),point(u,high-.018,.129),point(u,high,.122)]
  })
  loft(panel,m.rubber,insert)
  rail(panel,m.metal,insert.map(a=>a[2]),.005,22)
  const arm=steps(25,0,1,k=>{
   const u=.192+.714*k,t=.473+.16*(1-k)**5+.089*k
   const pad=.022+.064*Math.sin(Math.PI*k)**.45
   return [point(u,t,.121),point(u,t+.011,.128+pad),point(u,t-.056,.135+pad),
    point(u,t-.095,.112+pad),point(u,t-.133,.111)]
  })
  loft(panel,m.trim,arm)
  for(const end of [arm[0],arm.at(-1)])facet(panel,m.trim,end)
  rail(panel,m.metal,arm.map(a=>a[1]),.0035,24)
  rail(panel,m.rubber,[point(.28,.59,.131),point(.297,.57,.179),point(.473,.51,.191),point(.493,.492,.133)],.016,15)
  rail(panel,m.metal,[point(.255,.768,.133),point(.271,.744,.151),point(.362,.745,.158),point(.387,.774,.145)],.012,16)
  seam(panel,m.chrome,.274,.365,u=>point(u,.754,.161),.0041)
  for(let k=0;k<(layout.rear?1:4);k++)box(panel,m.vent,...point(.297+.026*k,.512,.199),.028,.022,.021)
  // Round speaker grille with turned edge, and the pocket in the lower panel.
  const [x,y,z]=point(.159,.26,.136)
  const r=Math.min(.082,span*.134)
  cyl(panel,m.vent,x,y,z,r,r,.014,0,Math.PI/2,36)
  for(const f of [1,.939,.81,.67,.51,.34,.2])hoop(panel,f===1?m.metal:m.trim,x-.009*s,y,z,r*f,.0023,0,Math.PI/2,30)
  const pocket=steps(18,0,1,k=>{
   const u=.316+.572*k,d=Math.sin(k*Math.PI)**.46
   return [point(u,.313,.132),point(u,.302,.132+.045*d),point(u,.146,.13+.032*d),point(u,.135,.119)]
  })
  loft(panel,m.trim,pocket)
  rail(panel,m.rubber,pocket.map(a=>a[1]),.006,18)
 }
 const [lx,ly,lz]=point(.996,.643,.063)
 box(panel,m.vent,lx,ly,lz,.05,.051,.017)
 box(panel,m.chrome,lx,ly,lz+.01,.026,.021,.005)
 // Radiused threshold, weather seal and brushed-metal kick plate.
 const floor=steps(32,0,1,u=>[
  point(u,0,.004,-.047),point(u,0,.015,-.009),point(u,0,.039,-.002),
  point(u,0,.113,.004),point(u,0,.154,-.016),point(u,0,.281,-.022)
 ])
 loft(jamb,m.paint,floor.map(a=>a.slice(0,3)))
 loft(jamb,m.rubber,floor.map(a=>a.slice(2)))
 seam(jamb,m.rubber,0,1,u=>point(u,0,.112,.005),.009)
 const scuff=steps(28,0,1,t=>{
  const u=.148+.706*t,d=.022*Math.sin(t*Math.PI)**.254
  return [point(u,0,.075-d,.009),point(u,0,.075+d,.009)]
 })
 loft(jamb,m.metal,scuff)
 if(gt||f8)seam(jamb,m.chrome,.35,.632,u=>point(u,0,.067,.011),.002)
 bake(panel);bake(jamb)
}
