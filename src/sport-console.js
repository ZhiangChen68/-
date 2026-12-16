import * as T from 'three'
import {gt3Letters} from './insignia.js'
import {carbonTrim,lockstitch} from './upholstery.js'

const pi=Math.PI,sides=[-1,1],mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const arc=(x,a)=>Math.sign(x)*Math.abs(x)**a

// A single small decal sheet holds the gear gate, climate legends and
// printed button symbols. Labels are batched on their real switch planes.
function legends(kit,g){
 const stamps=[]
 function place(text,x,y,z,w,d,tilt=0,ink='#eff1f4'){
  stamps.push({text,x,y,z,w,d,tilt,ink})
 }
 function finish(){
  const n=4,H=Math.ceil(stamps.length/n),positions=[],uv=[],index=[]
  const tile=kit.texture(n*160,H*96,c=>{
   for(const [i,a] of stamps.entries()){
    const {text,x,y,z,w,d,tilt,ink}=a,u=i%n,v=Math.floor(i/n)
    c.save();c.translate(u*160+80,v*96+48)
    if(text==='GT3'){
     c.translate(-73,-31);c.scale(.278,.473);gt3Letters(c,ink)
    }else if(text==='!'){
     c.strokeStyle=ink;c.lineWidth=9;c.lineJoin='round'
     c.beginPath();c.moveTo(0,-37);c.lineTo(54,35);c.lineTo(-54,35);c.closePath();c.stroke()
    }else{
     c.font='600 69px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
     const width=c.measureText(text).width
     c.scale(141/Math.max(1,width),1)
     c.fillText(text,0,5)
    }
    c.restore()
    const off=i*4
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
     positions.push(x+(a-.5)*w,y-(b-.5)*d*Math.sin(tilt),z+(b-.5)*d*Math.cos(tilt))
     uv.push((u+a)/n,1-(v+b)/H)
    }
    index.push(off,off+2,off+1,off,off+3,off+2)
   }
  })
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  shape.setIndex(index)
  kit.mesh(g,shape,kit.led('#fff',{map:tile,alphaTest:.26,side:T.DoubleSide})).name='console legends'
 }
 return {place,finish}
}

function drinkHolder(g,kit,m,base,z,top,w){
 const {loft,steps,facet,rail}=kit
 const {satin,shadow}=m.lining
 const rin=.039
 const corner=Math.atan2(.061,w)
 const row=steps(48,0,pi*2,a=>a).concat(corner,pi-corner,pi+corner,2*pi-corner).sort((a,b)=>a-b).map(a=>{
  const p=(r,h)=>[r*Math.cos(a),top+h,z+r*Math.sin(a)]
  const t=Math.min(w/Math.abs(Math.cos(a)),.061/Math.abs(Math.sin(a)))
  return [p(t,-.015),p(.05,-.015),p(.048,-.002),p(.047,.004),p(.043,.007),
   p(rin,.005),p(.038,-.014),p(.038,-.064),p(.031,-.071)]
 })
 loft(g,base,row.map(r=>r.slice(0,2)))
 loft(g,satin,row.map(r=>r.slice(1,6)))
 loft(g,shadow,row.map(r=>r.slice(5)))
 facet(g,shadow,row.map(r=>r.at(-1)))
 rail(g,m.metal,row.map(r=>r[4]),.00188,48)
 for(let j=0;j<3;j++){
  const a=j*2*pi/3
  loft(g,satin,steps(7,a-.21,a+.21,t=>[[.038,-.003],[.033,-.024],[.029,-.031],[.036,-.052],[.039,-.056]]
   .map(([r,h])=>[r*Math.cos(t),top+h,z+r*Math.sin(t)])))
 }
}

// The tall PDK lever sits in a flexible boot. Each pleat closes onto the
// same bottom ring, while the upper rings follow the handle fore and aft.
function pdk(g,m,kit,carbon,stamp){
 const {steps,rail,loft,facet,cyl,box,hoop}=kit
 const {satin,shadow,leather,thread}=m.lining
 const z0=-.264
 const level=z=>.477-.184*(z+.15)
 const cross=(w,d,h,k=.35)=>steps(44,-pi,pi,a=>{
  const z=z0+d*arc(Math.cos(a),k)
  return [w*arc(Math.sin(a),k),level(z)+h,z]
 })
 const outer=[cross(.102,.121,-.023),cross(.102,.121,-.008),cross(.094,.117,.001),
  cross(.071,.102,.002),cross(.068,.097,.009),cross(.066,.096,.015),cross(.064,.094,.019),
  cross(.054,.082,.021),cross(.047,.068,.019),cross(.041,.063,.009)]
 loft(g,shadow,outer.slice(0,4))
 loft(g,leather,outer.slice(3))
 rail(g,m.metal,outer[2],.0022,40)
 for(const j of [6,7])lockstitch(kit,g,thread,outer[j],.0049,.00071)
 const folds=steps(18,0,1,t=>steps(44,-pi,pi,a=>{
  const crinkle=Math.sin(a*7+t*3)*Math.sin(t*pi)
  const w=mix(.044,.014,t),d=mix(.065,.014,t)
  const x=w*arc(Math.sin(a),.44+.56*t)+.004*crinkle
  const z=z0+d*arc(Math.cos(a),.44+.56*t)+.006*crinkle
  const h=level(z)+.009+.056*t**1.8+.006*crinkle+.007*Math.sin(t*pi*3)
  return [x,h,z]
 }))
 const boot=loft(g,leather,folds),pos=boot.geometry.attributes.position
 // Leave the animated leather out of the static trim batch.
 const shift=new T.Group()
 g.add(shift);shift.name='PDK selector'
 shift.add(boot)
 const stem=new T.Group()
 stem.name='PDK handle';shift.add(stem)
 const height=level(z0)+.049
 stem.position.set(0,height,z0)
 const grip=steps(24,0,1,t=>{
  const [h,r,k]=kit.sample([[0,.016,.02],[.028,.015,.018],[.046,.026,.026],
   [.065,.031,.034],[.078,.032,.033],[.088,.03,.031],[.094,.027,.026],[.099,.017,.019]],t*.099)
  return steps(32,-pi,pi,a=>[r*arc(Math.sin(a),.792),h,k*arc(Math.cos(a),.727)])
 })
 loft(stem,satin,grip.slice(0,10));loft(stem,leather,grip.slice(9))
 facet(stem,leather,grip.at(-1))
 for(const i of [3,20,21])rail(stem,m.metal,grip[i],.00121,30)
 for(const j of [8,24])lockstitch(kit,stem,thread,grip.slice(9,22).map(r=>r[j]),.0049,.00066)
 cyl(stem,shadow,0,.099,0,.017,.019,.004,0,0,36)
 hoop(stem,m.metal,0,.101,0,.017,.0014,pi/2)
 const badge=kit.texture(256,256,c=>{
  c.fillStyle='#151719';c.fillRect(0,0,256,256)
  c.fillStyle='#ffda74';c.textAlign='center';c.font='600 50px Arial'
  c.fillText('PDK',128,145)
  c.fillStyle='#c6cdd4';c.font='bold 34px Arial'
  c.fillText('−',128,75);c.fillText('+',128,210)
 })
 kit.mesh(stem,new T.CircleGeometry(.016,32),kit.std(0xffffff,.19,.31,{map:badge}),0,.1013,0,-pi/2)
 kit.bake(stem)
 // Illuminated gate on the driver side of the surround.
 const light=kit.led(0xffbf54)
 const marker=box(shift,light,-.077,0,0,.004,.003,.009,.18)
 marker.name='selector light'
 for(let i=0;i<4;i++){
  const z=-.326+i*.031
  stamp('PRND'[i],-.085,level(z)+.004,z,.009,.017,.182)
  box(g,m.metal,-.077,level(z)+.003,z,.004,.002,.01,.18)
 }
 for(const s of sides){
  for(let i=0;i<3;i++){
   const z=-.331+.052*i
   box(g,satin,s*.098,level(z)-.006,z,.018,.014,.046,.183)
   if(s>0)box(g,m.metal,s*.097,level(z)+.002,z-.007,.011,.003,.004,.182)
  }
 }
 // Tapered carbon apron and one removable-style cup holder.
 loft(g,carbon,steps(12,-1,1,t=>{
  const x=.089*t,curve=.008*t**4
  return [[x,.449,-.167],[x,.478-curve,-.16],[x,.48-curve,-.149],
   [x,.456,-.125],[x,.452,-.124],[x,.44,-.145]]
 }))
 stamp('GT3',0,.4695,-.137,.043,.017,pi/4,'#ffcc60')
 box(g,satin,0,.444,-.003,.17,.022,.024)
 drinkHolder(g,kit,m,carbon,-.074,.469,.082)
 box(g,shadow,0,.385,-.073,.171,.012,.13)
 for(const s of sides)box(g,satin,.089*s,.422,-.066,.019,.063,.153)
 const neutral=pos.array.slice()
 boot.geometry.computeBoundingSphere()
 boot.geometry.boundingSphere.radius+=.016
 let last=-1
 return gear=>{
  const index='PRND'.indexOf(gear)
  if(last===index)return
  last=index
  marker.position.z=-.326+index*.031
  marker.position.y=level(marker.position.z)+.006
  const offset=[-.028,-.012,0,.024][index]
  stem.rotation.x=offset/.134
  stem.position.z=z0+offset*.3
  for(let i=0;i<pos.count;i++){
   const t=Math.floor(i/45)/18
   pos.setZ(i,neutral[i*3+2]+offset*.42*t)
  }
  pos.needsUpdate=true;boot.geometry.computeVertexNormals()
 }
}

// The central bridge leaves an open stowage pocket below the switch bank.
// Each raised key has a turned aluminium collar and a recessed legend.
function bridge(g,m,kit,carbon,stamp){
 const {steps,loft,facet,rail,cyl,hoop,box}=kit
 const {satin,shadow}=m.lining
 drinkHolder(g,kit,m,carbon,-.352,.456,.101)
 const bezel=steps(12,-.295,-.026,z=>{
  const w=.097-.013*Math.sin(pi*(z+.295)/.269)
  return [[-w,.442,z],[-w+.006,.44,z],[-w+.012,.361,z],[-w+.027,.343,z],
   [w-.027,.343,z],[w-.012,.361,z],[w-.006,.44,z],[w,.442,z]]
 })
 loft(g,shadow,bezel)
 for(const row of [bezel[0],bezel.at(-1)])facet(g,shadow,row)
 const top=z=>.495-.123*(z+.167)
 const ramp=steps(40,0,1,t=>{
  const z=mix(-.298,-.011,t),w=.04+.014*(t**5+(1-t)**8)-.004*Math.sin(pi*t)
  const h=top(z),dip=.08*(t**12+(1-t)**10)
  return [[-1,h-.024-dip],[-1,h-.01],[-.966,h-.005],[-.859,h-.001],[-.612,h],
   [0,h+.001],[.612,h],[.859,h-.001],[.966,h-.005],[1,h-.01],[1,h-.024-dip],
   [.789,h-.034-dip],[0,h-.036-dip],[-.789,h-.034-dip],[-1,h-.024-dip]]
   .map(([u,y])=>[u*w,y,z])
 })
 loft(g,carbon,ramp.map(row=>row.slice(0,11)))
 loft(g,satin,ramp.map(row=>row.slice(10)))
 for(const row of [ramp[0],ramp.at(-1)])facet(g,carbon,row)
 for(const j of [3,7])rail(g,m.metal,ramp.map(r=>r[j]),.00246,42)
 const lamps={}
 for(const [i,label] of ['R','AUTO','LAUNCH'].entries()){
  const z=-.263+.065*i,y=top(z),tilt=.122
  cyl(g,m.chrome,0,y+.007,z,.028,.031,.017,tilt,0,34)
  cyl(g,satin,0,y+.011,z,.026,.028,.012,tilt,0,34)
  hoop(g,m.metal,0,y+.016,z,.025,.00125,pi/2+tilt,0,36)
  stamp(label,0,y+.0177,z,[.012,.031,.037][i],[.02,.012,.011][i],tilt)
  const light=kit.led(0x222427)
  lamps[label]=light
  const dot=box(g,light,0,y+.016,z+.013,.012,.0017,.0023,tilt)
  dot.material.name='gear '+label
 }
 const red=kit.led(0xd1141e)
 red.name='hazard key'
 const z=-.078,y=top(z)
 box(g,shadow,0,y+.001,z,.062,.01,.04,.124)
 box(g,red,0,y+.007,z,.056,.006,.033,.124)
 stamp('!',0,y+.011,z,.025,.024,.124)
 for(const s of sides){
  box(g,satin,s*.023,.478,-.044,.035,.014,.029,.124)
  box(g,m.metal,s*.023,.485,-.035,.031,.004,.007,.124)
  box(g,m.chrome,s*.023,.486,-.049,.014,.001,.003,.124)
 }
 return (gear,state)=>{
  lamps.R.color.set(gear==='R'?0xff4540:0x24262a)
  lamps.AUTO.color.set(gear==='D'?0xffd469:0x24262a)
  lamps.LAUNCH.color.set(state.boost?0xff6d25:0x24262a)
  red.color.set(state.turn===2&&state.blink<.4?0xff6963:0xbe1a21)
 }
}

function climate(g,m,kit,gt,stamp){
 const {box,cyl,hoop,steps,loft,rail}=kit
 const {satin,shadow}=m.lining
 const z=gt?-.403:-.461
 const top=gt?.534:.533
 const width=gt?.116:.149
 const tilt=gt?.532:.807
 const y=d=>top-Math.tan(tilt)*(d-z)
 box(g,satin,0,top-.024,z-.012,width*2+.018,.041,.107,tilt)
 box(g,shadow,0,top,z,width*2,.018,.098,tilt)
 for(const s of sides){
  const x=s*(width-.025)
  const c=Math.cos(tilt),a=Math.sin(tilt)
  const dial=(h,d=0)=>[x,top+h*c-d*a,z+h*a+d*c]
  cyl(g,m.metal,...dial(.021),.019,.02,.027,tilt,0,32)
  hoop(g,m.chrome,...dial(.035),.016,.00165,pi/2+tilt,0,28)
  cyl(g,shadow,...dial(.024),.015,.015,.024,tilt)
  box(g,m.chrome,...dial(.037,-.011),.002,.003,.007,tilt)
  for(let j=0;j<24;j++){
   const h=j*pi/12
   const pts=[.011,.031].map(k=>{
    const [u,v,w]=dial(k,.0195*Math.sin(h))
    return [u+.0195*Math.cos(h),v,w]
   })
   rail(g,satin,pts,.00083,2)
  }
  stamp('22.0°',s*.045,y(z-.017)+.014,z-.017,.032,.015,tilt)
  for(let k=0;k<2;k++){
   const u=s*(.018+k*.03)
   box(g,satin,u,y(z+.018)+.014,z+.018,.026,.011,.023,tilt)
   box(g,m.metal,u,y(z+.025)+.022,z+.025,.025,.004,.005,tilt)
   stamp(k?'AUTO':s>0?'+':'−',u,y(z+.018)+.025,z+.018,k?.021:.009,.01,tilt)
  }
 }
 const back=z-.045,h=gt?.57:.61
 loft(g,satin,steps(6,-width,width,u=>[[u,.388,back-.064],[u,h,back-.03],[u,y(back),back+.008],[u,.432,z+.04]]))
}

export function sportConsole(main,m,kit,id,ellipse,inset){
 const gt=id==='porsche'
 const g=new T.Group()
 main.add(g);g.name='centre console'
 const {leather,thread,satin,shadow}=m.lining
 const {box,steps,rail,loft,bake}=kit
 const carbon=kit.std(0x3a3f46,.444,.286,{side:T.DoubleSide})
 const marks=legends(kit,g)
 // The tunnel tapers around both hip bolsters. Its centre is open from
 // the top of the cup all the way down to the rubber liner.
 for(const s of sides){
  const wall=steps(41,-.597,.39,z=>{
   const front=smooth(-z,.236,.543),aft=smooth(z,-.057,.059)
   const edge=gt?.463+.074*front:.443+.048*smooth(-z,.417,.525)
   const h=edge+.012*aft
   const w=gt?.102+.032*front:.101+.061*smooth(-z,.321,.541)
   return [[w-.022,.199],[w,.334],[w+.013,h-.036],[w+.008,h-.009],
    [w-.001,h],[w-.01,h-.002],[w-.018,h-.014],[w-.026,.219]].map(([x,y])=>[s*x,y,z])
  })
  loft(g,satin,wall.map(row=>row.slice(0,4)))
  loft(g,carbon,wall.map(row=>row.slice(3)))
  rail(g,leather,wall.map(r=>r[3]),.0034,40)
  lockstitch(kit,g,thread,wall.map(r=>r[4]),.0054,.0008)
 }
 box(g,shadow,0,.258,-.091,.179,.139,.964)
 box(g,satin,0,.387,.176,.193,.129,.365)
 box(g,satin,0,.361,-.552,.222,.233,.191)
 const y=gt?.485:.469
 const pad=[[-.043,.096,.186],[-.017,.112,.192],[.013,.111,.186],[.027,.108,.184],
  [.037,.101,.181],[.042,.089,.176],[.044,.072,.156]]
  .map(([h,w,d])=>ellipse(0,y+h,.194,w,d,46))
 inset(g,leather,pad)
 for(const n of [3,4])lockstitch(kit,g,thread,pad[n],.0051,.00082)
 rail(g,shadow,pad[1],.0024,46)
 climate(g,m,kit,gt,marks.place)
 const update=(gt?pdk:bridge)(g,m,kit,carbon,marks.place)
 marks.finish()
 bake(g)
 carbonTrim(g,carbon,m.lining.weave)
 return state=>{
  const gear=state.displayGear||state.gear
  const position=gear==='P'||gear==='N'||gear==='R'?gear:gear?'D':state.speed<-.4?'R':state.speed>.4?'D':'P'
  update(position,state)
 }
}
