import * as T from 'three'
import {atmosphere,headlights,reflection,halos} from './lighting.js'
export const stations=[
 {x:-310,z:360,name:'外滩西岸'},{x:310,z:360,name:'东港公园'},
 {x:310,z:-360,name:'浦东中心'},{x:-310,z:-360,name:'北岸码头'},
 {x:-2230,z:-584,name:'虹桥机场'},{x:2250,z:-2820,name:'崇明东滩'},
 {x:3200,z:2280,name:'东港码头'},{x:-1520,z:3000,name:'徐汇滨江'}
]
export const bridges=[-960,0,960]
export const H=(x)=>{const t=T.MathUtils.clamp((700-Math.abs(x))/460,0,1);return 35*t*t*(3-2*t)}
export const byBridge=(z)=>Math.round(z/960)*960
export const overBridge=(x,z)=>Math.abs(x)<700&&Math.abs(z)<985&&Math.abs(z-byBridge(z))<14.5
export const smoothRoad = (x,z)=>[Math.abs((Math.abs(x)-264)-240*Math.round((Math.abs(x)-264)/240)),Math.abs(z-240*Math.round(z/240))]
export function surface(scene,blocks,uniforms){
 // Project the static skyline once. Sun shadows need no extra scene pass per frame.
 const atlas=document.createElement('canvas');atlas.width=atlas.height=2048
 const ctx=atlas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,2048,2048)
 ctx.translate(1024,1024);ctx.scale(.5,.5)
 ctx.fillStyle='#787878'
 for(const o of blocks){
  if(o.b>1||o.h<2)continue
  const {l,r,t,f}=o
  if(r-l<1){
   ctx.beginPath();ctx.ellipse(l-6,t+10,9,3.9,-1.03,0,Math.PI*2);ctx.fill()
   continue
  }
  if(r-l<4||t-f<4)continue
  const dx=Math.min(o.h*1.3,143),dz=dx*1.8
  ctx.beginPath();ctx.moveTo(r,t);ctx.lineTo(r,f);ctx.lineTo(l,f)
  ctx.lineTo(l-dx,f+dz);ctx.lineTo(l-dx,t+dz);ctx.lineTo(r-dx,t+dz);ctx.closePath();ctx.fill()
 }
 const atlasMap=new T.CanvasTexture(atlas);atlasMap.flipY=false
 const ground=new T.ShaderMaterial({
 uniforms:{...uniforms,shadows:{value:atlasMap}},
 vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`varying vec3 w;uniform sampler2D shadows;
 ${atmosphere}
 ${headlights}
 ${reflection}
 uniform float uBrake;
 float rand(vec2 a){vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float n(vec2 p){vec2 u=fract(p);u=u*u*(3.-2.*u);vec2 i=floor(p);return mix(mix(rand(i),rand(i+vec2(1,0)),u.x),mix(rand(i+vec2(0,1)),rand(i+1.),u.x),u.y);}
 float line(float offset,float width,float aa){return 1.-smoothstep(width,width+aa,abs(offset));}
 // The pool locations match the lamp poles below, including the wider bridge spacing.
 float pool(vec2 dist){
  vec2 d=dist/vec2(10.,15.);
  return exp(-dot(d,d))+.32*exp(-3.6*dot(d,d));
 }
 float drops(vec2 p){
  vec2 grid=floor(p);
  float age=fract(uTime*1.76+rand(grid));
  float r=length(fract(p)-.5)-age*.42;
  return (1.-smoothstep(.003,.037,abs(r)))*(1.-age)*step(.45,rand(grid+1.));
 }
 void main(){
 vec2 p=w.xz; float dist=distance(w,cameraPosition);
 vec2 d=abs(mod(vec2(abs(p.x)-264.,p.y)+120.,240.)-120.);
 float a=min(d.x,d.y),b=max(d.x,d.y);
 float aa=clamp(fwidth(a)*.6,.014,.34),al=clamp(fwidth(b)*.55,.02,.3);
 float along=d.x<d.y?p.y:p.x;
 float noise=(n(p*.12)-.5)*.055+(rand(floor(p*18.))-.5)*.078*(1.-smoothstep(12.,70.,dist))+(n(p*1.52)-.5)*.042;
 vec3 col=vec3(.214,.222,.267)+noise;
 col+=vec3(.07,.048,.04)*(1.-smoothstep(.24,1.7,abs(mod(a+3.,6.)-3.)));
 float facing=dot(normalize(p-cameraPosition.xz),normalize(uSun.xz));
 col+=mix(vec3(.106,.134,.148),vec3(.20,.09,.04),uDusk)*uSunlight*pow(max(0.,facing),8.)*smoothstep(8.,46.,dist);
 bool bridge=w.y>.051;
 bool paved=bridge||a<=13.;
 if(a>13.&&(!bridge||d.y>13.)){
  vec2 seam=abs(fract(p*.65)-.5);
  col=vec3(.545,.5,.52)+noise-(1.-smoothstep(.01,.03,min(seam.x,seam.y)))*.095*(1.-smoothstep(20.,110.,dist));
  if(a<13.44)col+=.18;
  if(a>20.&&abs(p.x)>282.) col=vec3(.288,.36,.29)+noise;
  if(abs(p.x)<240.&&abs(p.x)>222.)col=vec3(.33,.39,.29)+noise;
  if(abs(p.x)<218.)col=vec3(.69,.57,.51)+noise;
 }else{
  if(bridge){a=d.y;b=99.;along=p.x;}
  float visible=1.-smoothstep(50.,260.,dist);
  if(b>18.||bridge){
   col=mix(col,vec3(.99,.715,.294),line(a-.195,.068,aa)*visible);
   float mark=max(line(a-12.52,.093,aa),line(a-6.,.087,aa)*step(3.8,mod(along,9.)));
   col=mix(col,vec3(.957,.913,.87),mark*visible*.96);
   if(!bridge&&b<18.46)col=mix(col,vec3(.94,.91,.86),.85*visible);
   if(!bridge&&b>27.&&b<34.){
    float crossSign=d.x<d.y?sign(mod(abs(p.x)-264.+120.,240.)-120.)*sign(p.x):sign(mod(p.y+120.,240.)-120.);
    float travel=d.x<d.y?-crossSign:crossSign;
    float ky=travel*sign(mod(along+120.,240.)-120.)>0.?34.-b:b-27.,mx=abs(mod(a,6.)-3.);
    float arrow=max(line(mx,.18,aa)*step(ky,6.),step(mx,(ky-.5)*.42)*step(ky,3.));
    col=mix(col,vec3(.96,.94,.89),arrow*visible*.88);
   }
  }
  if(!bridge&&b>14.8&&b<17.6&&a<12.65){
   col=mix(col,vec3(.99,.94,.89),step(.48,mod(a,1.02))*.8*visible);
  }
 }
 if(w.y<.055&&abs(p.x)<650.&&abs(p.y)<1010.){
  float l=abs(mod(p.y-7.+480.,960.)-480.);
  col*=1.-.34*(1.-smoothstep(12.,21.,l))*(1.-smoothstep(600.,650.,abs(p.x)));
 }
 if(w.y<.051){
  float light=texture2D(shadows,p/4096.+.5).r;
  col*=mix(vec3(.50,.60,.77),vec3(1.),1.-(1.-light)*uSunlight);
 }
 // Diffuse sky, warm sodium pools and retroreflective lane paint.
 float marking=paved?smoothstep(.485,.88,col.r):0.;
 vec3 natural=col*mix(vec3(1.),vec3(.76,.816,.935),uCloud);
 vec3 asphalt=col*vec3(.305,.4,.579);
 asphalt+=vec3(.084,.098,.115)*marking;
 col=mix(natural,asphalt,uNight);
 float alongX=mod(abs(p.x)-264.,60.)-30.;
 float alongZ=mod(p.y,60.)-30.;
 float lamps=bridge?pool(vec2(d.y-10.85,mod(p.x+25.,50.)-25.)):
   max(pool(vec2(d.x-11.75,alongZ)),pool(vec2(d.y-11.75,alongX))*step(264.,abs(p.x)));
 vec3 sodium=vec3(.261,.161,.069)*lamps*uLit;
 if(!paved&&abs(p.x)<220.)sodium+=vec3(.19,.11,.05)*uLit*(1.-smoothstep(0.,8.,abs(abs(p.x)-211.5)));
 float beam=beamAt(w);
 float sparkle=1.+noise*2.3;
 col+=(sodium+vec3(.532,.625,.72)*beam*(.76+.55*marking))*sparkle;
 if(uWet>.003 && dist<470.){
  float flow=n(vec2(p.x*.44,p.y*2.8)+.02*uTime)-.5;
  float ripple=n(p*5.1+uTime*.14)-.5;
  float wave=flow*.55+ripple*.47+noise*1.4;
  float film=smoothstep(.215,.70,n(p*.35)+flow*.2);
  float fres=1.-smoothstep(.02,.82,abs((w.y-cameraPosition.y)/max(.1,dist)));
  float gloss=uWet*(paved?1.:.25)*(.59+.41*film)*(1.-smoothstep(200.,470.,dist));
  vec2 wobble=vec2(wave*.006,(flow+ripple)*.034)*(1.3-film*.63);
  vec3 sky=uFog;
  if(uReflect>.5)sky=reflectedColor(w,wobble);
  float damp=gloss*(.235+.47*fres)*(1.-.47*marking);
  col=mix(col,sky*vec3(.7,.756,.86)*sparkle,damp);
  col+=gloss*(sodium*.38+vec3(.091,.164,.246)*beam);
  if(paved&&dist<32.&&uRain>.01){
   float ring=drops(p*1.95)+.67*drops(p*3.3+4.71);
   col+=vec3(.115,.153,.174)*ring*uRain*(1.-smoothstep(6.,32.,dist));
  }
 }
 if(uBrake>0.){
  vec2 rel=p-uDriver.xy;
  float behind=-dot(rel,uDriver.zw);
  float side=abs(dot(rel,vec2(-uDriver.w,uDriver.z)));
  vec2 tail=vec2((side-.72)*1.48,(behind-2.81)*.82);
  col+=vec3(.58,.026,.044)*exp(-dot(tail,tail))*uBrake*step(1.,behind);
 }
 col=mix(col,uFog,fogMix(dist));
 gl_FragColor=vec4(col,1.);
 }`})
 for(const side of [-1,1]){
  let mesh=new T.Mesh(new T.PlaneGeometry(1810,4040),ground);mesh.rotation.x=-Math.PI/2
  mesh.position.set(1115*side,0,0);mesh.layers.enable(2);scene.add(mesh)
 }
 // Project the same asphalt material over three drivable elevated decks.
 for(const z of bridges){
  const g=new T.PlaneGeometry(1400,27,140,1);g.rotateX(-Math.PI/2)
  const a=g.getAttribute('position');for(let i=0;i<a.count;i++)a.setY(i,H(a.getX(i))+.052)
  const deck=new T.Mesh(g,ground);deck.position.z=z;deck.layers.enable(2);scene.add(deck)
 }
}
export function roads(scene,addBox,blocks,uniforms){
 const glow=halos(scene,850),lights=[]
 const groups=new Map(), prims={
  block:new T.BoxGeometry(),crown:new T.DodecahedronGeometry(.5,0),pole:new T.CylinderGeometry(.5,.5,1,6),pine:new T.ConeGeometry(.5,1,7),arc:new T.TorusGeometry(20,.46,6,64)
 }
 const tmp=new T.Object3D(),up=new T.Vector3(0,1,0),plain=new T.MeshBasicMaterial(),lit=new T.MeshLambertMaterial()
 function make(type,x,y,z,sx,sy,sz,color,glow=false,rot=null,far=false){
  const clip=far?0:Math.floor(x/480)*32+Math.floor(z/480)+512
  const key=clip+type+Number(glow)
  if(!groups.has(key))groups.set(key,{type,glow,clip,x,z,m:[],c:[]})
  const g=groups.get(key)
  tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz)
  tmp.rotation.set(0,0,0)
  if(rot)typeof rot==='number'?tmp.rotation.x=rot:tmp.quaternion.copy(rot)
  tmp.updateMatrix();g.m.push(tmp.matrix.clone());g.c.push(color)
 }
 function bar(p,q,r,col,glow=false,wide=r,far=false){
  const dir=new T.Vector3().subVectors(q,p),mid=new T.Vector3().lerpVectors(p,q,.5)
  make('block',mid.x,mid.y,mid.z,r,dir.length(),wide,col,glow,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),far)
 }
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 let seed=48528
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const steel=0x536176
 function lamp(x,z,tx,tz,b=0){
  lights.push({x:x+tx*2.65,y:b+9.37,z:z+tz*2.65})
  make('pole',x,b+4.65,z,.14,9.3,.14,steel)
  make('pole',x,b+.6,z,.28,1.2,.28,0x384253)
  bar(V(x,b+8.7,z),V(x+tx*2.3,b+9.55,z+tz*2.3),.115,steel)
  make('block',x+tx*2.65,b+9.55,z+tz*2.65,.36+Math.abs(tx)*1.3,.20,.36+Math.abs(tz)*1.3,0x42435a)
  make('block',x+tx*2.65,b+9.422,z+tz*2.65,.31+Math.abs(tx)*1.2,.08,.31+Math.abs(tz)*1.2,0xffefab,true)
 }
 function tree(x,z){
  let h=5.4+rnd()*3.8
  let fall=[0x657343,0x374e3e,0xc97d34,0x989349,0x38705b,0x628051,0xb79242]
  let color=fall[Math.floor(rnd()*fall.length)]
  make('pole',x,h*.33,z,.41,h*.66,.41,0x665045)
  make('crown',x,h*.85,z,h*.74,h*.88,h*.73,color)
  make('crown',x+1.7,h*.7,z+.3,h*.6,h*.57,h*.54,color)
  make('crown',x-1.2,h*.87,z-1.25,h*.52,h*.77,h*.61,color)
  make('block',x,.08,z,3.1,.16,3.1,0x93897c)
  make('block',x,.18,z,2.8,.06,2.8,0x42664a)
  addBox(x,z,.51,.51,h*.66)
 }
 for(let s of [-1,1]){
  make('block',211*s,-2.2,0,2,4.5,4040,0x927f74,false,null,true)
  make('block',210.5*s,.38,0,.8,.83,4040,0xc0b09e,false,null,true)
  addBox(210.5*s,0,1.25,4040,1.2)
  for(let z=-1980;z<=1980;z+=12){
   make('block',s*211.45,.84,z,.42,1.7,.45,steel)
   make('block',s*211.45,1.75,z,.42,.18,.45,0xffdda1,true)
   if(Math.abs(z%240)>16){
    if((z+1980)%60===0)tree(s*230,z)
    else if((z+1980)%36===0) make('block',s*224,.55,z,2,1.1,7.5,0x49653f)
   }
  }
  for(let n=0;n<8;n++){
   const x=(264+240*n)*s
   for(let k=-8;k<=7;k++){
    let z=240*k
    for(let sign of [-1,1]){
     for(let j=0;j<4;j++){
      let a=30+j*60
      lamp(x+sign*14.4,z+a,-sign,0)
      if(!(n===0&&sign===-s)&&!(n===0&&Math.abs(z+a)<140))tree(x+sign*18,z+a+5)
      if(n<7){
       if(!(bridges.includes(z)&&n<2))lamp(x+s*a,z+sign*14.4,0,-sign)
       if(!(n===0&&Math.abs(z)===240))tree(x+s*a+4,z+sign*18)
      }
     }
    }
   }
  }
 }
 for(let z of bridges){
  for(let i=-700;i<700;i+=10){
   const h0=H(i),h1=H(i+10)
   bar(V(i,h0-1.35,z),V(i+10,h1-1.35,z),2.67,0x767989,false,27.4,true)
   for(let s of [-1,1]){
    const r=z+13.5*s
    bar(V(i,h0+.58,r),V(i+10,h1+.58,r),1.23,0xd4c5b0,false,.68,true)
    bar(V(i,h0+1.26,r),V(i+10,h1+1.26,r),.1,0xffce8d,true,.2,true)
    if(i%50===0)lamp(i,r,-0,-s,h0+1)
   }
   if(i%80===0&&Math.abs(i)>300&&Math.abs(i)<610){
    make('block',i,h0*.5-1,z,5,h0-1,11,0x88899b,false,null,true)
    addBox(i,z,5,11,h0-1)
   }
  }
  for(let s of [-1,1]){
   let x=148*s
   for(let t of [-1,1]){
    const u=z+t*15.6
    const tower=z===0?117:94
    make('block',x,(tower-6)/2,u,5.2,tower+6,3.7,0xc3bdb9,false,null,true)
    make('block',x-2.7*s,(tower+35)/2,u,.3,tower-35,2.8,0xffcb8a,true,null,true)
    addBox(x,u,5.6,4,tower+5,-5)
    make('block',x,tower+.33,u,1.3,.67,1.3,0xff3929,true,null,true)
    lights.push({x,y:tower+.73,z:u,beacon:true})
    for(let j=-8;j<=8;j++)if(j){
     bar(V(x,tower-4-Math.abs(j)*1.3,u),V(x+j*16,36,z+13.3*t),.25,0xffd6ab,true,.25,true)
    }
   }
   make('block',x,z===0?102:81,z,4.8,5,32,0xdbd0c0,false,null,true)
   addBox(x,z,5,32,5,z===0?99.5:78.5)
   make('block',x,30,z,9,5,37,0x83889b,false,null,true)
   addBox(x,z,9,37,5,27.5)
  }
 }
 // The clear approach to each stand connects directly to the riverside boulevard.
 const pads=[]
 for(const [i,p] of stations.entries()){
  const s=Math.sign(p.x)
  make('block',p.x,.023,p.z,83,.042,68,0x515764,true)
  make('block',p.x,.06,p.z,53,.048,53,0x363e50,true)
  make('arc',p.x,.15,p.z,1,1,.13,0x79ffe1,true,Math.PI/2)
  for(let sign of [-1,1]){
   make('block',p.x+5*sign,.12,p.z,2.2,.07,19,0xe4ffff,true)
   for(let j=0;j<5;j++)make('block',p.x-s*(25+4*j),.11,p.z+sign*9,2,.035,.22,0x7cfff1,true)
  }
  make('block',p.x,.12,p.z,9,.07,2.4,0xe4ffff,true)
  for(let t=0;t<8;t++){
   const x=p.x+23*Math.sin(t*Math.PI/4),z=p.z+23*Math.cos(t*Math.PI/4)
   make('pole',x,.19,z,.58,.34,.58,0x89fff0,true)
  }
  make('block',p.x+66*s,5,p.z,34,10,88,0x3b445b)
  make('block',p.x+66*s,10.6,p.z,36,1.8,91,0xe6dece)
  make('block',p.x+48*s,7,p.z,1,3,88,0x5acabc)
  addBox(p.x+66*s,p.z,36,91,11.5)
  for(let j=-4;j<=4;j++)for(const t of [-1,1])tree(p.x+(18+j*12)*s,p.z+t*78)
  const b=new T.Mesh(new T.RingGeometry(19.2,20,50),new T.MeshBasicMaterial({transparent:true,opacity:.65,color:0x48f8cc,side:T.DoubleSide,depthWrite:false}))
  b.rotation.x=-Math.PI/2;b.position.set(p.x,.27,p.z);scene.add(b);pads.push(b)
 }
 // A few service boats on the river.
 for(let j=0;j<10;j++){
  const x=(j%2===0?1:-1)*(86+rnd()*32),z=-1675+j*362
  make('block',x,-2.08,z,10.2,2.8,38,0x223651,false,null,true)
  make('block',x,.53,z,9.8,2.7,31,0xffe7d6,false,null,true)
  make('block',x,.9,z,9.88,1.52,28,0x27506a,false,null,true)
  make('block',x,3.2,z+3,8.5,2.69,15,0xe3ddce,false,null,true)
  make('block',x,3.5,z+3,8.7,1.37,15.2,0x257591,false,null,true)
  addBox(x,z,10,38,7,-2.5)
 }
 const chunks=[],col=new T.Color()
 for(let g of groups.values()){
  const m=new T.InstancedMesh(prims[g.type],g.glow?plain:lit,g.m.length)
  g.m.forEach((x,i)=>{m.setMatrixAt(i,x);m.setColorAt(i,col.setHex(g.c[i]))})
  m.computeBoundingSphere();scene.add(m)
  if(g.glow||(g.type==='pole'&&g.clip))m.layers.enable(1)
  else if(!g.clip)m.layers.enable(2)
  if(g.clip)chunks.push(m)
 }
 groups.clear()
 surface(scene,blocks,uniforms)
 return (x,z,q,t,env)=>{
  const lit=env.lit
  plain.color.setRGB(.5+.5*lit,.51+.48*lit,.59+.4*lit)
  if(lit>.025)for(const point of lights){
   const r2=(point.x-x)**2+(point.z-z)**2
   if(r2>470*470)continue
   const attenuation=1-r2/(470*470)
   glow.add(point.x,point.y,point.z,point.beacon?11:(6.3+env.haze*5+Math.sqrt(r2)*.022),
    point.beacon?0xff2d36:0xffd290,lit*attenuation*(point.beacon?.98:.84))
  }
  glow.flush()
  for(const m of chunks){
   const c=m.boundingSphere.center,d2=(x-c.x)**2+(z-c.z)**2
   m.visible=d2<[690,940,1300][q]**2
   // Limit small reflected objects to nearby blocks.
   if(d2<465*465)m.layers.enable(2)
   else m.layers.disable(2)
  }
  for(const b of pads){b.scale.setScalar(1.02+.15*(t%2)/2);b.material.opacity=1-(t%2)/2}
 }
}
