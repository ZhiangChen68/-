import {trafficMesh,sides,range,section,sin,cos,PI,smoothstep,lerp,abs} from './traffic-mesh.js'

const ink=0x101721,black=0x090e16,chrome=0xc1c9d0,alloy=0x777f89,white=0xffffff
const turquoise=0x0d6265,matte=0x262d36,rubber=0x14161a
export const streetAxles=[-1.338,1.332]
export const tyreRadius=.337
export function streetWheel(){
 const g=trafficMesh(),pt=(a,r,x)=>[x,r*sin(a),r*cos(a)]
 const ring=(color,row,n=26)=>g.patch(color,range(n,0,2*PI,a=>row.map(([r,x])=>pt(a,r,x))))
 ring(rubber,[[.21,-.098],[.283,-.106],[.327,-.096],[.337,-.076],[.337,.071],[.326,.093],[.284,.107],[.212,.101]])
 for(const t of [.309,.265,.237])ring(matte,[[t,.104],[t-.004,.109]])
 ring(chrome,[[.227,.094],[.218,.108],[.209,.105]])
 ring(ink,[[.221,-.092],[.211,-.089],[.21,.105]])
 ring(alloy,[[.007,.017],[.174,.017],[.178,.029],[.01,.029]])
 for(let k=0;k<5;k++){
  const a=k*2*PI/5
  for(const s of sides){
   const spoke=range(4,0,1,t=>{
    const r=.048+t*.167,x=.082+.025*sin(t*PI*.855)
    const b=a+s*(.17*t+.12*t*t),da=.016/r
    return [pt(b-da,r,x-.018),pt(b-da,r,x),pt(b+da*.81,r,x+.002),pt(b+da,r,x-.014)]
   })
   g.patch(0x454d59,spoke)
   g.patch(chrome,spoke.map(r=>r.slice(1,3).map(([x,y,z])=>[x+.001,y,z])))
  }
 }
 ring(alloy,[[.054,.051],[.068,.079],[.057,.088],[.03,.092]],15)
 ring(ink,[[.034,.092],[.03,.096],[0,.096]],14)
 ring(chrome,[[.021,.097],[.013,.097]],12)
 return g.geometry()
}
const hull=[
 // station, width, top of the shoulder, deck height
 [-2.23,.852,.653,.718],[-2.052,.908,.714,.768],[-1.716,.939,.766,.809],
 [-1.338,.94,.797,.851],[-1.06,.922,.817,.872],[-.51,.913,.834,.884],
 [.033,.91,.848,.901],[.685,.916,.867,.918],[1.332,.941,.879,.937],
 [1.68,.932,.877,.941],[2.025,.901,.855,.938],[2.2,.845,.829,.889]
]
const panel=z=>section(hull,z)
const wrap=(x,z)=>z-Math.sign(z)*(.163*(x/.86)**4+.023*(x/.86)**2)*smoothstep(abs(z),1.812,2.251)
const face=(end,s=1)=> (x,y,d=0)=>{
 const z=end>0?2.2:-2.23
 return [s*x,y,wrap(x,z)+end*d]
}
function windows(hatch){
 // Glass base width, roof crown and outer drip rail
 return [
  [-1.191,.791,.868,.747],[-1.087,.823,.961,.724],[-.672,.824,1.232+(hatch?.07:0),.662],
  [-.385,.817,hatch?1.465:1.359,.628],[-.142,.812,hatch?1.552:1.427,.614],
  [.318,.811,hatch?1.582:1.456,.615],[.695,.819,hatch?1.579:1.419,.624],
  ...(hatch?[[1.265,.823,1.556,.635],[1.608,.819,1.514,.651],[1.787,.806,1.39,.677],[2.006,.775,.946,.748]]:
   [[.902,.82,1.352,.642],[1.398,.822,1.095,.701],[1.756,.786,.934,.746]])
 ]
}

// All distances use the same curves and tyre centres. Only the sampling
// rate and small fittings change when a car crosses the detail boundary.
export function streetCar(model,near){
 const paint=trafficMesh(),trim=trafficMesh(),pane=near?trafficMesh():trim
 const hatch=model===1,taxi=model===2
 const roof=windows(hatch),lo=roof[0][0],hi=roof.at(-1)[0]
 const lift=hatch?.046:0
 const glass=near?white:0x203444
 const arch=.369
 const stations=range(near?27:13,-2.23,2.2,t=>t)
 stations.push(lo,hi,-1.947,1.918,-.94,.952)
 for(const z of streetAxles){
  stations.push(...range(near?22:8,0,PI,a=>z-arch*cos(a)),z-arch-.006,z+arch+.006)
 }
 stations.sort((a,b)=>a-b)
 const cross=(s,z)=>{
  const [,w,b,h]=panel(z)
  const d=Math.min(...streetAxles.map(a=>abs(a-z)))
  const cut=d<arch+1e-6
  const low=cut?tyreRadius+Math.sqrt(Math.max(0,arch*arch-d*d)):.157+lift
  const y=b+lift,wheel=1-smoothstep(d,.359,.58)
  const lip=1-smoothstep(d,arch-.002,arch+.025)
  const w0=section(roof,z)[1]
  const p=(x,y)=>[x*s,y,wrap(x,z)]
  const h0=h+lift-.018
  const end=smoothstep(abs(z),1.914,2.23)
  const edge=w-.029+.022*wheel
  return [p(w0,h0),p(lerp(w0,w,.327),h0-.006),p(lerp(w0,w,.73),lerp(h0,y,.53)+.011),
   p(w-.006,y+.013),p(w,y-.003),p(w-.009,y-.025),p(edge,lerp(y,low,.37)),
   p(edge-.009+.011*wheel,lerp(y,low,.694)),p(edge+.005,lerp(y,low,.816)),
   p(edge,lerp(y,low,.907)),p(edge-.019*(1-lip)-.017*end,low),p(w-.198,low)]
 }
 const cap=(s,z)=>{
  const [,w]=section(roof,z)
  const top=panel(z)[3]+lift
  return range(near?14:5,0,1,t=>[s*w*t,top-.018*t*t,wrap(w*t,z)])
 }
 for(const s of sides){
  const p=(x,y,z)=>[x*s,y,z]
  const rows=stations.map(z=>cross(s,z))
  paint.patch(white,rows.map(r=>near?r.slice(0,11):[r[0],r[3],r[5],r[6],r[7],r[10]]),s<0)
  trim.patch(black,rows.map(r=>r.slice(10)),s<0)
  for(const zs of [stations.filter(z=>z<=lo),stations.filter(z=>z>=hi)])paint.patch(white,zs.map(z=>cap(s,z)),s<0)
  const cabin=z=>{
   const [,w,h,k]=section(roof,z),b=panel(z)[3]-.018+lift
   const y=h+lift,peak=y-b
   const pt=(x,r)=>p(x,y-r*peak,wrap(x,z))
   const row=[pt(0,0),pt(k*.637,.016),pt(k*.9,.05),pt(k,.104),pt(k+.021,.133),
    pt(lerp(k,w,.422),.396),pt(lerp(k,w,.846),.784),pt(w,1)]
   const seal=1-smoothstep(z,lo,lo+.094)+smoothstep(z,hi-.098,hi)
   if(seal)row.forEach(r=>{
    const f=r[0]/w
    r[1]=lerp(r[1],b+.018*(1-f*f)+.001,seal)
   })
   return row
  }
  const front=-.282,back=hatch?1.58:.84
  const roofBand=(a,b,n,mesh,color)=>mesh.patch(color,
   range(near?n:Math.ceil(n/3),a,b,z=>cabin(z).slice(0,4)),s<0)
  roofBand(lo,front,11,pane,glass)
  roofBand(front,back,14,paint,white)
  roofBand(back,hi,11,pane,glass)
  const rail=range(near?36:12,lo,hi,z=>{
   const row=cabin(z),q=hatch?.851:.976
   const d=smoothstep(z,q-.14,q+.381)
   const k=1-smoothstep(z,lo+.019,lo+.276)
   const r=lerp(.102,hatch?.227:.966,d)
   const u=k*.204+r
   const [x,y,t]=row[3],a=row[4],b=row[7]
   return [[x,y,t],[x+s*.033,y-.009,t],a.map((v,j)=>lerp(v,b[j],u))]
  })
  paint.patch(white,rail,s<0)
  const edge=(z,k)=>{
   const row=cabin(z)
   const d=smoothstep(z,(hatch?.851:.976)-.14,(hatch?.851:.976)+.381)
   const f=1-smoothstep(z,lo+.019,lo+.276)
   const u=f*.204+lerp(.102,hatch?.227:.966,d)
   const t=lerp(u,1,k),a=row[4],b=row[7]
   return [lerp(a[0],b[0],t)+s*.017*t*(1-t),lerp(a[1],b[1],t),a[2]]
  }
  const drape=(z,n)=>range(n,0,1,k=>edge(z,k))
  const glassRows=range(near?36:12,lo,hi,z=>drape(z,near?4:1))
  pane.patch(glass,glassRows,s<0)
  const finish=hatch?1.754:1.246
  const quarter=range(near?7:2,finish,hi,z=>drape(z,near?4:1).map(([x,y,d])=>[x+s*.005,y,d]))
  paint.patch(white,quarter,s<0)
  const span=hatch?1.895:1.338
  trim.stripe(ink,rail.filter(r=>r[0][2]<span).map(r=>r[2]),0,.011,0)
  trim.stripe(ink,glassRows.filter(r=>r[0][2]<span).map(r=>r.at(-1)),0,.012,0)
  const post=(z,run,w)=>trim.patch(ink,range(near?6:2,0,1,t=>sides.map(j=>{
   const [x,y,d]=edge(z+run*t+w*j,t)
   return [x+.007*s,y,d]
  })))
  post(.142,.072,.052)
  if(hatch)post(1.08,.121,.044)
  if(near){
   post(-.971,-.028,.016);post(finish,-.002,.018)
   for(const end of [lo,hi])trim.stripe(ink,cabin(end).slice(0,6),0,.004,.014)
   trim.stripe(chrome,glassRows.filter(r=>r[0][2]<finish).map(r=>r.at(-1)).map(([x,y,z])=>[x+.007*s,y-.008,z]),0,.004,0)
   for(const z of [front,back])trim.stripe(ink,cabin(z).slice(0,4),0,.004,.013)
   if(hatch)trim.patch(alloy,range(21,-.237,1.514,z=>{
    const y=cabin(z)[1][1]+.02
    return [p(.487,y-.036,z),p(.507,y,z),p(.536,y,z),p(.553,y-.048,z)]
   }))
  }
  if(near){
   // Each wiper rests just outside the actual windscreen. The two
   // bonnet shut lines meet the front of the sill at the glass corners.
   const edge=range(11,0,1,t=>{
    const z=lerp(-2.23,lo,t),x=.63+.131*t-.013*sin(t*PI)
    const h=panel(z)[3]+lift-.018*(x/section(roof,z)[1])**2
    return p(x,h+.002,wrap(x,z))
   })
   trim.stripe(ink,edge,.0026,0,0)
   const arm=range(8,0,1,t=>{
    const z=lo+.054+.027*t+.009*sin(t*PI)
    const r=cabin(z),x=.065+.556*t,y=lerp(r[0][1],r[2][1],(x/abs(r[2][0]))**2)
    return p(x,y+.006,z-.006)
   })
   trim.stripe(ink,arm,0,.009,-.005)
   trim.rod(black,p(.614,.869+lift,lo),arm[4],.008)
   const rim=cabin(back)
   if(hatch){
    const edge=range(9,0,1,t=>{
     const x=.683*t*t,y=rim[0][1]-.054*t**5
     return [p(x,y-.021,back-.018),p(x,y+.032,back+.101),p(x,y+.008,back+.232),p(x,y-.018,back+.216)]
    })
    paint.patch(white,edge,s<0)
    trim.patch(ink,edge.map(r=>[r[3],r[0]]))
    const post=range(14,1.784,hi-.028,z=>cabin(z).slice(2,5).map(([x,y,d],i)=>[x+s*.008,y+.004,d+.009]))
    trim.patch(0x8c1021,post)
    trim.stripe(0xc82021,post.slice(2).map(r=>[r[1][0],r[1][1],r[1][2]+.008]),.012,0,.002)
   }
  }
  // Thin door shut lines, handles and a mirror on a swept stalk.
  if(near){
   for(const z of [-.917,.213,1.09]){
    trim.patch(ink,range(10,0,1,u=>{
     const d=z-(z>1?.215*(1-u)**2:.019*Math.sin(u*PI))
     const row=cross(s,d),[x,y]=row[Math.max(1,10-Math.round(u*9))]
     return [[x+.003*s,y,d-.004],[x+.003*s,y,d+.004]]
    }))
   }
   for(const z of [.033,.879]){
    const [,w,y]=panel(z)
    trim.oval(ink,s*(w-.011),y-.089+lift,z,.009,.021,.104,10,4)
    trim.box(chrome,s*(w+.002),y-.084+lift,z,.024,.023,.154)
   }
   trim.rod(ink,p(.799,.873+lift,-.828),p(.962,.944+lift,-.765),.03)
   trim.oval(black,s*.991,.963+lift,-.758,.119,.063,.085,10,5)
   paint.oval(white,s*.991,.989+lift,-.76,.122,.052,.084,10,5)
   trim.oval(alloy,s*.992,.964+lift,-.692,.099,.04,.018,12,6,.606)
  }
  const skirt=hatch?trim:paint
  const sill=range(near?18:6,-.97,.962,z=>{
   const t=1-smoothstep(abs(z),.865,.972)
   return [p(.828,.157+lift,z),p(.896+.046*t,.144+lift,z),p(.899+.047*t,.166+lift,z),
    p(.882+.04*t,.199+lift,z),p(.844,.206+lift,z)]
  })
  skirt.patch(hatch?ink:white,sill,s<0)
  trim.patch(black,sill.map(r=>r.slice(0,2).map(([x,y,z])=>[x,y-.013,z])))
  for(const row of [sill[0],sill.at(-1)])skirt.cap(hatch?ink:white,row)
  if(taxi){
   const stripe=stations.filter(z=>z>=-.94&&z<=.952).map(z=>{
    const r=cross(s,z)
    return [r[6],r[7]].map(([x,y,d])=>[x+.006*s,y,d])
   })
   trim.patch(turquoise,stripe,s>0)
   if(near){
    trim.stripe(0xe6f2f0,stripe.map(([a])=>a),0,.009,0)
    const band=(z,u,dx)=>{const r=cross(s,z)
     return [lerp(r[6][0],r[7][0],u)+dx*s,lerp(r[6][1],r[7][1],u),z]}
    for(let j=0;j<2;j++)for(let i=0;i<7;i++){
     const z=-.691+.043*i+.021*j
     trim.patch(0xf8f7e9,[z,z+.021].map(v=>[band(v,.316+.124*j,.008),band(v,.44+.124*j,.008)]))
    }
    for(const z of [-.932,.192])trim.stripe(ink,[band(z,0,.009),band(z,1,.009)],0,0,.004)
   }
  }
  for(const z of streetAxles){
   const curve=rows.filter(row=>abs(row[10][2]-z)<arch+.000001).map(row=>{
    const [x,y,d]=row[10]
    const arc=(r,dx)=>[x+s*dx,y+(y-tyreRadius)*r/arch,d+(d-z)*r/arch]
    return [arc(hatch?.048:.036,-.022),arc(.016,.009),arc(.002,.01),row[10]]
   })
   const accent=hatch?trim:paint
   accent.patch(hatch?ink:white,curve,s<0)
   if(near){
    const liner=curve.map(r=>[p(.72,r[3][1],r[3][2]),p(.673,.171+lift,r[3][2])])
    trim.patch(black,liner)
    trim.patch(ink,curve.map((r,i)=>[r[3],liner[i][0]]))
   }else{
    const rim=range(10,0,2*PI,a=>[[.334,.721],[.334,.921],[.218,.928]].map(([r,x])=>p(x,tyreRadius+r*sin(a),z+r*cos(a))))
    trim.patch(rubber,rim,s<0);trim.cap(alloy,rim.map(r=>r[2]))
   }
  }
 }
 trim.box(ink,0,.233,0,1.531,.164,3.931)
 ends(paint,trim,near,lift,cap,cross)
 if(near){
  passengers(trim,hatch,lo,hi)
  const [y,d]=highStop(hatch)
  trim.box(black,0,y-.012,d-.052,.467,.061,.101)
  trim.box(0x720e22,0,y,d-.004,.432,.033,.007)
  if(hatch){
   const wipe=range(10,.061,.628,x=>[x,1.098+.038*x,1.978-.005*x])
   trim.rod(black,[0,1.032,2.016],wipe[4],.015)
   trim.stripe(black,wipe,0,.013,0)
  }
 }
 if(taxi)sign(trim,near)
 return [paint.geometry(),trim.geometry(),...(near?[pane.geometry()]:[])]
}

export const highStop=hatch=>hatch?[1.531,1.808]:[.977,1.685]

function outline(end,x){
 const t=(x-.399)/.432
 return end<0?.566+.044*t+.011*Math.sin(t*PI):.71+.029*t+.007*Math.cos(t*PI)
}

// Model the sockets and their light guides on the same swept surfaces.
// A single pair of instanced emitters can then serve all passenger cars.
export function streetLamp(end){
 const mesh=trafficMesh()
 for(const s of sides){
  const pt=face(end,s)
  const line=range(18,.415,.808,x=>{
   const h=outline(end,x)
   return [pt(x,h+.029,.022),pt(x,h+.014,.022)]
  })
  mesh.patch(white,line)
  const beam=end<0?range(13,.453,.753,x=>{
   const y=outline(end,x),cut=abs(Math.cos((x-.453)*PI/.15))
   return [pt(x,y-.01,.022),pt(x,y-.047+.024*cut**8,.023)]
  }):range(12,.395,.817,x=>{
   const y=outline(end,x)
   return [pt(x,y-.018,.023),pt(x,y-.041,.023)]
  })
  mesh.patch(white,beam)
  if(end>0)mesh.patch(white,range(8,0,.422,x=>[pt(x,.742,.022),pt(x,.753,.022)]))
 }
 return mesh.geometry()
}
export function streetBlinker(s){
 const mesh=trafficMesh()
 for(const end of sides){
  const pt=face(end,s)
  mesh.patch(white,range(7,.742,.832,x=>{
   const y=outline(end,x)
   return [pt(x,y+.017,.028),pt(x,y-.04,.029)]
  }))
 }
 return mesh.geometry()
}
function ends(paint,trim,near,lift,cap,cross){
 for(const end of sides){
  const isFront=end<0,z=isFront?-2.23:2.2
  const mid=isFront?.472:.535
  for(const s of sides){
   const pos=face(end,s),p=(x,y,d)=>pos(x,y+lift,d)
   // Reuse the exact edge of the fender so the bumper rolls into the
   // wheel opening without a daylight gap beneath the corner lamps.
   const side=cross(s,z),rim=cap(s,z).concat(side.slice(1,4))
   const skin=rim.map(([u,h,t])=>{
    const x=abs(u),k=x/abs(side[3][0])
    const lower=.157+lift
    const column=[.002,.027,.126,.347,.556,.699,.892]
    const relief=[-.021,.012,.009,-.001,.004,.001,.004]
    const row=column.map((f,i)=>{
     const point=pos(x,lerp(lower,h,f),relief[i]*(1-k**6))
     return point.map((v,j)=>lerp(v,side[10-i][j],k**18))
    })
    return [...row,[u,h,t]]
   })
   paint.patch(white,skin,s!==end)
   trim.stripe(ink,rim.map(([x,y,z])=>[x,y-.001,z+.002*end]),0,.0018,0)
   trim.patch(ink,skin.map(([a,b])=>[a,[b[0],b[1]-.024,b[2]+.017*end]]))
   const lamp=range(near?17:6,.386,.837,x=>{
    const y=outline(end,x),t=(x-.386)/.451
    return [p(x,y+.046,.01),p(x,y+.033,.019),p(x,y-.06+.012*t,.016),p(x,y-.073+.014*t,.01)]
   })
   trim.patch(isFront?ink:0x54091c,lamp,s>0)
   if(isFront){
    const air=range(near?11:4,0,1,t=>[
     p(.532*t,.199,.017),p(.568*t,.297,.014),p(.464*t,.407,.014)
    ])
    trim.patch(black,air)
    trim.patch(ink,range(10,0,1,t=>[p(.318*t,.523,.008),p(.419*t,.607,.009)]))
    trim.patch(chrome,range(7,0,.426,x=>[p(x,.594,.018),p(x,.606,.018)]))
    trim.patch(matte,range(near?9:3,.608,.809,x=>{
     const u=(x-.608)/.201
     return [p(x,.221+.055*u,.011),p(x,.383+.099*Math.sqrt(u),.014)]
    }))
    if(near){
     for(const y of [.235,.276,.317,.358]){
      trim.patch(matte,range(9,0,.514,x=>[p(x,y,.023),p(x,y+.009,.023)]))
     }
     trim.patch(chrome,range(9,.641,.775,x=>[p(x,.301,.023),p(x,.313,.023)]))
     for(const x of [.468,.543,.636,.705,.765])trim.box(alloy,...p(x,outline(end,x),.021),.013,.081,.004)
    }
   }else{
    trim.patch(ink,range(near?14:5,0,.806,x=>{
     const t=(x/.806)**4
     return [p(x,.147+t*.04,.021),p(x,.225+t*.066,.012),p(x,.28+t*.073,.011)]
    }))
    trim.patch(0x9e1420,range(6,.577,.777,x=>[p(x,.324,.014),p(x,.352,.014)]))
    trim.patch(ink,range(10,0,.431,x=>[p(x,.711,.009),p(x,.779,.011)]))
    if(near){
     trim.patch(alloy,range(8,.481,.709,x=>[p(x,.186,.03),p(x,.235,.027)]))
     trim.patch(black,range(7,.496,.696,x=>[p(x,.192,.034),p(x,.229,.031)]))
     trim.patch(ink,range(16,0,1,t=>[p(.427+.051*t,.346+t*.31,.009),p(.433+.051*t,.346+t*.31,.009)]))
     trim.patch(ink,range(7,0,.431,x=>[p(x,.345,.009),p(x,.354,.009)]))
    }
   }
  }
  const p=face(end)
  trim.box(ink,...p(0,mid+lift,.012),.478,.157,.024)
  trim.box(0x1c4487,...p(0,mid+lift,.027),.449,.135,.009)
  if(!near)trim.box(chrome,...p(0,mid+lift,.035),.351,.036,.002)
  trim.oval(chrome,...p(0,(isFront?.638:.789)+lift,.026),.064,.026,.014,10,4)
  trim.oval(ink,...p(0,(isFront?.639:.789)+lift,.036),.049,.017,.009,10,4)
 }
}

function passengers(trim,hatch,lo,hi){
 const h=hatch?.914:.837
 trim.box(ink,0,h-.063,lo+.259,1.525,.141,.526)
 trim.box(ink,0,h-.035,hi-.233,1.59,.093,.519)
 trim.box(black,0,.364,.206,1.457,.084,2.714)
 trim.box(ink,0,h-.033,1.142,1.52,.164,.304)
 for(const s of sides){
  trim.box(matte,.763*s,.644,.207,.084,.412,2.262)
  for(const z of [.215,1.06]){
   trim.oval(matte,.396*s,h-.099,z,.236,.324,.119,9,6,.479)
   trim.oval(ink,.396*s,h+.248,z+.036,.138,.127,.088,9,5,.623)
  }
 }
 trim.oval(0x2e404f,-.398,h-.048,.021,.224,.289,.138,12,7)
 trim.oval(0x30292b,-.393,h+.303,-.037,.107,.138,.126,12,8)
 trim.oval(0x141619,-.394,h+.354,-.031,.118,.11,.138,11,7)
 for(const s of sides){
  trim.rod(matte,[-.394+s*.166,h+.083,.044],[-.394+s*.221,h-.071,-.148],.066)
  trim.rod(0x344150,[-.394+s*.22,h-.071,-.148],[-.393+s*.138,h+.026,-.422],.043)
 }
 // Wheel, instrument brow, centre display, driver's neck and hands.
 trim.rod(0x493632,[-.393,h+.097,-.011],[-.393,h+.241,-.04],.079)
 trim.oval(ink,-.394,h+.012,-.737,.241,.099,.144,10,5)
 trim.box(black,0,h+.032,-.697,.314,.182,.033,-.223)
 trim.box(0x183d53,0,h+.036,-.675,.303,.163,.012,-.223)
 trim.rod(ink,[-.394,h-.049,-.764],[-.394,h+.028,-.417],.048)
 const center=[-.394,h+.024,-.423]
 const pt=(a,r,dr=0)=>[center[0]+r*cos(a),center[1]+r*sin(a)*.976-.191*dr,center[2]+.191*r*sin(a)+.976*dr]
 trim.patch(ink,range(20,0,2*PI,t=>range(5,0,2*PI,a=>pt(t,.162+.016*cos(a),.016*sin(a)))))
 trim.oval(matte,...center,.078,.064,.042,8,4,.58)
 for(const a of [0,PI,-PI/2])trim.rod(ink,center,pt(a,.155),.015)
 for(const s of sides)trim.oval(0x6f4a36,center[0]+s*.158,center[1]+.016,center[2]+.003,.032,.046,.043,7,4)
 trim.box(ink,0,h-.218,hi-.298,1.432,.416,.083)
 trim.box(black,0,h+.413,-.524,.251,.069,.038)
 trim.rod(ink,[0,h+.403,-.539],[0,h+.468,-.47],.014)
}

function sign(trim,near){
 trim.box(ink,0,1.481,.138,.663,.074,.313)
 trim.oval(0xe9efdb,0,1.554,.12,.339,.111,.17,12,6,.42)
 for(const s of sides){
  trim.box(turquoise,0,1.559,.119+s*.163,.488,.136,.02)
  if(!near)continue
  // Backlit TAXI letters with a slightly wider gap at the centre.
  const point=(u,y)=>[s*u,1.558+y,.119+s*.179]
  const bar=(a,b)=>trim.rod(white,point(...a),point(...b),.0094,5)
  bar([-.208,.04],[-.134,.04]);bar([-.171,.04],[-.171,-.046])
  bar([-.107,-.045],[-.069,.047]);bar([-.069,.047],[-.031,-.045]);bar([-.095,-.014],[-.045,-.014])
  for(const k of sides)bar([.009,.044*k],[.089,-.044*k])
  bar([.157,.044],[.157,-.044])
  for(const k of sides)bar([.124,.044*k],[.191,.044*k])
 }
}
