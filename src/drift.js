import {glazing,cabinDetail,roadWheels,sinkCabin} from './automotive.js'
import {greenhouse,sportMirror} from './coachwork.js'
import * as T from 'three'
import {doorLayout,driftOpening} from './doors.js'
import {driftFascia} from './drift-fascia.js'
import {lampEdges,lampStations,popUp,lampTravel} from './pop-up.js'

// The graphics follow each flared side panel in body coordinates, including
// the wheel openings. Reverse only the roundel on the opposite side.
const blue='#2372ff',ice='#e5faff',half=Math.PI/2
const front=-1.345,rear=1.335,nose=-2.27,tail=2.27
function sidePaint(paint,texture,s){
 const map=texture(2048,448,(c,w,h)=>{
  c.fillStyle=blue;c.fillRect(0,0,w,h)
  c.scale(w/(tail-nose),h);c.translate(-nose,0)
  function patch(fill,...path){
   c.fillStyle=fill;c.beginPath()
   for(const [z,y] of path)c.lineTo(z,1-y)
   c.closePath();c.fill()
  }
  patch('#103b92',[-2.27,.14],[2.27,.16],[2.27,.65],[.36,.31])
  patch('#59d4ff',[-1.12,.21],[.73,.53],[1.16,.63],[.42,.34])
  patch(ice,[-.96,.16],[.33,.35],[1.13,.66],[1.71,.76],[.67,.31],[.18,.16])
  patch('#91ebff',[.63,.22],[1.88,.78],[2.28,.78],[2.28,.69],[1.07,.25])
  patch('#0b2f67',[-1.72,.61],[-.89,.55],[-.18,.52],[-.84,.46])
  patch(ice,[-2.27,.57],[-1.63,.6],[-.86,.5],[-1.76,.54])
  patch(ice,[.2,.63],[.75,.71],[1.01,.73],[.73,.674])
  c.save();c.translate(-.16,.51);c.scale(-s,1)
  c.beginPath();c.arc(0,0,.222,0,Math.PI*2)
  c.fillStyle='#102449';c.fill()
  c.beginPath();c.arc(0,0,.208,0,Math.PI*2)
  c.fillStyle=ice;c.fill()
  c.font='italic 900 .255px Arial';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#0a1f48';c.fillText('86',-.008,.012)
  c.restore()
 })
 const m=paint.clone()
 m.name='DR-86 livery';m.map=map;m.color.set(0xffffff)
 return m
}

export function drift(body,m,kit){
 const {box,cyl,rail,loft,facet,sample,steps,bake,texture,contact,bloom,std,led}=kit
 const {paint,vent,metal,trim,glass,chrome}=m
 paint.color.set(blue);paint.emissive.set('#00164c')
 paint.roughness=.30;paint.metalness=.34
 glass.roughness=.24;glass.envMapIntensity=1.23
 const pearl=std(ice,.19,.32,{side:T.DoubleSide})
 const ds={side:T.DoubleSide}
 const amber=led('#a3531e',ds),lens=led('#a20e1e',ds),stop=led('#ff253b',ds)
 const windows=glazing(),frame=new T.Group();body.add(frame)
 const panels=driftFascia(frame,m,kit,{pearl,stop,amber,lens})
 const pack=[
  // z, half-width, deck height, shoulder height
  [nose,.855,.636,.56],[-2.22,.903,.677,.576],[-2.02,.952,.716,.633],
  [-1.76,.986,.743,.676],[front,1.016,.769,.721],[-1.02,.983,.791,.731],
  [-.791,.948,.802,.741],[.51,.949,.856,.782],[.86,.982,.87,.807],
  [rear,1.028,.891,.82],[1.805,.99,.899,.818],[2.18,.946,.89,.82],[tail,.913,.856,.811]
 ]
 const cabin=[
  // z, window base width, crown height, belt height, roof rail width
  [-.812,.829,.807,.787,.814],[-.72,.868,.873,.79,.787],
  [-.155,.888,1.266,.808,.672],[-.027,.891,1.318,.815,.665],
  [.28,.892,1.34,.827,.661],[.75,.894,1.329,.84,.663],[.913,.89,1.303,.846,.68],
  [1.143,.881,1.177,.856,.701],[1.554,.867,.914,.873,.758],[1.618,.817,.89,.877,.797]
 ]
 const roof=(z,s)=>{
  const [,w,h,b,k]=sample(cabin,z)
  const peak=h-b
  return [[0,h,z],[k*s*.68,h-peak*.008,z],[k*s*.94,h-peak*.035,z],[k*s,h-peak*.063,z],
   [(k+.025)*s,h-peak*.107,z],[(k+.035)*s,h-peak*.167,z],
   [(w-.069)*s,b+peak*.31,z],[w*s,b,z],[w*s,b-.042,z]]
 }
 const shell=(z,s)=>{
  const [,w,h,y]=sample(pack,z)
  const d=Math.min(Math.abs(z-front),Math.abs(z-rear))
  const low=d<.382?.345+Math.sqrt(.382**2-d*d):.122
  const belt=Math.max(y,low+.014)
  return [[0,h,z],[s*.51,h-.003,z],[s*.699,h-.014,z],[s*(w-.11),h-.018,z],
   [s*(w-.052),h-.031,z],[s*(w-.009),belt+.007,z],[s*w,belt,z],
   [s*w,belt*.85+low*.15,z],[s*(w-.011),belt*.18+low*.82,z],
   [s*(w-.018),low,z],[s*(w-.18),low,z]]
 }
 // Reuse the centre stripes over each separate painted panel.
 function stripe(s,from,to,height){
  for(const [a,b] of [[.041,.181],[.208,.234]]){
   loft(frame,pearl,steps(26,from,to,z=>[[a*s,height(z)+.004,z],[b*s,height(z)+.004,z]]),s<0)
  }
 }
 const lamps=[],layout=doorLayout('drift',driftOpening)
 const yDeck=z=>sample(pack,z)[2]
 const yRoof=z=>sample(cabin,z)[2]
 box(frame,vent,0,.214,0,1.61,.188,4.28)
 for(const s of [-1,1]){
  const p=(x,y,z)=>[s*x,y,z]
  const plate=lampStations(steps(176,nose,tail,z=>z)).map(z=>shell(z,s))
  sinkCabin(plate,-.81,1.16,.798,2)
  lampEdges(plate)
  const flank=loft(frame,sidePaint(paint,texture,s),plate,s<0)
  const uv=[]
  for(const row of plate)for(const [,y,z] of row)uv.push((z-nose)/(tail-nose),y)
  flank.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  // Fold the dark inner skin up to the base of the glass. The outer
  // livery must not be visible from the passenger compartment.
  loft(frame,trim,steps(62,-.884,1.565,z=>{
   const [,w,,belt]=sample(cabin,z)
   const h=belt-.063*(1-T.MathUtils.smoothstep(z,-.884,-.77))
   const inset=T.MathUtils.smoothstep(z,.839,.986)
   return [p(.728-.149*inset,.158,z),p(.756-.176*inset,h-.083,z),p(w-.061,h-.028,z),p(w-.01,h-.007,z)]
  }),s<0)
  stripe(s,nose,-.81,yDeck);stripe(s,1.606,tail,yDeck)
  // Bolted-on arch extensions and black inner wheel wells.
  for(const z0 of [front,rear]){
   const point=(i,r,offset)=>{
    const z=z0-r*Math.cos(i)
    return p(sample(pack,z)[1]+offset,.344+r*Math.sin(i),z)
   }
   const arc=steps(28,0,Math.PI,i=>[point(i,.401,-.016),point(i,.391,.019),point(i,.37,.018)])
   loft(frame,paint,arc,s<0)
   loft(frame,vent,steps(28,0,Math.PI,i=>[point(i,.37,.018),point(i,.373,-.26)]),s>0)
   for(let j=0;j<7;j++){
    const [x,y,z]=point(Math.PI*(j+.55)/7.1,.382,.021)
    cyl(frame,chrome,x,y,z,.009,.009,.011,0,half,7)
   }
  }
  box(frame,paint,s*.946,.161,0,.083,.114,1.936)
  box(frame,vent,s*.952,.104,0,.125,.039,1.957)
  box(frame,pearl,s*.992,.153,0,.014,.026,1.917)
  // The low bumper lips wrap around both wheel openings.
  facet(frame,trim,[p(.835,.12,1.737),p(1.001,.12,1.737),
   p(.94,.12,2.218),p(.86,.12,2.336),p(.72,.12,2.336)],.043)
  facet(frame,trim,[p(.799,.137,-1.736),p(.999,.133,-1.736),
   p(.996,.129,-1.964),p(.953,.126,-2.267),p(.903,.125,-2.307),p(.714,.131,-2.32)],.04)
  const edge=(y,z)=>p(sample(pack,z)[1]-.002,y,z)
  for(let i=0;i<2;i++){
   const y=.227+i*.063
   facet(frame,trim,[edge(y,1.897),edge(y+.038,1.897),edge(y+.038,2.123),edge(y+.031,2.123)])
  }
  rail(frame,metal,[edge(.416,1.807),edge(.414,2.134),p(.929,.41,2.254),p(.885,.41,2.3)],.007)
  // Sample the same front/rear cuts as the hinges. Continue across
  // the rolled shoulder instead of ending the seam above the door.
  function shut(y,j){
   const z=layout.ends(y)[j],row=shell(z,s)
   let i=8
   while(i>2&&y>row[i][1])i--
   const [x,a]=row[i],[u,b]=row[i+1]
   return [T.MathUtils.lerp(x,u,(y-a)/(b-a))+.001*s,y,z]
  }
  for(let j=0;j<2;j++){
   const shoulder=shell(layout.ends(.782)[j],s)[6][1]
   const low=steps(20,.211,shoulder,y=>shut(y,j))
   const z=layout.ends(shoulder)[j],r=shell(z,s)
   for(const [x,y] of r.slice(4,6).reverse())low.push([x+.001*s,y+.001,z])
   const [x,y]=roof(z,s)[7]
   low.push([x,y-.007,z])
   rail(frame,trim,low,.0036,86)
  }
  box(frame,trim,s*.956,.733,.476,.015,.04,.165)
  box(frame,chrome,s*.967,.738,.48,.006,.013,.128)
  sportMirror(frame,kit,s,m,[.87,.816,-.587],[1.038,.897,-.53],[.119,.062,.075])
  const screen=z=>{
   const row=roof(z,s)
   // The opaque pillar covers the glass overlap. Tuck the corners
   // underneath the moulding as they turn towards the window sill.
   const foot=1-T.MathUtils.smoothstep(z,-.81,-.748)
   const sink=.037*foot+.062*T.MathUtils.smoothstep(z,1.468,1.596)
   for(const k of [3,4]){
    row[k][0]-=s*sink
    row[k][1]-=sink*.217
   }
   for(const k of [5,6,7,8])row[k][1]-=.052*foot
   return row
  }
  greenhouse(frame,kit,s,windows,m,screen,-.81,1.618,4,
   [-.746,-.75,-.751,-.763,-.765],[.54,.558,.611,.647,.647],true,1.08)
  loft(frame,paint,steps(20,-.055,.926,z=>roof(z,s).slice(0,5).map(([x,y])=>[x,y+.009,z])),s<0)
  stripe(s,-.055,.926,z=>yRoof(z)+.009)
  // The two feet of the roof channel are buried in the cowl and rear
  // deck. Bevel both lips to pick up narrow highlights along the gutter.
  const channel=steps(97,-.841,1.637,z=>{
   const [x,h]=roof(T.MathUtils.clamp(z,-.812,1.618),s)[3]
   const y=h-.061*(1-T.MathUtils.smoothstep(z,-.841,-.742)+T.MathUtils.smoothstep(z,1.491,1.637))
   return [[-.039,-.027],[-.038,-.006],[-.03,.018],[-.013,.026],[.017,.025],
    [.032,.016],[.038,-.003],[.033,-.027],[.007,-.041],[-.039,-.027]].map(([u,v])=>[x+u*s,y+v,z])
  })
  loft(frame,paint,channel,s<0)
  for(const row of [channel[0],channel.at(-1)])facet(frame,paint,row.slice(0,-1))
  rail(frame,m.rubber,steps(30,-.782,.972,z=>{
   const [x,y]=roof(z,s)[3]
   return [x-.018*s,y-.02-.036*(1-T.MathUtils.smoothstep(z,-.782,-.711)),z]
  }),.032,35)
  rail(frame,trim,[roof(.54,s)[4],roof(.558,s)[5],roof(.611,s)[6],roof(.647,s)[7]],.037)
  loft(frame,paint,steps(40,.903,1.61,z=>{
   const a=roof(z,s),u=(z-.903)/.707
   const rise=.011-.061*T.MathUtils.smoothstep(z,1.522,1.61)
   return a.slice(2).map(([x,y],i)=>[x+.017*s,y+rise,z+i*.027*(1-u)])
  }),s<0)
  rail(frame,trim,[roof(.911,s)[4],roof(.95,s)[5],roof(1.002,s)[6],roof(1.041,s)[7]],.02)
  lamps.push(popUp(frame,s,plate,flank.geometry,m,kit))
  rail(frame,trim,steps(21,-1.766,-.813,z=>p(.622,yDeck(z)-.008,z)),.0035)
  const indicator=panels.nose(s,shell(nose,s))
  for(let j=0;j<4;j++){
   const z=-1.325+.077*j
   box(frame,trim,s*.456,yDeck(z)-.001,z,.201,.018,.038,-.05,.137*s)
  }
  const [rearSignal,reverse]=panels.tail(s,shell(tail,s))
  kit.signals(frame,s,indicator,rearSignal,reverse,.015)
  const startWing=frame.children.length
  // Twin pedestal track wing. Its feet sit on the trunk, clear of the glass.
  box(frame,trim,s*.65,.885,2.006,.091,.038,.226,.015)
  box(frame,metal,s*.65,.904,2.006,.079,.009,.212,.015)
  for(const z of [1.927,2.079])for(const q of [-1,1]){
   cyl(frame,chrome,(.65+.026*q)*s,.91,z,.006,.006,.006,0,0,6)
  }
  const outside=[[.904,1.899],[.949,1.926],[1.109,2.003],[1.124,2.041],
   [1.124,2.213],[1.076,2.174],[.928,2.076],[.905,2.091]]
  const inside=[[.943,1.975],[.965,1.977],[1.08,2.036],[1.086,2.053],
   [1.085,2.125],[1.047,2.101],[.947,2.043],[.943,2.033]]
  const bracket=outside.map(([y,z],i)=>{
   const [h,d]=inside[i]
   return [p(.641,y,z),p(.659,y,z),p(.659,h,d),p(.641,h,d),p(.641,y,z)]
  })
  loft(frame,trim,[...bracket,bracket[0]],s<0)
  for(const z of [2.043,2.182])cyl(frame,chrome,s*.65,1.11,z,.008,.008,.024,0,half,8)
  const profile=[[1.039,1.978],[1.171,1.91],[1.216,2.07],[1.267,2.31],[1.115,2.28]]
  const cap=x=>profile.map(([y,z])=>p(x,y,z))
  facet(frame,paint,cap(.971));facet(frame,paint,cap(1.001))
  loft(frame,paint,[...profile,profile[0]].map(([y,z])=>[p(.971,y,z),p(1.001,y,z)]),s<0)
  facet(frame,pearl,[p(1.003,1.167,1.941),p(1.003,1.168,2.004),p(1.003,1.238,2.287),p(1.003,1.201,2.266)])
  for(const z of [2.034,2.182])cyl(frame,chrome,s*1.004,1.127,z,.011,.011,.009,0,half,8)
  kit.collectWing(frame,startWing)
 }
 for(let j=0;j<7;j++){
  const z=1.034+j*.068
  rail(frame,metal,[[-.563,yRoof(z)-.004,z],[0,yRoof(z)+.004,z],[.563,yRoof(z)-.004,z]],.0025)
 }
 panels.finish()
 const startWing=frame.children.length
 const wing=steps(48,-.982,.982,x=>{
  const surface=(t,s)=>{
   const z=1.946+.057*x*x+t*(.314-.056*x*x)
   const h=1.118+.028*t+.006*t**11-.007*x*x
   const dy=.013*Math.sin(Math.PI*t)**.57*(1.619-t)
   return [x,h+dy*s,z]
  }
  return [...steps(22,0,1,t=>surface(t,1)),...steps(22,1,0,t=>surface(t,-1))]
 })
 loft(frame,trim,wing)
 rail(frame,metal,wing.map(row=>row[22]),.0034,56)
 kit.collectWing(frame,startWing)
 bake(frame)
 const halos=[-.631,.631].map(x=>bloom(frame,'#ff1122',x,.705,2.379,.742,.382))
 const flame=led('#55dfff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const jet=cyl(body,flame,-.68,.222,2.55,.013,.098,.317,half)
 cabinDetail(body,m,kit,'drift')
 const drive=roadWheels(body,m,kit,[[front,.866,.344,.254,19,'255 / 40 R19'],[rear,.883,.344,.284,19,'285 / 35 R19']],'drift')
 contact(body,false)
 let stroke
 return ({dt,speed,steer,brake,boost,time=0,light='off',popup})=>{
  const on=light!=='off'
  if(popup==null)stroke=stroke==null?+on:lampTravel(stroke,on,dt||0)
  for(const lamp of lamps)lamp(popup??stroke,light)
  drive(dt,speed,steer)
  stop.color.set(brake?'#ffb3ac':on?'#ff253f':'#d51925')
  lens.color.set(brake?'#ff1426':'#991226')
  for(const h of halos)h.opacity=brake?.83:on?.31:.042
  jet.visible=!!boost
  if(boost){jet.scale.y=1+.22*Math.sin(time*45);jet.position.z=2.405+.154*jet.scale.y}
 }
}
