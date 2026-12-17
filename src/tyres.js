import * as T from 'three'

const tau=Math.PI*2,atlases=new Map()
const channels=[.215,.4,.6,.785]

// Draw one unwrapped band. Keep surface normals and rubber luminance in
// one mipmapped texture. The letters follow the mould, not the camera.
function emboss(key,w,h,draw,track=false){
 if(atlases.has(key))return atlases.get(key)
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.fillStyle='#808080';c.fillRect(0,0,w,h)
 draw(c,w,h)
 const heights=c.getImageData(0,0,w,h).data
 const data=new Uint8ClampedArray(w*h*4)
 let seed=91731
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),row=w*4
  const l=x?i-4:track?i:i+row-4,r=x<w-1?i+4:track?i:i-row+4
  const t=y?i-row:track?i+row*(h-1):i,b=y<h-1?i+row:track?i-row*(h-1):i
  const a=(heights[l]-heights[r])*.009,d=(heights[t]-heights[b])*.009
  const n=127.5/Math.sqrt(1+a*a+d*d)
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  const grain=seed/4294967296-.5
  data[i]=127.5+a*n+grain*8
  data[i+1]=127.5+d*n+((seed&255)-128)*.028
  data[i+2]=127.5+n
  data[i+3]=heights[i]*.89+grain*14
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
 if(track){map.wrapT=T.RepeatWrapping;map.repeat.y=10}
 else map.wrapS=T.RepeatWrapping
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
 map.name=key;atlases.set(key,map)
 return map
}
function stamp(mark,series){
 return emboss(mark+' '+series,3072,128,(c,w,h)=>{
  const bar=(y,height,color)=>{c.fillStyle=color;c.fillRect(0,y,w,height)}
  bar(0,19,'#707070');bar(19,3,'#434343')
  bar(22,2,'#999');bar(95,33,'#505050')
  for(const j of [26,90,99,109,121]){
   bar(j,2,'#373737');bar(j+2,1.5,'#a7a7a7')
  }
  for(let i=0;i<80;i++){
   const x=i*w/80
   c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+3,9,x+10,17)
   c.lineWidth=2.2;c.strokeStyle='#404040';c.stroke()
   if(i%10===0){
    c.fillStyle='#bcbcbc'
    c.beginPath();c.moveTo(x-9,13);c.lineTo(x-4,3);c.lineTo(x+1,13);c.fill()
   }
  }
  function text(x,y,font,scale,value,color='#d1d1d1'){
   c.save();c.translate(x,y);c.scale(scale,1)
   c.font=font+' Arial';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
   c.fillText(value,0,0);c.restore()
  }
  // Circumferential bead lines, fine alternating ribs and raised size.
  for(let i=0;i<2;i++){
   const mid=w*(.125+i*.5)
   c.save();c.translate(mid,0)
   for(const sign of [-1,1]){
    for(let j=0;j<30;j++){
     const x=sign*(250+4*j)
     c.strokeStyle='#585858';c.lineWidth=1.7
     c.beginPath();c.moveTo(x,32);c.lineTo(x-11,84);c.stroke()
    }
    c.fillStyle='#999'
    for(let j=0;j<3;j++){
     const x=sign*(223+8*j)
     c.beginPath();c.moveTo(x+12,39);c.lineTo(x+17,39);c.lineTo(x+5,77);c.lineTo(x,77);c.fill()
    }
   }
   const offroad=series==='A/T'
   if(i)text(0,61,'italic 900 46px',1.47,'PUJIANG')
   else text(0,61,'bold 36px',1.17,mark.split('   ')[0].replace(' / ','/'))
   text(517,51,'bold 23px',1.17,offroad?'ALL TERRAIN':series)
   text(517,74,'bold 14px',1.18,'R A D I A L    T U B E L E S S','#a8a8a8')
   text(774,63,'bold 18px',1.04,'OUTSIDE')
   c.strokeStyle='#a0a0a0';c.lineWidth=2.3;c.beginPath();c.roundRect(707,41,134,40,18);c.stroke()
   for(const [j,line] of ['STEEL BELTED','POLYESTER  /  NYLON'].entries())
    text(1020,52+j*20,'bold 15px',1.16,line,'#ababab')
   c.restore()
  }
 })
}
function tread(track){
 return emboss(track?'RS track':'Touring',384,384,(c,w,h)=>{
  for(const u of channels){
   const x=u*w
   c.fillStyle='#333';c.fillRect(x-6,0,12,h)
   c.fillStyle='#161616';c.fillRect(x-3.9,0,7.8,h)
  }
  const line=(shape,d=4)=>{
   const path=new Path2D(shape)
   c.strokeStyle='#505050';c.lineWidth=d+2;c.stroke(path)
   c.strokeStyle='#1f1f1f';c.lineWidth=d;c.stroke(path)
  }
  for(let j=-1;j<=8;j++){
   c.save();c.translate(0,h*j/8)
   const offset=j%2?3:0
   c.translate(0,offset)
   line('M-3 4 Q43 41 83 44 M301 38 Q349 26 386 0',5)
   if(track){
    line('M83 12 Q133 26 143 42 M301 19 L258 32 L244 46',3.7)
    line('M159 16 L196 26 L209 42',2.6)
   }else{
    line('M83 15 L122 26 L140 44 L153 46 M301 17 L252 27 L244 39 L230 43',3.6)
    line('M153 18 L187 21 L208 36 L230 40',3)
    line('M2 29 Q49 62 69 65 M318 56 L387 23 M87 40 L108 46 L124 60 M296 42 L262 51',1.7)
   }
   c.restore()
  }
 },true)
}

// At the road, let a short part of the tread flatten while the lower
// sidewall bows out a little. Project vertical into the spinning wheel
// plane. Mirroring the car for the studio floor also reverses vertical.
function rubber(map,radius=0){
 const mat=new T.MeshStandardMaterial({
  side:T.DoubleSide,map,normalMap:map,normalScale:new T.Vector2(.8,.8),
  color:0x38393c,roughness:.796,envMapIntensity:.59
 })
 mat.name=map.name
 mat.customProgramCacheKey=()=>radius?'road rubber':'spare rubber'
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
   'diffuseColor.rgb*=texture2D(map,vMapUv).aaa;')
  if(!radius)return
  s.uniforms.tyreRadius={value:radius}
  s.vertexShader='uniform float tyreRadius;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float flipTyre=sign(dot(cross(modelMatrix[0].xyz,modelMatrix[1].xyz),modelMatrix[2].xyz));
   vec2 vertical=vec2(modelMatrix[1].y,modelMatrix[2].y);
   vec2 down=-flipTyre*vertical/max(.001,length(vertical));
   float unitR=length(position.yz)/tyreRadius;
   float above=1.-dot(down,normalize(position.yz));
   float load=1.-smoothstep(.032,.175,above);
   float transition=clamp((above-.008)/.024,0.,1.);
   float press=max(0.,min(above,.008))+.024*transition*(1.-.5*transition);
   transformed.yz+=down*press*tyreRadius*load*smoothstep(.735,.985,unitR);
   transformed.x+=sign(position.x)*load*.0032*smoothstep(.776,.847,unitR)*(1.-smoothstep(.897,.986,unitR));
  `)
 }
 return mat
}

// Keep a duplicated UV seam but average its normals around the join.
function band(parent,loft,steps,mat,point,profile,coord,name){
 const n=96,count=profile.length
 const mesh=loft(parent,mat,steps(n,0,tau,a=>profile.map(([x,r])=>point(x,r,a))))
 const uv=[],g=mesh.geometry,normal=g.attributes.normal
 for(let j=0;j<=n;j++)for(const [x,r] of profile)uv.push(...coord(x,r,j/n))
 for(let col=0;col<count;col++){
  const last=n*count+col
  const avg=new T.Vector3().fromBufferAttribute(normal,col)
   .add(new T.Vector3().fromBufferAttribute(normal,last)).normalize()
  for(const index of [col,last])normal.setXYZ(index,avg.x,avg.y,avg.z)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.name=name
 return mesh
}
function letterBand(hub,loft,steps,point,rings,mark,series,r){
 const outer=rings[0][1],depth=outer-rings.at(-1)[1]
 return band(hub,loft,steps,rubber(stamp(mark,series),r),point,rings,
  (x,r,t)=>[.625-t,(outer-r)/depth],'tyre wall')
}
export function roadTyre(hub,{loft,steps},polar,h,r,edge,mark,style){
 const sport=style==='f8'||style==='gt3'||style==='gt'
 const series=sport?'RS • CUP':style==='drift'?'RS • SPORT':'EV • TOURING'
 const profile=[[-h+.01,edge*.96],[-h,edge+.029],[-h-.002,r-.044],[-h+.006,r-.017],[-h+.018,r-.005],[-h+.032,r-.001]]
 for(const u of channels){
  const x=(u*2-1)*h
  profile.push([x-.0056,r],[x-.004,r-.0009],[x-.0029,r-.0074],[x+.0029,r-.0074],[x+.004,r-.0009],[x+.0056,r])
 }
 const shoulder=[h-.003,r-.019]
 profile.push([h-.028,r-.001],[h-.019,r-.003],[h-.012,r-.007],[h-.007,r-.012],shoulder)
 band(hub,loft,steps,rubber(tread(sport),r),polar,profile,(x,y,t)=>[(x/h+1)*.5,t],'tyre tread')
 const depth=r-.019-edge,wall=(v,x)=>[h+x,edge+depth*v]
 letterBand(hub,loft,steps,polar,[shoulder,wall(.87,.0005),wall(.754,.0029),wall(.59,.0046),wall(.4,.005),
  wall(.29,.0047),wall(.20,.0037),wall(.134,.0034),wall(.075,.0048),wall(.04,.004),wall(.017,.0013),wall(-.022,-.004)],
  mark,series,r)
}
export function truckWall(hub,{loft,steps}){
 letterBand(hub,loft,steps,(z,r,a)=>[-r*Math.sin(a),r*Math.cos(a),z],
  [[.152,.389],[.156,.367],[.158,.341],[.1575,.322],[.154,.293],[.153,.274]],
  '285 / 70 R19','A/T',0)
}
