import * as T from 'three'
import {scuffs} from './scuffs.js'
import {rideHeight} from './ride.js'
import {lightColors} from './mods.js'

// Use the model's local coordinates. Graphics stay on the body when the
// suspension moves and the two doors use the same shader as the quarter panels.
function wrapPaint(material,u,marks,vinyl=false){
 material.customProgramCacheKey=()=>vinyl?'pj-vinyl-v1':'pj-paint-v1'
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader='varying vec3 wrapPosition;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwrapPosition=position;')
  s.fragmentShader='varying vec3 wrapPosition; uniform float wrapMode,replaceVinyl; uniform vec3 baseCoat;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    ${vinyl?'if(replaceVinyl>.5)diffuseColor.rgb=baseCoat;':''}
    vec3 pt=wrapPosition;
    float stripe=abs(abs(pt.x)-.145);
    if(wrapMode>.5&&wrapMode<2.5&&pt.y>.41){
      vec3 ink=wrapMode<1.5?vec3(.98,.99,1.):vec3(.012,.017,.027);
      float edge=max(.002,fwidth(stripe));
      float mask=1.-smoothstep(.092-edge,.092+edge,stripe);
      mask=max(mask,1.-smoothstep(.007,.007+edge,abs(stripe-.122)));
      diffuseColor.rgb=mix(diffuseColor.rgb,ink,mask*.95);
    }else if(wrapMode>2.5&&wrapMode<3.5&&abs(pt.x)>.76&&pt.y<1.){
      float h=pt.y-.47-.105*pt.z;
      if(abs(h)<.21){
        float check=mod(floor(pt.z/.14)+floor(h/.14+.5),2.);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.01),vec3(.96),check),.925);
      }
    }else if(wrapMode>3.5){
      float t=clamp(.48+pt.z*.19-.22*pt.y,0.,1.);
      vec3 grad=mix(vec3(1.,.196,.01),vec3(.72,.022,.169),smoothstep(.06,.53,t));
      grad=mix(grad,vec3(.034,.012,.19),smoothstep(.44,.9,t));
      if(abs(pt.x)>.72&&abs(fract((pt.y-.15*pt.z)*8.)-.5)>.45&&pt.y<.8)grad*=.23;
      diffuseColor.rgb=mix(diffuseColor.rgb,grad,.88);
    }
  `)
  marks.shader(s)
 }
}

function wheels(body,kit,m,id){
 const {bake,cyl,hoop,facet,std}=kit
 body.updateWorldMatrix(true,true)
 const mounts=body.children.filter(o=>o.isGroup&&o.position.y>.2&&Math.abs(o.position.x)>.45)
 const schemes=[null,std('#e8f3ff',.76,.218,{side:T.DoubleSide}),std('#e6a047',.74,.26,{side:T.DoubleSide}),std('#f5f7fc',.38,.24,{side:T.DoubleSide})]
 const fits=[]
 for(const joint of mounts){
  const wheel=joint.children[0],side=Math.sign(joint.position.x)
  const bounds=new T.Box3().setFromObject(wheel)
  const offset=((side<0?bounds.min.x:bounds.max.x)-joint.position.x)/joint.scale.x
  const r=joint.position.y/joint.scale.y*(id==='trail'?.615:.775)
  fits.push({wheel,side,offset,r,styles:[]})
 }
 function build({wheel,side:s,offset:x,r},i){
  const g=new T.Group(),alloy=schemes[i],half=Math.PI/2,n=[0,5,12,9][i]
  const point=(t,v,d)=>[x+s*d,r*v*Math.sin(t),r*v*Math.cos(t)]
  cyl(g,m.vent,x+s*.005,0,0,r,r,.011,0,half,48)
  hoop(g,alloy,x+s*.013,0,0,r*.954,.013,0,half)
  hoop(g,m.metal,x+s*.012,0,0,r*.71,.008,0,half)
  for(let k=0;k<n;k++){
   const a=k*2*Math.PI/n,tilt=[0,.17,.12,.45][i],width=[0,.122,.046,.238][i]
   facet(g,alloy,[point(a-width,.15,.022),point(a+width,.16,.03),point(a+width+tilt,.95,.013),point(a-width+tilt,.95,.012)])
   if(i===2)facet(g,alloy,[point(a,.44,.025),point(a+.09,.44,.02),point(a-.10,.95,.015),point(a-.177,.95,.012)])
  }
  cyl(g,alloy,x+s*.021,0,0,.059,.059,.018,0,half)
  cyl(g,m.trim,x+s*.034,0,0,.036,.036,.016,0,half)
  bake(g);wheel.add(g);return g
 }
 return i=>{
  for(const fit of fits){
   if(i&&!fit.styles[i])fit.styles[i]=build(fit,i)
   fit.styles.forEach((g,j)=>g.visible=i===j)
  }
 }
}
function wing(frame,m,id,kit){
 const {box,strut,facet,bake}=kit
 const [height,depth]={
  gt:[.84,2.13],drift:[.882,2.05],trail:[1.94,1.79],electric:[1.015,2.1],
  model3:[1.035,2.16],modely:[1.222,2.21],porsche:[.956,2.04],ferrari:[.884,1.939]
 }[id]
 const groups=[]
 const black=kit.std('#191e26',.44,.205,{side:T.DoubleSide})
 for(let i=1;i<=2;i++){
  const part=new T.Group(),tall=i===2
  const w=tall?1.066:.872,y=height+(tall?.49:.108),z=depth+(tall?.158:.032)
  frame.add(part);groups.push(part)
  part.userData.rearAccessory=true
  for(const s of [-1,1]){
   strut(part,black,[s*.534,height-.14,depth-.08],[s*.563,y,z],.033,.064)
   const pt=(x,h,d)=>[s*x,y+h,z+d]
   facet(part,black,[pt(0,0,-.111),pt(.658,.008,-.141),pt(w,.056,-.086),pt(w,.076,.15),pt(.727,.046,.148),pt(0,.022,.144)],.044)
   box(part,m.paint,s*w,y+.046,z,.022,tall?.178:.093,.31,-.14)
   if(tall)box(part,black,s*.577,y-.131,z-.037,.031,.294,.091,.275)
  }
  bake(part);part.visible=false
 }
 const stock=frame.getObjectByName('stockWing')
 return i=>{
  if(stock)stock.visible=!i
  groups.forEach((g,j)=>g.visible=i===j+1)
 }
}
function plate(frame,id){
 const badge=frame.children.find(a=>a.name==='license'),front=frame.children.find(a=>a.name==='frontLicense')
 if(!badge)return ()=>{}
 const map=badge.material.map,ctx=map.image.getContext('2d'),stock=ctx.getImageData(0,0,512,128)
 const ev=['electric','model3','modely'].includes(id)
 return tag=>{
  tag=tag||({modely:'AD25907',model3:'AD38013',porsche:'APGT93',ferrari:'AFRF88'})[id]
  if(!tag)ctx.putImageData(stock,0,0)
  else{
   const gradient=ctx.createLinearGradient(0,0,0,128)
   gradient.addColorStop(0,ev?'#f2fffc':'#0953ab');gradient.addColorStop(1,ev?'#46db76':'#062b7f')
   ctx.fillStyle=gradient;ctx.fillRect(0,0,512,128);ctx.fillStyle=ctx.strokeStyle=ev?'#142c31':'#fafcff'
   ctx.lineWidth=4;ctx.strokeRect(7,7,498,114)
   ctx.font='bold 85px Arial,"Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.fillText('沪'+tag[0]+'·'+tag.slice(1),256,68,467)
  }
  map.needsUpdate=true
  if(front)front.material.map=map
 }
}
function glow(body,kit){
 const map=kit.texture(128,256,(c,w,h)=>{
  c.translate(w/2,h/2);c.scale(1,2)
  const g=c.createRadialGradient(0,0,0,0,0,64)
  g.addColorStop(0,'#fff');g.addColorStop(.39,'rgba(255,255,255,.83)');g.addColorStop(.71,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)')
  c.fillStyle=g;c.fillRect(-64,-64,128,128)
 })
 const neon=kit.led('white',{map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const plane=kit.mesh(body,new T.PlaneGeometry(5.45,8.45),neon,0,.056,0,-Math.PI/2)
 plane.visible=false
 return i=>{plane.visible=!!i;if(i)neon.color.set(lightColors[i])}
}

export function makeCosmetics(body,id,m,kit){
 const frame=body.children[0],mat=m.paint,stock=mat.clone(),changeRims=wheels(body,kit,m,id),changeWing=wing(frame,m,id,kit),changeTag=plate(frame,id),changeGlow=glow(body,kit)
 const uniforms={wrapMode:{value:0},replaceVinyl:{value:0},baseCoat:{value:mat.color}}
 const marks=scuffs(kit)
 wrapPaint(mat,uniforms,marks)
 const flanks=frame.children.filter(o=>o.material?.name==='DR-86 livery').map(o=>o.material)
 flanks.forEach(m=>wrapPaint(m,uniforms,marks,true))
 const presets=[[stock.metalness,stock.roughness],[.26,.128],[.073,.86],[.71,.249]]
 let last
 return (v,state)=>{
  if(state)marks.update(state)
  if(!v||last===v)return
  const [metal,rough]=presets[v.finish]
  mat.metalness=metal;mat.roughness=rough
  mat.clearcoat=v.finish===2?.13:.91;mat.clearcoatRoughness=v.finish===2?.64:.123
  if(v.color){mat.color.set(v.color);mat.emissive.copy(mat.color).multiplyScalar(.047)}
  else{mat.color.copy(stock.color);mat.emissive.copy(stock.emissive)}
  last=v;uniforms.wrapMode.value=v.wrap
  uniforms.replaceVinyl.value=+(!!v.color||!!v.wrap)
  for(const flank of flanks){flank.metalness=metal;flank.roughness=rough;flank.emissive.copy(mat.emissive)}
  frame.position.y=rideHeight(id,v.ride)
  changeTag(v.plate);changeRims(v.rim);changeWing(v.wing);changeGlow(v.neon)
 }
}
