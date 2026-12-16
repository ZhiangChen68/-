import {Vector4} from 'three'

let atlas
function makeAtlas(texture){
 // A repeatable group of scratches with chipped edges and exposed primer.
 // Keep a clear margin on all sides for clamped samples at every mip level.
 return texture(768,384,c=>{
  let seed=179
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  const jitter=()=>rnd()+rnd()-1
  c.lineCap='round'
  for(let i=0;i<32;i++){
   const start=384+198*jitter(),h=192+142*jitter(),slope=.096*jitter()
   const stretch=.197+rnd()**2*.747
   for(let j=0;j<24;j++){
    const length=(11+264*rnd()**3)*stretch
    const x=start+111*jitter()-length*.5,y=h+14*jitter()
    c.lineWidth=.4+3.7*rnd()**4
    c.globalAlpha=.19+rnd()*.65
    c.strokeStyle=rnd()<.46?'#252427':rnd()<.69?'#93928b':'#e4e1de'
    c.beginPath();c.moveTo(x,y)
    for(let t=1;t<=4;t++){
     const d=t*length*.25
     c.lineTo(x+d,y+slope*d+.81*jitter())
    }
    c.stroke()
   }
  }
  c.globalAlpha=1
  c.clearRect(0,0,768,9);c.clearRect(0,375,768,9)
  c.clearRect(0,0,9,384);c.clearRect(759,0,9,384)
 })
}

export function scuffs(kit){
 const marks={value:new Vector4(0,0,0,0)},map={value:null}
 function update({damage=0,dents}){
  const {rear=0,frontX=0,rearX=0}=dents||{}
  marks.value.set(damage-rear,frontX,rear,rearX)
  if(damage>0&&!map.value)map.value=atlas??=makeAtlas(kit.texture)
 }
 function shader(s){
  s.uniforms.pjScuffs=map;s.uniforms.pjDents=marks
  s.fragmentShader='uniform sampler2D pjScuffs; uniform vec4 pjDents;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 impact=wrapPosition.z<0.?pjDents.xy:pjDents.zw;
   if(impact.x>.001&&abs(wrapPosition.z)>1.626){
    float side=sign(wrapPosition.z);
    float wear=sqrt(impact.x);
    vec2 p=wrapPosition.xy-vec2(.641*impact.y,.516+.05*side+.056*impact.x);
    p.x+=.391*(2.23-abs(wrapPosition.z))*smoothstep(.63,.93,abs(wrapPosition.x))*sign(wrapPosition.x);
    p.y+=.076*p.x*(side+impact.y)-.361*(abs(wrapPosition.z)-2.);
    vec2 scuffUV=vec2(.5)+p*vec2(side,1.9)/(.536+1.176*wear);
    vec4 mark=texture2D(pjScuffs,scuffUV);
    float weight=mark.a*min(1.,wear*1.71)*smoothstep(1.626,1.821,abs(wrapPosition.z));
    diffuseColor.rgb=mix(diffuseColor.rgb,mark.rgb,weight);
    roughnessFactor=mix(roughnessFactor,.846,weight);
   }
  `)
 }
 return {update,shader}
}
