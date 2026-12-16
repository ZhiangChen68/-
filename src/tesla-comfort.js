import * as T from 'three'
import {lockstitch,upholsteryMap} from './upholstery.js'

const {lerp,smoothstep}=T.MathUtils
const sides=[-1,1]
const arc=(t,k=.66)=>Math.sign(t)*Math.abs(t)**k
const bell=(t,c,r)=>Math.exp(-(((t-c)/r)**2))

// Seat coordinates relative to the track. Height, overall half-width,
// half-width of the perforated area, lumbar profile, leading edge of the
// side bolster and rear surface. The upper section rolls under the cushion
// of the fixed head restraint without exposing a pair of steel guide posts.
const form=[
 [.079,.216,.151,.107,.048,.219],[.122,.234,.154,.101,.031,.226],
 [.181,.242,.156,.093,.021,.238],[.242,.246,.156,.094,.027,.252],
 [.316,.246,.152,.102,.045,.267],[.413,.234,.15,.13,.085,.291],
 [.484,.231,.155,.14,.092,.31],[.552,.217,.167,.147,.121,.321],
 [.609,.191,.152,.159,.149,.329],[.646,.149,.115,.176,.178,.331],
 [.659,.092,.062,.204,.207,.328]
]
function rest(ctx,q,rear){
 const {g,kit,hide,insert,thread,back,edging}=ctx
 const {steps,rail,loft,sample,facet}=kit
 const central=(u,h)=>{
  const [,w,a,z]=sample(form,h)
  const flare=smoothstep(h,.379,.521)*(1-smoothstep(h,.521,.63))
  const turn=.065*flare*u**6
  const seam=bell(h,.346,.009)
  const edge=.008*u**10+.004*bell(h,.521,.009)
  const high=h-turn
  const d=z-.214*turn+.006*u*u+edge+.006*seam-.006*bell(h,.426,.061)
  return q(u*Math.min(w,a),high,d)
 }
 const heights=[...steps(15,.079,.328,h=>h),.339,.346,.352,
  ...steps(14,.364,.511,h=>h),.517,.521,.526,...steps(12,.531,.659,h=>h)]
 const centre=heights.map(h=>steps(20,-1,1,u=>central(u,h)))
 const shoulder=heights.indexOf(.521)
 loft(g,insert,centre.slice(0,shoulder+1))
 loft(g,hide,centre.slice(shoulder))
 const split=heights.indexOf(.346)
 rail(g,edging,centre[split],.0017,20)
 rail(g,edging,centre[shoulder],.0018,21)
 for(const side of sides){
  const wing=heights.map(h=>{
   const [,w,a,z,t,b]=sample(form,h)
   const corner=central(side,h)
   const u=smoothstep(h,.527,.659),width=w-a,reach=(rear?lerp(z,t,.422):t)+.008*u
   const join=(f,d,k)=>{
    const p=q(side*(a+width*f),h,d)
    p[1]=lerp(corner[1],p[1],k)
    return p
   }
   return [corner,join(.053,z+.001,.031),join(.114,z-.006,.087),
    join(.179,lerp(z,reach,.39),.223),join(.291,lerp(z,reach,.776),.376),
    join(.468,reach+.003,.519),join(.508,reach+.002,.608),join(.557,reach-.001,.697),
    join(.697,reach+.003,.812),join(.864,lerp(reach,b,.077),.91),
    join(.958,lerp(reach,b,.19),.955),join(1,lerp(reach,b,.363),1),
    join(.996,lerp(reach,b,.64),1),join(.932,lerp(reach,b,.798),1),
    join(.731,lerp(reach,b,.916),1),join(.446,b-.009,1),join(.118,b-.003,1)]
  })
  loft(g,hide,wing)
  for(const k of [0,6]){
   const line=wing.map(r=>r[k])
   rail(g,edging,line,k?.00134:.00183,36)
   if(k)lockstitch(kit,g,thread,wing.slice(2,-4).map(r=>r[7]),.0049,.00078)
  }
  if(!rear){
   const seam=steps(16,0,1,(t,i)=>{
    const h=.413+.084*t
    const top=heights.findIndex(y=>y>=h),j=top-1
    const f=(h-heights[j])/(heights[top]-heights[j])
    return wing[j][i].map((v,k)=>lerp(v,wing[top][i][k],f))
   })
   rail(g,edging,seam,.00121,23)
  }
  const backrest=heights.map((h,i)=>{
   const [,w,a,z,t,b]=sample(form,h)
   const x=a+.118*(w-a)
   return [wing[i].at(-1),q(side*x*.866,h,b+.003),q(side*x*.553,h,b+.009),q(0,h,b+.013)]
  })
  loft(g,hide,backrest)
  for(const i of [0,wing.length-1]){
   const mid=centre[i].slice(side===1?10:0,side===1?undefined:11)
   if(side===-1)mid.reverse()
   facet(g,hide,[...mid,...wing[i].slice(1),...backrest[i].slice(1)])
  }
 }
 if(rear)return
 // A hard moulded rear shell with a high centre and a stitched storage
 // pocket below it. The shell wraps the side seam near shoulder height.
 const outer=(u,h,extra=0)=>{
  const [,w,a,z,t,b]=sample(form,h)
  return q(u*w*.983,h,b+.018-.014*u*u-(b-t)*(.031*u**4+.184*u**10)+extra)
 }
 const shell=steps(26,0,1,t=>steps(28,-1,1,u=>{
  const h=.094+t*(.493-.101*u**4-.027*u*u)
  return outer(u,h)
 }))
 loft(g,back,shell)
 rail(g,back,shell.at(-1),.0036,34)
 for(const i of [0,28])rail(g,back,shell.map(row=>row[i]),.005,29)
 const pocket=steps(15,0,1,t=>steps(22,-1,1,u=>{
  const v=.742*u-.065*u**9*(1-t)**4,h=.115+.198*t-.005*(1-u**2)*t
  return outer(v,h,.001+.027*t*(1-u**6))
 }))
 loft(g,back,pocket)
 rail(g,back,pocket.at(-1),.0056,32)
 for(const i of [0,22])rail(g,back,pocket.map(row=>row[i]),.0032,16)
 lockstitch(kit,g,edging,pocket.at(-2),.0051,.00052)
}

function headrest(ctx,q,rear){
 const {g,kit,hide,edging,thread}=ctx
 const {loft,facet,sample,rail,steps}=kit
 const cap=[
  [.57,.064,.193,.291],[.584,.094,.172,.315],
  [.62,.113,.165,.335],[.662,.12,.17,.342],
  [.724,.112,.177,.345],[.823,.101,.187,.336],
  [.858,.089,.201,.321],[.872,.068,.219,.301],[.876,.047,.238,.28]
 ]
 const ring=(h,t,offset=0)=>{
  const [,w,a,b]=sample(cap,h)
  const x=w*arc(Math.sin(t)),z=(a+b)*.5-(b-a)*.5*arc(Math.cos(t))
  return q(x*(rear?.942:1),rear?.594+(h-.57)*.79:h,z+offset)
 }
 const top=.876
 const rows=steps(23,.57,top,h=>steps(32,-Math.PI,Math.PI,t=>ring(h,t)))
 loft(g,hide,rows)
 for(const row of [rows[0],rows.at(-1)])facet(g,hide,row)
 const rim=steps(26,-1,1,t=>ring(.617+.031*t**6,t*1.031,-.002))
 for(const s of sides){
  const seam=steps(24,.648,top-.007,h=>ring(h,s*1.031,-.0021))
  rail(g,edging,seam,.00187,27)
  lockstitch(kit,g,thread,steps(25,.651,top-.012,h=>ring(h,s*1.106,-.002)),.0048,.00074)
 }
 rail(g,edging,rim,.00176,24)
}

function cushion(ctx,q,side){
 const {g,kit,hide,insert,back,thread,edging,m}=ctx
 const {loft,steps,rail,facet,box,cyl}=kit
 const start=-.423
 const touch=(u,t)=>{
  const across=.157+.009*Math.sin(Math.PI*t)-.018*t**5
  const roll=(1-t)**25
  const z=lerp(start,.101,t)+.006*roll+.021*u**4*(1-t)**3
  const fold=bell(t,.215,.019)+bell(t,.686,.02)
  const h=.129+.056*(1-t)**2-.085*roll-.005*fold+.006*u*u-.009*u**12
  return [u*across,h,z]
 }
 const rows=steps(42,0,1,t=>steps(20,-1,1,u=>q(...touch(u,t))))
 loft(g,insert,rows)
 for(const t of [.215,.686])rail(g,edging,steps(16,-1,1,u=>q(...touch(u,t))),.00172,17)
 for(const s of sides){
  const rim=steps(42,0,1,t=>{
   const [a,y,z]=touch(1,t)
   const flare=Math.sin(Math.PI*t)**.782
   const peak=y+.012+flare*.041
   const w=a+.064+.026*flare-.057*(1-t)**12-.016*t**6
   const p=(k,h,d=0)=>q(lerp(a,w,k)*s,h,z+d)
   const gap=.025*(1-t)**5
   return [p(0,y),p(.116,y+.007),p(.257,lerp(y,peak,.603)),p(.412,peak-.006),
    p(.595,peak,gap*.667),p(.727,peak-.004,gap*.928),p(.841,peak-.014,gap),p(.942,peak-.03,gap),
    p(1,lerp(peak,.029,.546),gap),p(.955,.077,gap),p(.853,.043,gap),p(.693,.036,gap)]
  })
  loft(g,hide,rim)
  rail(g,edging,rim.map(r=>r[0]),.00155,38)
  rail(g,edging,rim.map(r=>r[6]),.00168,38)
  lockstitch(kit,g,thread,rim.map(r=>r[5]),.0055,.00082)
  const underside=rim.map((r,i)=>[r.at(-1),q(0,.029,touch(1,i/42)[2])])
  loft(g,back,underside)
  for(const i of [0,42]){
   const row=rows[i].slice(s<0?0:10,s<0?11:undefined)
   if(s<0)row.reverse()
   facet(g,hide,[...row,...rim[i].slice(1),underside[i][1]])
  }
 }
 const base=steps(20,0,1,t=>{
  const width=.233-.045*(1-t)**6-.022*t**5
  const z=lerp(-.406,.127,t)
  return [[-.838,.006],[-.973,.018],[-1,.071],[-.947,.088],[.947,.088],
   [1,.071],[.973,.018],[.838,.006],[-.838,.006]].map(([u,h])=>q(u*width,h,z))
 })
 loft(g,back,base)
 for(const row of [base[0],base.at(-1)])facet(g,back,row)
 // Power seat controls on the outboard edge. The rocker, tilt switch and
 // round lumbar selector stay separate from the moving door.
 const where=(u,h,d)=>q(u*side,h,d)
 box(g,back,...where(.232,.041,-.175),.018,.079,.269)
 box(g,edging,...where(.247,.044,-.218),.016,.027,.093,.052)
 box(g,m.metal,...where(.256,.05,-.218),.006,.009,.075,.052)
 box(g,edging,...where(.245,.059,-.136),.018,.062,.026,.266)
 box(g,m.metal,...where(.255,.063,-.14),.006,.048,.009,.266)
 cyl(g,edging,...where(.245,.047,-.081),.023,.025,.021,0,Math.PI/2,18)
 cyl(g,back,...where(.257,.047,-.081),.016,.019,.004,0,Math.PI/2,18)
}

// Both outer cushions share their edge vertices with the centre pad. This
// keeps one continuous front roll across the width of the second row.
function rearPan(ctx,y){
 const {kit,g,hide,insert,edging,thread}=ctx
 const {steps,loft,rail}=kit
 for(const s of sides){
  const line=(t,u)=>{
   const edge=u/.668
   const corner=edge**14
   const bend=(1-t)**22
   const cross=bell(u,.423,.18)
   const x=u*(1-.076*bend-.029*corner*t**6)
   const z=lerp(.502,.998,t)+.048*corner*(1-t)**9+.022*bend
   const seam=.006*bell(u,.229,.009)+.007*bell(u,.594,.011)
   const fold=.005*cross*(bell(t,.272,.024)+bell(t,.677,.021))
   const top=.153+.038*(1-t)**2-.115*bend-.018*cross-.021*t**6
   const lip=.021*bell(u,.642,.044)-.049*corner**3
   return [s*x,y+top+lip-seam-fold,z]
  }
  const columns=[0,.084,.146,.192,.207,.216,.229,.241,.253,.267,
   ...steps(12,.28,.574,x=>x),.588,.594,.606,.623,.638,.651,.659,.665,.668]
  const rows=steps(34,0,1,t=>columns.map(x=>line(t,x)))
  loft(g,hide,rows.map(row=>row.slice(0,10)))
  loft(g,insert,rows.map(row=>row.slice(9,25)))
  loft(g,hide,rows.map(row=>row.slice(24)))
  for(const i of [6,24]){
   rail(g,edging,rows.map(r=>r[i]),.0016,28)
   lockstitch(kit,g,thread,rows.map(r=>r[i+1]),.0052,.00074)
  }
  for(const t of [.272,.677])rail(g,edging,steps(12,.267,.594,x=>line(t,x)),.00136,16)
  loft(g,hide,rows[0].map(([x,h,z])=>[[x,h,z],[x,y+.051,z+.037],[x,y+.019,z+.072]]))
  loft(g,hide,rows.map(r=>{
   const [x,h,z]=r.at(-1)
   return [[x,h,z],[x-s*.012,y+.063,z+.011],[x-s*.038,y+.013,z+.042]]
  }))
 }
}

export function comfortSeats(parent,kit,m,id,{base}){
 const g=new T.Group()
 g.name='Tesla seats'
 parent.add(g)
 const opts={side:T.DoubleSide}
 const hide=kit.std(0x27292c,.028,.56,opts)
 const back=kit.std(0x171a1e,.03,.589,opts)
 const thread=kit.std(0x63676a,.062,.527,opts)
 const edging=kit.std(0x111215,.018,.734,opts)
 const insert=kit.std(0x343638,.021,.687,opts)
 const ctx={g,kit,m,hide,insert,thread,edging,back}
 rearPan(ctx,base+.058)
 for(const side of sides)for(const rear of [false,true]){
  const q=(x,h,z)=>[side*(rear?.442:.415)+x*(rear?.977:1),
   base+(rear?.058+h*.895:h),rear?.883+.915*z:z]
  if(!rear)cushion(ctx,q,side)
  rest(ctx,q,rear)
  headrest(ctx,q,rear)
 }
 kit.bake(g)
 upholsteryMap(g,insert,kit)
 for(const obj of g.children){
  if(obj.material===insert)obj.name='perforated panels'
  if(obj.material===hide)obj.name='seat bolsters'
  if(obj.material===back)obj.name='moulded seat backs'
 }
 const update=tint=>{
  const white=tint===4||(!tint&&id==='modely')
  hide.color.set(white?0xc8c5c0:0x222428)
  insert.color.set([white?0xdbd8d4:0x313336,0x823437,0x45616c,0x875936,0xdbd8d4,0x292b2f][tint])
  thread.color.set([white?0xfffdfa:0x61666c,0xe53b39,0x70c4ea,0xf8a653,0xfffdfa,0x5a6065][tint])
  edging.color.set(white?0x827f7b:0x101216)
 }
 update(0)
 return {hide,update}
}
