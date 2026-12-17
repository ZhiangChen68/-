import * as T from 'three'
import {atmosphere,reflection,mirrorPass,carLights} from './lighting.js'
const noise = `
float hash(vec2 a){vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise2(vec2 p) {
 vec2 f=fract(p); vec2 u=f*f*(3.-2.*f);vec2 i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
`
const vert=`varying vec3 w;
void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`
function skyEnv(night=false){
 const faces=[]
 for(let i=0;i<6;i++){
  const cv=document.createElement('canvas');cv.width=cv.height=128
  const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,0,128)
  ;['#7195c7','#ffd1ad','#fffae0','#665c68','#212330','#958980'].forEach((s,n)=>g.addColorStop([0,.38,.5,.51,.7,1][n],s))
  c.fillStyle=i===2?'#94cff0':i===3?'#4a4350':g;c.fillRect(0,0,128,128)
  if(i!==2&&i!==3){
   for(let j=0;j<18;j++){const h=(j*17)%22+3;c.fillStyle=j%3?'#42384b':'#665460';c.fillRect(j*8,68-h,5,h)}
   c.fillStyle='#ffe8bc';c.fillRect(10,26,65,4);c.fillRect(84,24,24,5)
   c.fillStyle='#fff';c.fillRect(110,25,6,86)
  }
  if(night){
   const sky=c.createLinearGradient(0,0,0,128)
   sky.addColorStop(0,'#142856');sky.addColorStop(.49,'#738ec9')
   sky.addColorStop(.55,'#101837');sky.addColorStop(1,'#1c2541')
   c.fillStyle=i===2?'#2d4478':i===3?'#19192c':sky;c.fillRect(0,0,128,128)
   if(i!==2&&i!==3)for(let j=0;j<16;j++){
    const h=(j*7+i*9)%42+5
    c.fillStyle='#101729';c.fillRect(j*8,68-h,7,h+4)
    c.fillStyle=['#ff9981','#93ebff','#969cff','#ffd69c'][j%4]
    c.fillRect(j*8,68-h,7,1)
    for(let k=3;k<h;k+=3)if((j*k+i)%7<4)c.fillRect(j*8+1,68-h+k,5,1)
    if(j%4===1)c.fillRect(j*8,70-h,2,h*1.58)
   }
  }
  faces.push(cv)
 }
 const t=new T.CubeTexture(faces);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t
}

export function mood(scene){
 const day=skyEnv(),night=skyEnv(true)
 scene.background=new T.Color()
 scene.fog=new T.FogExp2(0x4c628a,.00086)
 scene.environment=day
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight()
 sun.layers.enable(2);hemi.layers.enable(2)
 scene.add(sun,hemi)
 const u={uSun:{value:new T.Vector3()},uMoon:{value:new T.Vector3()},uFog:{value:new T.Color()}}
 for(const key of ['Hour','Time','Night','Dusk','Lit','Sunlight','Cloud','Haze','Rain','Wet','Density'])u['u'+key]={value:0}
 const reflect=mirrorPass(u),lights=carLights(scene,u)
 const sky=new T.Mesh(new T.SphereGeometry(4500,32,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:vert,fragmentShader:`
 varying vec3 w;uniform vec3 uMoon;
 ${atmosphere}
 ${noise}
 float cloud(vec2 p){
  return .52*noise2(p)+.26*noise2(p*2.11)+.14*noise2(p*4.7)+.065*noise2(p*9.9)+.035*noise2(p*21.);
 }
 void main(){
  vec3 dir=normalize(w-cameraPosition);
  float y=max(0.,dir.y),s=max(0.,dot(dir,uSun));
  float warmth=uDusk*(1.-uNight);
  vec3 day=mix(vec3(.39,.68,.925),vec3(.086,.32,.66),smoothstep(.1,.82,y));
  vec3 evening=mix(vec3(1.,.664,.514),vec3(.555,.507,.738),smoothstep(.08,.44,y));
  evening=mix(evening,vec3(.119,.259,.533),smoothstep(.38,.85,y));
  vec3 c=mix(day,evening,uDusk);
  c=mix(c,mix(vec3(.083,.174,.355),vec3(.013,.027,.105),smoothstep(.02,.61,y)),uNight);
  c=mix(c,mix(vec3(.35,.415,.525),vec3(.046,.068,.123),uNight),uCloud*.9);
  c=mix(uFog,c,smoothstep(0.,.24,y));
  // The first stars appear at blue hour. Use sky coordinates, independent of the camera yaw.
  vec2 dome=dir.xz/(y+1.);
  vec2 grid=dome*380.;
  float seed=hash(floor(grid));
  float star=1.-smoothstep(.0,.25,length(fract(grid)-.5));
  c+=vec3(.81,.86,1.)*star*step(.986,seed)*smoothstep(.02,.28,y)*uNight*(.7+.18*sin(uTime*1.8+seed*200.));
  float r=distance(dir,uMoon);
  c+=vec3(.35,.56,.9)*(.28*exp(-r*9.)+.38*exp(-r*44.))*uNight;
  if(r<.031){
   float rock=noise2(dome*520.)*.1+noise2(dome*145.)*.13;
   c=mix(c,vec3(.945,1.,1.055)-rock*.58,(1.-smoothstep(.027,.029,r))*uNight);
  }
  c+=(vec3(.116,.079,.023)*pow(s,6.)+vec3(.342,.232,.08)*pow(s,47.)+vec3(.75,.62,.34)*pow(s,485.))*uSunlight;
  c=mix(c,vec3(1.,1.,.951),(1.-smoothstep(.034,.036,distance(dir,uSun)))*uSunlight);
  // Thin cirrus shares the sky with a lower, denser drifting cloud bank.
  vec2 st=dir.xz/(y+.08);
  st*=vec2(1.45,2.35);st.x+=uTime*(.004+.017*uCloud);
  float n=cloud(st);
  float cover=smoothstep(.537-.37*uCloud,.754-.285*uCloud,n)*smoothstep(.005,.145,y);
  vec3 lit=mix(vec3(.955,.973,1.),vec3(1.,.732,.634),warmth);
  vec3 shade=mix(vec3(.626,.74,.855),vec3(.709,.485,.65),warmth);
  vec3 clouds=mix(shade,lit,smoothstep(.5,.76,n))*(1.-uCloud*.37);
  clouds=mix(clouds,mix(vec3(.111,.17,.307),vec3(.035,.056,.123),n)+vec3(.11,.129,.18)*exp(-r*3.5),uNight);
  c=mix(c,clouds,cover*(.8+.19*uCloud));
  c=mix(c,uFog,.73*uHaze);
  gl_FragColor=vec4(pow(max(c+(hash(gl_FragCoord.xy)-.5)*.004,vec3(0.)),vec3(2.2)),1.);
  #include <colorspace_fragment>
 }`}))
 sky.renderOrder=-50;sky.frustumCulled=false;sky.layers.enable(1);scene.add(sky)
 const water=new T.Mesh(new T.PlaneGeometry(21000,21000),new T.ShaderMaterial({vertexShader:vert,uniforms:u,fragmentShader:`
 varying vec3 w;uniform vec3 uMoon;
 ${atmosphere}
 ${noise}
 ${reflection}
 void main(){
  vec3 dir=normalize(w-cameraPosition);
  if(abs(w.z-2640.)<14.2&&abs(w.x)>609.&&abs(w.x)<1068.)discard;
  vec2 st=w.xz;float t=uTime*.45;
  float dist=length(cameraPosition-w);
  float v=noise2(st*vec2(.25,1.7)+vec2(t*.45,t))+.56*noise2(st*vec2(.51,3.2)-t);
  float u=dot(normalize(dir.xz),normalize(mix(uSun,uMoon,uNight).xz));
  float wave=(v-.76)*(.125+.083*uRain);
  float f=smoothstep(.0,1.,1.+dir.y+wave);
  vec3 c=mix(vec3(.038,.215,.304),vec3(.536,.633,.802),f*.78);
  c=mix(c,vec3(.98,.59,.51),pow(max(u,0.),5.)*f*.94*uDusk);
  c*=1.-uCloud*.39;
  float bank=noise2(floor(vec2((st.y+wave*38.)*.026,sign(st.x))));
  c*=1.-(.46+wave)*smoothstep(119.,213.,abs(st.x)+wave*100.+bank*34.);
  c=mix(c,mix(vec3(.012,.049,.092),vec3(.061,.143,.249),f)+vec3(.031,.067,.078)*bank,uNight);
  if(uReflect>.5){
   vec3 mirrored=reflectedColor(w,vec2(wave*.054,wave*.56)*(.74+.9*f));
   c=mix(c,mirrored*(.74+wave),(.4+.56*f)*(.65+.35*uNight));
  }
  c+=mix(vec3(.96,.65,.36),vec3(.45,.67,.99),uNight)*pow(max(u,0.),174.)*(.28+smoothstep(.87,1.22,v)*1.5)*(1.-.97*uCloud);
  c+=wave*(1.05-.64*uNight);
  c=mix(c,uFog,fogMix(max(0.,dist-80.)*.72));
  gl_FragColor=vec4(c,1.);
 }`}))
 water.rotation.x=-Math.PI/2;water.position.y=-2.5;water.layers.enable(2);scene.add(water)
 const color=new T.Color()
 function update(cam,p,first,env,body){
  // Paint captures see the road surface before this camera's planar pass.
  u.uReflect.value=0
  sky.position.copy(cam.position)
  u.uSun.value.set(env.sunX,env.sunY,env.sunZ).normalize()
  const phase=(env.hour<12?env.hour+24:env.hour)-20
  u.uMoon.value.set(.48-phase*.14,.237+.312*Math.sin(phase*.324),-.854).normalize()
  const {night:n,dusk:d,cloud:c,haze:h}=env
  u.uHour.value=env.hour;u.uTime.value=env.time;u.uNight.value=n;u.uDusk.value=d
  u.uLit.value=env.lit;u.uSunlight.value=env.sunStrength
  u.uCloud.value=c;u.uHaze.value=h;u.uRain.value=env.rain;u.uWet.value=env.wet
  const fog=u.uFog.value
  fog.setRGB(.718,.854,.963).lerp(color.setRGB(.985,.695,.553),d)
  fog.lerp(color.setRGB(.685,.759,.823),c*.87)
  fog.lerp(color.setRGB(.129+d*.086,.189+d*.037,.34+d*.053),n)
  fog.lerp(color.setRGB(.14,.179,.264),n*c)
  fog.lerp(color.setRGB(.77-.58*n,.82-.59*n,.857-.54*n),h*.91)
  scene.fog.color.copy(fog).convertSRGBToLinear()
  scene.background.copy(scene.fog.color)
  scene.fog.density=u.uDensity.value=.00069+.00011*d-.00012*n+.00021*c+.0054*h*h
  sun.position.lerpVectors(u.uSun.value,u.uMoon.value,n).normalize().multiplyScalar(250)
  sun.color.set(0xfff3df).lerp(color.set(0xffc688),d).lerp(color.set(0x9ebfff),n)
  sun.intensity=(1-n)*(2.32-1.94*c)+.43*n
  hemi.color.set(0xf1f7ff).lerp(color.set(0xffe6d1),d).lerp(color.set(0xaecaff),n)
  hemi.groundColor.set(0xb8bcd4).lerp(color.set(0x826ea5),n)
  hemi.intensity=(1-n)*(1.68-.45*c)+n*.52
  scene.environment=n>.55?night:day
  scene.environmentIntensity=(1-n)*(.84-.36*c)+.98*n
  lights(p,env,cam,first,body)
 }
 return {u,day,update,reflect}
}
