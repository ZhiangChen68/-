import * as T from 'three'
import {mirrorRender} from './door-mirror.js'
import {showroom} from './clearcoat.js'
import {studioOcclusion} from './studio-depth.js'

// The inspection room and the two-version comparison use identical lamps.
export function lightStudio(studio){
 studio.environment=showroom()
 studio.environmentIntensity=.82
 studio.add(new T.HemisphereLight(0xf0f8ff,0x604f46,.553))
 function lamp(x,y,z,color,power){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z);studio.add(light)
 }
 lamp(-4,7,-2,0xfff0df,1.055)
 lamp(4,3,5,0x8ccfff,.893)
 lamp(-1,2,6,0xffe2ca,.582)
}

export function studioExposure(renderer,studio){
 const sources=studio.children.filter(o=>o.isLight).map((o,i)=>[o,o.intensity,o.intensity*[.4,.76,1.86,.15][i]])
 return dim=>{
  renderer.toneMappingExposure=dim?.844:.938
  studio.environmentIntensity=dim?.451:.916
  for(const [light,day,night] of sources)light.intensity=dim?night:day
 }
}

// Paint the canvas behind the car and the PNG from a single studio palette.
export function backdrop(ctx,night,dash){
 const {width:w,height:h}=ctx.canvas
 const base=ctx.createLinearGradient(0,0,0,h)
 const stops=night?[[0,'#091425'],[.52,'#152639'],[.59,'#18293a'],[1,'#030911']]:
  dash?[[0,'#aecbdd'],[.48,'#e6e9e5'],[.59,'#9ba7b1'],[.79,'#111e2a']]:
  [[0,'#f8fafa'],[.34,'#e8edf1'],[.53,'#d3dce2'],[.70,'#aebdc8'],[1,'#98aab5']]
 for(const [at,color] of stops)base.addColorStop(at,color)
 ctx.fillStyle=base;ctx.fillRect(0,0,w,h)
 if(!night&&dash)return
 ctx.save();ctx.scale(w,h)
 const x=night?.52:.5,y=night?.54:.63,glow=ctx.createRadialGradient(x,y,0,x,y,.51)
 glow.addColorStop(0,night?'#49607788':'#ffffff70');glow.addColorStop(1,night?'#49607700':'#ffffff00')
 ctx.fillStyle=glow;ctx.fillRect(0,0,1,1);ctx.restore()
}

// Reflect the live, articulated model about y=0. Only redraw while the camera,
// lights or doors change. A small buffer suffices for the soft floor reflection.
export function polishedFloor(renderer,studio){
 const overlay=studioOcclusion(renderer,studio)
 const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const uniforms={reflection:{value:target.texture},resolution:{value:new T.Vector2()},strength:{value:.17}}
 const ground=new T.Mesh(new T.PlaneGeometry(76,76),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:`
   varying vec2 plane;
   void main(){
    plane=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   uniform vec2 resolution;
   uniform sampler2D reflection;
   uniform float strength;
   varying vec2 plane;
   void main(){
    vec2 uv=gl_FragCoord.xy/resolution;
    float fade=smoothstep(1.15,8.7,length(plane));
    vec2 blur=vec2(2.2,5.)*(1.+6.*fade)/resolution;
    vec4 sum=texture2D(reflection,uv)*.24;
    for(int j=0;j<8;j++){
     float t=6.283185*float(j)/8.;
     sum+=texture2D(reflection,uv+vec2(sin(t),cos(t))*blur)*.095;
    }
    gl_FragColor=vec4(sum.rgb/max(sum.a,.006),strength*sum.a*(1.-fade));
    #include <colorspace_fragment>
   }
  `
 }))
 const draw=mirrorRender(renderer,ground)
 ground.rotation.x=-Math.PI/2
 ground.position.y=-.004;ground.visible=false;studio.add(ground)
 return (model,camera,night)=>{
  const size=renderer.getDrawingBufferSize(uniforms.resolution.value)
  target.setSize(Math.ceil(size.x*.36),Math.ceil(size.y*.36))
  uniforms.strength.value=night?.212:.158
  const oldTarget=renderer.getRenderTarget(),scale=model.scale.y
  try{
   renderer.setRenderTarget(target)
   model.scale.y=-scale
   renderer.render(studio,camera)
   model.scale.y=scale
   renderer.setRenderTarget(oldTarget)
   ground.visible=true
   draw(studio,camera,model,2)
   ground.visible=false
   overlay(model,camera,night,size)
  }finally{
   ground.visible=false;model.scale.y=scale
   renderer.setRenderTarget(oldTarget)
  }
 }
}
