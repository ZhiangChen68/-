import * as T from 'three'
import {shareEdge} from './automotive.js'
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
 return ({s,pt,top,bow,rail,segments,skin,rows,axle,arch})=>{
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
  // One swept profile for the light guide, reflector and dark surround.
  // The ends narrow, following the edge of the rear quarter before turning
  // into the body. Keep the light source inside its raised painted bezel.
  const controls=steps(30,0,.789,x=>new T.Vector3(...back(x,.824-.019*x*x,.062)))
  controls.push(new T.Vector3(...back(.818,.811,.055)),
   new T.Vector3(...back(.849,.809,.04)),new T.Vector3(...back(.867,.808,.019)),
   new T.Vector3(...pt(.87,.807,2.227)),new T.Vector3(...pt(.858,.807,2.17)))
  const curve=new T.CatmullRomCurve3(controls)
  const lamp=(t,y,d)=>{
   const p=curve.getPointAt(t),u=curve.getTangentAt(t)
   const end=1-.674*sat(t,.837,1)
   return [p.x-u.z*d*s,p.y+end*y,p.z+u.x*d*s]
  }
  const lens=steps(85,0,1,t=>[
   lamp(t,.017,-.047),lamp(t,.017,-.013),lamp(t,.013,-.004),
   lamp(t,-.008,.003),lamp(t,-.031,.004),lamp(t,-.055,.001),
   lamp(t,-.062,-.005),lamp(t,-.063,-.023),lamp(t,-.051,-.078)
  ])
  surface(dark,lens);facet(frame,dark,lens.at(-1))
  const surround=steps(82,0,1,t=>{
   const q=.012+.051*sat(t,.671,.955)
   return [lamp(t,.031,-q-.046),lamp(t,.032,-.021),lamp(t,.025,.003),
    lamp(t,.017,.006),lamp(t,.014,.001),lamp(t,.013,-.021)]
  })
  surface(paint,surround);facet(frame,paint,surround.at(-1))
  surface(smoked,steps(79,0,.963,t=>[lamp(t,.009,.001),lamp(t,-.004,.007),lamp(t,-.014,.004)]))
  rail(stop,steps(74,0,.941,t=>lamp(t,-.003,.009)),.0058,84)
  const stripe=(a,b,h,d)=>steps(20,a,b,t=>lamp(t,h,d))
  rail(reflector,stripe(.562,.855,-.023,.007),.005)
  rail(white,stripe(.551,.739,-.044,.007),.002)
  kit.signals(frame,s,segments,stripe(.548,.867,-.023,.012),stripe(.574,.746,-.042,.016),.0076)
  // Meet the body at the actual final transverse section. A shared edge
  // prevents a hairline strip of paint between the skirt and the diffuser.
  const end=rows.at(-1),extent=Math.abs(end[11][0])
  const skirt=x=>.338+.018*(1-sat(x,.141,.21))-.114*sat(x,.573,.802)
  const taper=x=>1-Math.max(0,(x-.665)/(extent-.665))**2
  const section=x=>{
   const edge=sat(x,.69,extent),spine=.616-.036*x*x
   const f=sat(x,.244,.349),g=sat(x,.249,.326)
   const point=(y,z)=>back(x,y,z*taper(x))
   const curve=[
    point(.744-.039*edge,.022),point(.727-.04*edge,.033),
    point(.695-.026*edge,.056),point(.648,.081),
    point(spine+.016,.095),point(spine,.098),point(spine-.011,.095),
    point(spine-.026,.061+.032*f),point(spine-.052,.035+.062*f),
    point(.521,.032+.067*f),point(.431,.031+.065*g),
    point(.411,.032+.063*g),point(.396,.051+.043*g),point(.382,.082+.012*g),
    point(.374,.092),point(skirt(x)+.009,.088),point(skirt(x),.072)
   ]
   // Preserve each intervening edge knot. Otherwise the lower bumper would
   // span a curved segment of the side wall with a single straight triangle.
   const mid=(j,k)=>{
    const a=curve[j],b=curve[j+1]
    const f=(end[k][1]-a[1])/(b[1]-a[1])
    const u=T.MathUtils.lerp(k===14?.21:k===15?.72:.5,Math.max(.03,Math.min(.97,f)),edge)
    return a.map((v,i)=>T.MathUtils.lerp(v,b[i],u))
   }
   return [...curve.slice(0,3),mid(2,12),...curve.slice(3,10),mid(9,13),
    ...curve.slice(10,15),mid(14,14),mid(14,15),...curve.slice(15)]
  }
  const bumper=steps(92,0,extent,section)
  const panel=surface(paint,bumper)
  const cols=skin.userData.columns,first=(rows.length-1)*cols
  const edge=end.slice(11).map((p,i)=>first+9+i)
  shareEdge(skin,edge,panel,bumper.at(-1).map((p,i)=>(bumper.length-1)*bumper[0].length+i))
  // Roll the painted lip into the top of the bumper. At each end of the
  // lens continue up the same shoulder profile right to the deck surface.
  const outer=steps(15,0,3,k=>{
   const i=11-Math.floor(k)
   return end[i].map((v,j)=>T.MathUtils.lerp(v,end[i-1][j],k%1))
  }).slice(1)
  const last=bumper.length-1
  const seat=bumper.map(row=>row[0]).concat(outer).map((anchor,i)=>{
   const t=i<=last?.931*i/last:.931+.069*(i-last)/outer.length
   const p=lamp(t,-.058,-.005),[x,y,z]=p
   const out=sat(t,.678,.931)
   const at=(h,d)=>[T.MathUtils.lerp(x,anchor[0],h),T.MathUtils.lerp(y,anchor[1],h),
    T.MathUtils.lerp(z,anchor[2],h)+d]
   return [lamp(t,-.049,-.052),p,at(.238,.001),at(.572,.002+.005*out),at(.843,.003*out),anchor]
  })
  const rim=surface(paint,seat)
  const ends=seat.map((row,i)=>(i+1)*row.length-1)
  shareEdge(panel,bumper.map((row,i)=>row.length*i),rim,ends.slice(0,bumper.length))
  shareEdge(skin,[9,8,7,6].map(i=>i+first),rim,ends.slice(bumper.length))
  const flush=(x,y,d=0)=>{
   const profile=section(x)
   let k=0
   while(k<profile.length-2&&y<profile[k+1][1])k++
   const [,h,z]=profile[k],[,h2,z2]=profile[k+1]
   const depth=T.MathUtils.lerp(z,z2,Math.min(1,Math.max(0,(h-y)/(h-h2))))
   return P(x,y,depth+d)
  }
  rail(vent,steps(14,.055,.194,x=>flush(x,.585,.004)),.004)
  const sensor=steps(26,0,2*pi,t=>flush(.392+.013*Math.cos(t),.458+.013*Math.sin(t),.002))
  rail(metal,sensor,.00125)
  // Rounded red reflector feeding into a vertical finned exit channel.
  const marker=steps(42,0,1,t=>{
   const x=.568+.259*t,y=.545-.021*t**4-.008*t,d=.011+.009*Math.sin(t*pi)**.47
   return [flush(x-.003,y+d+.004,-.008),flush(x-.004,y+d+.005,.004),
    flush(x+.002,y+d,.008),flush(x+.008,y,.011),flush(x+.014,y-d,.009),
    flush(x+.012,y-d-.004,.004),flush(x+.014,y-d-.006,-.006)]
  })
  surface(vent,marker);facet(frame,vent,marker[0]);facet(frame,vent,marker.at(-1))
  surface(smoked,marker.map(r=>r.slice(2,5).map(([x,y,z])=>[x,y,z+.001])))
  rail(reflector,marker.map(([,,,p])=>[p[0],p[1]+.001,p[2]+.003]),.0054)
  const gill=(t,u,extra=0)=>{
   const x=.799+.033*t+.009*Math.sin(t*pi),w=.021+.006*Math.sin(pi*t)
   const y=.518-.291*t+.008*u*(1-t)
   const d=.004+.008*u**4+extra
   return flush(x+u*w,y,d)
  }
  const channel=steps(32,0,1,t=>steps(10,-1,1,u=>gill(t,u)))
  surface(shadow,channel)
  for(const u of [-1,1]){
   surface(dark,steps(23,0,1,t=>[gill(t,u,-.021),gill(t,u),gill(t,u*.91)]))
  }
  for(const t of [.143,.34,.538,.749])surface(satin,steps(10,-1,1,u=>[
   gill(t,u),gill(t+.008,u,.004),gill(t+.019,u,.002),gill(t+.025,u,-.002)
  ]))
  // Undertray, central exhaust and six inclined vanes.
  const flange=(x,h,z,turn,side)=>{
   const q=(y,d,gap)=>P(x+side*gap,y,z+d*turn)
   const bottom=Math.min(h-.043,.103)
   const cap=Math.min(.041,(h-bottom)*.61)
   const mid=T.MathUtils.lerp(h-cap,bottom,.72)
   return [
    q(h+.003,-.018,-.016),q(h,-.001,.001),q(h-.214*cap,.017,.007),
    q(h-.666*cap,.033,.011),q(h-cap,.035,.013),q(mid,.03,.014),
    q(mid*.43+bottom*.57,.016,.001),q(bottom,-.033,-.032),q(bottom+.003,-.182,-.152)
   ]
  }
  const tray=bumper.map(row=>{
   const [x,h,z]=row.at(-1),t=sat(Math.abs(x),.722,extent)
   return flange(Math.abs(x),h,z,1-.584*t,.945*t)
  })
  const side=rows.filter(row=>row[0][2]>axle+arch).reverse().slice(1)
  for(const row of side){
   const [x,h,z]=row.at(-1)
   tray.push(flange(Math.abs(x),h,z,.416*sat(z,1.82,end.at(-1)[2]),.945))
  }
  surface(satin,tray);facet(frame,satin,tray.at(-1))
  rail(trim,tray.map(r=>r[3]),.0036,125)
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
