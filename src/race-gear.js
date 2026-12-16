import * as T from 'three'

const pi=Math.PI,turn=pi*2
const graphite=0x141b24,rubber=0x0b1016,satin=0x384450,silver=0xa0acb3,pearl=0xefefed
const shell=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.18,roughness:.288,
 clearcoat:.79,clearcoatRoughness:.178,side:T.DoubleSide})
const filter=new T.MeshPhysicalMaterial({color:0x102337,metalness:.54,roughness:.113,
 clearcoat:1,clearcoatRoughness:.061,envMapIntensity:1.63,side:T.DoubleSide})
const steps=(n,a,b,fn)=>Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n,i))

// Each profile describes the half width and the front and rear extents.
// Retain the pronounced chin and roll continuously into the helmet crown.
function outline(table){
 return y=>{
  let i=0
  while(i<table.length-2&&y>table[i+1][0])i++
  const a=table[i],b=table[i+1],l=table[Math.max(0,i-1)],r=table[Math.min(table.length-1,i+2)]
  const span=b[0]-a[0],u=T.MathUtils.clamp((y-a[0])/span,0,1)
  const t=u*u*(3-2*u)
  const at=k=>T.MathUtils.lerp(a[k],b[k],t)+span*u*(1-u)*(
   (1-u)*(b[k]-l[k])/(b[0]-l[0])-u*(r[k]-a[k])/(r[0]-a[0]))
  return [at(1),at(2),at(3)]
 }
}
const crown=outline([
 [-.069,.096,.145,.069],[-.061,.117,.174,.092],[-.047,.129,.186,.109],
 [-.023,.139,.192,.135],[.008,.146,.179,.149],[.042,.15,.164,.159],
 [.086,.151,.161,.163],[.119,.146,.155,.159],[.138,.141,.149,.154],
 [.158,.131,.139,.145],[.182,.114,.12,.129],[.202,.093,.099,.109],
 [.217,.069,.075,.082],[.225,.044,.049,.056],[.229,.022,.018,.026],[.23,0,-.004,.004]
])
function bonnet(a,y,d=0){
 const [w,f,b]=crown(y)
 return [(w+d)*Math.sin(a),y,(b-f)/2-((b+f)/2+d)*Math.cos(a)]
}
const jacket=outline([
 [.012,.174,.118,.122],[.083,.193,.139,.135],[.153,.191,.138,.139],
 [.202,.188,.132,.136],[.263,.197,.135,.133],[.316,.216,.139,.148],
 [.401,.237,.155,.142],[.464,.25,.138,.127],[.495,.239,.126,.112],
 [.531,.193,.108,.098],[.554,.11,.094,.083],[.581,.105,.09,.081]
])
export function suitPoint(a,y,d=0){
 const [w,f,b]=jacket(y)
 const ripple=.002*(Math.sin(y*153+Math.sin(a*3))+.54*Math.sin(y*97-a*4))
 const off=d+ripple*Math.exp(-(((y-.182)/.134)**2))
 return [(w+off)*Math.sin(a),y,(b-f)*.5-((b+f)*.5+off)*Math.cos(a)]
}

function skin(node,part){
 return (color,rows)=>{
  const width=rows[0].length,position=[],index=[]
  for(let j=0;j<rows.length;j++)for(let i=0;i<width;i++){
   const p=position.length/3
   position.push(...rows[j][i])
   if(i&&j)index.push(p-width-1,p-1,p,p,p-width,p-width-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setIndex(index);g.computeVertexNormals()
  return part(node,g,color,0,0,0)
 }
}

export function raceGear(head,chest,accent,{part,box,bake}){
 head.name='racing helmet'
 const surface=skin(head,part),garment=skin(chest,part)
 const ring=(y,r=0)=>steps(60,-pi,pi,a=>bonnet(a,y,r))
 surface(pearl,[...steps(26,-.069,.159,y=>ring(y)),
  ...steps(16,0,pi/2,t=>ring(.159+.071*Math.sin(t))).slice(1)])
 surface(graphite,[ring(-.07,-.008),ring(-.068,.001),ring(-.061,.0025),ring(-.055,.002),ring(-.052,0)])
 surface(accent,[ring(-.052,.0005),ring(-.049,.0007)])
 surface(graphite,[ring(.141,.0005),ring(.156,.0015),ring(.161,0)])
 const canopy=(y,r,tall)=>steps(72,-1,1,u=>{
  const h=tall*Math.max(0,1-u**6)**.52
  const level=.072+.005*u*u+h*y
  return bonnet(u*1.666,level,r)
 })
 surface(rubber,steps(18,-1,1,t=>canopy(t,.003,.062)))
 const visor=surface(filter,steps(18,-1,1,t=>canopy(t,.005+.005*(1-t*t),.055)))
 visor.name='smoked visor'
 surface(satin,[canopy(.84,.008,.055),canopy(.942,.008,.055)])
 surface(silver,[canopy(.911,.0083,.055),canopy(.94,.0083,.055)])
 // Recessed chin grille, four horizontal bars and vertical dividers.
 const chin=(a,y,d)=>bonnet(a,y-.022,d)
 const intake=(y,d)=>steps(24,-.426,.426,a=>chin(a,y+.013*a*a,d))
 surface(rubber,[intake(-.017,.0006),intake(-.013,.003),intake(.011,.003),intake(.017,.001)])
 for(let i=-1;i<3;i++)surface(satin,[intake(.006*i-.0041,.004),intake(.006*i-.0029,.004)])
 for(const x of [-.27,0,.27])surface(graphite,steps(7,-.013,.012,y=>[chin(x-.011,y,.0045),chin(x+.011,y,.0045)]))
 for(const s of [-1,1]){
  // The visor turns about a layered metal fastener above the jaw.
  const disc=(r,d)=>steps(28,0,turn,a=>[s*(.15+d),.076+r*Math.sin(a),.018+r*Math.cos(a)])
  surface(graphite,[disc(.028,-.005),disc(.027,.006),disc(.025,.009),disc(.019,.009)])
  surface(silver,[disc(.019,.009),disc(.016,.011),disc(.012,.011)])
  surface(satin,[disc(.012,.01),disc(.007,.013),disc(0,.013)])
  box(head,rubber,.164*s,.076,.018,.002,.003,.016,.62)
  const cheek=(u,d)=>steps(34,.71,pi,a=>bonnet(s*a,.001+.116*((a-.71)/(pi-.71))**1.69+u,d))
  surface(graphite,[cheek(-.026,.002),cheek(.016,.002)])
  surface(accent,[cheek(-.016,.0027),cheek(-.004,.0028)])
  surface(silver,[cheek(-.022,.0025),cheek(-.019,.0025)])
  const inlet=(y,d)=>steps(14,.58,1.04,a=>bonnet(a*s,y+.026*(a-.58),d))
  surface(rubber,[inlet(-.037,.001),inlet(-.031,.003),inlet(-.024,.002)])
  // Shoulder inlays follow the taper of the chest into the collar.
  const inset=(q,d)=>steps(32,.052,.542,y=>{
   const angle=.711+.311*Math.cos((y-.241)*9)
   return suitPoint(s*(angle+q),y,d)
  })
  garment(satin,[inset(-.13,.0034),inset(.26,.0034)])
  garment(accent,[inset(-.142,.005),inset(-.112,.005)])
  garment(silver,[inset(-.166,.004),inset(-.157,.004)])
  const dart=(d,k)=>steps(36,.17,pi-.17,a=>{
   const y=.378+.052*Math.abs(Math.sin(a))**1.28+.018*Math.cos(a)+d
   return suitPoint(s*a,y,k)
  })
  garment(accent,[dart(.024,.006),dart(.05,.006)])
  garment(pearl,[dart(.01,.0055),dart(.014,.0055)])
 }
 // Ventilation slots on top, twin pinstripes and reflective rear flashes.
 for(const s of [-1,1]){
  const stripe=(q,r)=>steps(36,0,pi,t=>{
   const a=t<=pi/2?0:pi
   return bonnet(a+s*q,.159+.071*Math.sin(t),r)
  })
  surface(accent,[stripe(.21,.0012),stripe(.42,.0012)])
  surface(graphite,[stripe(.454,.0008),stripe(.535,.0008)])
  const port=(y,d)=>steps(17,.626,1,t=>bonnet(t*s,y-.014*Math.cos(t),d))
  surface(graphite,[port(.175,.002),port(.184,.005),port(.193,.002)])
 }
 const join=(a,d)=>steps(36,.075,.55,y=>suitPoint(a,y,d))
 garment(graphite,steps(49,.012,.581,y=>steps(40,0,turn,a=>suitPoint(a,y))))
 garment(rubber,[join(-.058,.002),join(.058,.002)])
 garment(satin,[join(-.013,.004),join(.013,.004)])
 const band=(y,d)=>steps(42,0,turn,a=>suitPoint(a,y,d))
 garment(rubber,[band(.513,.001),band(.55,.006),band(.585,.004)])
 garment(silver,[band(.566,.006),band(.57,.006)])
 garment(graphite,[band(.581,.004),...steps(5,.963,0,t=>band(.581,.004).map(([x,y,z])=>[x*t,y+.006*(1-t),z*t]))])
 garment(satin,[band(.076,.004),band(.11,.004)])
 box(chest,silver,0,.387,-.162,.012,.032,.005)
 for(let i=0;i<3;i++){
  const patch=x=>steps(10,.273,.352,y=>suitPoint(pi+x+(y-.298)*1.966,y,.003))
  garment(i===2?accent:pearl,[patch(.26*i-.304),patch(.26*i-.181)])
 }
 bake(head,shell)
}

// Racing boots. The narrow heel, toe cap and instep are separate sections.
// The base stays flat from the ball of the foot back to the contact heel.
const last=outline([
 [-.194,0,-.039,-.039],[-.19,.029,-.024,-.053],[-.179,.045,-.013,-.062],
 [-.151,.058,-.006,-.064],[-.119,.061,.002,-.064],[-.094,.058,.015,-.064],
 [-.072,.055,.031,-.064],[-.05,.053,.057,-.064],[-.031,.054,.075,-.064],
 [-.01,.054,.078,-.064],[.025,.052,.069,-.064],[.05,.042,.042,-.064],
 [.058,.031,.011,-.064],[.064,.018,-.017,-.059],[.067,0,-.042,-.042]
])
export function racingShoe(shoe,side,accent,part){
 const upper=skin(shoe,part)
 const section=(a,z,d=0)=>{
  const [w,h,b]=last(z)
  const bend=-.0065*side*Math.max(0,Math.min(1,-z/.159))**2
  const x=Math.sin(a),y=Math.cos(a)
  return [bend+(w+d)*Math.sign(x)*Math.abs(x)**.807,(h+b)/2+((h-b)/2+d)*Math.sign(y)*Math.abs(y)**.793,z]
 }
 const boot=steps(46,-.194,.067,z=>steps(28,-pi,pi,a=>section(a,z)))
 upper(graphite,boot)
 // Wrap the sole around the heel and curve it up beneath the toes.
 const tread=(y,r)=>steps(30,-.192,.065,z=>{
  const [w]=last(z),tip=T.MathUtils.smoothstep(-z,.144,.197)
  const bend=-.0065*side*Math.max(0,Math.min(1,-z/.159))**2
  return [bend+w*r,y+.022*tip,z]
 })
 upper(rubber,[[.87,-.047],[1.014,-.053],[1.026,-.071],[.936,-.08],[-.936,-.08],[-1.026,-.071],[-1.014,-.053],[-.87,-.047]].map(([r,y])=>tread(y,r)))
 for(const s of [-1,1]){
  upper(accent,[tread(-.062,s*1.029),tread(-.067,s*1.029)])
  const sweep=(a,h)=>steps(28,-.141,.056,z=>section(s*(a+.413*Math.sin(24*z+.463)),z,h))
  upper(satin,[sweep(1.217,.0019),sweep(1.581,.0021)])
  upper(accent,[sweep(1.552,.0029),sweep(1.677,.0029)])
  upper(silver,[sweep(1.76,.002),sweep(1.807,.002)])
 }
 // Fine toe seam, tongue and opposing passes through the lace guides.
 const cap=(z,d)=>steps(26,-1.89,1.89,a=>section(a,z+.017*Math.cos(a),d))
 upper(satin,steps(8,-.193,-.158,z=>cap(z,.0015)))
 upper(accent,[cap(-.165,.0022),cap(-.158,.0022)])
 upper(silver,[cap(-.156,.0019),cap(-.154,.0019)])
 const tongue=(a,r)=>steps(16,-.124,-.033,z=>section(a,z,r))
 upper(rubber,steps(8,-.657,.657,a=>tongue(a,.0022)))
 for(const s of [-1,1]){
  upper(satin,[tongue(.527*s,.003),tongue(.711*s,.003)])
  upper(accent,[tongue(.696*s,.0032),tongue(.744*s,.0031)])
  for(let i=0;i<5;i++){
   const lace=(v,d)=>steps(12,-1,1,k=>section(s*k*.592,-.113+.0149*i+.0066*k+v,d))
   upper(i===4?accent:silver,[lace(-.0024,.0037),lace(0,.0055),lace(.0024,.0037)])
  }
 }
 const strap=(z,h)=>steps(28,-1.62,1.62,a=>section(a,z+.003*Math.sin(a),h))
 upper(satin,steps(5,-.04,-.014,z=>strap(z,.004)))
 upper(accent,[strap(-.039,.0045),strap(-.034,.0045)])
 upper(silver,[strap(-.02,.0045),strap(-.018,.0045)])
}
