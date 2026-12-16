import * as T from 'three'
import {gt3Letters,horse} from './insignia.js'
import {lockstitch,upholsteryMap} from './upholstery.js'

const {lerp}=T.MathUtils
const signs=[-1,1]

// Height above the runner, inner and outer half-widths, forward reach,
// inboard edge and back of the moulded shoulder. The large gap between
// the two ribs above the lumbar pad is a real opening in the shell.
const rollGT=[
 [.087,.137,.213,.098,.16,.242],[.162,.134,.238,.073,.151,.253],
 [.249,.117,.245,.064,.148,.278],[.369,.112,.237,.086,.177,.31],
 [.432,.108,.244,.126,.195,.327],[.484,.118,.258,.143,.203,.329],
 [.513,.141,.251,.155,.229,.333],[.557,.111,.201,.189,.246,.343],
 [.61,.067,.156,.222,.263,.359],[.673,.063,.126,.248,.275,.37],
 [.782,.071,.119,.267,.283,.38],[.836,.069,.109,.277,.298,.377],
 [.867,.035,.079,.298,.314,.362],[.874,.003,.049,.31,.322,.349]
]
const rollF8=[
 [.086,.125,.211,.105,.148,.24],[.16,.124,.246,.071,.152,.251],
 [.254,.114,.243,.061,.155,.279],[.333,.12,.229,.089,.172,.304],
 [.41,.128,.218,.114,.191,.324],[.494,.13,.229,.156,.211,.345],
 [.558,.11,.218,.185,.226,.354],[.618,.071,.188,.198,.257,.364],
 [.702,.065,.142,.237,.27,.377],[.772,.059,.115,.26,.278,.38],
 [.814,.044,.096,.274,.295,.366],[.843,.004,.059,.304,.315,.352]
]

// Roll the leading edge of the thigh cushion under the seat. The rim
// remains separate from the pad so that the coloured centre stripe also
// wraps over the front of the cushion.
function seatPan(ctx,x){
 const {g,kit,gt,base,hide,insert,carbon,thread,accent,dark,metal}=ctx
 const {steps,loft,facet,rail,box,cyl}=kit
 const point=(a,h,z)=>[x+a,base+h,z]
 const front=gt?-.331:-.316
 const rim=steps(30,front-.004,.214,(z,i)=>{
  const t=i/30,w=.239-.078*(1-t)**9-.033*t**8
  const edge=.014+.022*(1-t)**4
  return [[-w+.028,edge],[-w,edge+.011],[-w,.063],[-w+.017,.082],
   [0,.082],[w-.017,.082],[w,.063],[w,edge+.011],[w-.028,edge],[-w+.028,edge]]
   .map(([a,h])=>point(a,h,z))
 })
 loft(g,carbon,rim)
 for(const row of [rim[0],rim.at(-1)])facet(g,carbon,row)
 const pan=(u,t)=>{
  const bend=(1-t)**26
  const width=.162-.022*bend-.022*t**4
  const z=lerp(front,.194,t)+.015*bend+.019*u**4*(1-t)**4
  const h=.133+.051*(1-t)**2-.104*bend+.011*u*u-.012*u**12
  const crease=gt?.004*Math.exp(-(((t-.292)/.023)**2)):.004*Math.exp(-(((t-.246)/.021)**2))
  return point(u*width,h-crease,z)
 }
 const grains=steps(36,0,1,t=>steps(18,-1,1,u=>pan(u,t)))
 loft(g,insert,grains)
 if(!gt)loft(g,accent,steps(36,0,1,t=>[-.064,0,.064].map(u=>{
  const [a,b,d]=pan(u,t)
  return [a,b+.0017,d-.002*(1-t)**13]
 })))
 for(const side of signs){
  const rows=steps(32,0,1,t=>{
   const lip=.074*(1-t)**11+.023*t**6
   const end=.074*(1-t)**18
   const span=gt?.248:.244
   const w=span-lip*.72-.034*t**8
   const z=lerp(front+.011,.213,t)+.013*(1-t)**16
   const h=.214+(gt?.042:.019)*Math.sin(t*Math.PI*.96)-end-.021*t**4
   const k=lerp(.128,.142,t)
   const section=[[k-.017,.105],[k+.004,h-.076],[w*.78,h-.011],[w*.85,h-.002],
    [w*.914,h],[w*.968,h-.006],[w,h-.021],[w+.003,h-.055],[w-.009,.061],[k,.059],[k-.017,.105]]
   return section.map(([a,y])=>point(a*side,y,z))
  })
  loft(g,hide,rows,side<0)
  for(const row of [rows[0],rows.at(-1)])facet(g,hide,row)
  loft(g,carbon,rows.map(row=>row.slice(6,9).map(([a,b,d],i)=>[a+.002*side,b-.011*(2-i),d])))
  const top=rows.map(row=>row[4])
  lockstitch(kit,g,thread,top,.005,.0009)
  rail(g,dark,rows.map(row=>row[6]),.0025,30)
  const plate=side*(gt?.233:.23)
  const rot=Math.PI/2
  const set=(mat,r,z,offset,depth)=>cyl(g,mat,x+plate+side*offset,base+.131,z,r,r,depth,0,rot,28)
  if(gt){
   for(const [mat,r,d,w] of [[carbon,.064,0,.026],[dark,.052,.014,.009],
    [metal,.042,.021,.005],[hide,.037,.024,.004],[dark,.011,.026,.003]])set(mat,r,.142,d,w)
  }else{
   box(g,dark,x+plate,base+.109,-.035,.028,.093,.285)
   box(g,metal,x+plate+.017*side,base+.116,-.101,.012,.014,.073)
   box(g,metal,x+plate+.018*side,base+.125,-.048,.013,.036,.019,.319)
   set(dark,.033,.056,.013,.013);set(metal,.027,.056,.021,.008)
   set(carbon,.024,.056,.026,.007)
  }
 }
}

function backrest(ctx,x){
 const {g,kit,gt,base,hide,insert,carbon,thread,accent,dark,metal}=ctx
 const {sample,steps,loft,rail,facet,box}=kit
 const at=(a,h,z)=>[x+a,base+h,z]
 const support=gt?rollGT:rollF8
 const padHeight=gt?.497:.541
 // A convex lumbar pad with a narrowed waist. Its top edge follows the
 // lower lip of the opening and stops before the harness guide.
 const pad=(u,t)=>{
  const h=lerp(.088,padHeight,t)
  const [,inner]=sample(support,h)
  const width=inner+.057-.031*Math.sin(t*Math.PI)-.045*t**8
  const crown=gt?.012:.052
  const y=h-crown*Math.abs(u)**2.4*t**4
  const seam=gt?.006*Math.exp(-(((t-.189)/.02)**2)):
    .006*Math.exp(-(((t-.584+.1*u*u)/.017)**2))
  const edge=.009*u**4-.014*u*u
  const z=.139+.161*h+.055*h*h+seam+edge-.015*Math.sin(Math.PI*t)+.014*t**18
  return at(u*width,y,z)
 }
 const cushion=steps(45,0,1,t=>steps(20,-1,1,u=>pad(u,t)))
 loft(g,insert,cushion)
 const lip=cushion.at(-1)
 loft(g,hide,lip.map(([u,y,z])=>[[u,y,z],[u,y+.004,z+.019],[u,y+.002,z+.056],[u,y-.013,z+.072]]))
 const back=cushion.map((row,j)=>row.map(([a,b],i)=>{
  const d=sample(support,b-base)[5]
  return [a,b-.013*(j/45)**6,d-.01+.012*(1-(i/10-1)**2)]
 }))
 loft(g,carbon,back,true)
 for(const j of [0,20])loft(g,carbon,cushion.map((row,i)=>[row[j],back[i][j]]))
 loft(g,carbon,[lip.map(([u,y,z])=>[u,y-.013,z+.072]),back.at(-1)])
 rail(g,dark,lip,.0033,24)
 if(gt){
  // Slim central bridge between the two slots on the folding bucket.
  const guide=steps(19,0,1,t=>{
   const h=lerp(.489,.637,t),w=.052+.003*Math.cos(2*t*Math.PI)
   const z=.238+.039*t
   return [[-w+.006,z],[-w,z+.006],[-w,z+.082],[-w+.012,z+.09],
    [w-.012,z+.09],[w,z+.082],[w,z+.006],[w-.006,z],[-w+.006,z]].map(([a,d])=>at(a,h,d))
  })
  loft(g,carbon,guide)
  for(const h of [.526,.592])box(g,dark,...at(0,h,.233+.265*(h-.488)),.112,.009,.018,.255)
  for(let j=-2;j<=2;j++)box(g,metal,...at(.014*j,.559,.25),.008,.002,.004)
 }else{
  loft(g,accent,steps(45,0,1,t=>[-.067,0,.067].map(u=>{
   const [a,b,d]=pad(u,t)
   return [a,b,d-.00152]
  })))
  for(const s of signs){
   const seam=steps(22,0,1,t=>pad(s*(.67+.128*Math.sin(t*Math.PI)),t*.48+.128))
   rail(g,dark,seam,.0017,24)
  }
 }
 for(const s of signs){
  const rows=steps(58,support[0][0],support.at(-1)[0],h=>{
   const [,inside,outside,front,edge,back]=sample(support,h)
   const give=(gt?.032:.026)*T.MathUtils.smoothstep(h,.208,.362)*(1-T.MathUtils.smoothstep(h,.482,.564))
   const point=(t,z)=>at(lerp(inside,outside,t)*s,h,z+give*(1-T.MathUtils.smoothstep(t,.36,.72)))
   const a=edge-front,b=back-front
   return [point(-.033,edge+.022),point(-.015,edge+.004),point(.091,edge-a*.17),
    point(.238,edge-a*.62),point(.466,front+a*.159),point(.619,front+a*.026),
    point(.719,front),point(.819,front+.004),point(.911,front+.012),point(.98,front+.027),
    point(1,front+b*.499),point(.97,back-.023),point(.85,back-.008),point(.586,back),
    point(.209,back-.001),point(.029,back-.008),point(-.014,back-.024),point(-.033,edge+.022)]
  })
  loft(g,hide,rows.map(row=>row.slice(0,11)),s<0)
  loft(g,carbon,rows.map(row=>row.slice(10)),s<0)
  for(const row of [rows[0],rows.at(-1)])facet(g,carbon,row)
  for(const j of [7,8])lockstitch(kit,g,thread,rows.map(row=>row[j]),.0055,.00088)
  rail(g,dark,rows.map(row=>row[10]),.0031,47)
  if(gt){
   const part=rows.filter(row=>row[8][1]>base+.476&&row[8][1]<base+.668)
   loft(g,carbon,part.map(row=>row.slice(0,4).map(([a,b,d])=>[a-.0017*s,b,d-.001])))
  }
 }
}

function headrest(ctx,x){
 const {g,kit,gt,base,hide,carbon,thread,dark,badge}=ctx
 const {steps,loft,rail}=kit
 const bottom=gt?.606:.596,top=gt?.871:.837
 const width=t=>(gt?.117:.101)-.038*(1-t)**6-.031*t**9-.016*(1-t)
 const profile=(u,t)=>{
  const y=lerp(bottom,top,t)-.018*Math.abs(u)**4*(t**4-(1-t)**4)
  const carve=gt?.009*Math.exp(-((u/.211)**2))*(1-t)**7:0
  const z=.246+.015*t+.012*(1-t)**8+.016*t**11+.006*u*u+.015*u**8
  return [x+u*width(t),base+y+carve,z]
 }
 const face=steps(26,0,1,t=>steps(22,-1,1,u=>profile(u,t)))
 const shell=face.map(row=>row.map(([a,b,d],i)=>[a,b,.383-.022*(i/11-1)**2-.387*(d-.253)]))
 loft(g,hide,face)
 loft(g,carbon,shell,true)
 const join=(front,rear)=>{
  const edge=front.map(([a,b,d],i)=>[[a,b,d],[a,b,d+.012],rear[i]])
  loft(g,hide,edge.map(row=>row.slice(0,2)))
  loft(g,carbon,edge.map(row=>row.slice(1)))
  rail(g,dark,edge.map(r=>r[1]),.0027,26)
 }
 for(const i of [0,22])join(face.map(r=>r[i]),shell.map(r=>r[i]))
 for(const i of [0,26])join(face[i],shell[i])
 const seam=[...steps(16,.056,.946,t=>profile(-.88,t)),...steps(14,-.85,.85,u=>profile(u,.956)),
  ...steps(16,.946,.056,t=>profile(.88,t)),...steps(14,.85,-.85,u=>profile(u,.041)),profile(-.88,.056)]
 lockstitch(kit,g,thread,seam,.0047,.00082)
 // Use the same drawn glyph as the centre lock or steering-wheel badge.
 // Follow the curvature of the padding and keep the mark facing forward.
 const widthFraction=gt?.521:.356,half=gt?.052:.138
 const logo=loft(g,badge,steps(10,-1,1,t=>steps(12,-1,1,u=>{
  const [a,b,d]=profile(u*widthFraction,.6+t*half)
  return [a,b,d-.0012]
 })))
 const uv=[]
 for(let i=0;i<=10;i++)for(let j=0;j<=12;j++)uv.push(1-j/12,i/10)
 logo.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 logo.name='headrest embroidery'
}
function emblem(kit,gt){
 const map=kit.texture(gt?512:256,gt?128:256,(c,w,h)=>{
  if(gt)gt3Letters(c,'white')
  else{
   c.translate(w/2,h/2);c.scale(3.48,3.48)
   horse(c,'white')
  }
  c.globalCompositeOperation='source-atop'
  c.fillStyle='rgba(20,20,20,.21)'
  for(let i=-h;i<w;i+=6){
   c.beginPath();c.moveTo(i,h);c.lineTo(i+h,0);c.lineTo(i+h+1.8,0);c.lineTo(i+1.8,h);c.fill()
  }
 })
 return kit.std(gt?0xd8dce1:0xffdf8c,.127,.594,{map,alphaTest:.375,polygonOffset:true,polygonOffsetFactor:-1})
}

export function sportSeats(parent,kit,m,id,{base,dark,inlay,stitch}){
 const gt=id==='porsche'
 const g=new T.Group()
 g.name='sport seats'
 parent.add(g)
 const options={side:T.DoubleSide}
 const leather=kit.std(gt?0x24262c:0x21262c,.039,.495,options)
 const carbon=kit.std(0x343840,.458,.26,options)
 const insert=inlay.clone()
 insert.color=inlay.color
 const thread=kit.std(gt?0xdd2533:0xffd475,.082,.431,options)
 const badge=emblem(kit,gt)
 const ctx={g,kit,gt,base,hide:leather,carbon,thread,insert,badge,accent:stitch,dark,metal:m.metal}
 for(const s of signs){
  const x=.415*s
  seatPan(ctx,x)
  backrest(ctx,x)
  headrest(ctx,x)
 }
 kit.bake(g)
 upholsteryMap(g,carbon,kit,true)
 m.lining.weave=carbon.map
 upholsteryMap(g,insert,kit)
 return tint=>{
  thread.color.set(tint?stitch.color:gt?0xdd2533:0xffd475)
  badge.color.set(tint?stitch.color:gt?0xd8dce1:0xffdf8c)
 }
}

// The strap hangs down the rear jamb when unoccupied. With a driver it
// follows the moving torso from the same fixed upper guide and anchor.
export function sportBelts(main,kit,m,id,seat,{satin,mat,leather,shadow}){
 const {loft,rail,box,pod,steps,facet,bake}=kit
 const gt=id==='porsche'
 const belt=kit.std(gt?0xcb1429:0x202127,.02,.71,{side:T.DoubleSide})
 const edge=kit.std(gt?0x650e18:0x101115,.08,.652,{side:T.DoubleSide})
 const start=gt?.478:.271,depth=gt?.898:.584,base=gt?.88:.889
 seat.redBelt=gt
 for(const s of signs){
  const p=(x,y,z)=>[x*s,y,z]
  // Upholstery wraps across both rear wheel housings, between the
  // carpet and the shelf. Small changes in the shell must stay hidden.
  const tub=steps(28,0,.697,x=>{
   const corner=T.MathUtils.smoothstep(x,.395,.685)
   const z=.538-.125*corner
   const high=(gt?.797:.812)-.018*corner
   return [p(x,.194,z+.024),p(x,.224,z),p(x,.346,z-.009),p(x,.606,z-.004),
    p(x,high-.043,z),p(x,high-.012,z+.004),p(x,high,z+.017),p(x,high+.002,z+.073)]
  })
  loft(main,mat,tub,s>0)
  rail(main,satin,tub.map(a=>a[6]),.0045,25)
  if(gt){
   // The cowl reaches the window well ahead of the dash on the GT3.
   // Bridge the remaining wedge at the root of the A-pillar.
   const cap=steps(32,-.849,-.547,z=>{
    const e=T.MathUtils.smoothstep(z,-.839,-.579)
    const r=T.MathUtils.smoothstep(z,-.634,-.547)
    const y=.844+.011*e-.167*r
    const w=.632+.07*e-.012*r
    return [p(.562+.081*e,.661,z),p(w-.081,y-.094,z),p(w-.046,y-.041,z),p(w-.018,y-.014,z),
     p(w,y-.006,z),p(.723,y-.003,z),p(.743,y-.001,z),p(.763,y-.005,z),
     p(.773,y-.019,z),p(.765,.661,z)]
   })
   loft(main,satin,cap,s<0)
   for(const end of [cap[0],cap.at(-1)])facet(main,satin,end)
   rail(main,shadow,cap.map(r=>r[4]),.0031,32)
  }
  const side=steps(26,start-.005,depth,z=>{
   const a=z-start,t=a/(depth-start)
   const h=base+a*(gt?.044:.163)
   const x=(gt?.771:.722)-a*.021
   const b=gt?.681:.663
   return [p(b,.274,z),p(b-.011,.647,z),p(b-.024,.778,z),
    p(b-.016,h-.043,z),p(b,h-.019,z),p(x-.025,h-.011,z),p(x,h-.004,z),
    p(x+.014,h-.045,z),p(x+.014,.689-.041*t,z),p(b,.274,z)]
  })
  loft(main,mat,side,s>0)
  for(const end of [side[0],side.at(-1)])facet(main,mat,end)
  rail(main,shadow,side.map(row=>row[6]),.0095,23)
  rail(main,leather,side.map(row=>row[4]),.003,22)
  const pillar=steps(27,0,1,t=>{
   const y=lerp(base-.119,gt?1.163:1.114,t)
   const x=gt?.741-.104*t*t:.695-.113*t*t
   const z=start+.049*t
   return [p(x+.003,y,z),p(x-.024,y,z+.004),p(x-.047,y,z+.027),
    p(x-.055,y,z+.051),p(x-.047,y,z+.078),p(x-.019,y,z+.104),p(x+.003,y,z+.091),p(x+.003,y,z)]
  })
  loft(main,satin,pillar,s<0)
  for(const end of [pillar[0],pillar.at(-1)])facet(main,mat,end)
  rail(main,shadow,pillar.map(row=>row[0]),.0091,32)
  const x=gt?.655:.621,y=gt?1.013:.974,z=start+.064
  const guide=p(x-.012,y-.022,z-.039)
  pod(main,shadow,x*s,y,z,.041,.05,.054)
  box(main,leather,...p(x,y-.018,z-.022),.033,.044,.05,.127)
  box(main,m.metal,...p(x-.008,y-.018,z-.043),.047,.009,.02)
  const hanging=s<0?new T.Group():main
  if(s<0){
   main.add(hanging);hanging.name='retracted shoulder belt'
   main.userData.shoulder=guide
   // Pass outside the bolster before curving over the jacket.
   seat.guide=p(gt?.601:.596,gt?.906:.875,gt?.276:.184)
  }
  const path=[guide,p(.686,.87,gt?.341:.212),p(.69,.774,gt?.242:.158),p(.689,.589,.141),
   p(.681,.441,.085),p(.656,.315,.064)]
  const strap=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)))
  const band=steps(39,0,1,t=>{
   const pt=strap.getPoint(t),twist=(gt?.87:.51)*Math.min(1,3.8*t)
   return signs.map(k=>[pt.x+k*s*.0215*Math.cos(twist),pt.y,pt.z-k*.0215*Math.sin(twist)])
  })
  loft(hanging,belt,band)
  for(const j of [0,1])rail(hanging,edge,band.map(row=>row[j]),.00145,34)
  const slot=strap.getPoint(.483)
  box(hanging,shadow,slot.x,slot.y,slot.z,.052,.027,.017,0,s*.78)
  box(hanging,m.metal,slot.x-s*.018,slot.y-.017,slot.z-.012,.028,.021,.008,0,s*.78)
  if(s<0)bake(hanging)
 }
}
