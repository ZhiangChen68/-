import * as T from 'three'

// Cockpit-space millimetre-like units. The complete rotating assembly shares a
// single indexed draw. Curved profiles, hardware and apertures have real depth.
const PI=Math.PI, TAU=PI*2, {sin,cos,pow,abs}=Math
const ALCANTARA=0, GRIP=1, YELLOW=2, ANODIZED=3, RUBBER=4, BRASS=5, TITANIUM=6, VOID=7,
      HUB=8, MARK=9, SCARLET=10, DIAL=11, GREEN=12, AMBER=13, PAINT=14, INLAY=15
const vertexShader=`
attribute float finish;
varying float f;
varying vec3 n, p;
varying vec2 st;
void main() {
  n=normalMatrix*normal;
  p=position;
  f=finish;
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform float cabinNight;
uniform bool inCar;
uniform vec3 interiorGlow, threadColor;
varying float f;
varying vec3 n, p;
varying vec2 st;
float noise1(vec2 u) {
 vec3 k=fract(vec3(u.xyx)*vec3(.1031,.1030,.0973));
 k+=dot(k,k.yzx+33.33);
 return fract((k.x+k.y)*k.z);
}
float sat(float x){return clamp(x,0.,1.);}
float bell(float v){return exp(-v*v);}
void main(){
 vec3 N=normalize(n);
 vec3 soft=vec3(1.,.79,.67),sun=vec3(1.,.73,.49);
 vec2 local=p.xy+vec2(.37,.6)*p.z;
 float grain=noise1(floor(local*1.18))-.5;
 float flock=noise1(floor(local*.42))-.5;
 float brush=noise1(floor(p.xy*vec2(.05,1.15)))-.5;
 float light=sat(dot(N,vec3(.31,.93,.19)));
 float right=sat(dot(N,vec3(.92,.35,.17)));
 float left=sat(dot(N,vec3(-.73,.62,.2)));
 vec3 sky=vec3(.98,.89,.92)*pow(left,7.)*.46;
 vec3 spec=sky+sun*(pow(light,7.)*.72+pow(right,15.)*.50)+
    vec3(1.,.9,.82)*pow(sat(dot(N,vec3(.26,.79,.555))),36.)*.8;
 float bloom=pow(sat(N.y+.08),7.)*.64+pow(sat(-N.x),8.)*.23+pow(sat(N.x),8.)*.16;
 float rim=pow(1.-sat(N.z),4.);
 float leather=grain*.08+flock*.036;
 vec3 c;
 if(f<1.5){
   float top=pow(sat(N.y+.04),5.8);
   float fuzz=grain*.66+flock*.25;
   float bounce=pow(sat(.21+N.y*.6-N.x*.53),3.);
   c=vec3(.071,.049,.047)+vec3(leather)+vec3(.14,.116,.114)*bounce;
   c+=sun*(top*.47+pow(abs(N.x),7.)*.22)*(.86+fuzz);
   c+=soft*rim*(.48+fuzz);
   c+=soft*pow(sat(N.y*.94+N.x*.25),3.)*.16;
   c+=vec3(.036,.035,.04)*N.z;
   if(f<.5){
     // Tangential thread highlights and inset seams, in radial coordinates.
     float phase=st.x*379.;
     float s=st.y;
     float e=min(abs(s-.405),abs(s-.457));
     float shadow=1.-smoothstep(.002,.011,e);
     c*=1.-.49*shadow;
     float stitch=1.-smoothstep(.0011,.0055,e);
     float knot=smoothstep(.0,.19,fract(phase))*(1.-smoothstep(.72,.92,fract(phase)));
     c=mix(c,threadColor*(.78+.24*knot+grain*.19),stitch*knot);
     float join=abs(abs(st.x-.5)-.115);
     c*=.50+.5*smoothstep(.00025,.0025,join);
     c+=.06*bell((join-.0020)*1960.);
   }else{
     c*=.81+.14*sin(.035*p.x);
     c+=.05*light;
   }
 }else if(f<2.5){
   c=vec3(.55,.28,.006)+vec3(.48,.47,.007)*smoothstep(-.12,.57,N.y)+
     vec3(.55,.25,.0)*pow(sat(-N.y),5.)+vec3(.20,.31,.106)*light+
     vec3(.76,.84,.59)*pow(sat(N.y+.02),11.)+grain*.022;
 }else if(f<3.5){
   // Slightly warm, directionally brushed aluminum. Dished spoke ends shade
   // the outer fastening pockets.
   float face= .045+.21*sat(.55+.45*sin(p.x*.012+p.y*.011))+.046*brush;
   face*=.57+.43*smoothstep(0.,125.,p.y+27.);
   c=soft*(face+.055*grain*.42)+spec*.77+rim*sun*.22;
   c+=soft*(.074*bell((p.x+135.)/44.)+.069*bell((p.x-169.)/49.));
 }else if(f<4.5){
   c=vec3(.058,.043,.034)+.04*grain+spec*.26+soft*.065*light;
 }else if(f<5.5){
   c=vec3(.20,.14,.114)+spec*.75+sun*light*.08+vec3(.052*brush);
 }else if(f<6.5){
   c=(vec3(.43,.36,.30)+spec+sun*bloom*.35)*(.92+.1*grain);
 }else if(f<7.5){
   c=vec3(.022,.014,.011)+spec*.035;
 }else if(f<8.5){
   c=vec3(.063,.047,.040)+soft*(.047*brush+.013*grain+.109*smoothstep(-74.,102.,p.y))+spec*.37;
   c*=1.-.16*pow(min(1.,length(p.xy-vec2(0.,15.))/85.),7.);
 }else if(f<9.5){
   c=vec3(.74,.65,.60)+vec3(.21,.22,.23)*sin(p.y*.18+.24)+spec;
 }else if(f<10.5){
   c=vec3(.324,.008,.014)+spec*vec3(1.1,.116,.066)+vec3(.58,.02,.01)*right;
 }else if(f<11.5){
   vec2 offset=vec2(abs(p.x)-241.,p.y+21.);
   float a=atan(offset.y,offset.x);
   float lightness=.50+.36*cos(a*3.+.73)+.09*cos(a*6.)+.044*grain;
   c=vec3(.24+lightness*.62,.006+lightness*.074,.01+lightness*.057);
   c+=vec3(.28,.031,.024)*smoothstep(18.,22.,length(offset));
   c+=vec3(.14,.01,.01)*sin(length(offset)*3.7)+spec*.58;
 }else if(f<13.5){
   vec3 col=f<12.5?vec3(.11,.92,.02):vec3(1.,.59,.01);
   c=col*(.79+.21*sat(N.z))+.52*spec+.19*light;
 }else if(f<14.5){
   c=vec3(.96,.82,.66);
 }else if(f<15.5){
   c=vec3(.116,.08,.06)+spec*.59;
   c+=(brush*.036+sin(p.x*.022)*.06)*soft;
 }
 if(f>15.5){
  // Fine 2x2 twill follows the rim. Rotate the weave along the outside
  // radius, keep the spokes straight. A thin clear coat catches the sky.
  vec2 weave=f<16.5?vec2((st.x-.5)*2470.,st.y*245.):p.xy;
  vec2 w=vec2(weave.x+weave.y,weave.y-weave.x)*.236;
  float direction=mod(floor(w.x)+floor(w.y),4.);
  float warp=sin(3.14159*fract(direction<2.?w.x:w.y));
  float fibre=.35+.65*warp;
  c=vec3(.024,.022,.026)+vec3(.084,.08,.08)*fibre*(direction<2.?.76:1.3)+.02*grain;
  c+=sky*.38+spec*(.31+.11*fibre)+sun*pow(sat(.42*N.y+.9*N.z),25.)*.12;
  c+=vec3(.125,.103,.083)*bell((p.x+p.y*.24-96.)/86.)*fibre;
 }
 // The cockpit is rendered directly over the game in sRGB.
 if(f<11.5||f>13.5){
  c*=mix(vec3(1.),vec3(.64,.71,.89),cabinNight);
  c+=sqrt(interiorGlow)*(.095*pow(abs(N.x),2.)+.045*max(0.,-N.y));
 }
 if(inCar)c=c*vec3(.772,.906,1.031)+vec3(.019,.025,.034);
 gl_FragColor=vec4(max(c,0.),1.);
}`

export function makeGTWheel(light,custom){
 const uniforms={...light,threadColor:{value:new T.Color(.7,.045,.017)}}
 const root=new T.Group()
 root.name='GT-07 · Steering assembly'
 const pos=[],uv=[],norm=[],parts=[],index=[]
 function add(g,finish,x=0,y=0,z=0,angle=0,mirror=1){
   if(angle)g.rotateZ(angle)
   g.scale(mirror,1,1);g.translate(x,y,z)
   const a=g.attributes,base=parts.length
   for(let i=0;i<a.position.count;i++){
     pos.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i))
     uv.push(a.uv.getX(i),a.uv.getY(i))
     norm.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i))
     parts.push(finish)
   }
   const count=g.index?g.index.count:a.position.count
   for(let i=0;i<count;i+=3){
     const data=g.index?g.index.array:null
     const a=base+(data?data[i]:i),b=base+(data?data[i+1]:i+1),c=base+(data?data[i+2]:i+2)
     if(mirror===1)index.push(a,b,c)
     else index.push(a,c,b)
   }
   g.dispose()
 }
 function ring(face,x,y,z,r,b,n=56){
   add(new T.TorusGeometry(r,b,8,n),face,x,y,z)
 }
 function disc(face,x,y,z,r,d,n=56){
   const g=new T.CylinderGeometry(r,r,d,n,1,false)
   add(g.rotateX(PI/2),face,x,y,z)
 }
 function box(face,x,y,z,w,h,d,a=0){
   add(new T.BoxGeometry(w,h,d),face,x,y,z,a)
 }
 function raised(shape,finish,z,d,b=2,side=1,x=0,y=0){
   const g=new T.ExtrudeGeometry(shape,{steps:1,curveSegments:9,depth:d,bevelThickness:b,bevelSize:b,bevelEnabled:b>0,bevelSegments:3})
   add(g,finish,x,y,z,0,side)
 }
 function polygon(points){
   return new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 }
 // Each cross section goes from the outboard edge across the face and back.
 // Thickness swells naturally at 10 and 2 o'clock where the thumbs rest.
 function rim(a0,a1,lift,finish,n,flat=.0028){
  const P=[],U=[],I=[],m=36
  for(let i=0;i<=n;i++){
   const t=a0+(a1-a0)*i/n,s=sin(t),c=cos(t)
   const swell=pow(abs(s),5)
   const grip=Math.exp(-pow((abs(t)-.83)/.14,2))
   const band=abs(abs(t)-.72)
   const seam=1.7*Math.exp(-pow(band/.009,2))
   const center=391-3*swell-8*grip
   const gauge=33.5+12*swell+9*grip+lift-seam
   for(let j=0;j<=m;j++){
    const q=TAU*j/m
    const r=center+gauge*cos(q),y=r*c
    // The bottom chord flattens below the driver's knees.
    P.push(r*s,y< -320?y+flat*(y+320)**2:y,(gauge+1.)*sin(q))
    U.push(.5+t/TAU,j/m)
    const k=i*(m+1)+j
    if(i&&j)I.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2))
  g.setIndex(I);g.computeVertexNormals();add(g,finish)
 }
 function assemble(){
  const geo=new T.BufferGeometry()
  for(const [name,v,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['finish',parts,1]])geo.setAttribute(name,new T.Float32BufferAttribute(v,n))
  geo.setIndex(index)
  const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide})
  root.add(new T.Mesh(geo,m))
  return root
 }
 if(custom){
  custom({root,uniforms,rim,add,raised,polygon,disc,box,ring,
   ALCANTARA,GRIP,YELLOW,ANODIZED,RUBBER,BRASS,TITANIUM,VOID,HUB,MARK,SCARLET,PAINT,INLAY})
  return assemble()
 }
 rim(-PI,PI,0,ALCANTARA,256)
 rim(-.033,.033,1.35,YELLOW,10)
 const grip=new T.Shape()
 grip.moveTo(226,72)
 grip.bezierCurveTo(266,95,318,32,348,92)
 grip.lineTo(381,94)
 grip.lineTo(385,-51)
 grip.bezierCurveTo(357,-19,350,-17,311,-16)
 grip.lineTo(253,-15)
 grip.lineTo(220,50)
 grip.closePath()
 const arm=new T.Shape()
 arm.moveTo(15,117)
 arm.bezierCurveTo(57,117,95,98,132,95)
 arm.bezierCurveTo(184,91,201,85,214,84)
 arm.lineTo(253,72)
 arm.lineTo(280,-3)
 arm.quadraticCurveTo(289,-45,253,-52)
 arm.quadraticCurveTo(224,-56,194,-34)
 arm.lineTo(151,-14)
 arm.quadraticCurveTo(130,-9,123,-45)
 arm.lineTo(92,-111)
 arm.lineTo(0,-114)
 arm.lineTo(0,116)
 arm.closePath()
 const cut=new T.Path()
 cut.moveTo(121,59);cut.quadraticCurveTo(123,71,136,69)
 cut.lineTo(175,65);cut.quadraticCurveTo(185,64,184,51)
 cut.lineTo(180,36);cut.quadraticCurveTo(178,29,166,29)
 cut.lineTo(132,19);cut.quadraticCurveTo(119,17,120,33)
 cut.closePath();arm.holes.push(cut)
 const trim=polygon([[202,81],[242,76],[254,68],[283,-10],[271,-39],[238,-60],[211,-33],[192,19]])
 const stem=polygon([[-94,-39],[94,-39],[48,-305],[60,-340],[60,-371],[-60,-371],[-60,-340],[-48,-305]])
 raised(stem,ANODIZED,-20,41,6)
 raised(polygon([[-43,-83],[43,-83],[25,-297],[-25,-297]]),RUBBER,23,6,4)
 for(const side of [-1,1]){
   raised(grip,GRIP,-10,25,15,side)
   raised(arm,ANODIZED,-11,43,5,side)
   raised(trim,INLAY,31,5,2,side)
   const b=side*226
   disc(VOID,b,59,41,24,7);ring(RUBBER,b,59,45,20.5,3.7)
   ring(BRASS,b,59,47,16.6,1.25)
   disc(side===1?AMBER:GREEN,b,59,47,13,5)
   ring(side===1?AMBER:GREEN,b,59,49,12.6,1.6)
   const x=241*side,y=-21
   disc(VOID,x,y,31,47,14)
   disc(HUB,x,y,40,44,8)
   ring(BRASS,x,y,44,44.2,1.2)
   for(let j=0;j<=10;j++){
    const a=.77*PI*(j/5-1),l=j%2?3.6:8.0
    box(PAINT,x+36*sin(a),y+36*cos(a),45.4,1.6,l,1.3,-a)
   }
   disc(RUBBER,x,y,47,29,8)
   disc(SCARLET,x,y,52,26.7,10)
   for(let j=0;j<42;j++){
    const a=TAU*j/42
    box(SCARLET,x+26*sin(a),y+26*cos(a),54,1.7,2.8,7,-a)
   }
   ring(SCARLET,x,y,58,23,2.6)
   disc(DIAL,x,y,58,22.6,3)
   box(PAINT,x,y+25,59,2.5,5,1)
 }
 // Steering boss, titanium rim, double sealing rings, 8 recessed hex screws.
 const cy=15
 disc(RUBBER,0,cy,29,125,18,92)
 ring(BRASS,0,cy,37,122,3.1,92)
 disc(ANODIZED,0,cy,40,118,10,92)
 ring(VOID,0,cy,46,88,4,96)
 ring(BRASS,0,cy,49,85.5,1.4,96)
 disc(HUB,0,cy,48,84,4,96)
 for(let i=0;i<8;i++){
  const a=i*PI/4,x=104*sin(a),y=cy+104*cos(a)
  disc(VOID,x,y,46,10.9,2,26)
  ring(BRASS,x,y,47,9.8,1.15,26)
  disc(BRASS,x,y,47,7.4,2,22)
  ring(TITANIUM,x,y,48,6,1.8,22)
  disc(VOID,x,y,49,4.5,2,6)
 }
 // Same slanted wing as the game's wordmark.
 const emblem=[
   [[0,42],[21,4],[62,4],[57,13],[27,13],[11,42]],
   [[16,42],[30,17],[55,17],[50,26],[36,26],[27,42]],
   [[32,42],[39,30],[49,30],[42,42]]
 ]
 for(const path of emblem){
  const s=polygon(path.map(([x,y])=>[(x-31)*1.18,(23-y)*1.18+cy]))
  raised(s,VOID,50.1,1,1.4,1,0,-3)
  raised(s,MARK,52.8,1,1.5)
 }
 return assemble()
}
