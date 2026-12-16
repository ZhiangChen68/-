import * as T from 'three'

const sides=[-1,1]
const span=.726,station=.47,pi=Math.PI
const nose=x=>1.723-.058*(x/span)**2
const chord=x=>.341+.013*(x/span)**2
function surface(x,t,upper){
 // Smooth, rounded leading edge, thin return and a short kicked-up lip.
 const depth=chord(x)
 const crown=1.087+.034*t-.02*Math.sin(pi*t)-.015*(x/span)**2
 const r=.701*depth*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1015*t**4)
 return [x,crown+upper*r+.006*t**21,nose(x)+t*depth]
}

// Gently splayed plates and the wing tip must share a plane even as the
// outer chord rolls down. The lower edge is further out than the top.
const tip=(y,z)=>span+.253*(1.075-y)+.019*(z-1.813)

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
  plate.moveTo(1.647,1.094)
  plate.quadraticCurveTo(1.65,1.117,1.673,1.12)
  plate.bezierCurveTo(1.794,1.12,1.938,1.138,2.027,1.135)
  plate.quadraticCurveTo(2.037,1.133,2.035,1.119)
  plate.lineTo(2.023,1.056)
  plate.quadraticCurveTo(2.019,1.036,2.001,1.029)
  plate.bezierCurveTo(1.932,.993,1.901,.99,1.844,1.006)
  plate.lineTo(1.661,1.045)
  plate.quadraticCurveTo(1.637,1.054,1.647,1.094)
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
  arm.moveTo(1.556,.864)
  arm.bezierCurveTo(1.584,.951,1.613,1.048,1.653,1.104)
  arm.bezierCurveTo(1.677,1.134,1.711,1.134,1.767,1.131)
  arm.lineTo(1.842,1.126)
  arm.quadraticCurveTo(1.856,1.123,1.854,1.11)
  arm.lineTo(1.851,1.098)
  arm.lineTo(1.727,1.103)
  arm.bezierCurveTo(1.682,1.104,1.678,1.08,1.682,1.031)
  arm.lineTo(1.7,.863)
  arm.closePath()
  const centre=y=>station+.024*T.MathUtils.smoothstep(y,.895,1.108)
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
  for(const [z,y] of [[1.738,1.116],[1.82,1.113]]){
   cyl(wing,m.vent,s*centre(y),y,z,.008,.008,.024,0,pi*.5,22)
   cyl(wing,screws,s*centre(y),y,z,.0051,.0051,.0247,0,pi*.5,6)
  }
 }
}
