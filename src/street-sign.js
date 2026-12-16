import * as T from 'three'
import {commercialFace} from './street-commercial.js'

// Letter the front and rear destination boards without making requests for
// fonts or images. Bend the mesh to hug the two different end profiles.
export function busSign(inst,capacity){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=120
 const c=canvas.getContext('2d')
 c.fillStyle='#0a1017';c.fillRect(0,0,768,120)
 c.fillStyle='#ffbf54';c.textBaseline='middle'
 c.font='bold 99px "Microsoft YaHei",sans-serif'
 c.fillText('01',28,65)
 c.font='bold 92px "Microsoft YaHei",sans-serif'
 c.fillText('浦 江 观 光',218,63,510)
 c.fillStyle='rgba(8,13,21,.46)'
 for(let k=0;k<768;k+=6)c.fillRect(k,0,1,120)
 for(let k=0;k<120;k+=6)c.fillRect(0,k,768,1)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 const pos=[],uv=[],index=[]
 for(const end of [-1,1]){
  const p=commercialFace(true,end)
  for(let i=0;i<=26;i++){
   const u=i/26,x=end*(u-.5)*1.872
   const k=pos.length/3
   for(let j=0;j<=4;j++){
    pos.push(...p(x,2.544+.288*j/4,.039))
    uv.push(u,j/4)
    if(i&&j)index.push(k+j-6,k+j-1,k+j,k+j,k+j-5,k+j-6)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 return inst(g,new T.MeshBasicMaterial({map:texture,toneMapped:false}),capacity)
}
