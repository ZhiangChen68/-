import * as T from 'three'

const pi=Math.PI
const ease=x=>Math.sign(x)*Math.abs(x)**.324
const mix=T.MathUtils.lerp
let fibres

// Put a soft grain into the felt, using body-space coordinates to carry the
// pattern across the rounded corners and the back of the folding board.
export function feltTexture(kit,groups,mat){
 fibres??=kit.texture(256,256,(c,w,h)=>{
  let seed=7389
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
  c.fillStyle='#dddddf';c.fillRect(0,0,w,h)
  for(let i=0;i<32016;i++){
   c.fillStyle=random()>.45?'#65686b63':'#ffffffac'
   c.fillRect(w*random(),h*random(),.6+random()*2,1.04)
  }
 })
 fibres.wrapS=fibres.wrapT=T.RepeatWrapping
 mat.map=fibres
 for(const group of groups)for(const o of group.children){
  if(o.material!==mat)continue
  const g=o.geometry,p=g.attributes.position,uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
   uv[i*2]=(p.getX(i)-.86*p.getY(i))*2.93
   uv[i*2+1]=(p.getZ(i)+p.getY(i)*.63)*2.93
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
}

export function loadFloor(fixed,m,kit,trim,suv,h,end){
 const {loft,box,steps,rail,bake,facet}=kit
 const {carpet,rubber,inner,satin}=trim
 const front=1.716,pivot=new T.Group(),panel=new T.Group()
 pivot.name='floor hinge';panel.name='load floor'
 pivot.position.set(0,h,front)
 panel.position.copy(pivot.position).negate()
 pivot.add(panel);fixed.add(pivot)
 const width=suv?.474:.408,center=(front+end)/2,depth=(end-front)/2
 // Keep the carpet above the rising rear undertray, including its top lip.
 const floor=suv?.322:.262
 const oval=(a,y,d)=>[(width+d)*ease(Math.cos(a)),y,center+(depth+d)*ease(Math.sin(a))]
 const shell=steps(80,0,2*pi,a=>[
  oval(a,h-.034,.024),oval(a,h-.021,.006),oval(a,h-.027,-.008),
  oval(a,h-.052,-.018),oval(a,floor+.12,-.034),oval(a,floor+.028,-.063),
  oval(a,floor+.008,-.075),oval(a,floor,-.087)
 ])
 loft(fixed,satin,shell.map(r=>r.slice(0,4)))
 loft(fixed,carpet,shell.map(r=>r.slice(3,6)))
 loft(fixed,satin,shell.map(r=>r.slice(5)))
 facet(fixed,carpet,shell.slice(0,-1).map(r=>r.at(-1)))
 rail(fixed,rubber,shell.map(r=>r[2]),.007,86)
 rail(fixed,rubber,shell.map(r=>r[6]),.004,86)
 for(let j=-5;j<=5;j++){
  box(fixed,rubber,j*.052,floor+.006,center,.019,.011,(depth-.092)*1.817)
 }
 // Two strap eyes on the front wall and a shallow crosswise reinforcement.
 rail(fixed,satin,shell.map(r=>r[4]),.006,90)
 for(const sign of [-1,1]){
  const x=.26*sign
  box(fixed,inner,x,h-.115,front+.026,.105,.085,.027,.091)
  const ring=steps(27,0,2*pi,a=>[x+.028*ease(Math.cos(a)),h-.122+.024*ease(Math.sin(a)),front+.044])
  rail(fixed,trim.rail,ring,.0047,30)
  box(fixed,rubber,x,h-.103,front+.045,.041,.026,.015)
 }
 // A fixed carpeted section is tucked under the second row backrests.
 box(fixed,carpet,0,h-.016,(front+1.22)/2,1.008,.032,front-1.224)
 for(const s of [-1,1]){
  const x=width+.064
  box(fixed,carpet,s*x,h-.026,center,.138,.044,depth*2+.017)
 }
 const board=steps(76,0,2*pi,a=>[
  oval(a,h-.024,-.015),oval(a,h-.02,-.005),oval(a,h-.004,-.005),oval(a,h,-.011)
 ])
 loft(panel,satin,board)
 for(const i of [0,3])facet(panel,carpet,board.slice(0,-1).map(r=>r[i]))
 rail(panel,satin,board.map(r=>r[3]),.0024,84)
 // Woven loop and its sewn-in tab.
 box(panel,rubber,0,h+.001,end-.066,.091,.004,.039)
 const strap=steps(34,0,pi,t=>{
  const x=.028*Math.cos(t),y=h+.003+.026*Math.sin(t)
  return [[x,y,end-.068],[x,y+.001,end-.046]]
 })
 loft(panel,inner,strap)
 rail(panel,satin,strap.map(row=>row[1]),.0021,39)
 bake(panel)
 return {panel,move:amount=>{
  pivot.rotation.x=-(suv?1.251:1.02)*T.MathUtils.smoothstep(amount,0,1)
 }}
}
