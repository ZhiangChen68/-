// Door edge functions are shared by the exterior cut, jambs and interior trim.
// Coordinates are in the final body space, including the coupe's roof taper.
export const teslaOpenings={
 model3:[.891,-.953,.249,.253,.979,1.321,.822,2.319,-2.308],
 modely:[.937,-.955,.268,.261,1.113,1.487,.985,2.337,-2.34]
}
const clamp=t=>Math.max(0,Math.min(1,t))
const mix=(a,b,t)=>a+(b-a)*t
export function doorLayout(id,shape,frameless){
 const [w,z1,z2,sill,belt,top]=shape
 const gt=id==='porsche',f8=id==='ferrari',tesla=id==='model3'||id==='modely'
 const slope=tesla?.049:f8?.053:gt?.024:0
 const height=z=>belt+slope*z
 const span=belt-sill
 const ends=h=>{
  const k=clamp((h-sill)/span)
  if(tesla)return [z1-.016*k-.025*Math.sin(Math.PI*k),z2-.042*(1-k)-.032*Math.sin(Math.PI*k)]
  if(gt)return [z1,z2-.35*(1-Math.sqrt(1-(1-clamp(k/.547))**2))]
  if(f8)return [z1-.021*Math.sin(Math.PI*k),z2-.103*(1-k)+.126*Math.sin(Math.PI*k)]
  return [z1,z2]
 }
 // The lower profile follows the tuck of the rocker panel.
 const width=(z,t)=>w-(gt?.023:f8?.029:tesla?.017:.029)*(1-t)**.68-
  (gt?.036+.011*z:f8?.035+.04*z:tesla?.002:0)-
  (tesla?.028:f8?.025:.009)*Math.exp(-(((t-.24)/.135)**2))
 const planes=s=>frameless?[
  p=>p[0]*s-w*.512,p=>p[1]-sill,p=>height(p[2])+.022-p[1],
  p=>p[2]-ends(p[1])[0],p=>ends(p[1])[1]-p[2]
 ]:[
  p=>p[2]-z1,p=>z2-p[2],p=>p[1]-sill,p=>top-p[1],
  p=>p[0]*s-w*.576+.07*Math.max(0,p[1]-belt),
  p=>p[2]-z1-.47*(p[1]-belt)/(top-belt)
 ]
 const inner=s=>frameless?p=>p[0]*s-width(p[2],clamp((p[1]-sill)/span))+.074:
  p=>p[0]*s-(p[1]>belt?w*.764-.256*(p[1]-belt):w-.131)
 return {planes,inner,ends,height,width,frameless,tesla,gt,f8}
}

export function doorTrim(s,shape,layout,panel,jamb,m,kit){
 const {box,rail,loft,hoop,cyl,steps,facet,bake}=kit
 const {ends,height,width,frameless,tesla,gt,f8}=layout
 const [w,z1,z2,sill,belt,top]=shape,span=belt-sill
 // The two edges curve independently between the threshold and window rail.
 function point(u,t,dx=0,dy=0,dz=0){
  const z=mix(...ends(sill+t*span),u)
  const h=mix(sill,height(z),t)
  return [s*(width(z,t)-dx),h+dy,z+dz]
 }
 const seam=(g,mat,a,b,fn,r)=>rail(g,mat,steps(22,a,b,fn),r,22)
 const outer=steps(30,0,1,u=>[
  point(u,.01,.023),point(u,.019,.083),point(u,.054,.109),point(u,.341,.129),
  point(u,.564,.123),point(u,.779,.116),point(u,.958,.114),point(u,.979,.091),
  point(u,.975,.054),point(u,.952,.016)
 ])
 loft(panel,m.trim,outer,s<0)
 // Painted door returns are visible at the hinge and along the trailing edge.
 for(const edge of [0,1]){
  const tl=steps(34,0,1,t=>[
   point(edge,t,.001),point(edge,t,.057,0,edge?.002:-.002),
   point(edge,t,.088),point(edge,t,.101,0,edge?-.006:.006)
  ])
  loft(panel,m.paint,tl,s>0)
  loft(panel,m.rubber,tl.map((row,i)=>[row.at(-1),point(edge,i/34,.131)]),s<0)
  seam(panel,m.rubber,0,1,t=>point(edge,t,.097),.005)
  const inset=edge?.009:-.009
  const wall=steps(30,0,1,t=>[
   point(edge,t,.015,0,inset),point(edge,t,.047,0,inset*2),point(edge,t,.082,0,inset*2),
   point(edge,t,.137,0,inset),point(edge,t,.226,0,inset*1.6)
  ])
  loft(jamb,m.paint,wall.map(a=>a.slice(0,3)),s>0)
  loft(jamb,m.vent,wall.map(a=>a.slice(2)),s<0)
  seam(jamb,m.rubber,0,1,t=>point(edge,t,.11,0,inset),.009)
 }
 loft(panel,m.paint,steps(25,0,1,u=>[
  point(u,.998,.017),point(u,.993,.038),point(u,1,.077),point(u,.976,.097)
 ]),s>0)
 seam(panel,m.rubber,0,1,u=>point(u,1,.075),.008)
 loft(panel,m.vent,steps(22,0,1,u=>[
  point(u,.017,.008),point(u,.012,.034),point(u,.019,.107)
 ]))
 // Upholstery insert, swept armrest, grip and chrome release.
 const insert=steps(24,0,1,k=>{
  const u=.061+.886*k
  const high=.845+.051*k,low=.495+.135*k
  return [point(u,low,.129),point(u,low+.016,.135),point(u,high-.018,.129),point(u,high,.122)]
 })
 loft(panel,m.rubber,insert)
 rail(panel,tesla?m.chrome:m.metal,insert.map(a=>a[2]),.005,22)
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
 for(let k=0;k<4;k++)box(panel,m.vent,...point(.297+.026*k,.512,.199),.028,.022,.021)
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
 const [lx,ly,lz]=point(.996,.643,.063)
 box(panel,m.vent,lx,ly,lz,.05,.051,.017)
 box(panel,m.chrome,lx,ly,lz+.01,.026,.021,.005)
 if(!frameless){
  const rim=[[s*(w-.113),belt-.03,z1+.03],[s*w*.699,top-.01,z1+.52],[s*w*.677,top,z2-.02],[s*(w-.11),belt,z2]]
  rail(panel,m.rubber,rim,.021)
 }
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
