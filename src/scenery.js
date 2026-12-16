import * as T from 'three'
import {atmosphere,headlights,reflection} from './lighting.js'

// Small repeating props share one draw per primitive type and finish.
export function batch(parent){
 const shapes=new Map(),tmp=new T.Object3D(),up=new T.Vector3(0,1,0)
 const solid=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial()
 function add(type,x,y,z,w,h,d,color,ry=0,glow=false,rz=0,rx=0){
  const key=type+Number(glow)
  if(!shapes.has(key))shapes.set(key,{type,glow,list:[]})
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d)
  if(typeof ry==='number')tmp.rotation.set(rx,ry,rz,'YXZ')
  else tmp.quaternion.copy(ry)
  tmp.updateMatrix()
  shapes.get(key).list.push([tmp.matrix.clone(),new T.Color(color)])
 }
 const box=(...args)=>add('box',...args)
 const post=(x,y,z,r,h,color,glow=false)=>add('pole',x,y,z,2*r,h,2*r,color,0,glow)
 function rod(a,b,d,color,glow=false){
  const v=new T.Vector3(...a),dir=new T.Vector3(...b).sub(v)
  const size=dir.length();v.addScaledVector(dir,.5)
  add('pole',v.x,v.y,v.z,d,size,d,color,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),glow)
 }
 function bake(){
  for(const {type,glow,list} of shapes.values()){
   const g=type==='box'?new T.BoxGeometry():type==='pole'?new T.CylinderGeometry(.5,.5,1,8):
    type==='cone'?new T.ConeGeometry(.5,1,8):type==='jet'?new T.SphereGeometry(.5,18,10):new T.DodecahedronGeometry(.5)
   const obj=new T.InstancedMesh(g,glow?bright:solid,list.length)
   list.forEach(([matrix,color],i)=>{obj.setMatrixAt(i,matrix);obj.setColorAt(i,color)})
   obj.computeBoundingSphere();obj.layers.enable(1);parent.add(obj)
  }
  shapes.clear()
 }
 return {box,post,rod,add,bake}
}

// Signs are rendered from vectors and fonts once, then reused along the road.
const signs=new Map()
export function sign(parent,x,y,z,width,height,heading,text,bg='#183047',fg='#ffffff',size=66){
 const id=[text,bg,fg,size,width/height].join('/')
 let material=signs.get(id)
 if(!material){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const w=canvas.width=Math.min(2048,Math.round(176*width/height)),h=canvas.height=176
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='italic 900 '+size+'px Arial,"Microsoft YaHei UI",sans-serif'
  ctx.fillText(text,w*.5,h*.54,w*.93)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  material=new T.MeshBasicMaterial({map})
  signs.set(id,material)
 }
 const panel=new T.Mesh(new T.PlaneGeometry(width,height),material)
 panel.position.set(x,y,z);panel.rotation.y=heading
 panel.layers.enable(1);parent.add(panel)
 return panel
}
export function strip(parent,rows,material){
 const coords=[],uv=[],indices=[]
 const cols=rows[0].length
 for(let i=0;i<rows.length;i++)for(let j=0;j<cols;j++){
  const [x,y,z,u=0,v=0]=rows[i][j]
  coords.push(x,y,z);uv.push(u,v)
  const k=i*cols+j
  if(i&&j)indices.push(k-cols-1,k-1,k,k-cols-1,k,k-cols)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,material);parent.add(mesh)
 if(!material.transparent)mesh.layers.enable(2)
 return mesh
}
// The road UVs are metres across the lane and along its centreline. This
// keeps islands, bridges, access roads and the race surface visually aligned.
export function pavement(uniforms,style=0){
 return new T.ShaderMaterial({
  uniforms,defines:{ROAD_STYLE:style},side:T.DoubleSide,
  vertexShader:`varying vec2 lane;varying vec3 w;
   void main(){
    lane=uv;w=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
   }`,
  fragmentShader:`
   varying vec2 lane;varying vec3 w;
   ${atmosphere}
   ${headlights}
   ${reflection}
   float rnd(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.3);return fract((p.x+p.y)*p.z);}
   float noise(vec2 v){
    vec2 f=fract(v),q=floor(v);f=f*f*(3.-2.*f);
    return mix(mix(rnd(q),rnd(q+vec2(1,0)),f.x),mix(rnd(q+vec2(0,1)),rnd(q+vec2(1)),f.x),f.y);
   }
   float line(float d,float r){float w=clamp(fwidth(d),.012,.42);return 1.-smoothstep(r-w*.32,r+w*.72,abs(d));}
   void main(){
    float a=abs(lane.x),s=lane.y,dist=distance(cameraPosition,w);
    float v=(noise(w.xz*.22)-.5)*.051+(rnd(floor(w.xz*36.))-.5)*.12*(1.-smoothstep(15.,73.,dist))+(noise(w.xz*1.5)-.5)*.048;
    vec3 col=vec3(.237,.25,.281);
    float paint=0.;
    #if ROAD_STYLE == 1
     col+=.033*step(.54,fract(lane.x*.61+noise(vec2(s*.02,0.))*.71));
     col-=.041*exp(-pow(abs(a-3.4)*.73,2.));
     col-=.045*(1.-smoothstep(11.,115.,dist))*step(.8,noise(vec2(lane.x*6.,s*.031)));
     col=mix(col,vec3(.86,.884,.918),line(a-11.39,.139));
     if(a>11.62){
      vec3 curb=mix(vec3(.93,.94,.97),vec3(.87,.119,.147),step(.5,fract(s/6.4)));
      col=a<13.34?curb:mix(vec3(.075,.518,.456),vec3(.14,.184,.216),smoothstep(14.,14.2,a));
      col+=.09*line(a-14.33,.109);
     }
     if(s<1.6&&a<11.63)col=mix(vec3(.92),vec3(.07),mod(floor(s/.8)+floor(lane.x/.8),2.));
     paint=smoothstep(.4,.8,col.r);
    #else
     float len=1.-smoothstep(130.,290.,dist);
     float mark=max(line(a-11.92,.1),line(a-6.,.095)*step(4.,mod(s,9.)));
     col=mix(col,vec3(.95,.93,.88),mark*len);
     col=mix(col,vec3(1.,.71,.21),line(a-.19,.078)*len);
     paint=smoothstep(.4,.8,col.r);
    #endif
    float lamp=exp(-pow(abs(a-10.)*.079,2.)-pow(abs(mod(s,52.)-26.)*.077,2.));
    float beam=beamAt(w);
    vec3 stripe=vec3(.85,.916,1.)*lamp;
    col=(col+v)*mix(vec3(1.-.16*uCloud),vec3(.303,.39,.57),uNight);
    col+=uLit*(.245*stripe+vec3(.124)*paint)+vec3(.56,.62,.73)*beam;
    if(uWet>.002&&dist<430.){
     float fres=1.-smoothstep(.02,.84,abs(w.y-cameraPosition.y)/max(.1,dist));
     float film=noise(w.xz*.31);
     vec3 refl=uFog;
     if(uReflect>.5)refl=reflectedColor(w,(film-.5)*vec2(.008,.024));
     col=mix(col,refl,uWet*(.26+.4*fres)*(.55+.45*film)*(1.-smoothstep(190.,430.,dist))*(1.-.42*paint));
    }
    #if ROAD_STYLE == 2
     float tunnel=1.-smoothstep(600.,630.,abs(w.x));
     col=mix(col,vec3(.219,.253,.29)+v+vec3(.048,.052,.069)*cos(w.x*.261799)+vec3(.57)*paint+vec3(.55,.67,.79)*beam,tunnel);
    #endif
    gl_FragColor=vec4(mix(col,uFog,fogMix(dist)),1.);
   }`
 })
}
export function flatRoad(parent,material,x,z,tx,tz,width=25,y=.029){
 const length=Math.hypot(tx-x,tz-z),nx=(z-tz)/length,nz=(tx-x)/length
 return strip(parent,[[x,z,0],[tx,tz,length]].map(([u,v,s])=>[-width/2,width/2].map(r=>[u+r*nx,y,v+r*nz,r,s])),material)
}
