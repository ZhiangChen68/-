import {DoubleSide} from 'three'

// The two cars use different headlight housings. Fit each optical element
// to the local coordinates of its own cover, including its curvature.
export function teslaOptics(kit,m){
 const {led,std,steps}=kit
 const smoke=std(0x203857,.26,.113,{side:DoubleSide,transparent:true,opacity:.214,
  envMapIntensity:1.26,depthWrite:false})
 smoke.name='lens cover'
 const near=led(0x16253b,{side:DoubleSide}),far=near.clone()
 near.name='matrix projectors';far.name='high beam projectors'
 function update(light){
  near.color.set(light==='off'?0x14243a:light==='high'?0xffffff:0xc7e3ff)
  far.color.set(light==='high'?0xf5faff:0x14243a)
 }
 function projector(surf,place,high=false){
  // Rounded rectangular mask, bevel, silvered bowl, blue-grey lens and
  // a smaller light source beneath the continuous outer cover.
  const shape=x=>Math.sign(x)*Math.abs(x)**.621
  const ring=(r,d)=>steps(32,0,Math.PI*2,t=>place(r*shape(Math.cos(t)),r*shape(Math.sin(t)),d))
  surf(m.trim,[ring(1.034,.001),ring(1,.008),ring(.96,.011)])
  surf(m.metal,[ring(.96,.011),ring(.841,.0117),ring(.788,.0101)])
  surf(m.chrome,[ring(.791,.01),ring(.738,.0095),ring(.703,.008)])
  surf(m.glass,[ring(.705,.008),ring(.543,.012),ring(.397,.0139)])
  surf(high?far:near,[ring(.397,.0139),ring(.223,.0145),ring(0,.0147)])
 }
 return {smoke,projector,update}
}
