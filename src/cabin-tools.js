import * as T from 'three'

export function canvasLayer(parent,w,h,x,y,z,scale=1){
 const canvas=document.createElement('canvas')
 canvas.width=w*scale;canvas.height=h*scale
 const c=canvas.getContext('2d')
 c.scale(scale,scale)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,alphaTest:.5,toneMapped:false}))
 mesh.position.set(x+w/2,-y-h/2,z);parent.add(mesh)
 return {mesh,c,texture}
}
// A single switch legend atlas can touch several different relief depths.
// Clip it into horizontal and vertical bands so a close, oblique view has
// the same parallax as its backing buttons, with just one transparent draw.
export function conformLabels(mesh,rects){
 const {width:w,height:h}=mesh.geometry.parameters
 const pos=[],uv=[],index=[]
 for(const [x1,y1,x2,y2,z] of rects){
  const i=pos.length/3
  for(const y of [y2,y1])for(const x of [x1,x2]){
   pos.push(x-mesh.position.x,-y-mesh.position.y,z-mesh.position.z)
   uv.push(.5+(x-mesh.position.x)/w,.5-(y+mesh.position.y)/h)
  }
  index.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 mesh.geometry.dispose()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);mesh.geometry=g
}

export function gradient(c,x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 return g
}
export function fill(c,shape,color){
 c.fillStyle=color;c.fill(new Path2D(shape))
}
export function stroke(c,shape,color,width){
 c.lineWidth=width;c.strokeStyle=color;c.stroke(new Path2D(shape))
}
export function panel(c,x,y,w,h,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}


export function disc(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
export function radial(c,x,y,r,...colors){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 return g
}
export function label(c,title,x,y,size,color='#eeeef0',weight='bold',face='Arial',align='center'){
 c.font=weight+' '+size+'px '+face+',"Microsoft YaHei UI",sans-serif'
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(title,x,y)
}
export function dynamic(layer){
 layer.mesh.material.transparent=true;layer.mesh.material.alphaTest=.015
 layer.texture.generateMipmaps=false;layer.texture.minFilter=T.LinearFilter
 return layer
}
export function stitching(c,d,thread,width=1.75){
 c.save()
 c.setLineDash([7,4])
 c.translate(0,1.4);stroke(c,d,'#000b',width+1.45)
 c.translate(0,-1.4);stroke(c,d,thread,width)
 c.restore()
}
export function fabric(c,amount=18){
 const pixels=c.getImageData(0,0,c.canvas.width,c.canvas.height),data=pixels.data
 let seed=1031
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  const noise=((seed>>>24)/255-.5)*amount
  data[i]+=noise;data[i+1]+=noise;data[i+2]+=noise
 }
 c.putImageData(pixels,0,0)
}
