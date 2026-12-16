import * as T from 'three'
import {interiorMirror} from './door-mirror.js'
import {shiftLevel,shiftColor} from './cars.js'
import {teslaDisplay} from './tesla-display.js'
import {secondRow} from './tesla-seats.js'
import {horse,crest,teslaLetters} from './insignia.js'
const pi=Math.PI,tau=2*pi
const sides=[-1,1]
const mix=(a,b,t)=>a+(b-a)*t
const curve=(v,p=.62)=>Math.sign(v)*Math.abs(v)**p

// The exterior cameras see the same seat position as the seated avatar.
// Cross sections describe the shell, leather bolsters and perforated insert
// separately, so the painted body never doubles as the interior floor.
export function cabinDetail(body,m,kit,id){
 const {box,rail,hoop,loft,facet,bake,steps,strut,pod,cyl,std}=kit
 const tesla=id==='modely'||id==='model3',ev=tesla||id==='electric',suv=id==='trail'
 const gt=id==='porsche',f8=id==='ferrari',sport=!ev&&!suv
 const base=suv?.765:id==='modely'?.495:ev?.371:id==='drift'?.316:.255
 const height=suv?1.197:id==='modely'?1.065:ev?.937:id==='drift'?.823:f8?.809:.757
 const z=sport?.05:-.04,dx=-.408
 const main=new T.Group();main.name='passenger compartment';body.children[0].add(main)
 const half=pi/2,ds={side:T.DoubleSide}
 const leather=std(tesla?0x4b4c51:0x28292d,.04,.612,ds)
 const shadow=std(0x080b10,.01,.93,ds)
 const satin=std(0x161b21,.16,.49,ds)
 const mat=std(0x17191e,.016,.962,{...ds,envMapIntensity:.15})
 const inlay=std(tesla?0x5f646b:f8?0x382d28:0x3d3f44,.07,.745,ds)
 const color=tesla?0x89bfff:gt?0xb9ad85:f8?0xf6b51d:0xad4a4d
 const stitch=std(color,.17,.375,ds)
 const red=std(0xb52c29,.14,.366,ds)
 const floor=suv?.462:ev?(id==='modely'?.265:.22):id==='drift'?.235:.199
 const dashZ=ev?-.79:-.685
 const inset=(parent,mat,rows)=>{
  loft(parent,mat,rows)
  facet(parent,mat,rows[0]);facet(parent,mat,rows.at(-1))
 }
 // A section with rounded corners. This is also used for the console lid
 // and the head restraints. The last angle is shared with the first.
 const ellipse=(x,y,z,w,d,n=20)=>steps(n,0,tau,t=>[x+w*curve(Math.cos(t)),y,z+d*curve(Math.sin(t))])
 box(main,shadow,0,floor-.047,.144,1.52,.086,sport?1.974:2.5)
 // A bulkhead hides the return where the bonnet drops behind the dash.
 box(main,shadow,0,(floor+height-.192)/2,-.693,1.406,height-floor-.171,.067)
 box(main,shadow,0,(floor+height-.218)/2,-.648,.303,height-floor-.189,.115)
 box(main,shadow,0,mix(height,floor,.52),sport?.603:1.335,1.49,height-floor+.024,.093)
 for(const s of sides){
  const point=(x,h,d)=>[s*x,h,d]
  const foot=steps(12,0,1,t=>{
   const x=.124+.598*t
   return [point(x,height-.035,-.937),point(x,floor+.156,-.838),point(x,floor+.026,-.621),
    point(x,floor+.021,.381),point(x,floor+.074,sport?.52:1.283)]
  })
  loft(main,shadow,foot)
  const carpet=steps(18,0,1,t=>{
   const x=.202+.449*t,r=.029*(2*t-1)**12
   return [point(x,floor+.102-r,-.689+r),point(x,floor+.035,-.55),
    point(x,floor+.03,-.381),point(x,floor+.026,-.107-r)]
  })
  loft(main,mat,carpet)
  for(const row of [carpet[0],carpet.at(-1)])rail(main,shadow,row,.005,17)
  for(const k of [0,3])rail(main,shadow,carpet.map(row=>row[k]),.005,16)
  for(const x of [.218,.634])cyl(main,shadow,s*x,floor+.028,-.161,.01,.011,.005,0,0,15)
  if(s<0){
   box(main,shadow,-.425,floor+.034,-.436,.195,.008,.156)
   for(let j=-4;j<=4;j++)box(main,mat,-.425,floor+.038,-.436+j*.015,.18,.005,.007)
   box(main,m.metal,-.606,floor+.093,-.626,.084,.16,.014,-.663)
   for(let j=-2;j<=2;j++)box(main,shadow,-.606+j*.014,floor+.098,-.62,.006,.131,.006,-.663)
  }
  // Close the front wheel housing on the cabin side of the A pillar.
  inset(main,shadow,steps(7,-.851,-.589,d=>[
   point(.642,floor,d),point(.667,height-.243,d),point(.718,height-.149,d),
   point(.762,height-.145,d),point(.779,floor,d),point(.642,floor,d)
  ]))
  const back=sport?.417:.201
  if(!tesla)inset(main,shadow,steps(14,back,sport?.699:1.333,d=>{
   const h=height+(d-back)*.017
   return [point(.711,floor,d),point(.703,h-.146,d),point(.736,h-.026,d),
    point(.766,h,d),point(.806,h-.024,d),point(.8,floor-.019,d),point(.711,floor,d)]
  }))
  if(id==='drift'){
   rail(main,m.chrome,[point(.693,base,.526),point(.683,.784,.561),point(.587,1.207,.562),[0,1.261,.554]],.027)
   rail(main,m.chrome,[point(.69,base,.601),point(-.581,1.213,.632)],.022)
  }
  for(const rear of sport?[false]:[false,true]){
   const x=.415*s,o=z+(rear?tesla?.933:.809:0),y=base+(rear?.058:0)
   const scale=rear?.912:1
   const fulcrum=o+.118
   const leg=rear?.207:.168,baseW=rear?.276:.239
   if(!rear||!tesla)for(const side of sides){
    const r=x+leg*side
    const gap=Math.max(.026,y-floor)
    // Stamped seat runner with separate feet and a sliding track.
    for(const d of [-.27,.036]){
     const foot=steps(6,0,1,t=>ellipse(r,floor+.011+gap*t,o+d,.039-.007*t,.065-.014*t,12))
     inset(main,satin,foot)
    }
    if(gap>.082)inset(main,satin,steps(9,0,1,t=>ellipse(r,floor+gap*(.083+.826*t),o-.116,.038+.005*t,.218-.012*t,14)))
    box(main,satin,r,y-.021,o-.096,.059,.043,.452)
    box(main,m.metal,r,y+.012,o-.114,.039,.018,.474)
   }
   inset(main,satin,[[.001,.81,.213],[.017,.96,.238],[.071,1,.244],[.086,.97,.222]]
    .map(([h,w,d])=>ellipse(x,y+h,o-.116,baseW*w,d)))
   // Scalloped pan flanked by high bolsters on the coupe seats.
   const pad=steps(20,0,1,u=>{
    const d=o-.363+.479*u,lip=.036*(1-u)**2
    const high=.124+lip+.009*Math.sin(u*pi)
    const sw=baseW*(.858+.163*Math.sin(u*pi)**.433)
    const raise=(sport?.062:.041)*Math.sin(u*pi)**.786
    return [[-1,-.046],[-1.041,-.007],[-.922,raise*.91],[-.786,raise],[-.649,.011],
     [-.422,.004],[0,0],[.422,.004],[.649,.011],[.786,raise],[.922,raise*.91],[1.041,-.007],[1,-.046]]
     .map(([v,h])=>[x+v*sw,y+high+h,d])
   })
   loft(main,leather,pad)
   loft(main,inlay,pad.map(row=>row.slice(4,9).map(([a,b,c])=>[a,b+.001,c])))
   const front=pad[0]
   loft(main,leather,front.map(([a,b,d])=>[[a,b,d],[a,b-.014,d-.016],[a,y+.072,d-.011],[a,y+.051,d+.022]]))
   for(const j of [3,9])rail(main,stitch,pad.map(a=>a[j]),.0019,18)
   // Tapered seat shell. Both lumbar and shoulder bolsters project forward.
   const profile=[
    [.061,.215,.086,.028],[.15,.254,.103,.076],[.223,.256,.097,.087],
    [.319,.242,.085,.062],[.422,.236,.078,.046],[.485,.249,.071,.064],
    [.531,.23,.07,.052],[.596,.178,.067,.028],[.621,.126,.057,.024]
   ]
   const mapRow=([h,w,d,wing])=>{
    const back=fulcrum+.265*h,Y=y+h*scale
    return [[-.975,.69],[-1.034,-.19],[-.966,-.89],[-.807,-1.084],[-.706,-1.04],[-.593,-.989],
     [-.432,-1.14],[0,-1.21],[.432,-1.14],[.593,-.989],[.706,-1.04],[.807,-1.084],[.966,-.89],
     [1.034,-.19],[.975,.69],[.721,.982],[0,1.115],[-.721,.982],[-.975,.69]]
     .map(([v,k],i)=>[x+w*v,Y,back+d*k-(i>0&&i<14?Math.max(0,1-Math.abs(Math.abs(v)-.83)*4)*wing:0)])
   }
   const cushion=profile.map(mapRow)
   if(tesla&&!rear){
    // A fluted hard shell wraps around each front seat, with a flexible
    // pocket sewn to the lower edge and piping around the shoulders.
    const back=cushion.slice(1,7).map(a=>a.slice(14).map(([x,y,z])=>[x,y,z+.005]))
    for(const j of [0,4])rail(main,leather,back.map(a=>a[j]),.004,15)
    rail(main,satin,back.at(-1),.004,15)
    const pocket=steps(26,-1,1,u=>{
     const f=1-u**4,X=x+u*.184
     return [[X,y+.131,fulcrum+.125+.031*f],[X,y+.193,fulcrum+.148+.03*f],
      [X,y+.257,fulcrum+.165+.042*f],[X,y+.328-.029*f,fulcrum+.164+.052*f]]
    })
    loft(main,shadow,pocket)
    rail(main,leather,pocket.map(a=>a.at(-1)),.006,24)
   }
   inset(main,leather,cushion)
   loft(main,inlay,cushion.map(row=>row.slice(5,10).map(([a,b,c])=>[a,b,c-.002])))
   loft(main,satin,cushion.map(row=>row.slice(14).map(([a,b,c])=>[a,b,c+.003])))
   for(const v of [3,11])rail(main,stitch,cushion.map(a=>a[v]),.0025,16)
   for(const j of [2,3,4,5]){
    const row=cushion[j]
    rail(main,leather,row.slice(5,10).map(([a,b,c])=>[a,b,c-.002]),.0038,8)
   }
   const neck=y+.597*scale
   for(const b of [-.079,.079])cyl(main,m.metal,x+b,neck+.021,o+.278,.009,.01,.148)
   const pillow=[[.551,.109,.049],[.607,.127,.065],[.632,.147,.076],[.781,.139,.083],
    [.824,.126,.067],[.845,.099,.037],[.851,.067,.025]]
   const head=pillow.map(([h,w,d])=>ellipse(x,y+h*scale,o+.23+.156*(h-.545),w,d))
   inset(main,leather,head)
   for(const v of [11,19])rail(main,stitch,head.map(a=>a[v]),.0017,9)
   if(sport){
    for(const g of sides){
     const ox=x+g*.125
     pod(main,satin,ox,y+.541,o+.186,.054,.027,.014)
     pod(main,shadow,ox,y+.541,o+.18,.042,.016,.014)
     rail(main,stitch,[[ox,y+.501,o+.19],[ox+.043*g,y+.535,o+.184],[ox+.006*g,y+.579,o+.207]],.0028,8)
    }
   }
   // Power-seat switch panel is visible at the outer bolster.
   if(!rear&&y>floor+.084){
    const outer=x+s*.219
    box(main,satin,outer,y-.011,o-.114,.033,.091,.286)
    box(main,m.metal,outer+s*.019,y-.014,o-.163,.012,.019,.078)
    box(main,m.metal,outer+s*.019,y-.006,o-.087,.012,.04,.015,.291)
   }
   box(main,satin,x-.24*s,y+.153,o-.018,.038,.092,.064,-.14)
   box(main,red,x-.24*s,y+.194,o-.027,.029,.016,.045,-.14)
  }
 }
 if(gt){
  // The Clubsport hoop sits behind the buckets. Rear stays and a crossed
  // brace meet the carpeted shelf under the steep rear glass.
  const cage=std(0x555a60,.612,.33,ds)
  const platform=steps(27,.5,1.51,z=>{
   const top=.818+.041*(z-.5),w=.68-.151*(z-.5)
   return [[-w,top+.002,z],[-.61*w,top-.011,z],[0,top-.014,z],[.61*w,top-.011,z],[w,top+.002,z]]
  })
  loft(main,shadow,platform)
  for(const row of [platform[0],platform.at(-1)]){
   loft(main,shadow,row.map(([x,y,z])=>[[x,y,z],[x,.697,z]]))
  }
  for(const s of sides){
   const p=(x,y,z)=>[s*x,y,z]
   const path=[p(.64,.395,.427),p(.63,.728,.447),p(.578,1.016,.486),p(.519,1.105,.511),
    p(.39,1.128,.514),p(0,1.143,.519)]
   rail(main,cage,path,.022,25)
   strut(main,cage,p(.523,1.08,.512),p(.471,.839,1.237),.021)
   strut(main,cage,p(.487,1.082,.521),p(-.425,.859,1.097),.017)
   box(main,satin,s*.461,.835,1.197,.104,.023,.161,-.072)
   box(main,m.metal,s*.464,.855,1.208,.069,.011,.091)
   for(const t of sides)cyl(main,m.chrome,s*(.461+.032*t),.865,1.226,.006,.006,.006,0,0,6)
   rail(main,shadow,[p(.667,.726,.47),p(.654,.824,.721),p(.623,.845,1.02),p(.527,.861,1.481)],.017,19)
  }
  strut(main,cage,[-.608,.817,.471],[.608,.817,.471],.021)
  for(const k of [-1,1]){
   const x=dx+k*.112
   loft(main,stitch,steps(19,0,1,t=>{
    const y=.819+.013*Math.sin(pi*t),d=.236+.249*t
    return [[x-.018,y,d],[x+.018,y,d]]
   }))
   box(main,m.metal,x,.836,.386,.04,.009,.017)
  }
 }
 if(tesla)secondRow(main,m,kit,id,{leather,shadow,satin,mat,stitch,base,floor,height,ellipse,inset})
 else if(!sport){
  inset(main,leather,[.081,.396,.536,.576].map(h=>ellipse(0,base+h,.877+.229*h,.216,.112)))
  inset(main,leather,[[.595,.103],[.62,.131],[.729,.123],[.758,.086]].map(([h,w])=>ellipse(0,base+h,.991,w,.078)))
  box(main,leather,0,base+.148,.618,.392,.18,.467)
 }

 // Sculpted centre tunnel. The EV uses a covered charging tray and two
 // cup holders. The sports cars have a raised shifter and a switch bank.
 const lid=base+.266
 const tunnel=steps(18,-.696,tesla?.346:.39,d=>{
  const lofted=Math.max(0,(-.19-d)*1.5)**2,high=lid-.054+lofted*.237,w=.141+lofted*.065
  return [[-w,floor,d],[-w,high-.055,d],[-w+.015,high-.012,d],[-w+.032,high,d],
   [w-.032,high,d],[w-.015,high-.012,d],[w,high-.055,d],[w,floor,d]]
 })
 inset(main,satin,tunnel)
 for(const k of [2,5])rail(main,m.metal,tunnel.map(a=>a[k]),.005,18)
 inset(main,leather,[[-.059,.131,.214],[-.01,.144,.221],[.027,.14,.217],[.045,.123,.197]]
  .map(([h,w,d])=>ellipse(0,lid+h,.127,w,d)))
 for(const g of sides)rail(main,stitch,[[g*.128,lid+.029,-.058],[g*.129,lid+.041,.047],[g*.129,lid+.041,.242],[g*.121,lid+.031,.292]],.0025,11)
 if(ev){
  for(const s of sides){
   cyl(main,shadow,s*.061,lid-.051,-.198,.054,.053,.027)
   hoop(main,m.metal,s*.061,lid-.032,-.198,.051,.004,half)
   box(main,shadow,s*.065,lid+.012,-.381,.114,.01,.166,.418)
   box(main,m.metal,s*.065,lid-.013,-.301,.127,.011,.013)
  }
 }else{
  box(main,shadow,0,lid-.029,-.275,.203,.022,.304,.132)
  if(f8){
   for(const [i,d] of [-.368,-.276,-.184].entries()){
    const y=lid-.003+.014*(2-i)
    cyl(main,satin,0,y,d,.041,.047,.041,.179)
    hoop(main,m.chrome,0,y+.022,d,.036,.0035,half+.179)
    box(main,m.chrome,0,y+.023,d,.019,.003,.006,.18)
   }
  }else{
   strut(main,m.metal,[0,lid-.027,-.281],[0,lid+.087,-.245],.029,.019)
   pod(main,leather,0,lid+.096,-.237,.037,.034,.044)
   for(const g of sides)for(let i=0;i<4;i++)box(main,m.metal,.072*g,lid+.012-.007*i,-.353+.046*i,.031,.017,.03,.132)
  }
 }
 // Sweep the fascia back towards the doors and blend its crown around
 // the instrument binnacle. The air outlets sit below the leading edge.
 const dy=height-.042,dz=tesla?-.476:-.369
 const panelWidth=f8?.776:gt?.755:.788
 const rearAt=x=>dashZ+.214-.056*(x/panelWidth)**2
 const crown=x=>!ev?.087*Math.exp(-(((x-dx)/.205)**4)):0
 const dash=steps(62,-panelWidth,panelWidth,x=>{
  const high=height-.021-.029*(x/panelWidth)**2
  const d=rearAt(x),bend=crown(x)
  const wheelWell=(gt?.165:f8?.094:.051)*T.MathUtils.smoothstep(Math.abs(x),.376,.581)
  return [[x,high-.162,d-.496+wheelWell],[x,high-.041,d-.416+.692*wheelWell],[x,high,d-.243],
   [x,high+.009+bend*.641,d-.144],[x,high+.006+bend,d-.067],
   [x,high-.002+bend,d-.021],[x,high-.019+bend,d+.002],[x,high-.041+bend,d],
   [x,high-.091,d-.042],[x,high-.127,d-.006],[x,high-.179,d+.004],
   [x,high-.219,d-.011],[x,high-.292,d-.115],[x,high-.313,d-.272],[x,high-.162,d-.496+wheelWell]]
 })
 inset(main,satin,dash)
 loft(main,leather,dash.map(row=>row.slice(9,13).map(([x,y,d])=>[x,y,d+.002])))
 rail(main,stitch,dash.map(row=>row[6]),.0028,58)
 rail(main,m.metal,dash.map(a=>a[9]),.006,58)
 for(const g of sides){
  const x=g*(panelWidth-.085),y=height-.121,d=rearAt(x)+.004
  if(f8){
   cyl(main,shadow,x,y,d,.065,.054,.039,half)
   for(const r of [.059,.044])hoop(main,m.metal,x,y,d+.022,r,.0045)
   for(let i=0;i<8;i++){
    const a=i*pi/4
    box(main,m.metal,x+.027*Math.cos(a),y+.027*Math.sin(a),d+.024,.04,.006,.009,0,0,a+.179)
   }
  }else if(!ev){
   box(main,shadow,x,y,d-.004,.126,.076,.044)
   for(let j=-2;j<=2;j++)box(main,m.metal,x,y+j*.012,d+.018,.116,.0042,.011,.104)
  }
 }
 // Brake and accelerator in the driver's footwell.
 for(const [x,w] of [[dx-.052,.081],[dx+.091,.047]]){
  strut(main,satin,[x,floor+.211,-.776],[x,floor+.122,-.649],.013)
  box(main,m.metal,x,floor+.105,-.621,w,.093,.013,-.604)
  for(const i of [-1,0,1])box(main,shadow,x+i*.012,floor+.109,-.611,.006,.071,.005,-.604)
 }
 const lcd=kit.led(0x9ccfe9,ds)
 const clock=kit.led(f8?0xffbd36:0xe9e6db,ds)
 let needle,consoleDisplay
 if(ev||gt){
  const w=ev?.385:.312,h=ev?.222:.133
  const cy=height-(ev?.047:.109),cz=rearAt(0)+(ev?.046:.021)
  const center=new T.Group()
  center.position.set(0,cy,cz);center.rotation.x=-.193
  box(center,satin,0,0,0,w+.017,h+.017,.025)
  box(center,shadow,0,0,.014,w,h,.006)
  if(tesla){
   const map=kit.texture(606,352,()=>{})
   const c=map.image.getContext('2d')
   const panel=kit.mesh(center,new T.PlaneGeometry(w,h),kit.led('#ffffff',{map,alphaTest:.2}),0,0,.018)
   panel.name='vehicle display'
   let previous
   consoleDisplay=state=>{
    if(!state.car)return
    const paint=state.car.paint||state.car.tint||'#ffffff',mode=state.rearView?(state.studioNight?'night':'day'):'street'
    const key=paint+mode
    if(previous===key)return
    previous=key
    c.clearRect(0,0,606,352)
    teslaDisplay(c,{car:state.car,charge:1,opening:0,gear:'P',steer:0},0,mode!=='day')
    map.needsUpdate=true
   }
  }else{
   // Schematic waterfront and streets on the centre screen.
   const pt=(a,b)=>[a*w,b*h,.019]
   const sea=steps(13,-.5,.5,t=>{
    const u=.204+.093*Math.sin(t*7+.141)
    return [pt(u,t),pt(u+.048,t)]
   })
   loft(center,lcd,sea)
   for(let j=-2;j<=2;j++)rail(center,m.metal,[pt(-.083,.134*j),pt(.258,.146*j+.076),pt(.496,.163*j+.141)],.0018,6)
   for(let j=0;j<5;j++)rail(center,m.metal,[pt(-.044+.103*j,-.447),pt(.091+.098*j,.466)],.0014,5)
   for(const g of sides)rail(center,lcd,[pt(-.306+.112*g,-.293),pt(-.306+.06*g,.159)],.001,4)
   box(center,m.metal,-.307*w,.004,.019,.024,.047,.005)
   for(let j=0;j<8;j++)box(center,lcd,w*(j-3.5)*.117,-.435*h,.02,.008,.004,.002)
  }
  main.add(center)
  for(const child of [...center.children])main.attach(child)
  main.remove(center)
 }
 if(!ev){
  const gauges=gt?[-.169,-.094,0,.094,.169]:f8?[-.118,0,.118]:[-.089,.089]
  const faceZ=rearAt(dx)+.024
  for(const v of gauges){
   const x=dx+v,cy=height-.032,r=v===0?.066:gt?.039:.058
   cyl(main,shadow,x,cy,faceZ-.02,r,r,.042,half)
   hoop(main,m.metal,x,cy,faceZ+.005,r,.004)
   if(v===0&&f8)cyl(main,clock,x,cy,faceZ+.003,r*.97,r,.003,half)
   for(let j=0;j<17;j++){
    const a=j*pi*1.53/16-pi*.263
    box(main,f8&&!v?shadow:j>13?red:clock,x+r*.835*Math.cos(a),cy+r*.835*Math.sin(a),faceZ+.005,.012,.0021,.002,0,0,a)
   }
   if(!needle&&(v===0||!gt&&!f8)){
    needle=new T.Group()
    needle.position.set(x,cy,faceZ+.008)
    box(needle,red,0,r*.367,0,.003,r*.872,.003)
    cyl(needle,satin,0,0,0,.009,.009,.009,half)
    bake(needle);main.add(needle)
   }else box(main,lcd,x,cy,faceZ+.006,.021,.004,.002)
  }
 }
 // Everything rotating with the driver's hands is underneath a single
 // column pivot. The bevels and perforated grip stay centred while turning.
 strut(main,satin,[dx,dy-.069,dashZ+.081],[dx,dy,dz],.055,.036)
 const wheel=new T.Group();main.add(wheel)
 wheel.name='steering wheel'
 wheel.position.set(dx,dy,dz);wheel.rotation.x=-.249
 const rim=t=>{
  const a=Math.cos(t),b=Math.sin(t),p=f8?.84:1
  const y=f8?Math.max(-.139,.173*curve(b,p)):.173*b
  return [.174*curve(a,p),y,0]
 }
 rail(wheel,satin,steps(64,0,tau,rim),.019,60)
 if(sport)rail(wheel,stitch,steps(4,half-.036,half+.036,rim),.0199,6)
 if(gt||f8){
  for(const g of sides){
   rail(wheel,m.metal,[[g*.103,-.078,-.028],[g*.122,.013,-.041],[g*.098,.111,-.027]],.012,16)
   rail(wheel,leather,steps(17,-.412,.431,a=>rim(a+(g<0?pi:0))),.023,16)
  }
 }
 for(const g of sides){
  const shape=steps(10,.026,.16,x=>{
   const k=(x-.026)/.134
   const h=.038-.015*k+.015*Math.sin(k*pi)
   const z=.017-.014*k
   return [[g*x,h-.019,z],[g*x,h*.52-.018,z+.008],[g*x,-h-.019,z-.004],[g*x,-h-.021,z-.018]]
  })
  loft(wheel,satin,shape)
  rail(wheel,m.metal,shape.map(a=>a[2]),.0037,11)
  if(!tesla)rail(wheel,satin,[[g*.039,-.041,.009],[g*.036,-.092,-.006],[g*.015,f8?-.13:-.164,.002]],.016,12)
  cyl(wheel,satin,g*.104,-.007,.027,.019,.017,.012,half)
  hoop(wheel,m.metal,g*.104,-.007,.033,.017,.003)
  box(wheel,m.metal,g*.104,-.007,.034,.011,.018,.004)
 }
 if(f8){
  cyl(wheel,red,-.073,-.068,.025,.022,.019,.017,half)
  cyl(wheel,satin,.073,-.068,.025,.02,.019,.015,half)
  box(wheel,red,.073,-.068,.035,.01,.033,.009,0,0,.47)
 }
 if(tesla){
  inset(wheel,satin,[[-.029,.066,.065],[-.006,.085,.064],[.031,.084,.063],[.043,.075,.056],[.046,.055,.044]]
   .map(([z,w,h])=>steps(34,0,tau,t=>{
    const y=curve(Math.sin(t))
    return [w*curve(Math.cos(t))*(1+.063*y),y*h-.006,z]
   })))
  for(const [i,letter] of teslaLetters.entries())for(const points of letter){
   const path=points.map(([x,y])=>new T.Vector2((x-10+(i-2)*32)*.00061,(y-9)*.00061))
   kit.mesh(wheel,new T.ShapeGeometry(new T.Shape(path)),m.chrome,0,0,.0466)
  }
 }else{
  cyl(wheel,satin,0,0,0,.071,.068,.073,half)
  if(f8||gt){
   const map=kit.texture(192,192,c=>{
    c.translate(96,96);c.scale(1.96,1.96)
    if(f8){c.scale(.854,1.133);horse(c)}else crest(c)
   })
   if(f8){
    cyl(wheel,clock,0,0,.038,.026,.026,.007,half,0,36)
    hoop(wheel,m.metal,0,0,.042,.025,.0026)
    rail(wheel,shadow,steps(12,-.054,.054,x=>[x,.174-2*x*x,.016]),.0064,21)
   }
   const size=f8?.046:.052
   const enamel=std(0xffffff,.14,.386,{map,alphaTest:.4})
   kit.mesh(wheel,new T.PlaneGeometry(size,size),enamel,0,0,f8?.042:.038).name='wheel badge'
  }else hoop(wheel,stitch,0,0,.039,.018,.004)
 }
 bake(wheel)
 let revStrip
 if(f8){
  const points=[],colors=[]
  for(let i=0;i<9;i++){
   const x=.011*(i-4),y=.174-2*x*x
   const color=new T.Color(shiftColor(i))
   for(let j=0;j<10;j++){
    points.push(x,y,.0232)
    for(const k of [j,j+1])points.push(x+.0039*Math.cos(k*tau/10),y+.0039*Math.sin(k*tau/10),.023)
    for(let k=0;k<3;k++)colors.push(color.r,color.g,color.b)
   }
  }
  revStrip=new T.BufferGeometry()
  revStrip.setAttribute('position',new T.Float32BufferAttribute(points,3))
  revStrip.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  revStrip.setDrawRange(0,0)
  kit.mesh(wheel,revStrip,kit.led(0xffffff,{vertexColors:true})).name='shift lights'
 }
 // Mirror stalk and a separate silvered insert under the windscreen header.
 const mirrorZ=ev?-.541:f8||id==='gt'?-.241:-.356,headerZ=mirrorZ-.052
 const pane=body.children[0].children.filter(o=>o.material?.name==='glazing')
 const ray=new T.Raycaster(new T.Vector3(.013,2.65,headerZ),new T.Vector3(0,-1,0))
 const mountY=(ray.intersectObjects(pane,false)[0]?.point.y??height+.333)-.032
 const mirrorY=mountY-(suv?.109:.074)
 // A stepped rubber foot seals the stalk against the curved screen.
 pod(main,satin,0,mountY+.017,headerZ,.041,.024,.024)
 loft(main,shadow,steps(20,-1,1,t=>{
  const x=.042*t,k=1-Math.abs(t)**4
  return [[x,mountY+.011*k,headerZ-.019*k],[x,mountY+.022*k,headerZ-.019*k],
   [x,mountY+.034*k,headerZ+.004*k],[x,mountY+.042*k,headerZ+.028*k],
   [x,mountY+.016*k,headerZ+.024*k],[x,mountY+.011*k,headerZ-.019*k]]
 }))
 strut(main,satin,[0,mountY,headerZ],[0,mirrorY,mirrorZ],.016,.012)
 main.userData.seat={x:dx,y:base+.135,z:z-.032,wheelY:dy,wheelZ:dz,scale:sport?.819:.923}
 const sight={model3:.014,modely:-.011,gt:.019,ferrari:.023,porsche:.016,drift:-.024,trail:-.03,electric:.006}
 interiorMirror(main,m,kit,new T.Vector3(0,mirrorY,mirrorZ+.018),main.userData.seat,sight[id])
 let last
 main.userData.update=state=>{
  consoleDisplay?.(state)
  if(revStrip)revStrip.setDrawRange(0,30*shiftLevel(state))
  if(needle)needle.rotation.z=2.18-4.45*Math.min(1,Math.max(0,state.rpm||0)/(state.car?.redline||9600))
  const tint=state.car?.mods?.trim||0
  if(last===tint)return
  last=tint
  stitch.color.set([color,0xff3136,0x68d4ff,0xff9f2e][tint])
  inlay.color.set([tesla?0x5f646b:f8?0x382d28:0x3d3f44,0x733033,0x42616b,0x765332][tint])
 }
 bake(main)
}
