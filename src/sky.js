import * as T from 'three'
const noise = `
float hash(vec2 a){vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise2(vec2 p) {
 vec2 f=fract(p); vec2 u=f*f*(3.-2.*f);vec2 i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
`
const vert=`varying vec3 w;
void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`
function skyEnv(){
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
  faces.push(cv)
 }
 const t=new T.CubeTexture(faces);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t
}
export function mood(scene){
 const d=new T.Vector3(.48,.24,-.85).normalize()
 scene.background=new T.Color('#ffc095')
 scene.fog=new T.FogExp2('#f9b693',.00086)
 scene.environment=skyEnv()
 scene.environmentIntensity=0.83
 const sun=new T.DirectionalLight(0xffd29b,2.3);sun.position.copy(d).multiplyScalar(200)
 scene.add(sun,new T.HemisphereLight(0xffefe2,0xb3b6db,1.65))
 const uniforms={uTime:{value:0},sun:{value:d}}
 const sky=new T.Mesh(new T.SphereGeometry(4500,32,22),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms,vertexShader:vert,fragmentShader:`
 varying vec3 w;uniform vec3 sun;uniform float uTime;
 ${noise}
 void main(){
 vec3 dir=normalize(w-cameraPosition);
 float y=max(0.,dir.y),s=max(0.,dot(dir,sun));
 vec3 c=mix(vec3(.978,.704,.585),vec3(1.,.695,.59),smoothstep(0.,.10,y));
 c=mix(c,vec3(.594,.54,.723),smoothstep(.04,.43,y));
 c=mix(c,vec3(.14,.31,.565),smoothstep(.29,.79,y));
 vec2 st=dir.xz/max(y+.04,.04);st*=vec2(1.55,2.75);st.x+=uTime*.003;
 float n=noise2(st)*.6+noise2(st*2.3)*.24+noise2(st*4.9)*.12+noise2(st*9.7)*.06;
 float mist=smoothstep(.49,.81,n)*smoothstep(.015,.18,y);
 c=mix(c,mix(vec3(.96,.59,.61),vec3(1.,.863,.75),smoothstep(.56,.85,n)),mist*.65);
 c+=vec3(.14,.093,.015)*pow(s,6.)+vec3(.33,.23,.028)*pow(s,45.)+vec3(.6,.5,.25)*pow(s,380.);
 float r=distance(dir,sun);
 c=mix(c,vec3(1.,1.,.93),1.-smoothstep(.041,.042,r));
 gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.005,1.);
 }`}))
 sky.renderOrder=-50;sky.frustumCulled=false;scene.add(sky)
 const water=new T.Mesh(new T.PlaneGeometry(8000,8000),new T.ShaderMaterial({vertexShader:vert,uniforms,fragmentShader:`
 varying vec3 w;uniform float uTime; uniform vec3 sun;
 ${noise}
 void main(){
 vec3 dir=normalize(w-cameraPosition);
 vec2 st=w.xz;float t=uTime*.45;
 float dist=length(cameraPosition-w);
 float v=noise2(st*vec2(.25,1.7)+vec2(t*.45,t))+.56*noise2(st*vec2(.51,3.2)-t);
 float u=dot(normalize(dir.xz),normalize(sun.xz));
 float wave=(v-.76)*.125;
 float f=smoothstep(.0,1.,1.+dir.y+wave);
 vec3 c=mix(vec3(.038,.215,.304),vec3(.59,.61,.76),f*.78);
 c=mix(c,vec3(.98,.59,.51),pow(max(u,0.),5.)*f*.94);
 float bank=noise2(floor(vec2((st.y+wave*38.)*.026,sign(st.x))));
 c*=1.-(.46+wave)*smoothstep(119.,213.,abs(st.x)+wave*100.+bank*34.);
 c+=vec3(.96,.65,.36)*pow(max(u,0.),165.)*(.30+smoothstep(.87,1.22,v)*1.5);
 c+=wave*1.1;
 c=mix(c,vec3(.977,.714,.59),smoothstep(350.,2700.,dist));
 gl_FragColor=vec4(c,1.);
 }`}))
 water.rotation.x=-Math.PI/2;water.position.y=-2.5;scene.add(water)
 return (cam,t)=>{sky.position.copy(cam);uniforms.uTime.value=t}
}
