import * as T from 'three'
import {horse,gt3Letters,teslaBadge} from './insignia.js'
const pi=Math.PI,tau=pi*2
const sides=[-1,1]
const tireMaps=new Map()

// Rolled perimeter, flat face and a shaped rear flange. Heights and depths
// are in final body space, so the bumper taper never warps the plate.
export function plateCarrier(shell,m,{loft,steps},sign,w,h,z,back){
 const shape=(x,y)=>[
  [x*.98,h+y*.96,back(Math.abs(x*.98),h+y*.96)],
  [x,h+y,z-sign*.004],[x*.995,h+y*.98,z-sign*.001],
  [x*.981,h+y*.953,z],[x*.84,h+y*.83,z],[x*.62,h+y*.51,z],
  [0,h,z]
 ]
 const rim=[0,1,2,3].flatMap(i=>steps(7,0,Math.PI/2,t=>{
  const a=t+i*Math.PI/2
  const x=(i===0||i===3?w/2:-w/2)+.008*Math.cos(a)
  const y=(i<2?.066:-.066)+.008*Math.sin(a)
  return shape(x,y)
 }))
 loft(shell,m.vent,[...rim,rim[0]])
}

export function runningLamps({led}){
 const guides=sides.map((s,i)=>{
  const mat=led(0xe7fbff,{side:T.DoubleSide})
  mat.name=i?'right DRL':'left DRL'
  return mat
 })
 // Each white guide yields to its own amber turn indicator. In a parked
 // studio vehicle the manual light switch still works with the engine off.
 function update({speed=0,engine,occupied,turn,blink,light}){
  const daytime=engine!==false&&(occupied||Math.abs(speed)>.05)
  for(const [i,side] of sides.entries()){
   const flash=(turn===side||turn===2)&&blink<.4
   guides[i].color.set(flash?0x47331e:light!=='off'||daytime?0xe5f5ff:0x708297)
  }
 }
 return {guide:s=>guides[s>0?1:0],update}
}
let treadMap
// Smooth tread blocks and fine shoulder sipes share a repeating strip.
// The sidewall has its own circular UV layout, so lettering never stretches.
function treadTexture(texture){
 if(treadMap)return treadMap
 treadMap=texture(256,512,c=>{
  c.fillStyle='#1b1c1e';c.fillRect(0,0,256,512)
  for(const x of [56,102,154,200]){
   c.fillStyle='#0b0c0d';c.fillRect(x-3.5,0,7,512)
   c.fillStyle='#282a2c';c.fillRect(x+3,0,1.25,512)
  }
  const line=(shape)=>{
   const path=new Path2D(shape)
   c.lineWidth=3.8;c.strokeStyle='#09090b';c.stroke(path)
   c.save();c.translate(0,2.4);c.lineWidth=1.8;c.strokeStyle='#36373a';c.stroke(path);c.restore()
  }
  for(let j=-1;j<=8;j++){
   c.save()
   c.translate(0,64*j)
   line('M-1 2 Q21 32 57 42 M199 66 Q243 64 259 20')
   line('M55 12 L86 21 L97 40 M199 32 L166 40 L158 52')
   line('M104 16 L124 26 L128 36 L150 53')
   c.restore()
  }
 })
 treadMap.wrapT=T.RepeatWrapping
 treadMap.repeat.y=10
 return treadMap
}
export function tireSidewall(mark,texture){
 if(tireMaps.has(mark))return tireMaps.get(mark)
 const map=texture(512,512,c=>{
  c.translate(256,256)
  const radial=c.createRadialGradient(0,0,168,0,0,256)
  ;[[0,'#17181b'],[.14,'#303137'],[.38,'#292a2e'],[.72,'#222529'],[.94,'#313339'],[1,'#16181a']].forEach(([p,s])=>radial.addColorStop(p,s))
  c.fillStyle=radial;c.fillRect(-257,-257,514,514)
  for(const r of [192,195,200,228,231,243]){
   c.strokeStyle='#131518';c.lineWidth=1.7;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  c.lineWidth=1.4;c.strokeStyle='#414246'
  for(let i=0;i<80;i++){
   c.rotate(tau/80)
   c.beginPath();c.moveTo(0,232);c.quadraticCurveTo(5,236,12,252)
   c.strokeStyle='#121315';c.lineWidth=2.4;c.stroke()
   c.save();c.translate(-1.2,0);c.strokeStyle='#414245';c.lineWidth=1;c.stroke();c.restore()
  }
  c.font='bold 15px Arial';c.textAlign='center'
  for(const label of ['P U J I A N G    S P O R T',mark]){
   c.save();c.rotate(-label.length*.021)
   for(const letter of label){
    c.fillStyle='#141516';c.fillText(letter,1,-207)
    c.fillStyle='#45474b';c.fillText(letter,0,-209);c.rotate(.043)
   }
   c.restore();c.rotate(pi)
  }
 })
 tireMaps.set(mark,map)
 return map
}
// One of the seven satin petals and the deep pocket next to it. The lip
// rolls continuously into the barrel. The narrow centre rib ends beneath
// the face, leaving a real opening to the fixed caliper and brake disc.
function sedanCover({hub,h,s,edge,polar,loft,rib,aero,dark,alloy,black,steps},a){
 const delta=pi/7
 const at=(r,t,d)=>polar(h+d,edge*r,a+t)
 const face=[
  // radial station, angular half-width, height, crown
  [.226,.002,.006,0],[.242,.047,.007,.0003],[.281,.101,.008,.0008],
  [.372,.167,.009,.0016],[.516,.211,.01,.0031],[.696,.246,.0095,.0043],
  [.868,.268,.008,.0044],[.951,.274,.006,.0031],[.974,.276,.004,.0014],
  [.985,.272,.002,.0001]
 ]
 const vane=face.map(([r,w,d,k])=>steps(16,-1,1,t=>
  at(r,delta+t*w,d+k*(1-t*t)-.0009*t**8)))
 loft(hub,aero,vane,s>0)
 for(const g of sides){
  const bevel=face.map(([r,w,d])=>{
   const q=delta+g*w
   return [at(r,q,d-.0009),at(r,q+g*.007,d-.0019),at(r,q+g*.013,d-.0038)]
  })
  loft(hub,alloy,bevel,s>0)
  const pocket=face.map(([r,w,d])=>{
   const q=(delta-w-.013)*g
   const k=T.MathUtils.smoothstep(r,.338,.537)*(1-T.MathUtils.smoothstep(r,.894,.984))
   return [at(r,q,d-.0038),at(r,q*.944,d-.0057),at(r,q*.853,d-.0071-.002*k),
    at(r,q*.694,d-.009-.015*k),at(r,q*.507,d-.011-.022*k)]
  })
  loft(hub,dark,pocket,s>0)
  for(const row of [pocket[4],pocket.at(-2)]){
   loft(hub,black,[row,row.map(([x,y,z])=>[x-s*.012,y,z])])
  }
 }
 const sunken=(r,depth,w)=>steps(8,-1,1,k=>at(r,w*k,depth+.0022*k*k))
 loft(hub,dark,[[.127,.008,delta],[.158,.007,delta],[.206,.005,delta],
  [.254,.003,delta],[.367,-.002,.327],[.493,-.016,.221]].map(args=>sunken(...args)),s>0)
 loft(hub,black,[[.846,-.04,.237],[.921,-.022,.237],[.955,-.004,.213],
  [.973,.001,.196],[.989,.003,.191]].map(args=>sunken(...args)),s>0)
 const stem=[[.146,.027,.009],[.189,.069,.008],[.288,.103,.005],
  [.389,.132,0],[.435,.128,-.003],[.454,.125,-.012],[.46,.089,-.023]]
 loft(hub,alloy,stem.map(([r,w,d])=>steps(6,-1,1,t=>at(r,t*w,d+.001*t))),s>0)
 for(const g of sides)rib(black,a,stem.map(([r,w,d])=>[r,g*w,g*(w+.021),h+d+g*.001,-.009]))
}
// Five folded vanes on the crossover. The side of the pocket tapers back
// into the centre over a different curve from the ridge on its outer lip.
// Each row is radius, shoulder, raised spine, return and three local depths.
function crossoverCover(ctx,a){
 const {hub,h,s,edge,polar,loft,rib,aero,dark,alloy,black,steps}=ctx
 const data=[
  [.116,.025,.192,.354,.012,.012,.012],
  [.147,-.11,.24,.391,.012,.013,.012],
  [.181,-.185,.277,.418,.009,.013,.013],
  [.247,-.161,.266,.391,.007,.014,.013],
  [.354,-.129,.214,.326,.003,.014,.013],
  [.508,-.114,.175,.268,.001,.014,.014],
  [.66,-.102,.146,.234,-.003,.014,.014],
  [.745,-.131,.131,.221,-.005,.013,.013],
  [.831,-.176,.116,.224,-.009,.012,.012],
  [.893,-.217,.105,.247,-.014,.011,.01],
  [.933,-.248,.098,.294,-.009,.009,.008],
  [.969,-.275,.09,.345,-.002,.007,.006],
  [.984,-.283,.086,.386,.003,.004,.004]
 ]
 const at=(r,t,d)=>polar(h+d,edge*r,a+t)
 const cut=data.map(([r,l,c,b,x,y,z])=>{
  const fade=Math.min(1,Math.max(0,(r-.117)/.178))
  return [at(r,l,x+.002),at(r,l+.009,x-.004*fade),at(r,l+.042,x-.022*fade),
   at(r,c-.099,x-.024*fade),at(r,c-.041,x-.003*fade),at(r,c-.017,y-.008*fade),
   at(r,c,y),at(r,c+.028,y-.0017*fade),at(r,b-.023,z-.016*fade),at(r,b-.008,z-.019*fade),at(r,b,z)]
 })
 const section=(mat,i,j)=>loft(hub,mat,cut.map(row=>row.slice(i,j+1)),s>0)
 section(black,0,4);section(dark,4,6);section(alloy,6,7);section(dark,7,10)
 // A pair of shallow facets fan out from each deep channel. Rounded
 // edges return under the rim. The black scallop stays open to the rotor.
 const fan=data.map(([r,l,c,b,x,y,z])=>{
  const width=tau/5+l-b,k=Math.min(1,(r-.116)*6)
  const sweep=.371+.259*r
  const f=(t,v)=>at(r,b+t*width,z*(1-t)+x*t+v*k-.004)
  return [f(0,-.003),f(.013,.0004),f(.037,.0013),
   ...steps(5,.05,sweep,t=>f(t,.0065*Math.sin(pi*t*.873)+.001)),
   f(sweep+.018,.0061),...steps(4,sweep+.038,.913,t=>f(t,.006*(1-t)/(1-sweep))),
   f(.954,.0009),f(.981,0),f(1,-.001)]
 })
 loft(hub,aero,fan,s>0)
 for(const k of [0,-1]){
  const lower=fan.map((row,i)=>{
   const [x,y,z]=row.at(k)
   return [[x,y,z],[x-s*.016,y,z],[x-s*.029,y*.99,z*.99]]
  })
  loft(hub,dark,lower,s>0)
 }
 rib(black,a,data.slice(0,5).map(([r,l,c,b])=>[r,l,b,h-.017,-.005]))
}
// Rounded shoulder, grooves, sidewall and independent brake calipers.
// Hub dimensions and centres are in metres. Tyre size and spoke pattern are
// selected independently for each axle.
export function roadWheels(body,m,kit,axles,style){
 const {loft,bake,cyl,hoop,box,facet,steps,std}=kit
 const ds={side:T.DoubleSide},parts=[]
 const crossover=style==='y',cap=crossover||style==='3'
 const f8=style==='f8',forged=f8||style==='gt3',drift=style==='drift'
 const insignia=forged?std(0xffffff,.16,.4,{alphaTest:.2,map:kit.texture(192,192,c=>{
  if(f8){
   c.translate(96,96);c.scale(1.81,2.26);horse(c)
  }else{
   c.translate(3,72);c.scale(.363,.39)
   gt3Letters(c,'#e2e3e5')
  }
 })}):null
 const brand=!cap?kit.led('#ffffff',{alphaTest:.21,map:kit.texture(384,96,c=>{
  c.font=f8?'bold 80px Georgia':'bold italic 68px Arial';c.fillStyle=forged?'#201b19':'#f8f9f9'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(f8?'Ferrari':forged?'PORSCHE':'PUJIANG',192,53,374)
 })}):null
 const alloy=std(cap?0x44464b:style==='gt3'?0xb29465:style==='f8'?0xc9ccd2:0xa0a6af,.62,.244,ds)
 const dark=std(cap?0x181a20:0x292c31,.46,.27,ds),machined=std(cap?0x74777f:0xd2d4d6,.72,.213,ds)
 const aero=cap?std(crossover?0x303035:0x525256,.316,.326,ds):null
 if(aero)aero.name='aero cover'
 const rotor=std(cap?0x2d3034:forged?0x444647:0x6e7074,.61,cap?.477:.366,ds),black=std(0x18191c,.07,.82,ds)
 const tread=new T.MeshStandardMaterial({...ds,roughness:.834,map:treadTexture(kit.texture)})
 const caliper=std(cap?0x56595f:['gt3','f8'].includes(style)?0xffbc00:['drift','gt'].includes(style)?0xd31318:0x55575d,.29,.31,ds)
 const gold=std(0xffd12a,.14,.34,ds)
 const cache=new Map()
 for(const [z,track,radius,width,rimSize,mark] of axles)for(const s of sides){
  const joint=new T.Group();body.add(joint)
  joint.position.set(s*track,radius,z)
  const key=[s,radius,width,rimSize,mark].join('/'),h=width/2,r=radius,edge=rimSize*.0127+.009
  const face=h+.011
  let hub=cache.get(key)
  if(hub)hub=hub.clone()
  else{
   hub=new T.Group();cache.set(key,hub)
   const disk=(mat,x,rad,d,n=52)=>cyl(hub,mat,s*x,0,0,rad,rad,d,0,pi/2,n)
   const ring=(mat,x,rad,d)=>hoop(hub,mat,s*x,0,0,rad,d,0,pi/2,58)
   const polar=(x,y,t)=>[s*x,y*Math.cos(t),s*y*Math.sin(t)]
   const profile=[[-h+.01,edge*.96],[-h,edge+.029],[-h-.002,r-.044],[-h+.006,r-.017],[-h+.018,r-.005],[-h+.032,r-.001]]
   for(const u of [-.57,-.2,.2,.57])profile.push([u*h-.005,r],[u*h-.003,r-.007],[u*h+.003,r-.007],[u*h+.005,r])
   profile.push([h-.028,r-.001],[h-.012,r-.007],[h-.003,r-.019],[h+.001,r-.034],[h+.002,edge+.022],[h-.004,edge*.93])
   const skin=loft(hub,tread,steps(76,0,tau,t=>profile.map(([x,y])=>polar(x,y,t))),s<0)
   const strip=[]
   for(let j=0;j<=76;j++)for(const [x] of profile)strip.push((x/h+1)/2,j/76)
   skin.geometry.setAttribute('uv',new T.Float32BufferAttribute(strip,2))
   const lettering=new T.MeshStandardMaterial({...ds,map:tireSidewall(mark,kit.texture),roughness:.79})
   const wall=loft(hub,lettering,steps(76,0,tau,t=>[[h+.0001,r-.018],[h+.004,r-.033],[h+.005,(edge+r)/2],[h+.004,edge+.016],[h+.0001,edge-.002]].map(([x,y])=>polar(x,y,t))),s<0)
   const p=wall.geometry.attributes.position,uv=[]
   for(let i=0;i<p.count;i++)uv.push(.5-s*p.getZ(i)/(2*r),.5+p.getY(i)/(2*r))
   wall.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   disk(m.vent,.008,edge-.002,.044)
   ring(dark,h-.012,edge,.012)
   ring(crossover?dark:alloy,h+(crossover?.0003:.002),edge-.002,crossover?.004:.006)
   if(style==='f8'){
    ring(alloy,h+.003,edge-.009,.009)
    ring(machined,h+.004,edge-.014,.004)
    loft(hub,alloy,steps(64,0,tau,t=>[[h+.002,edge-.009],[h-.023,edge-.021],[h-.065,edge-.022]].map(([x,r])=>polar(x,r,t))))
   }else if(style==='gt3'){
    ring(alloy,h+.001,edge-.01,.006)
    loft(hub,alloy,steps(60,0,tau,t=>[[h+.002,edge-.012],[h-.016,edge-.015],[h-.055,edge-.018]].map(([x,r])=>polar(x,r,t))))
   }else if(drift){
    // A polished stepped barrel with a row of exposed fasteners.
    const barrel=steps(72,0,tau,t=>[
     [h-.054,edge-.034],[h-.018,edge-.029],[h-.009,edge-.025],[h-.006,edge-.024],
     [h-.006,edge-.012],[h+.005,edge-.011],[h+.008,edge-.007],[h+.007,edge-.002]
    ].map(([x,r])=>polar(x,r,t)))
    loft(hub,machined,barrel)
    ring(alloy,h-.005,edge-.026,.0024)
    for(let j=0;j<32;j++){
     const t=(j+.5)*tau/32
     cyl(hub,dark,...polar(h-.004,edge-.018,t),.0049,.0049,.002,0,pi/2,12)
     cyl(hub,machined,...polar(h-.002,edge-.018,t),.0038,.0038,.0036,0,pi/2,6)
    }
   }else if(style==='3'){
    ring(dark,h+.0003,edge-.005,.0044)
    ring(alloy,h+.001,edge-.0008,.0026)
   }else ring(dark,h+(crossover?-.012:.003),edge-(crossover?.011:.015),.009)
   disk(rotor,h-.061,edge*.76,.024)
   for(const scale of forged?[.453,.49,.741]:[.55,.602,.73,.748])ring(forged||cap?dark:m.metal,h-.048,edge*scale,.00135)
   if(forged){
    disk(black,h-.052,edge*.411,.023)
    ring(dark,h-.038,edge*.39,.007)
    for(let j=0;j<12;j++)cyl(hub,m.metal,...polar(h-.037,edge*.385,j*tau/12),.0055,.0055,.008,0,pi/2,6)
   }
   if(!['3','y','electric'].includes(style)){
    for(let j=0;j<32;j++)for(const k of [.52,.63,.705]){
     const t=j*tau/32+k*.55
     const p=polar(h-.046,k*edge,t)
     cyl(hub,m.vent,...p,.004,.004,.001,0,pi/2,5)
    }
   }
   const count=style==='3'?7:style==='drift'?8:['gt','electric'].includes(style)?6:5
   function rib(mat,t,pts){
    const row=pts.map(([len,a,b,x,d])=>[polar(x,len*edge,t+a),polar(x+d,len*edge,t+b)])
    loft(hub,mat,row,s>0)
   }
   for(let j=0;j<count;j++){
    const a=j*tau/count+(f8?.46:0)
    if(style==='electric'){
     const blade=[[.17,-.48,.37,h,.008],[.42,-.28,.52,h+.009,.007],[.81,.02,.69,h+.012,.004],[.969,.134,.594,h+.011,.003]]
     rib(m.paint,a,blade)
     rib(m.metal,a,blade.map(([len,t,,x])=>[len,t-.045,t+.025,x,.003]))
     rib(machined,a,blade.map(([len,,t,x,d])=>[len,t,t+.067,x+d,-.007]))
    }else if(drift){
     // Cast spokes roll down at the edges and dish back into the rim.
     const arm=[[.195,.329,-.007],[.247,.333,.002],[.294,.299,.006],[.329,.246,.009],
      [.409,.19,.011],[.521,.134,.012],[.674,.097,.011],[.785,.078,.008],
      [.842,.087,.004],[.868,.106,-.001],[.884,.151,-.005],[.907,.176,-.013]]
     const rows=arm.map(([r,w,d])=>{
      const v=(t,k)=>polar(h+d+k,r*edge,a+t*w)
      return [v(-.961,-.037),v(-1,-.012),v(-.953,-.005),v(-.818,-.002),v(-.602,0),
       v(0,.0017),v(.602,0),v(.818,-.002),v(.953,-.005),v(1,-.012),v(.961,-.037)]
     })
     loft(hub,alloy,rows.map(r=>r.slice(1,-1)),s<0)
     for(const i of [0,9])loft(hub,dark,rows.map(r=>[r[i],r[i+1]]),s<0)
     loft(hub,dark,rows.map(r=>[r[0],r.at(-1)]),s<0)
     facet(hub,alloy,rows.at(-1))
    }else if(style==='f8'){
     // Five cast spokes. Each web rises towards the shoulder of a long
     // opening, then blends into the outer rim over a radiused saddle.
     const leg=[[.159,0,.629,h+.001],[.22,0,.629,h+.001],[.275,0,.629,h+.001],
      [.316,0,.627,h+.001],[.332,.095,.601,h+.002],[.356,.177,.551,h+.003],
      [.391,.21,.493,h+.003],[.468,.164,.394,h+.004],[.615,.106,.286,h+.006],
      [.796,.056,.196,h+.008],[.899,.038,.156,h+.009],[.923,.029,.153,h+.008],
      [.934,.016,.146,h+.008],[.942,0,.137,h+.007],[.976,0,.129,h+.006]]
     for(const g of sides){
      const web=leg.map(([v,l,k,x])=>steps(7,0,1,t=>{
       const roll=(.00345*Math.sin(t*pi)+.005*t)*T.MathUtils.smoothstep(v,.225,.403)
       return polar(x+roll,v*edge,a+g*(l+(k-l)*t))
      }))
      loft(hub,alloy,web,g===s)
      rib(machined,a,leg.map(([v,l,k,x])=>[v,(k-.009)*g,(k+.005)*g,x+.005,-.002]))
      rib(alloy,a,leg.map(([v,l,k,x])=>[v,(k+.005)*g,(k+.019)*g,x+.003,-.029]))
      const opening=leg.slice(3,-1)
      rib(alloy,a,opening.map(([v,l,k,x])=>[v,l*g,(l-.009)*g,x,-.007]))
      rib(dark,a,opening.map(([v,l,k,x])=>[v,(l-.009)*g,(l-.006)*g,x-.007,-.015]))
     }
    }else if(style==='gt3'){
     // Five forged Y spokes. Each has a concave web, a stiffening rib
     // on both sides and a milled bevel just below the outer barrel.
     for(const g of sides){
      const shape=[[.154,0,.629,h-.016,.003],[.201,0,.591,h-.012,.004],[.242,0,.455,h-.007,.003],
       [.297,0,.266,h-.002,.003],[.348,.003,.195,h+.001,.002],[.402,.009,.184,h+.003,.001],
       [.434,.037,.199,h+.004,.001],[.504,.111,.219,h+.006,.002],[.689,.221,.303,h+.009,.002],
       [.833,.259,.339,h+.009,.001],[.942,.279,.348,h+.006,0],[.998,.264,.368,h+.003,0]]
      const curve=(fn)=>shape.map(([v,low,hi,x,d])=>fn(v,g*low,g*hi,x,d))
      loft(hub,alloy,shape.map(([v,lo,hi,x,d])=>steps(5,0,1,t=>polar(
       x+d*t+.0024*Math.sin(t*pi),v*edge,a+g*(lo+(hi-lo)*t)))),s===g)
      rib(machined,a,curve((v,l,k,x,d)=>[v,k-g*.012,k+g*.009,x+d+.0006,-.002]))
      rib(alloy,a,curve((v,l,k,x,d)=>[v,k+g*.009,k+g*.023,x+d-.0014,-.024]))
      rib(dark,a,curve((v,l,k,x,d)=>[v,l,l-g*.006,x,-.023]))
     }
    }else if(crossover){
     crossoverCover({hub,h,s,edge,polar,loft,rib,aero,dark,alloy,black,steps},a)
    }else if(cap){
     sedanCover({hub,h,s,edge,polar,loft,rib,aero,dark,alloy,black,steps},a+.096)
    }else{
     for(const g of sides){
      const flare=.126
      const row=[[.20,-.125,.137,h-.014,.003],[.45,.021,.155,h-.003,.007],[.754,flare*.79,flare+.044,h+.008,.002],[.97,flare,flare+.081,h+.008,.004]]
      rib(alloy,a,row.map(([v,lo,hi,x,d])=>[v,g*lo,g*hi,x,d]))
      rib(dark,a,row.map(([v,lo,hi,x,d])=>[v,g*hi,g*(hi+.039),x+d,-.033]))
      rib(machined,a,row.map(([v,lo,hi,x])=>[v,g*lo,g*(lo+.017),x,.001]))
     }
    }
   }
   if(cap){
    const a=crossover?5.051:1.891
    const q=polar(h-.01,edge*.868,a)
    cyl(hub,black,...q,.0084,.008,.031,0,pi/2,14)
    const tip=polar(h+.009,edge*.868,a)
    cyl(hub,dark,...tip,.005,.007,.007,0,pi/2,12)
   }
   disk(f8?alloy:dark,h-.01,f8?.058:forged?.045:.071,.027)
   if(!cap&&style!=='gt3')for(let j=0;j<5;j++){
    const b=j*tau/5+(f8?.46+pi/5:0),r=f8?.0545:.049
    const [x,y,z]=polar(h+.004,r,b)
    if(f8){
     cyl(hub,alloy,x,y,z,.019,.025,.008,0,pi/2,22)
     hoop(hub,machined,s*(h+.009),y,z,.017,.0025,0,pi/2,23)
     cyl(hub,black,s*(h+.008),y,z,.0154,.015,.005,0,pi/2,24)
    }
    cyl(hub,f8?m.metal:alloy,s*(h+.009),y,z,.01,.011,.011,0,pi/2,6)
   }
   if(crossover)disk(aero,h+.003,.042,.017,44)
   else{
    disk(cap?aero:dark,h+.004,cap?.032:f8?.027:.034,.017,48)
    ring(cap?black:alloy,h+.014,cap?.032:f8?.029:.034,f8?.002:cap?.0024:.0035)
   }
   if(style==='electric')ring(m.blue,h+.019,.031,.006)
   else if(cap){
    const emblem=new T.ExtrudeGeometry(teslaBadge(),{depth:2.7,curveSegments:5,bevelEnabled:false})
    const relief=kit.mesh(hub,emblem,crossover?alloy:black,s*(h+(crossover?.0117:.0133)),0,0,0,s*pi/2)
    relief.scale.setScalar(.00046)
   }else if(style==='gt3'){
    disk(alloy,h-.009,.06,.006,64);ring(dark,h,.051,.0034)
    disk(black,h+.004,.049,.019,44)
    for(let j=0;j<16;j++){
     const t=j*tau/16
     box(hub,dark,s*(h+.015),.046*Math.cos(t),.046*Math.sin(t),.018,.011,.012,t)
    }
    disk(dark,h+.015,.039,.015,15)
    ring(alloy,h+.022,.033,.002)
    disk(black,h+.024,.026,.005,46)
   }else disk(f8?gold:alloy,h+.016,f8?.026:.023,.009,36)
   if(forged){
    const width=f8?.044:.047
    kit.mesh(hub,new T.PlaneGeometry(width,width),insignia,s*(h+(f8?.0211:.0276)),0,0,0,s*pi/2).name='wheel centre'
   }
   bake(hub)
  }
  joint.add(hub)
  if(!cap){
   const brake=new T.Group()
   // Fixed calipers follow the steering knuckle, independently of wheel spin.
   // Each end cap rolls off into a curved backing plate behind the spokes.
   const outer=z<0?1:-1
   const casting=steps(21,-1,1,t=>{
    const y=t*edge*.367
    const width=.018+.061*Math.pow(1-t*t,.28)
    const axle=outer*(edge*.63-y*y/(1.14*edge))
    const pt=(x,d)=>[s*(h+x),y,axle+d*width*outer]
    return [pt(-.051,-.5),pt(-.028,-.47),pt(-.02,-.36),pt(-.018,0),pt(-.021,.38),pt(-.036,.47),pt(-.079,.5)]
   })
   loft(brake,caliper,casting);facet(brake,caliper,casting[0]);facet(brake,caliper,casting.at(-1))
   for(const t of [-1,1]){
    const y=t*edge*.258,z0=outer*(edge*.63-y*y/(1.14*edge))
    cyl(brake,dark,s*(h-.019),y,z0,.007,.007,.006,0,pi/2,8)
    cyl(brake,alloy,s*(h-.015),y,z0,.0034,.0034,.003,0,pi/2,6)
   }
   const script=kit.mesh(brake,new T.PlaneGeometry(.088,.023),brand,s*(h-.015),0,outer*edge*.632,0,s*pi/2,-s*outer*pi/2)
   script.name='caliper lettering'
   bake(brake);joint.add(brake)
  }else box(joint,caliper,s*(h-.033),.023,edge*.595,.024,edge*.675,.067,.14)
  parts.push({joint,hub,radius,front:z<0})
 }
 return (dt,speed,steer)=>{
  for(const {joint,hub,radius,front} of parts){
   joint.rotation.y=front?-steer*.42:0
   hub.rotation.x=(hub.rotation.x-speed*dt/radius)%tau
  }
 }
}

export {cabinDetail} from './passenger.js'

// Tinted polycarbonate and safety glass are separate from lamp lenses.
// Recessing the centre of the monocoque leaves a clear sight line to the seats.
export function glazing(){
 const mat=new T.MeshStandardMaterial({color:0x192c39,roughness:.12,metalness:.29,side:T.DoubleSide,
  transparent:true,opacity:.51,depthWrite:false,envMapIntensity:1.23})
 mat.name='glazing'
 return mat
}
export function sinkCabin(rows,front,back,width,floorEdge=0){
 for(const row of rows){
  const z=row[0][2]
  for(const a of row){
   const x=Math.abs(a[0])
   const inset=(1-T.MathUtils.smoothstep(x,width-.16,width))*
    T.MathUtils.smoothstep(a[2],front,front+.12)*(1-T.MathUtils.smoothstep(a[2],back-.11,back))
   if(a[1]>.57)a[1]-=inset*(a[1]-.155)
  }
  if(!floorEdge)continue
  // Keep the inboard skin of the sill outside the footrest and seat.
  // The outermost knot on the cabin floor joins the shoulder above it.
  const k=T.MathUtils.smoothstep(z,front+.051,front+.191)*(1-T.MathUtils.smoothstep(z,back-.392,back-.139))
  for(const a of row.slice(0,floorEdge+1))a[1]+=(.155-a[1])*k
  const edge=row[floorEdge]
  edge[0]+=(Math.sign(edge[0])*.731-edge[0])*k
 }
}
// Keep the wheel openings round below the axle centre, with the sill
// turning back towards the tyre and a recessed flange at both ends.
export function rollArches(frame,axles,arch,height,amount){
 const smooth=T.MathUtils.smoothstep
 for(const mesh of frame.children){
  if(!mesh.isMesh||mesh.material.map||mesh.position.lengthSq()>.0001)continue
  const geo=mesh.geometry,p=geo.attributes.position
  let changed=false
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(y>height+.01||Math.abs(x)<.522)continue
   const delta=z-axles[z<0?0:1]
   const taper=1-smooth(Math.abs(Math.abs(delta)-arch),.038,.246)
   if(!taper)continue
   const toe=Math.pow(1-smooth(y,.087,height),1.32)*taper
   p.setX(i,x-Math.sign(x)*toe*.011)
   p.setZ(i,z-Math.sign(delta)*toe*amount)
   changed=true
  }
  if(changed){geo.computeVertexNormals();p.needsUpdate=true}
 }
}
// Join two differently sampled edges in the same finish. The reference mesh
// comes first in the body shell. Record interpolation weights before bending
// the shell so we can share both position and shading after final shaping.
export function shareEdge(source,edge,target,border,span=0){
 const links=[],src=source.geometry.attributes.position,dst=target.geometry.attributes.position
 const line=new T.Line3(),p=new T.Vector3(),point=new T.Vector3()
 for(const i of border){
  p.fromBufferAttribute(dst,i)
  let best=.000001,link
  for(let k=1;k<edge.length;k++){
   const a=edge[k-1],b=edge[k]
   line.start.fromBufferAttribute(src,a)
   line.end.fromBufferAttribute(src,b)
   const t=line.closestPointToPointParameter(p,true)
   const d=line.at(t,point).distanceToSquared(p)
   if(d<best){best=d;link=[i,a,b,t]}
  }
  if(link)links.push([...link,span])
 }
 target.userData.seams??=[]
 target.userData.seams.push({source,links})
}
export function joinPaint(geometry){
 const {position:p,normal:n}=geometry.attributes
 const u=new T.Vector3(),v=new T.Vector3()
 for(const [i,a,b,t,span] of geometry.userData.seams){
  u.fromBufferAttribute(p,a).lerp(v.fromBufferAttribute(p,b),t)
  p.setXYZ(i,u.x,u.y,u.z)
  u.fromBufferAttribute(n,a).lerp(v.fromBufferAttribute(n,b),t).normalize()
  if(u.dot(v.fromBufferAttribute(n,i))<0)u.negate()
  n.setXYZ(i,u.x,u.y,u.z)
  // Fade the boundary tangent across a curved return instead of concentrating
  // the whole change of highlight on its first few millimetres.
  for(let j=1;j<span;j++){
   v.fromBufferAttribute(n,i-j)
   if(v.dot(u)>.44){
    v.lerp(u,1-T.MathUtils.smoothstep(j/span,0,1)).normalize()
    n.setXYZ(i-j,v.x,v.y,v.z)
   }
  }
 }
}
// After the wheel clears the back of the arch there is little room for
// the rear corner and taillight pockets. Use short eased ramps either
// side of a constant slope, keeping every longitudinal section in order.
function rearRamp(z){
 const x=z-1.691,d=.596,r=.066
 if(x<=0)return 0
 if(x>=d)return 1
 if(x<r)return .5*x*x/(r*(d-r))
 if(x>d-r)return 1-.5*(d-x)**2/(r*(d-r))
 return (x-.5*r)/(d-r)
}
export function shapeSport(frame,id){
 // Apply the same continuous section change to lamps, vents and emblems.
 // Keep the suspension out of the transform to avoid distorting the tyres.
 const gt=id==='porsche',smooth=T.MathUtils.smoothstep
 const position=(x,y,z)=>{
  const a=Math.abs(x),u=Math.abs(z),nose=z<0
  const bumper=smooth(u,1.64,2.31)
  const sill=1-smooth(y,.155,.48)
  const lower=smooth(u,1.57,2.32)*sill
  const extra=gt?(nose?.018:.064):.158
  const arc=bumper*extra*Math.pow(a,2.28)
  const scale=gt?.956-.057*smooth(z,-.54,1.06):.962
  const width=scale*(1-.051*lower*(gt||nose?1:smooth(a,.65,.913)))
  const dx=Math.sign(x)*(gt?.069:.051)*smooth(a,.89,1.148)*(1-smooth(u,.74,1.02))
  let h=gt?(y*.951+smooth(y,.12,.81)*.005):y*.989
  const tuck=gt?.021*lower:nose?.048*lower:0
  let depth
  if(gt){
   depth=z-(nose?-.044:.121)*smooth(u,1.57,2.354)
   depth+=nose?arc:-arc
  }else if(nose){
   // F8 front / rear overhangs are 1155 / 806 mm. Move the whole
   // apron and rear body including optics, mounts, hatch and exhausts.
   depth=z+.072*smooth(u,1.643,2.36)+arc-.18975*smooth(u,1.734,2.311)
   h+=.019*smooth(u,1.741,2.283)
  }else{
   // Carry the sockets, lamp rings and turn signals with the recess.
   const side=smooth(a,.849,.997),r=rearRamp(z)
   const bevel=smooth(y,.411,.619+.034*side)*(1-smooth(y,.799-.022*side,.844+.013*side))
   const recess=smooth(a,.279,.697)*(.089*bevel*(1-.759*side)+.071*(1-smooth(y,.127,.423)))
   depth=z-(.284+.081*a**2.28+recess)*r
   // The two bores and four ring lamps lie on constant-offset bands.
   // The diffuser and deck can turn upward without stretching the rings.
   h+=r*(.064*(1-smooth(y,.39,.592))+.016*smooth(y,.528,.598))+
    .017*smooth(y,.8,.868)*smooth(z,1.28,1.989)
  }
  // Narrow the outermost lip of the splitter and the duct shoulder,
  // without moving the inboard cabin or changing the wheel track.
  const side=x*width-dx
  const reduce=gt?.01545:.0147
  const inset=reduce*smooth(Math.abs(side),gt?.841:.91,gt?.941:1.003)
  const longitudinal=(gt?(nose?.006:.005):.002)*smooth(u,1.71,2.254)
  return [side-Math.sign(side)*inset,h+tuck,depth-Math.sign(z)*longitudinal]
 }
 for(const obj of frame.children.flatMap(o=>o.userData.swing||o.userData.section||o.userData.indicator||o.name==='reverse lamps'?o.children:[o])){
  if(!obj.isMesh)continue
  if(obj.position.lengthSq()>.00001){
   obj.position.set(...position(...obj.position.toArray()))
   if(obj.name==='license')obj.scale.set(gt?.972:1,1,1)
   continue
  }
  const geo=obj.geometry,p=geo.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...position(p.getX(i),p.getY(i),p.getZ(i)))
  geo.computeVertexNormals();p.needsUpdate=true
  // Run the surface fit after shaping the nose, sill and wheel arches.
  for(const panel of geo.userData.panels||[])panelNormals(obj,...panel)
  if(geo.userData.seams)joinPaint(geo)
 }
}
// The inlet perforations are one indexed mesh, including the recessed ribs.
export function grille(parent,m,pt,nx,ny){
 const positions=[],indices=[]
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const off=positions.length/3
  for(const r of [.49,.386])for(let k=0;k<6;k++){
   const t=Math.PI*k/3
   positions.push(...pt((i+.26+.46*(j%2)+r*Math.cos(t))/nx,(j+.5+r*Math.sin(t))/ny))
  }
  for(let k=0;k<6;k++){
   const a=off+k,b=off+(k+1)%6
   indices.push(a,b,b+6,b+6,a+6,a)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 parent.add(new T.Mesh(geo,m))
}

// A section can be densely sampled around a wheel opening but sparse above
// it. Equal weighting of the two tangents keeps the paint highlights smooth
// across that change of spacing. Duplicate knots still define sharp creases.
export function panelNormals(mesh,cols,offset=0,count=mesh.geometry.attributes.position.count){
 const {position:p,normal:n}=mesh.geometry.attributes
 const center=new T.Vector3(),before=new T.Vector3(),after=new T.Vector3()
 const u=new T.Vector3(),v=new T.Vector3(),prior=new T.Vector3()
 const tangent=(i,step,limitLo,limitHi,out)=>{
  if(limitLo)before.set(0,0,0)
  else before.fromBufferAttribute(p,i-step).sub(center).normalize()
  if(limitHi)after.set(0,0,0)
  else after.fromBufferAttribute(p,i+step).sub(center).normalize()
  // A nearly vertical edge at an arch end is the jamb, not the tangent
  // along the fender. Use the longitudinal sample on the painted side.
  if(step===cols&&mesh.geometry.userData.panels){
   if(Math.abs(before.y)>.986)before.set(0,0,0)
   if(Math.abs(after.y)>.986)after.set(0,0,0)
  }
  return out.subVectors(after,before)
 }
 for(let j=0;j<count;j++){
  const i=j+offset
  center.fromBufferAttribute(p,i)
  tangent(i,1,j%cols===0,j%cols===cols-1,u)
  tangent(i,cols,j<cols,j>=count-cols,v)
  u.cross(v)
  if(u.lengthSq()<1e-8)continue
  u.normalize()
  if(u.dot(prior.fromBufferAttribute(n,i))<0)u.negate()
  n.setXYZ(i,u.x,u.y,u.z)
 }
 return mesh
}
