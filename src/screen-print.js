import * as T from 'three'

// Sidelights can share the glass finish but carry no print. On a lofted
// screen, U follows the local half-width and V runs down the centreline.
// Keep the two halves aligned even where the glass wraps round the posts.
export function screenPrint(mesh,columns,border,start,end,rear=false){
 const a=mesh.geometry.attributes.position
 const uv=new Float32Array(a.count*2)
 for(let i=0;i<a.count;i+=columns){
  const w=Math.abs(a.getX(i+border))
  const run=(a.getZ(i)-start)/(end-start)
  for(let j=0;j<columns;j++){
   uv[(i+j)*2]=a.getX(i+j)/w
   uv[(i+j)*2+1]=(rear?3:1)+run
  }
 }
 mesh.userData.screenPrint=uv
 mesh.material.userData.printed=true
 return mesh
}

// Printed edging sits behind the outer surface, so it absorbs transmitted
// light but not the sky or lamp reflected in the glass. Size the last rows
// of ceramic dots and the demister tracks in screen pixels when far away.
const print=`
  bool rear=pjScreenUV.y>2.5;
  vec2 xy=vec2(pjScreenUV.x,pjScreenUV.y-(rear?3.:1.));
  vec2 px=max(fwidth(xy),vec2(1.e-6));
  float side=abs(xy.x);
  vec2 cell=xy*vec2(147.,198.);
  float aa=max(fwidth(cell.x),fwidth(cell.y));
  float grid=xy.y*17.;
  float gridAA=clamp(fwidth(grid),.0001,1.);
  if(pjScreenUV.y>.5&&xy.y>=-.019&&xy.y<=1.019&&side<1.132){
   vec2 edge=vec2((1.-side)*.67,min(xy.y,1.-xy.y)*.98);
   edge-=vec2(rear?.038:.028,rear?.065:.032);
   // Rounded printed corner and a staggered matrix fading to clear.
   vec2 d=.04-edge;
   float seal=.04-min(0.,max(d.x,d.y))-length(max(vec2(0.),d));
   float footprint=max(px.x*.67,px.y);
   float pad=clamp(.48*footprint,.0002,.017);
   float opacityInk=1.-smoothstep(-pad,pad,seal);
   cell.x+=.5*mod(floor(cell.y),2.);
   float radius=.457*(1.-smoothstep(.002,.022,seal));
   float feather=clamp(aa*.39,.03,.28);
   float dots=1.-smoothstep(radius-feather,radius+feather,length(fract(cell)-.5));
   dots=mix(dots,3.14159*radius*radius,smoothstep(.42,1.,aa));
   opacityInk=max(opacityInk,dots*smoothstep(0.,.09,radius));
   float copper=0.;
   if(rear&&xy.y>.104&&xy.y<.896){
    float line=abs(fract(grid+.5)-.5);
    float trace=(1.-smoothstep(.009-gridAA*.51,.009+gridAA*.51,line))*min(1.,.026/gridAA);
    float strip=1.-smoothstep(.0024-px.x*.6,.0024+px.x*.6,abs(side-.922));
    trace*=1.-smoothstep(.921,.923,side);
    copper=max(trace,.72*strip*min(1.,.01/px.x));
   }
   float ink=clamp(opacityInk*.994+(1.-opacityInk)*copper*.88,0.,1.);
   vec3 enamel=mix(vec3(.0015,.0019,.0025),vec3(.124,.059,.026),step(.0001,copper)*(1.-opacityInk));
   outgoingLight=mix(outgoingLight,enamel+reflectedLight.indirectSpecular+reflectedLight.directSpecular,ink);
   diffuseColor.a=mix(diffuseColor.a,1.,ink);
  }
`

export function laminate(shader,printed,tint){
 shader.uniforms.pjFilm=tint
 shader.fragmentShader='uniform float pjFilm;\n'+shader.fragmentShader
 if(printed){
  const varying='varying vec2 pjScreenUV;\n'
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n pjScreenUV=uv;')
  shader.fragmentShader=varying+shader.fragmentShader
 }
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float incidence=clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
  float grazing=pow(1.-incidence,2.73);
  // Back off the tint looking straight across the cabin. At a grazing
  // angle transmission falls and a reflection takes its place.
  float density=diffuseColor.a;
  float coat=smoothstep(.32,.49,density);
  float film=density*(.606+.381*smoothstep(.6,.92,density));
  float sideMask=smoothstep(.44,.687,abs(pjAxis.x))${printed?'*(1.-step(.5,pjScreenUV.y))':''};
  if(pjFilm>0.)film=mix(film,pjFilm,sideMask);
  float depth=1./sqrt(.53+.47*incidence*incidence);
  float trans=pow(max(.01,1.-film),depth)*(1.-.93*grazing);
  diffuseColor.a=mix(density,1.-trans,coat);
  outgoingLight*=mix(1.,.81+grazing*.31,coat);
  ${printed?print:''}
  #include <opaque_fragment>
 `)
}
