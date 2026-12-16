import * as T from 'three'
import {el} from './hud.js'

// Render from the actual rear bumper into a small texture. Mirroring the quad
// keeps world geometry correctly culled and left/right aligned with the driver.
export function makeReverse(){
 const rear=new T.PerspectiveCamera(52,2.6,.09,3200)
 const target=new T.WebGLRenderTarget(572,220,{colorSpace:T.SRGBColorSpace})
 const panel=el('rearCamera'),screen=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const mirror=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:target.texture,toneMapped:false,side:T.DoubleSide,depthTest:false,depthWrite:false}))
 mirror.scale.x=-1;mirror.position.z=-1;screen.add(mirror)
 const path=el('reverseGuides')
 return (renderer,scene,p,body)=>{
  const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw)
  rear.position.set(p.x+fx*2.56,p.y+.88,p.z+fz*2.56)
  rear.rotation.set(-.28-p.pitch,p.yaw+Math.PI,0,'YXZ')
  const visible=body.visible
  body.visible=false
  renderer.setRenderTarget(target)
  renderer.render(scene,rear)
  renderer.setRenderTarget(null)
  body.visible=visible
  const {left,bottom,width,height}=panel.getBoundingClientRect()
  const auto=renderer.autoClear
  renderer.autoClear=false
  renderer.setViewport(left,innerHeight-bottom,width,height)
  renderer.render(screen,view)
  renderer.setViewport(0,0,innerWidth,innerHeight)
  renderer.autoClear=auto
  const v=p.steer
  path.setAttribute('d',[-1,1].map(s=>'M'+(260+s*178)+' 196 Q'+(260+s*122+v*9)+' 137 '+(260+s*51+v*92)+' 83').join(' '))
 }
}
