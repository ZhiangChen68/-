import * as T from 'three'

// A single filtered volume for every car. No UV seams at a curved panel
// or at the transition from the door to the sill. Both channels average
// towards 0.5 when the projected pixel becomes larger than the grain.
let powder
function pigment(){
 if(powder)return powder
 const size=72,data=new Uint8Array(size**3*2)
 let seed=44356
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  data[i]=seed>>>24
 }
 const t=new T.Data3DTexture(data,size,size,size)
 t.format=T.RGFormat
 t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 powder=t
 return t
}

// Height above the floor and the orientation of the incident light give
// the pigment under the clear layer a richer shade in the lower panels.
export function paintFinish(s){
 s.uniforms.pjPearl={value:pigment()}
 s.fragmentShader='uniform highp sampler3D pjPearl;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`
  #include <aomap_fragment>
  float pjPaint=1.-smoothstep(.32,.645,max(roughness,roughnessFactor));
  float pjFace=clamp(dot(geometryViewDir,geometryNormal),0.,1.);
  float pjCeil=inverseTransformDirection(geometryNormal,viewMatrix).y;
  float pjBounce=smoothstep(-.35,.62,pjCeil);
  // Y component of the reflected view vector. The binder reflects the
  // colour of the floor at shallow angles and the ceiling further up.
  float pjFlip=smoothstep(-.03,.57,2.*pjFace*pjCeil-inverseTransformDirection(geometryViewDir,viewMatrix).y);
  float pjFloor=smoothstep(.112,.911,pjPos.y);
  float pjBase=.302+.221*pjFloor+.273*pjBounce+.181*pjFlip+.055*pjFace;
  vec3 pjDepth=mix(vec3(1.),mix(vec3(pjBase*pjBase),vec3(pjBase),sqrt(diffuseColor.rgb)),pjPaint);
  reflectedLight.indirectDiffuse*=pjDepth;
  reflectedLight.directDiffuse*=mix(vec3(1.),pjDepth,.71);
  totalEmissiveRadiance*=pjDepth;
  reflectedLight.indirectSpecular*=1.+pjPaint*(.14*pjFlip-.119);
  vec3 pjDx=dFdx(pjPos),pjDy=dFdy(pjPos);
  float pjFoot=max(length(pjDx),length(pjDy));
  float pjFine=pjPaint*(1.-smoothstep(.00055,.00195,pjFoot));
  if(pjFine>.001){
   // The volume covers 31.7 mm of paint. Compute the gradients before
   // branching so the mip transition is smooth at grazing angles.
   const float freq=31.54;
   vec2 grains=textureGrad(pjPearl,pjPos*freq,pjDx*freq,pjDy*freq).rg-vec2(.5);
   vec2 shine=normalize(vec2(.03+pjFace,.63+pjCeil));
   float fleck=dot(grains,shine);
   float flake=(fleck*.57+smoothstep(.167,.549,fleck)*.311)*pjFine;
   flake*=.28+.889*smoothstep(.16,.71,metalnessFactor);
   reflectedLight.indirectSpecular*=1.+flake;
   reflectedLight.directSpecular*=1.+flake;
   reflectedLight.indirectDiffuse*=1.+flake*.296;
  }
  #ifdef USE_CLEARCOAT
   clearcoatSpecularIndirect*=1.+.279*pjPaint;
  #endif
 `)
}
