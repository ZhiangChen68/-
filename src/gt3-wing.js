import * as T from 'three'

const sides=[-1,1]
const span=.748,station=.47,pi=Math.PI
const nose=x=>1.837-.058*(x/span)**2
const chord=x=>.341+.013*(x/span)**2
function surface(x,t,upper){
 // Smooth, rounded leading edge, thin return and a short kicked-up lip.
 const depth=chord(x)
 const crown=1.119+.042*t-.021*Math.sin(pi*t)-.017*(x/span)**2
 const r=.701*depth*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1015*t**4)
 return [x,crown+upper*r+.006*t**21,nose(x)+t*depth]
}

// Gently splayed plates and the wing tip must share a plane even as the
// outer chord rolls down. The lower edge is further out than the top.
const tip=(y,z)=>span+.226*(1.113-y)+.019*(z-1.927)

export function gt3Wing(frame,m,kit){
 const {loft,steps,mesh,facet,cyl,std}=kit
 const wing=new T.Group()
 wing.name='stockWing';frame.add(wing)
 const ds={side:T.DoubleSide}
 const anodized=std(0x22242a,.49,.299,ds)
 anodized.name='swan neck'
 const mount=std(0x35383c,.328,.374,ds)
 mount.name='wing saddle'
 const screws=std(0x989999,.82,.234,ds)
 const params=steps(35,0,pi,a=>(1-Math.cos(a))*.5)
 const foil=steps(64,-span,span,x=>{
  const edge=(t,up)=>{
   const [u,y,z]=surface(x,t,up)
   return [u+(x/span)**9*(tip(y,z)-span),y,z]
  }
  return [...params.map(t=>edge(t,1)),...params.slice().reverse().map(t=>edge(t,-1))]
 })
 loft(wing,m.paint,foil,true)
 // Mill profiles as a single solid with a fillet on both sides. A linear
 // shear places each plate; rotate and move the vertices before batching.
 function profile(s,outline,material,depth,bevel,seat){
  const g=new T.ExtrudeGeometry(outline,{depth,bevelSize:bevel,bevelThickness:bevel,
   bevelSegments:3,curveSegments:9})
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const z=pos.getX(i),y=pos.getY(i)
   pos.setXYZ(i,s*seat(y,z)+depth*.5-pos.getZ(i),y,z)
  }
  g.computeVertexNormals();mesh(wing,g,material)
 }
 for(const s of sides){
  const plate=new T.Shape()
  plate.moveTo(1.761,1.132)
  plate.quadraticCurveTo(1.764,1.155,1.787,1.158)
  plate.bezierCurveTo(1.908,1.158,2.052,1.176,2.141,1.173)
  plate.quadraticCurveTo(2.151,1.171,2.149,1.157)
  plate.lineTo(2.137,1.094)
  plate.quadraticCurveTo(2.133,1.074,2.115,1.067)
  plate.bezierCurveTo(2.046,1.031,2.015,1.028,1.958,1.044)
  plate.lineTo(1.775,1.083)
  plate.quadraticCurveTo(1.751,1.092,1.761,1.132)
  profile(s,plate,m.paint,.0067,.0032,tip)

  // Wide radiused foot in the last channel of the engine grille.
  const at=(x,h,z)=>[s*(station+x),.891-.053*(z-1.59)+h,z]
  const foot=steps(36,0,2*pi,a=>{
   const signed=u=>Math.sign(u)*Math.pow(Math.abs(u),.59)
   const x=.045*signed(Math.cos(a)),z=.147*signed(Math.sin(a))
   return [at(x,-.055,1.686+z),at(x,-.008,1.686+z),
    at(x*.92,-.002,1.686+z*.98),at(x*.74,0,1.686+z*.89),
    at(x*.48,.007,1.675+z*.67)]
  })
  loft(wing,mount,foot,s<0)
  facet(wing,mount,foot.map(q=>q.at(-1)))
  for(const z of [1.581,1.79])for(const v of sides){
   cyl(wing,screws,...at(v*.022,.0008,z),.005,.005,.004,.053,0,8)
   cyl(wing,m.vent,...at(v*.022,.0028,z),.0025,.0025,.001,.053,0,6)
  }
  // Forward-swept stem turns over the nose, leaving the lower foil clear.
  const arm=new T.Shape()
  arm.moveTo(1.584,.862)
  arm.bezierCurveTo(1.638,.944,1.702,1.083,1.767,1.137)
  arm.bezierCurveTo(1.803,1.167,1.825,1.168,1.881,1.165)
  arm.lineTo(1.956,1.16)
  arm.quadraticCurveTo(1.97,1.157,1.968,1.144)
  arm.lineTo(1.965,1.132)
  arm.lineTo(1.841,1.137)
  arm.bezierCurveTo(1.797,1.138,1.784,1.111,1.765,1.064)
  arm.lineTo(1.726,.863)
  arm.closePath()
  const centre=y=>station+.024*T.MathUtils.smoothstep(y,.895,1.148)
  profile(s,arm,anodized,.015,.0036,centre)
  // The saddle straddles the upper camber. Its ends and fasteners sit on
  // the foil's sampled profile instead of cutting through the underside.
  const pad=steps(21,0,1,v=>{
   const t=.091+.409*v,flank=.022+.004*Math.sin(pi*v)
   return [[-flank,-.003],[-flank,.004],[-flank+.004,.007],[flank-.004,.007],[flank,.004],[flank,-.003]]
    .map(([u,h])=>{
     const [x,y,z]=surface(s*(centre(1.15)+u),t,1)
     return [x,y+h,z]
    })
  })
  loft(wing,mount,pad,s<0)
  for(const row of [pad[0],pad.at(-1)])facet(wing,mount,row)
  for(const t of [.134,.336,.46])for(const v of sides){
   const x=s*(centre(1.15)+v*.016),[,y,z]=surface(x,t,1)
   cyl(wing,screws,x,y+.008,z,.0042,.0042,.0024,-.06,0,16)
   cyl(wing,m.vent,x,y+.0093,z,.002,.002,.001,-.06,0,6)
  }
  for(const [z,y] of [[1.852,1.15],[1.934,1.147]]){
   cyl(wing,m.vent,s*centre(y),y,z,.008,.008,.024,0,pi*.5,22)
   cyl(wing,screws,s*centre(y),y,z,.0051,.0051,.0247,0,pi*.5,6)
  }
 }
}
