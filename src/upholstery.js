import * as T from 'three'

// Geometric lockstitches follow the leather rather than the texture axes.
// Two crossing strips keep a short stitch visible at oblique angles.
export function lockstitch(kit,parent,thread,points,spacing=.0052,thickness=.00068){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const count=Math.max(2,Math.round(curve.getLength()/spacing))
 const pos=[],index=[],d=new T.Vector3(),v=new T.Vector3(),u=new T.Vector3(1,0,0)
 const normal=new T.Vector3(0,0,1)
 for(let i=0;i<count;i++){
  const a=curve.getPointAt((i+.079)/count),b=curve.getPointAt((i+.824)/count)
  d.subVectors(b,a).normalize()
  if(Math.abs(u.dot(d))>.98)u.copy(Math.abs(d.z)<.97?normal:new T.Vector3(0,1,0))
  v.crossVectors(d,u).normalize().multiplyScalar(thickness)
  u.crossVectors(v,d).normalize()
  for(const axis of [v,u.clone().multiplyScalar(thickness)]){
   const j=pos.length/3
   for(const end of [a,b]){
    pos.push(end.x-axis.x,end.y-axis.y,end.z-axis.z,end.x+axis.x,end.y+axis.y,end.z+axis.z)
   }
   index.push(j,j+2,j+1,j+2,j+3,j+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(index);g.computeVertexNormals()
 kit.mesh(parent,g,thread)
}

function weave(c,n){
 // Over two, under two. The bands shift one cell every row.
 const size=n/8
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  c.save()
  c.translate(size*(x+.5),size*(y+.5))
  if((x+y)%4<2)c.rotate(Math.PI/2)
  const half=size/2
  const grad=c.createLinearGradient(-half,0,half,0)
  grad.addColorStop(0,'#505050');grad.addColorStop(.45,'#e4e4e4')
  grad.addColorStop(1,'#616161')
  c.fillStyle=grad;c.fillRect(-half,-half,size,size)
  c.fillStyle='rgba(13,17,21,.23)'
  for(let j=0;j<8;j++)c.fillRect(j*size/8-half,-half,1,size)
  c.restore()
 }
}
function mesh(c,n){
 c.fillStyle='#fff';c.fillRect(0,0,n,n)
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const x=(i+.25+j%2*.5)*n/8,y=(j+.5)*n/8
  c.beginPath();c.arc(x,y,.223*n/8,0,Math.PI*2)
  c.fillStyle='#bcbcbc';c.fill()
  c.beginPath();c.arc(x,y-.66,.184*n/8,0,Math.PI*2)
  c.fillStyle='#383838';c.fill()
 }
}

// Set UVs after baking. All cushions of a given finish share a single
// texture and draw call, even when the two seats have different backings.
export function upholsteryMap(group,material,kit,carbon=false){
 const tile=kit.texture(128,128,carbon?weave:mesh)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 applyMapping(group,material,tile,carbon)
}

// Reuse a single twill across both doors, centre tunnel and seat shells.
export function carbonTrim(group,material,tile){
 applyMapping(group,material,tile,true)
 for(const m of group.children)if(m.material===material)m.name='carbon trim'
}

function applyMapping(group,material,tile,carbon){
 material.map=tile
 for(const mesh of group.children){
  if(mesh.material!==material)continue
  const g=mesh.geometry,p=g.attributes.position,uv=[]
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
   if(carbon)uv.push((x+.58*z-y)*33,(y+x-.67*z)*33)
   else uv.push(x*26,(y+z)*26)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 }
}
