import {chromium} from 'playwright-core'
import {build} from 'esbuild'
// Measure the metallic finish on real door panels. For every camera position
// compare the two-channel pigment volume to its neutral average, then switch
// it back. This also checks that the effect is deterministic and distance
// filtered, including when switching a car to matte paint.
const bundle=await build({stdin:{contents:`
import * as T from 'three'
import {makeVehicle} from './src/vehicles.js'
import {cars} from './src/cars.js'
import {modValues} from './src/mods.js'
import {lightStudio} from './src/studio-stage.js'
import {tyreContact} from './tests/tyres.js'
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const W=168,H=112
r.setSize(W,H);r.toneMapping=T.NeutralToneMapping
const gl=r.getContext(),scene=new T.Scene(),cam=new T.OrthographicCamera(-.5,.5,.5,-.5,.2,8)
const flat=new T.Data3DTexture(new Uint8Array([128,128]),1,1,1)
flat.format=T.RGFormat;flat.needsUpdate=true
lightStudio(scene)
window.rubberCheck=()=>tyreContact(r)
window.check=id=>{
 const car=makeVehicle('car',id),obj=car.body
 scene.add(obj)
 const paint=obj.children[0].children.find(o=>o.material?.isMeshPhysicalMaterial).material
 const prev=paint.onBeforeCompile,uniforms=[]
 paint.onBeforeCompile=function(s,r){
  prev.call(this,s,r)
  uniforms.push([s.uniforms.pjPearl,s.uniforms.pjPearl.value])
 }
 const y=id==='model3'?.83:.923
 const render=enabled=>{
  for(const [u,grain] of uniforms)u.value=enabled?grain:flat
  r.render(scene,cam)
  const data=new Uint8Array(W*H*4)
  gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,data)
  return data
 }
 let frames=0
 for(const [finish,pixel] of [[3,.00032],[3,.00082],[3,.0015],[3,.0022],[3,.0042],[2,.00032],[0,.00032]]){
  const mods=modValues({finish})
  car.animate({car:{...cars.find(c=>c.id===id),mods},dt:0,time:0,occupied:false,speed:0,steer:0,boost:false,opening:0,light:'off'})
  cam.left=-(cam.right=W*pixel*.5);cam.top=-(cam.bottom=-H*pixel*.5);cam.updateProjectionMatrix()
  let changed=0,n=0
  for(let frame=0;frame<8;frame++){
   frames++
   const z=-.299+frame*.0053
   cam.position.set(-2,y+.1,z-.25);cam.lookAt(-.922,y,z)
   const a=render(true),b=render(false),c=render(true)
   for(let i=0;i<a.length;i++){
    if(i%4===3)continue
    if(a[i]!==c[i])throw Error('flicker on identical frame '+frame)
    const d=Math.abs(a[i]-b[i])
    if(d)changed++
    n++
   }
  }
  if((pixel>.002||finish===2)&&changed>0)throw Error('grain alias in far/matte finish '+changed)
  if((pixel<.0004&&finish===3)&&changed<n*.07)throw Error('missing metallic coat '+changed)
 }
 if(gl.getError()!==0)throw Error('WebGL error')
 scene.remove(obj)
 if(!uniforms.length||uniforms.some(([,t])=>!t?.isData3DTexture||!t.generateMipmaps))throw Error('missing volume filter')
 return frames
}
`,resolveDir:process.cwd()},bundle:true,write:false})
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const p=await b.newPage({offline:true}),errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await p.setContent('<script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
 let frames=0
 for(const id of ['model3','modely'])frames+=await p.evaluate(id=>window.check(id),id)
 console.log(await p.evaluate(()=>window.rubberCheck()))
 if(errors.length)throw Error(errors.join('\n'))
 console.log('Paint filtering, matte finish and repeatability passed in',frames,'views')
}finally{await b.close()}
