import * as T from 'three'
import {meshScreen} from './mesh-screen.js'

const sat=T.MathUtils.smoothstep,pi=Math.PI

export function gt3Script(frame,kit,x,y,z,w,h,angle=0){
 const map=kit.texture(512,136,c=>{
  c.translate(50,8);c.transform(1,0,-.38,1,0,0)
  c.fillStyle='#111319'
  // Broad, slanted outlines keep the die-cut letters legible at a distance.
  for(const d of [
   'M139 24H78Q44 24 38 56Q32 89 67 89H108L112 69H71L75 49H146L135 108H59Q8 107 9 62Q11 3 76 3H147Z',
   'M161 3H301L297 26H243L228 108H199L213 26H157Z',
   'M320 4H428Q463 4 457 32Q455 48 428 55Q450 61 445 81Q439 108 404 108H298L302 86H398Q413 86 414 76Q416 65 397 65H342L346 44H401Q423 44 425 34Q427 25 408 25H315Z'
  ])c.fill(new Path2D(d))
 })
 const mark=kit.mesh(frame,new T.PlaneGeometry(w,h),kit.led('#ffffff',{map,alphaTest:.26}),x,y,z,0,angle)
 mark.name='GT3 script'
 return mark
}

export function gt3Rear(frame,m,kit,{stop,reflector,flame}){
 const {paint,trim,vent,metal,white,chrome}=m
 const {loft,steps,cyl,hoop,std,led,facet}=kit
 const screen=meshScreen(kit,frame,'#35393c',.007)
 const shadow=led('#050507',{side:T.DoubleSide})
 const satin=std('#24242a',.41,.45,{side:T.DoubleSide})
 const dark=std('#130f16',.23,.264,{side:T.DoubleSide,envMapIntensity:.19})
 const smoked=std('#51111a',.34,.131,{side:T.DoubleSide,emissive:0x100004})
 return ({s,pt,top,bow,hull,sample,rail,segments,axle,arch})=>{
  const surface=(mat,grid)=>loft(frame,mat,grid,s>0)
  const P=(x,y,z)=>[s*x,y,z]
  const back=(x,y,d=0)=>P(x,y,bow(x,2.259)+d)
  // The mesh exit below the painted deck is visible between the two mounts.
  const cowl=steps(64,0,.723,x=>{
   const f=1-sat(x,.42,.709)
   return [top(x,1.976,.001),top(x,2.068,.017*f),
    back(x,.849+.083*f,-.07),back(x,.841+.093*f,.011),
    back(x,.828+.089*f,.06),back(x,.825+.078*f,.068),
    back(x,.82+.055*f,.053),back(x,.814+.044*f,.021)].map(([x0,y,z],k)=>[x0,y-.047*sat(x,.589,.722),z-.076*sat(x,.566,.717)*(k/7)])
  })
  surface(paint,cowl)
  facet(frame,paint,cowl.at(-1))
  screen(steps(42,0,1,t=>steps(7,0,1,v=>{
   const x=(.493-.035*v)*t
   return back(x,.842+.061*v-.019*t**8*v,.041+.014*v)
  })),s)
  // A single light guide follows a spline across the entire rear corner.
  // Derive the lens, lamp, reflector and LED paths from the same normals.
  const controls=steps(16,0,.807,x=>new T.Vector3(...back(x,.824-.019*x*x,.07)))
  controls.push(new T.Vector3(...back(.853,.808,.066)),new T.Vector3(...back(.889,.805,.048)))
  controls.push(...steps(9,2.249,1.961,z=>new T.Vector3(...pt(sample(hull,z)[1]+.008,.802+.016*(2.249-z),z))))
  const curve=new T.CatmullRomCurve3(controls)
  const lamp=(t,y,d)=>{
   const p=curve.getPointAt(t),u=curve.getTangentAt(t)
   const end=1-.619*sat(t,.822,1)
   return [p.x-u.z*d*s,p.y+end*y,p.z+u.x*d*s]
  }
  const lens=steps(72,0,1,t=>[
   lamp(t,.019,-.052),lamp(t,.019,-.011),lamp(t,.014,.002),
   lamp(t,-.046,.005),lamp(t,-.073,-.003),lamp(t,-.081,-.022),lamp(t,-.067,-.079)
  ])
  surface(dark,lens);facet(frame,dark,lens.at(-1))
  surface(smoked,steps(72,0,1,t=>[lamp(t,.011,.003),lamp(t,-.014,.006)]))
  rail(stop,steps(69,0,1,t=>lamp(t,-.002,.011)),.006,72)
  const stripe=(a,b,h,d)=>steps(20,a,b,t=>lamp(t,h,d))
  rail(reflector,stripe(.432,.677,-.032,.008),.007)
  rail(white,stripe(.493,.637,-.055,.008),.002)
  kit.signals(frame,s,segments,stripe(.469,.675,-.033,.014),stripe(.498,.594,-.055,.018),.009)
  // The horizontal contour rolls into both sides of the number plate tray.
  const skirt=x=>.338+.018*(1-sat(x,.141,.21))-.114*sat(x,.586,.801)
  const bumper=steps(67,0,.902,x=>{
   const taper=1-sat(x,.743,.902),spine=.616-.036*x*x
   const f=sat(x,.255,.336),g=sat(x,.246,.366)
   const T=(y,z)=>back(x,y,z*taper+.009*(1-taper))
   return [T(.761-.039*sat(x,.775,.901),.015),T(.722-.024*sat(x,.775,.901),.036),T(.691,.057),T(.652,.082),
    T(spine+.014,.096),T(spine,.098),T(spine-.009,.096),T(spine-.023,.063+.033*f),
    T(spine-.049,.035+.063*f),T(.521,.032+.067*f),T(.431,.031+.065*g),
    T(.411,.032+.063*g),T(.396,.051+.043*g),T(.382,.082+.012*g),
    T(.374,.092),T(skirt(x)+.009,.088),T(skirt(x),.072)]
  })
  surface(paint,bumper)
  // Ease the corners back into the rear fenders and hide the return flange.
  surface(paint,bumper.at(-1).map(p=>[p,[s*.908,p[1],p[2]-.019],pt(.915,p[1],2.195),pt(.901,p[1],2.135)]))
  rail(vent,steps(14,.055,.194,x=>back(x,.585,.08)),.005)
  const sensor=steps(26,0,2*pi,t=>back(.413+.015*Math.cos(t),.462+.015*Math.sin(t),.097))
  rail(metal,sensor,.0016)
  // The red reflectors and the gills share the return under the shoulder.
  const marker=steps(22,0,1,t=>{
   const x=.58+.23*t,y=.545-.028*t**2,d=.106-.024*t**7
   return [back(x,y+.023,d-.003),back(x,y+.015,d+.002),back(x+.006,y-.012,d+.005),back(x+.009,y-.019,d)]
  })
  surface(vent,marker)
  surface(smoked,marker.map(r=>r.slice(1,3).map(([x,y,z])=>[x,y,z+.002])))
  rail(reflector,marker.map(([[x,y,z]])=>[x,y-.014,z+.009]),.0075)
  const gill=(t,u)=>{
   const x=.813+.038*t,y=.508-.284*t,w=.023+.006*Math.sin(pi*t)
   return back(x+u*w,y,.08-.025*u-.03*t)
  }
  surface(dark,steps(28,0,1,t=>steps(6,-1,1,u=>gill(t,u))))
  for(const t of [.206,.384,.579,.767])rail(trim,steps(8,-1,1,u=>{
   const [x,y,z]=gill(t,u);return [x,y,z+.005]
  }),.003)
  // Undertray, central exhaust and six inclined vanes.
  const tray=steps(64,0,.918,x=>{
   const h=skirt(x),g=1-sat(x,.728,.918)
   const q=(y,z)=>back(x,y,z*g+.024*(1-g))
   return [q(h+.002,.04),q(h-.001,.072),q(h-.012,.091),q(h-.033,.108),q(h-.048,.11),
    q(.186,.106),q(.147,.091),q(.122,.039),q(.12,-.19)]
  })
  surface(satin,tray);facet(frame,satin,tray.at(-1))
  rail(metal,tray.map(r=>r[3]),.0035)
  surface(dark,steps(52,0,.737,x=>{
   const h=skirt(x),g=sat(x,.653,.737)
   return [back(x,h-.047,.108),back(x,h-.075,.116),back(x,.164,.115),back(x,.126,.073-.036*g)]
  }))
  for(const x of [.196,.369,.545]){
   const z=bow(x,2.259),h=.284-.092*x
   const vane=steps(12,0,1,t=>{
    const d=z+.134-.371*t,y=.072+.061*t*t+.022*x,side=x+.031*t
    return [P(x-.012,h,d),P(side-.009,y,d+.031*t-.026),P(side+.009,y,d+.031*t-.026),P(x+.012,h,d)]
   })
   surface(satin,vane);facet(frame,satin,vane[0]);rail(metal,vane[0].slice(0,2),.0019)
  }
  surface(trim,steps(33,2.259,axle+arch,z=>{
   const x=sample(hull,z)[1],u=sat(z,1.625,2.232)
   return [pt(x+.004,.168+.061*u,z),pt(x+.011,.154+.027*u,z),pt(x+.012,.111+.014*u,z),pt(x-.173,.119,z)]
  }))
  const x=.077,y=.231
  const bore=(mat,profile)=>surface(mat,steps(48,0,2*pi,t=>profile.map(([r,d])=>P(x+r*Math.cos(t),y+r*Math.sin(t),d))))
  bore(dark,[[.077,2.335],[.073,2.378],[.066,2.386]])
  bore(metal,[[.068,2.383],[.064,2.392],[.059,2.391],[.053,2.381]])
  hoop(frame,chrome,x*s,y,2.389,.062,.0028)
  cyl(frame,shadow,x*s,y,2.378,.058,.058,.004,pi/2,0,44)
  bore(dark,[[.058,2.387],[.052,2.381],[.039,2.38]])
  cyl(frame,flame,x*s,y,2.555,.017,.059,.313,pi/2)
 }
}
