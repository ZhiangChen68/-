import * as T from 'three'

// A continuous leather rim, two touch pads and a bowed airbag. The material id
// is constant over a triangle so the rotating assembly takes one opaque draw.
const RIM=0,BOSS=1,COAT=2,PIANO=3,CHROME=4,SATIN=5,VOID=6,BADGE=7,ROLLER=8
const vertexShader=`
attribute float surface;
varying vec3 P,N;
varying float id;
varying vec2 st;
void main(){
 P=position; N=normalMatrix*normal; st=uv; id=surface;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
const fragmentShader=`
uniform float cabinNight;
uniform vec3 interiorGlow;
varying vec3 P,N;
varying float id;
varying vec2 st;
float hash(vec2 p){
 vec3 h=fract(vec3(p.xyx)*vec3(.123,.145,.104));
 h+=dot(h,h.yxz+47.73);
 return fract((h.x+h.z)*h.y);
}
float bell(float x){return exp(-x*x);}
float sat(float x){return clamp(x,0.,1.);}
void main(){
 vec3 n=normalize(N);
 vec2 xy=P.xy+P.z*vec2(.318,.147);
 float grain=hash(floor(xy*1.42))-.5;
 float mottling=hash(floor(xy*.59))-.5;
 float brush=hash(floor(P.xy*vec2(.084,1.6)))-.5;
 float key=sat(dot(n,normalize(vec3(.32,.79,.66))));
 float cool=sat(dot(n,normalize(vec3(-.86,.55,.27))));
 float edge=pow(1.-sat(n.z),3.);
 vec3 sun=vec3(1.,.75,.60),sky=vec3(.62,.75,.98);
 vec3 glint=sun*(pow(key,15.)*.79+pow(sat(n.y),10.)*.71+pow(sat(n.x+.06),14.)*.41)
            +sky*(pow(cool,10.)*.67+pow(sat(-n.x),13.)*.45);
 float crown=sat(.21+.7*n.y+.17*n.x);
 float shade=bell((abs(P.x)-206.)*.034);
 vec3 c;
 if(id<.5){
  float leather=.73*grain+.32*mottling;
  c=vec3(.060,.062,.073)+sun*(.069*crown+.14*pow(crown,4.))
   +sky*(.053*cool+.094*pow(cool,3.));
  c+=glint*(.26+leather*.11)+(sky*.13+sun*.21)*edge;
  c+=vec3(leather)*(.073+.073*key);
  // Inset saddle seam and alternating stitch runs around the inside edge.
  float u=st.x*238.;
  float v=st.y;
  float d=min(abs(v-.389),abs(v-.439));
  float stitch=1.-smoothstep(.003,.007,d);
  float tooth=smoothstep(0.,.14,fract(u))*(1.-smoothstep(.70,.91,fract(u)));
  c*=1.-.73*(1.-smoothstep(.003,.012,d));
  c=mix(c,vec3(.54,.51,.49)*(.61+.38*crown+grain*.17),stitch*tooth);
  float e=abs(v-.414);
  c*=.22+.78*smoothstep(.001,.009,e);
  float join=abs(abs(st.x-.5)-.156);
  c*=.35+.65*smoothstep(.0002,.0017,join);
  c+=.051*bell((join-.0014)*1260.);
 }else if(id<1.5){
  float roll=smoothstep(-100.,120.,P.y);
  c=vec3(.069,.071,.081)+sun*(.082*roll+.050*crown)+sky*.052*cool;
  c+=glint*(.21+grain*.08)+edge*.09+grain*.05+mottling*.023;
  c*=.61+.39*smoothstep(-.41,.8,n.z);
 }else if(id<2.5){
  c=vec3(.059,.061,.07)+sun*.062*crown+glint*.165+grain*.029+edge*.059;
 }else if(id<3.5){
  c=vec3(.028,.031,.045)+vec3(.048*shade*sat((P.y+44.)/125.))+
   glint*.41+sky*.032*bell((P.y+abs(P.x)*.1-48.)/28.);
 }else if(id<5.5){
  float amp=id<4.5?1.:.57;
  c=vec3(.36,.36,.365)+sky*.41*cool+sun*.48*crown+glint*.99+brush*.042;
  c+=sky*.21*bell((abs(P.x)-146.)/32.)+sun*.32*bell((abs(P.x)-214.)/23.);
  c*=amp;
 }else if(id<6.5){
  c=vec3(.014,.015,.020)+glint*.025;
 }else if(id<7.5){
  c=vec3(.69,.68,.655)+sun*.22*sin(P.y*.24)+glint*.7+sky*.21*bell((P.y-6.)*.65)+grain*.06;
 }else{
  float wheel=abs(P.x);
  c=vec3(.20,.20,.22)+glint*.38+grain*.056;
  c*=.72+.28*cos(wheel*3.65);
  c+=sun*.38*bell((P.y-16.)/2.35)+sky*.22*bell((P.y-12.)/3.3);
 }
 c*=mix(vec3(1.),vec3(.62,.72,.88),cabinNight);
 c+=sqrt(interiorGlow)*(.11*max(0.,n.y)+.064*abs(n.x));
 gl_FragColor=vec4(max(c,0.),1.);
}
`

export function makeTeslaWheel(uniforms,stalk=false){
 const root=new T.Group()
 root.name='Tesla · steering wheel'
 const pos=[],normal=[],st=[],surface=[],indices=[]
 function add(g,mat,x=0,y=0,z=0,s=1){
  g.scale(s,1,1);g.translate(x,y,z)
  const {position:p,normal:n,uv}=g.attributes,base=surface.length
  for(let i=0;i<p.count;i++){
   pos.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i))
   st.push(uv.getX(i),uv.getY(i));surface.push(mat)
  }
  const count=g.index?.count??p.count,data=g.index?.array
  for(let i=0;i<count;i+=3){
   const a=base+(data?data[i]:i),b=base+(data?data[i+1]:i+1),c=base+(data?data[i+2]:i+2)
   indices.push(a,s===1?b:c,s===1?c:b)
  }
  g.dispose()
 }
 function loft(rows,cols,vertex,mat){
  const p=[],uv=[],idx=[]
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   p.push(...vertex(j/rows,k/cols,j));uv.push(j/rows,k/cols)
   const i=j*(cols+1)+k
   if(j&&k)idx.push(i-cols-2,i-cols-1,i,i-cols-2,i,i-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();add(g,mat)
 }
 function relief(shape,mat,z,depth,r=1,s=1){
  add(new T.ExtrudeGeometry(shape,{depth,bevelSize:r,bevelThickness:r,
   bevelSegments:r>2?5:2,curveSegments:9}),mat,0,0,z,s)
 }
 function polygon(points){return new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))}
 function line(mat,s,points,r){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  add(new T.TubeGeometry(path,points.length*5,r,8,false),mat,0,0,0,s)
 }

 const {sin,cos,PI,abs,sign,pow}=Math
 const bell=x=>Math.exp(-x*x)
 // Local radius increases under the thumbs. The centreline, rather than the
 // cross section, is flattened at the bottom to keep the grip thickness.
 loft(256,32,(u,v)=>{
  const a=(u-.5)*2*PI,b=v*2*PI
  const swell=bell((abs(a)-1.18)/.142)*8+bell((abs(a)-1.64)/.46)*4
  const r=272-swell*.72+(24+swell*.69)*cos(b)
  const flat=26*pow(Math.max(0,-cos(a)),13)
  return [sin(a)*r,cos(a)*r+flat,(26+swell*.64)*sin(b)]
 },RIM)
 const spoke=new T.Shape()
 spoke.moveTo(39,60)
 spoke.bezierCurveTo(104,53,194,61,220,65)
 spoke.bezierCurveTo(245,69,240,97,251,106)
 spoke.lineTo(256,85);spoke.lineTo(262,-34)
 spoke.bezierCurveTo(226,-39,221,-56,190,-58)
 spoke.lineTo(56,-91);spoke.closePath()
 const lower=new T.Shape()
 lower.moveTo(13,-256);lower.lineTo(51,-256)
 lower.bezierCurveTo(43,-203,69,-138,110,-66)
 lower.lineTo(12,-57);lower.closePath()
 const keys=new T.Shape()
 keys.moveTo(100,43);keys.lineTo(220,51)
 keys.bezierCurveTo(234,52,237,46,237,37)
 keys.lineTo(231,-16);keys.quadraticCurveTo(230,-28,214,-30)
 keys.lineTo(108,-54);keys.closePath()
 for(const s of [-1,1]){
  relief(lower,COAT,-16,25,6,s)
  line(SATIN,s,[[96,-61,16],[66,-118,16],[46,-171,15],[40,-247,14]],3.1)
  relief(spoke,COAT,-22,31,13,s)
  relief(keys,VOID,24,5,4,s)
  relief(keys,PIANO,29,3,2,s)
  line(CHROME,s,[[89,-77,23],[131,-64,24],[177,-53,25],[218,-42,24],[234,-33,23],[243,-15,18]],3.7)
  line(SATIN,s,[[99,54,27],[171,57,27],[222,61,26],[238,56,24],[244,44,21]],1.8)
  line(VOID,s,[[211,50,35],[209,20,35],[206,-4,35],[200,-32,35]],1)
  line(VOID,s,[[209,10,35],[222,12,35],[237,14,35]],1)
  const slot=new T.Shape()
  slot.moveTo(149,5);slot.quadraticCurveTo(146,14,149,23)
  slot.quadraticCurveTo(150,25,154,25);slot.lineTo(184,25)
  slot.quadraticCurveTo(189,25,189,20);slot.lineTo(189,7)
  slot.quadraticCurveTo(189,2,184,2);slot.lineTo(154,2);slot.closePath()
  relief(slot,VOID,34,1,1,s)
  const drum=(mat,r,length,x)=>add(new T.CylinderGeometry(r,r,length,32).rotateZ(PI/2),mat,s*x,13.5,35)
  drum(ROLLER,10,30,168.5)
  for(const d of [-1,1])drum(SATIN,10.3,1.7,168.5+d*15)
 }
 // Non-circular horn pad. The close contour rings make a soft rolled edge.
 const profile=[[.0001,71],[.27,70.6],[.58,69],[.78,66],[.88,63.5],[.934,60],[.97,54],[.997,46],[1,40],[.99,20],[.93,-12]]
 const curve=x=>sign(x)*pow(abs(x),.53)
 loft(profile.length-1,104,(u,v,i)=>{
  const [r,z]=profile[i],a=-v*PI*2,x=curve(cos(a)),y=curve(sin(a))
  return [124*r*x*(1+.062*r*y),91*r*y-5,z]
 },BOSS)

 // Individual chrome relief letters catch highlights as the wheel turns.
 const badge=[
  [[[0,17],[20,17],[18.5,14.6],[1.5,14.6]],[[8.3,13],[11.7,13],[10.8,0],[9.2,0]]],
  [0,7.3,14.6].map(y=>[[0,y+2.4],[20,y+2.4],[18.3,y],[1.6,y]]),
  [[[0,17],[20,17],[18.3,14.6],[3,14.6],[3,9.7],[20,9.7],[20,0],[0,0],[1.6,2.4],[17,2.4],[17,7.3],[0,7.3]]],
  [[[1,17],[4,17],[4,2.4],[19,2.4],[17.5,0],[1,0]]],
  [[[0,17],[20,17],[18.6,14.6],[1.4,14.6]],[[.6,0],[.6,10.2],[19.4,10.2],[19.4,0],[16.6,0],[16.6,7.7],[3.4,7.7],[3.4,0]]]
 ]
 badge.forEach((letter,i)=>letter.forEach(points=>{
  const shape=polygon(points.map(([x,y])=>[x-10+(i-2)*32,y-4]))
  relief(shape,VOID,70.8,1,.65)
  relief(shape,BADGE,72,1,.22)
 }))
 const g=new T.BufferGeometry()
 for(const [name,values,width] of [['position',pos,3],['normal',normal,3],['uv',st,2],['surface',surface,1]]){
  g.setAttribute(name,new T.Float32BufferAttribute(values,width))
 }
 g.setIndex(indices)
 root.add(new T.Mesh(g,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide})))

 // Backlit switch pictograms and debossed horn label share a decal.
 const cv=document.createElement('canvas')
 cv.width=1536;cv.height=576
 const c=cv.getContext('2d')
 c.scale(3,3);c.translate(256,96)
 c.lineWidth=1.55;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#c9cdd4'
 function glyph(x,y,...paths){
  c.save();c.translate(x,-y)
  for(const path of paths){
   c.beginPath()
   for(const [a,b] of path)c.lineTo(a,b)
   c.stroke()
  }
  c.restore()
 }
 for(const s of [-1,1]){
  for(const d of [-1,1])glyph(s*168+d*29,14,[[-d*1.8,-3.1],[d*1.5,0],[-d*1.8,3.1]])
  if(!stalk)glyph(s===1?-223:-219,s===1?31:-8,[[s*8,0],[-s*8,0]],[[s,5],[-s*8,0],[s,-5]])
 }
 if(stalk){
  glyph(-223,31,[[-8,-4],[-5,-6],[0,-7],[5,-6],[8,-4],[5,4],[0,3],[-5,4],[-8,-4]],[[0,3],[5,-3]])
  glyph(-219,-8,[[-8,5],[-3,-6],[2,5],[6,-5]])
 }
 glyph(-168,-16,[[-2,0],[-1,-4],[4,-5],[7,-4],[7,4],[4,5],[-1,4],[-2,0]],
  [[-5,-4],[-10,-4]],[[-5,0],[-10,0]],[[-5,4],[-10,4]])
 glyph(168,-16,[[-8,-4],[-8,4],[2,4],[2,-4],[-8,-4]],[[2,0],[8,-4],[8,4],[2,0]])
 glyph(223,31,[[-3,0],[-3,-5],[-2,-7],[2,-7],[3,-5],[3,0],[2,2],[0,3],[-2,2],[-3,0]],
  [[-6,0],[-5,3],[-3,5],[0,6],[3,5],[5,3],[6,0]],[[0,6],[0,9]])
 glyph(219,-8,[[-9,-4],[-5,-6],[0,-7],[5,-6],[9,-4],[5,5],[0,4],[-5,5],[-9,-4]],[[0,4],[5,-3]])
 c.lineWidth=1.6;c.strokeStyle='#15161a'
 glyph(0,53,[[-11,2],[-10,-1],[-4,-1],[1,-4],[6,-4],[6,4],[1,4],[-4,1],[-10,1]],
  [[9,-4],[10,0],[9,4]],[[12,-5],[13,0],[12,5]])
 c.textAlign='center';c.font='bold 8px Arial';c.fillStyle='#3e3d40'
 c.fillText('A I R B A G',0,58)
 c.fillStyle='#131318';c.fillText('A I R B A G',0,57)
 const map=new T.CanvasTexture(cv)
 map.colorSpace=T.SRGBColorSpace
 const symbols=new T.Mesh(new T.PlaneGeometry(512,192),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 symbols.position.z=76
 root.add(symbols)
 return root
}
