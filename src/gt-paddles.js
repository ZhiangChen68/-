import * as T from 'three'

// Draw one forged blade from the tip, down the outer curve, then along the
// mounting arm to the steering column. The second blade mirrors the casting.
function blade(){
  function spline(path, x,y,segments){
    path.moveTo(x,-y)
    for(const [a,b,c,d,e,f] of segments)path.bezierCurveTo(a,-b,c,-d,e,-f)
    path.closePath()
    return path
  }
  const shape=spline(new T.Shape(),-13,-24,[
    [23,-21,61,67,65,136],
    [70,205,50,258,11,308],
    [3,318,-18,316,-12,300],
    [-2,271,11,216,-6,188],
    [-20,167,-107,184,-139,178],
    [-150,176,-151,130,-142,126],
    [-109,113,-18,123,-7,91],
    [3,60,-13,3,-18,-17],
    [-19,-22,-17,-24,-13,-24]
  ])
  shape.holes.push(spline(new T.Path(),8,36,[
    [13,38,24,44,26,50],
    [33,65,44,103,41,115],
    [39,120,8,107,7,97],
    [6,88,9,69,4,39],
    [4,36,5,35,8,36]
  ]),spline(new T.Path(),14,180,[
    [21,173,42,168,42,181],
    [40,210,27,249,14,262],
    [5,266,20,210,12,187],
    [11,183,12,182,14,180]
  ]))
  return new T.ExtrudeGeometry(shape,{depth:7,curveSegments:8,bevelSize:2.8,bevelThickness:3,bevelSegments:4})
}

const vertexShader=`
varying vec3 n;
varying vec2 p;
void main(){
  p=vec2(position.x,-position.y);
  n=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform float side;
varying vec3 n;
varying vec2 p;
float bell(float x){return exp(-x*x);}
float grain(vec2 q){
  vec3 t=fract(vec3(q.xyx)*vec3(.1031,.1030,.0973));
  t+=dot(t,t.yzx+33.33);
  return fract((t.x+t.y)*t.z)-.5;
}
float engraving(vec2 q){
  float line=max(abs(q.x)-10.,abs(q.y)-2.4);
  if(side>0.)line=min(line,max(abs(q.y)-10.,abs(q.x)-2.4));
  return line;
}
void main(){
  vec3 N=normalize(n);
  vec3 gold=vec3(1.,.72,.51),sky=vec3(.88,.88,1.);
  float y=p.y, x=p.x;
  float edge=length(N.xy);
  // Subtle bands of sky and sunset follow the bow in the metal. The lower
  // part lies in the shadow of the wheel, as does the inboard pivot.
  float arc=x+.0021*(y-151.)*(y-151.)-44.;
  float brightness=.32+.24*bell((arc+9.)/11.)+.28*bell((arc-26.)/8.);
  brightness+=.1*bell((arc-9.)/10.)+.055*grain(floor(vec2(arc*.9,y*.08)))+.035*grain(floor(p));
  vec3 face=vec3(1.,.77,.65)*brightness+sky*.31*bell((y+x*.59+17.)/13.);
  face+=gold*.89*bell((arc+20.)/3.3)+gold*.36*bell((arc-33.)/4.);
  face+=gold*.32*bell((arc-23.)/6.)*bell((y-62.)/62.);
  float light=clamp(.61+N.y-.12*N.x,0.,1.);
  vec3 chamfer=gold*(.11+light*(.34+bell((edge-.62)/.27)));
  chamfer+=sky*.82*max(0.,N.y)*smoothstep(-.3,.4,N.z);
  vec3 c=mix(face,chamfer,smoothstep(.045,.32,edge));
  float shade=.58+.42*smoothstep(0.,92.,abs(y-151.));
  c*=shade*(.34+.66*smoothstep(-92.,12.,x));
  // Recessed +/- stamps with a dark upper wall and bright lower lip.
  vec2 q=p-vec2(4.,3.);
  float d=engraving(q);
  float aa=max(.45,.48*fwidth(d));
  float wall=clamp((engraving(q+vec2(.26,.63))-d)*1.6,-1.,1.);
  c+=gold*.64*wall*bell((d-.63)/max(.85,aa));
  c=mix(vec3(.055,.034,.028),c,smoothstep(-aa,aa,d));
  // Counterbored hex socket on the mounting arm.
  q=p-vec2(-35.,144.);
  float r=length(q);
  if(r<11.){
    vec2 h=abs(q);
    float hex=max(dot(h,vec2(.866,.5)),h.y);
    vec3 screw=gold*(.11+.18*bell((r-5.)/1.5)+.28*bell((r-9.)/.7))*(.97-.065*q.y);
    c=mix(c,screw*smoothstep(2.1,3.4,hex),1.-smoothstep(9.,11.,r));
  }
  gl_FragColor=vec4(max(c,0.),1.);
}`

export function paddle(s,cabin){
  const group=new T.Group()
  group.position.set(836+s*248,-676,79)
  const metal=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{side:{value:s}}})
  const lever=new T.Mesh(blade(),metal)
  lever.scale.x=s
  group.add(lever)
  cabin.add(group)
  return group
}
