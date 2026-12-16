import {trafficMesh,sides,range,sin,cos,PI} from './traffic-mesh.js'
import {runningGear,simpleWheels} from './fleet-wheels.js'

const white=0xffffff,yellow=0xffbd17,reflect=0xf0f4dd,rubber=0x12161e,ink=0x29333b
const trousers=0x1c2c3f,steel=0x657380,chrome=0xd8e2df
const gear=runningGear[2]

function courier(g,near){
 const n=near?16:8,k=near?8:4
 // A bent hip, a forward-leaning jacket and a separate collar under the helmet.
 const form=[
  [.731,.134,.142,.09],[.769,.182,.163,.103],[.868,.169,.159,.092],
  [.991,.158,.141,.052],[1.151,.183,.137,.008],
  [1.276,.211,.134,-.033],[1.332,.203,.119,-.048],[1.367,.138,.102,-.069],
  [1.38,.101,.087,-.078]
 ]
 const row=([y,x,z,d],offset=0)=>range(n,0,2*PI,t=>[x*cos(t)*(1+offset),y,d+z*sin(t)*(1+offset)])
 g.patch(yellow,form.map(f=>row(f)))
 g.patch(ink,form.slice(0,2).map(f=>row(f,.02)))
 g.patch(reflect,[[1.117,.179,.141,.018],[1.169,.188,.139,.002]].map(f=>row(f,.018)))
 g.oval(ink,0,1.378,-.068,.119,.05,.101,n,4)
 g.oval(0x88604a,0,1.444,-.09,.072,.124,.069,n,4)
 g.oval(0xad805f,0,1.554,-.128,.105,.131,.124,n,k,.786)
 const helmet=(t,r=1)=>range(n,0,PI*2,a=>[.152*r*cos(t)*cos(a),1.608+.167*sin(t),-.111+.166*r*cos(t)*sin(a)])
 g.patch(rubber,range(near?6:3,-1.229,.066,t=>helmet(t)))
 g.patch(0xffc220,range(near?9:4,.036,PI/2,t=>helmet(t,1.012)))
 if(near){
  g.patch(ink,[helmet(.022,1.017),helmet(.076,1.019)])
  g.patch(reflect,[helmet(.213,1.017),helmet(.278,1.017)])
  g.oval(0x302a28,0,1.472,-.198,.093,.041,.056,12,5,.76)
 }
 // Dark face shield follows the front half of the helmet.
 const visor=(b,a,d)=>[(.15+d)*sin(a)*cos(b),1.59+.164*sin(b),-.142-(.163+d)*cos(a)*cos(b)]
 g.patch(0x172b3d,range(near?6:3,-.513,.338,t=>range(n,-1.52,1.52,a=>visor(t,a,0))))
 if(near){
  g.patch(0x688892,range(16,-1.28,1.28,a=>[visor(.077,a,.001),visor(.179,a,.001)]))
  g.patch(0x344553,range(16,-1.28,1.28,a=>[visor(-.18,a,.001),visor(-.213,a,.001)]))
  g.box(ink,0,1.66,-.264,.232,.023,.114,.118)
  g.oval(0x18282d,0,1.619,.052,.067,.029,.012,10,4)
  g.stripe(ink,form.map(([y,w,d,z])=>[0,y,z-d-.002]),.005,0,0)
  g.box(steel,0,1.306,-.162,.012,.044,.014,.031)
 }
 for(const s of sides){
  const p=(x,y,z)=>[x*s,y,z]
  const arm=p(.183,1.281,-.028),elbow=p(.255,1.064,-.196),hand=p(.302,1.054,-.477)
  g.oval(yellow,...arm,.085,.084,.092,n,6)
  const seam=(b,a,r,angle)=>[b[0]+s*r*cos(a),b[1]+r*sin(a)*sin(angle),b[2]+r*sin(a)*cos(angle)]
  const band=(a,b,t,r,u)=>range(near?12:6,0,2*PI,j=>seam(a.map((v,i)=>v+(b[i]-v)*t),j,r,u))
  g.patch(yellow,[band(arm,elbow,0,.083,-.533),band(arm,elbow,.321,.081,-.586),
   band(arm,elbow,.688,.074,-.617),band(arm,elbow,.882,.076,-.821),band(elbow,hand,0,.073,-1.171),
   band(elbow,hand,.163,.073,-1.471),band(elbow,hand,.689,.064,-1.496),band(elbow,hand,1,.053,-1.561)])
  if(near)g.patch(reflect,[band(arm,elbow,.473,.084,-.616),band(arm,elbow,.612,.081,-.613)])
  g.rod(rubber,p(.292,1.055,-.421),hand,.063,n)
  g.oval(ink,...hand,.057,.054,.07,n,4)
  const hip=p(.109,.794,.122),knee=p(.209,.672,-.242),ankle=p(.178,.355,-.199)
  g.rod(trousers,hip,knee,.094,n)
  g.oval(trousers,...knee,.088,.093,.089,n,5)
  g.rod(trousers,knee,ankle,.078,n)
  g.oval(rubber,...ankle,.074,.079,.086,n,4)
  g.oval(ink,s*.174,.322,-.266,.077,.069,.13,n,5,.52)
  if(near){
   g.oval(chrome,s*.174,.274,-.265,.077,.015,.134,n,4,.48)
   g.rod(ink,p(.087,1.461,-.126),p(.138,1.601,-.103),.011)
   g.oval(ink,s*.146,1.582,-.142,.021,.026,.028,7,4)
   g.oval(steel,s*.157,1.582,-.142,.013,.014,.016,6,4)
   g.rod(ink,p(.197,1.299,-.027),p(.215,1.171,-.099),.01)
   g.rod(ink,p(.221,.477,-.191),p(.237,.61,-.204),.011)
  }
 }
}

export function deliveryBike(near){
 const paint=trafficMesh(),trim=trafficMesh()
 const n=near?14:7,k=near?7:4
 // The step-through chassis leaves both tyres and the fork free to turn.
 paint.oval(white,0,.231,-.019,.264,.079,.535,n,k,.57)
 trim.oval(ink,0,.26,-.087,.271,.04,.384,n,k,.57)
 paint.oval(white,0,.479,.339,.259,.238,.395,n,k,.722)
 trim.oval(rubber,0,.692,.25,.223,.086,.396,n,k,.555)
 trim.oval(ink,0,.53,.337,.172,.218,.21,n,k,.644)
 trim.rod(rubber,[0,.212,-.44],[0,1.058,-.552],.07,10)
 // Front apron, with its broadest section just under the handlebar.
 const apron=[
  [.269,.188,-.414,.086],[.405,.21,-.459,.077],[.539,.234,-.54,.094],
  [.704,.224,-.591,.119],[.811,.187,-.568,.119],[.944,.142,-.55,.074]
 ]
 paint.patch(white,apron.map(([y,x,z,d])=>range(n,0,2*PI,t=>[x*cos(t),y,z+d*sin(t)])))
 trim.oval(rubber,0,.986,-.539,.219,.098,.144,n,k)
 paint.oval(white,0,1.023,-.559,.203,.096,.131,n,k)
 trim.oval(ink,0,1.039,-.664,.156,.079,.045,n,k)
 trim.oval(chrome,0,1.038,-.691,.128,.064,.025,n,k)
 trim.rod(rubber,[-.36,1.047,-.477],[.36,1.047,-.477],.026,10)
 for(const s of sides){
  const p=(x,y,z)=>[x*s,y,z]
  trim.rod(steel,p(.096,.237,-.635),p(.103,.644,-.569),.026,8)
  trim.rod(ink,p(.096,.237,-.635),p(.1,.399,-.609),.033,8)
  trim.rod(ink,p(.103,.241,.642),p(.171,.339,.214),.053,9)
  trim.rod(steel,p(.102,.251,.641),p(.167,.601,.501),.024,8)
  trim.rod(ink,p(.142,.493,.497),p(.217,.729,.876),.023,6)
  trim.rod(ink,p(.139,1.071,-.536),p(.34,1.225,-.564),.012)
  trim.oval(rubber,...p(.358,1.231,-.558),.078,.044,.028,10,4)
  if(near){
   trim.oval(steel,...p(.36,1.231,-.539),.067,.033,.015,10,4)
   trim.rod(ink,p(.311,1.058,-.511),p(.372,1.057,-.469),.011)
   trim.rod(chrome,p(.169,.367,.577),p(.169,.502,.556),.034,9)
   trim.oval(ink,s*.253,.495,.334,.014,.042,.122,10,5,.62)
   trim.oval(chrome,s*.264,.501,.336,.009,.008,.079,10,4,.606)
   trim.rod(rubber,p(.208,.339,.254),p(.208,.392,.537),.023)
   trim.oval(rubber,s*.145,.227,.549,.054,.071,.191,12,5,.529)
   trim.oval(0xf6a42a,...p(.112,.365,-.612),.016,.036,.036,9,4)
   trim.oval(rubber,...p(.188,.743,-.634),.04,.063,.034,9,4)
   trim.oval(0xc4671a,...p(.192,.743,-.647),.036,.045,.027,9,4)
  }
 }
 for(const z of gear.axles){
  const front=z<0,m=front?paint:trim
  m.patch(front?white:rubber,range(near?17:7,front?-1.35:-1.01,front?1.09:1.68,a=>
   range(near?6:3,-1,1,t=>{
    const r=.285-.034*t**4
    return [.101*t,gear.r+r*cos(a),z+r*sin(a)]
   })))
 }
 // Rear rack, insulated box with lid, straps, reflective tape and catches.
 trim.box(ink,0,.722,.736,.534,.063,.542)
 paint.oval(white,0,.989,.732,.318,.249,.303,n,k,.232)
 trim.oval(reflect,0,1.003,.732,.322,.046,.306,n,k,.212)
 trim.oval(ink,0,1.2,.732,.327,.044,.316,n,k,.23)
 paint.oval(white,0,1.236,.732,.324,.042,.312,n,4,.267)
 trim.box(ink,0,.635,.942,.357,.132,.089)
 trim.oval(0x800918,0,.656,.985,.164,.051,.03,12,4)
 if(near){
  for(const s of sides){
   trim.box(ink,.183*s,1.156,1.039,.039,.14,.018)
   trim.box(chrome,.183*s,1.122,1.05,.051,.046,.02)
   trim.box(rubber,.318*s,1.138,.743,.019,.044,.173)
   trim.box(ink,.31*s,.847,.748,.017,.111,.212)
   for(let i=0;i<3;i++)trim.box(reflect,.321*s,.851,.703+i*.048,.007,.064,.021,.378)
   trim.rod(ink,[.136*s,.651,.942],[.227*s,.632,.987],.016)
   trim.oval(0x92500d,.224*s,.637,.99,.049,.031,.034,8,4)
  }
  trim.box(ink,0,.519,.966,.257,.132,.035)
 }
 if(!near)simpleWheels(trim,gear)
 courier(trim,near)
 return [paint.geometry(),trim.geometry()]
}
export function bikeLamp(end,s){
 const g=trafficMesh()
 if(s){
  g.oval(white,.192*s,.743,-.656,.037,.043,.027,9,4)
  g.oval(white,.224*s,.637,1.004,.046,.029,.033,8,4)
 }else if(end<0)g.oval(white,0,1.038,-.709,.122,.056,.026,12,5)
 else g.oval(white,0,.656,.997,.153,.044,.032,12,4)
 return g.geometry()
}
