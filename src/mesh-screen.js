import * as T from 'three'

// Curved perforated screens. The pattern is in metres and the circle spacing
// stays constant when the opening tapers. Mipmaps keep the mesh stable at range.
export function meshScreen(kit,frame,color='#36373b',pitch=.0067){
 const map=kit.texture(128,128,c=>{
  c.fillStyle=color;c.fillRect(0,0,128,128)
  for(let j=0;j<=4;j++)for(let i=0;i<=4;i++){
   const x=i*32+(j%2)*16,y=j*32
   c.fillStyle='#76787d';c.beginPath();c.arc(x,y+1.42,13.1,0,2*Math.PI);c.fill()
   c.fillStyle='#050509';c.beginPath();c.arc(x,y,13.2,0,2*Math.PI);c.fill()
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 const material=kit.std(0xffffff,.32,.49,{map,side:T.DoubleSide,envMapIntensity:.434})
 return (rows,s,side=false)=>{
  const obj=kit.loft(frame,material,rows,s<0)
  obj.name='perforated screen'
  const vertices=obj.geometry.attributes.position,uv=[]
  for(let i=0;i<vertices.count;i++)uv.push((side?vertices.getZ(i):vertices.getX(i))/(4*pitch),vertices.getY(i)/(3.47*pitch))
  obj.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return obj
 }
}
