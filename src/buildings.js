import * as THREE from 'three';
import {atmosphere,headlights} from './lighting.js';

// All districts share a facade atlas and a single shader. The geometry is
// split by neighborhood and detail tier, never by individual window.
const PI = Math.PI, TAU = 2*PI, sin = Math.sin, cos = Math.cos;
const W = 0xffffff, STONE = 0xe6dccb, CAP = 0x797c85, GLINT = 0xffd89e;
const PLAIN = -1, LAMP = -2, METAL = -3, RUBY = -4;
function randomSource(seed) {
  return () => ((seed = Math.imul(seed,1664525) + 1013904223 | 0) >>> 0) / 4294967296;
}
function facadeAtlas() {
  const rnd = randomSource(24404);
  const a = document.createElement('canvas');
  a.width = a.height = 2048;
  const c = a.getContext('2d',{alpha:false});
  // A separate emission atlas keeps stonework dark when windows light up.
  const mask=document.createElement('canvas')
  mask.width=mask.height=2048
  const bulbs=mask.getContext('2d',{alpha:false})
  function room(tile,x,y,w,h,color){
    x+=512*(tile%4);y+=512*Math.floor(tile/4)
    bulbs.fillStyle=color;bulbs.fillRect(x,y,w,h)
    bulbs.fillStyle='#100c268c'
    bulbs.fillRect(x+w*.48,y,1.4,h);bulbs.fillRect(x,y+h*.79,w,h*.22)
    bulbs.fillStyle='#fff6c38f';bulbs.fillRect(x,y+1,w,1.5)
  }
  function fill(x,y,w,h,col) {
    c.fillStyle = col;
    c.fillRect(x,y,w,h);
  }
  function gradient(h,colors) {
    const g=c.createLinearGradient(0,0,0,h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function tile(n,base) {
    c.restore();
    c.save();
    c.translate(512*(n%4),512*Math.floor(n/4));
    c.beginPath(); c.rect(0,0,512,512); c.clip();
    fill(0,0,512,512,base);
  }
  function circle(x,y,r,clr) {
    c.fillStyle=clr;c.beginPath(); c.arc(x,y,r,0,TAU);c.fill();
  }
  c.save();
  const lit = ['#ffb978','#ffdda3','#fff0cc','#efac66','#e2f6ff','#ffdb96'];
  const glass=['#324366','#476088','#364663','#243751','#3e5068','#56759b'];
  const pick=arr=>arr[Math.floor(rnd()*arr.length)];
  // 16x16 panes. Bright windows have blinds, curtains and fluorescent strips.
  for (let n=0;n<4;n++) {
    tile(n,['#8297a7','#1f2f41','#e9e4d9','#cfd0d3'][n]);
    for (let y=0;y<512;y+=32) {
      const occ = rnd()**2;
      if (n===2) fill(0,y+30,512,2,'#978787');
      if (n===3) fill(0,y,512,5,'#888792');
      for (let x=0;x<512;x+=32) {
        const on=rnd() < (.03 + occ * (n===1?.72:.35));
        const l=x+[1,1,5,1][n], t=y+[1,3,5,5][n];
        const w=[30,31,22,31][n], h=[29,24,19,22][n];
        fill(l,t,w,h,on?pick(lit):pick(glass));
        if(on||((x*13+y*3+n*11)%37)<4){
          const color=['#ffaf5f','#ffe5b4','#ffd396','#87c3ff','#fff4db','#87e2ff']
          room(n,l,t,w,h,color[((x/32|0)+(y/32|0)*7+n*3)%6])
        }
        fill(l,t,w,3,'#151c3477');
        if (rnd()<.33) fill(l+1,t+3,w-2,Math.round(2+rnd()*10),on?'#80504266':'#b9c4dc38');
        if (on) {
          fill(l+1,t+3,w-3,1,'#ffffe3');
          fill(l,t+h-5,Math.ceil(w*rnd()),5,'#99583599');
        }
        fill(l+w*.47,t,1,h,'#131f3099');
        if(n===2) {
          fill(l-2,t+h,w+4,2,'#fff8e8');
          fill(l-2,t+h+2,w+4,2,'#534f5466');
          if(rnd()<.45) fill(l-4,t+1,6,20,'#d2c5ab');
        }
        if(n===3 && (x/32)%4===0) fill(l,t,4,h,'#b7bbc5');
        if(n===1) fill(l,t+h,w,1,'#808a99');
      }
    }
  }
  // Hand-drawn masonry, arched shopping arcade and stone window surrounds.
  for(const n of [4,5]) {
    tile(n,'#efe4d1');
    for(let y=0;y<512;y+=8) {
      fill(0,y,512,1,'#5a4b3d42');
      for(let x=(y/8%2)*16;x<512;x+=32)fill(x,y,1,8,'#5a4b3d24');
    }
    for(let y=0;y<512;y+=128)for(let x=0;x<512;x+=128) {
      c.save(); c.translate(x,y);
      const on=rnd()<(n===5?.45:.85);
      fill(0,0,128,3,'#6c615a');
      fill(0,3,128,7,'#83746477');
      fill(0,124,128,4,'#fff4db');
      if(n===4) {
        for(const [r,col] of [[54,'#b3a18d'],[51,'#fff5e2'],[43,'#706054']]) {
          circle(64,65,r,col); fill(64-r,65,r*2,63,col);
        }
        c.fillStyle='#fff2d6'; c.beginPath();c.moveTo(54,6);c.lineTo(74,6);c.lineTo(70,27);c.lineTo(58,27);c.fill();
        c.beginPath(); c.arc(64,65,39,PI,TAU); c.lineTo(103,128);c.lineTo(25,128);c.closePath();c.clip();
        if(on)room(n,x+26,y+63,77,54,'#ffb84b')
        fill(24,24,80,104,on?'#ffd084':'#344052');
        fill(24,26,80,37,'#523f4588');
        for(let i=0;i<9;i++){
          c.strokeStyle='#393444'; c.lineWidth=2;c.beginPath();c.moveTo(64,65);c.lineTo(64+41*cos(i*PI/8),65-41*sin(i*PI/8));c.stroke();
        }
        fill(24,62,80,6,'#343441');
        fill(24,78,80,37,'#654b503a');
        for(let dx=26;dx<106;dx+=18) fill(dx,66,4,62,'#343441');
        fill(20,120,88,8,'#57474f');
      } else {
        fill(25,22,78,95,'#fff6e2'); fill(29,25,70,90,'#8f8077');
        if(on)room(n,x+34,y+29,60,82,'#ffb454')
        fill(34,29,60,82,on?pick(lit):pick(glass));
        fill(34,28,60,15,'#51495c88');
        fill(34,54,60,4,'#514956'); fill(62,25,4,88,'#514956');
        for(let i=0;i<2;i++){
          fill(14+i*91,12,10,110,'#fff4d8');
          fill(24+i*91,10,4,115,'#9d8a71');
        }
        fill(10,16,108,7,'#897766');fill(5,11,118,6,'#fff4d8');
        fill(21,115,86,4,'#fff8e6');fill(19,119,92,4,'#afa199');
      }
      c.restore();
    }
  }
  tile(6,'#302f40');
  const shops=['临江茶室    ·    TEA','N° 47    COFFEE','滨江书店    BOOKS','翎    ·    AIR'];
  for(let i=0;i<4;i++) {
    const y=i*128;
    fill(0,y+6,512,28,['#174344','#8a4239','#3a3c50','#303e54'][i]);
    fill(0,y+34,512,3,'#ffe0a5');
    c.font='bold 20px sans-serif';c.textAlign='center';c.fillStyle='#fff3ce';
    c.fillText(shops[i],256,y+27);
    for(let j=0;j<12;j++){
      const x=42*j+6;
      fill(x,y+40,39,83,j%7!==1?'#70575b':'#484958');
      fill(x,y+41,39,7,'#ffce83'); fill(x+3,y+52,35,52,'#c1845d');
      if(j===5||j===6) {
        fill(x,y+40,39,82,'#5f5055');fill(x+4,y+44,31,72,'#e6ad6f');
        fill(x+5,y+47,29,54,'#8e6557');
        fill(x+(j===5?28:9),y+68,1,19,'#fff0c3');
      }else{
        for(let k=0;k<5;k++)fill(x+8*rnd(),y+53+11*k,33,4,'#5e4545');
      }
    }
    fill(0,y+119,512,4,'#151a31');
  }
  tile(7,'#9c9ca6');
  for(let y=0;y<512;y+=64)for(let x=0;x<512;x+=64){
    fill(x,y,62,62,pick(['#a6a4a6','#b2afb0','#adadb3','#b3b1b1']));
    fill(x,y+1,63,2,'#c8c3be');
  }
  const brands=['浦江国际   ·   PUJIANG','凌云航空    SKYLINE','风 向   /   METRO'];
  for(let i=0;i<3;i++){
    tile(i+8,['#172d46','#35263c','#1b3943'][i]);
    c.save();c.scale(1,4);
    fill(0,21,512,4,['#ffa36a','#50dcff','#ffe6b2'][i]);
    c.font='bold 38px sans-serif';c.fillStyle='#fff2d1';
    c.fillText(brands[i],256,83,462);
    c.restore();
  }
  tile(11,'#dbcbb4');
  ['#5d5757','#ffd89a','#493838','#ffecbf'].forEach((color,i)=>circle(256,256,247-10*i,color));
  for(let i=0;i<60;i++){
    c.save(); c.translate(256,256);c.rotate(i*PI/30);
    const w = i%5===0?14:5; fill(-w/2,157+(14-w)*4,w,53-(14-w)*4,'#40363a');c.restore();
  }
  circle(256,256,17,'#262537');
  tile(12,'#264148');
  for(const [r,col] of [[245,'#70f2f0'],[235,'#356064'],[196,'#f7f2d9'],[184,'#43656a']])circle(256,256,r,col);
  fill(169,131,36,250,'#ffed9e');fill(307,131,36,250,'#ffed9e');fill(169,237,174,38,'#ffed9e');
  tile(13,'#709064');
  for(let i=0;i<2048;i++) fill(rnd()*512,rnd()*512,2+rnd()*7,2+rnd()*7,rnd()<.5?'#3632241b':'#ffffa82b');
  tile(14,'#b4aba0');
  for(let x=0;x<512;x+=32)for(let y=0;y<512;y+=32)
    fill(x,y,31,31,pick(['#e2d9cb','#dbcfc4','#ded4c8']));
  tile(15,gradient(512,['#57689c','#8695b8','#ffe0b0','#967f87','#4d5e7b']));
  for(let i=0;i<90;i++){
    const x=rnd()*512,y=295-rnd()**3*135,w=5+Math.floor(rnd()*26);
    fill(x,y,w,512-y,pick(['#435275','#4d5974','#4d5571','#706077']));
    for(let j=2;j<w;j+=4)for(let k=2;k<100;k+=5)if(rnd()<.25)fill(x+j,y+k,2,2,'#fecb89');
  }
  c.restore();
  const map = new THREE.CanvasTexture(a);
  map.anisotropy = 2;
  const rooms=new THREE.CanvasTexture(mask)
  rooms.anisotropy=2
  return {atlas:{value:map},rooms:{value:rooms}}
}

function cityMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    fog:true,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...uniforms,...facadeAtlas()},
    vertexShader:`
      #include <fog_pars_vertex>
      attribute vec4 paint;
      varying vec4 surface;
      varying vec2 coords;
      varying vec3 norm;
      varying vec3 at;
      void main() {
        at=position;
        norm=normal;
        surface=paint;
        coords=uv;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        // Keep paving and rooftop markings distinct at long sightlines.
        if(position.y>.02&&position.y<.14)
          gl_Position.z -= gl_Position.w*floor(position.y*42.)*.00000021;
        if(paint.a==12.) gl_Position.z -= gl_Position.w*.0000004;
        #include <fog_vertex>
      }
    `,
    fragmentShader:`
      #include <common>
      #include <fog_pars_fragment>
      varying vec4 surface;
      varying vec2 coords;
      varying vec3 norm;
      varying vec3 at;
      ${atmosphere}
      ${headlights}
      uniform float uHour;
      uniform sampler2D atlas,rooms;
      vec3 sampleTile(float id,vec2 st) {
        vec2 cell=vec2(mod(id,4.),3.-floor(id*.25));
        vec2 u=(cell+fract(st)*.994+.003)*.25;
        return textureGrad(atlas,u,clamp(dFdx(st)*.25,-.008,.008),clamp(dFdy(st)*.25,-.008,.008)).rgb;
      }
      void main(){
        float id=floor(surface.a+.5);
        vec3 tex=id<0.?vec3(1.):sampleTile(id,coords);
        vec3 n=normalize(norm);
        float nd=dot(n,uSun);
        vec3 ambient=vec3(.72,.74,.845) + vec3(.03,.055,.07)*n.x + vec3(.075)*n.y;
        vec3 shade=ambient*(1.-uCloud*.22)+mix(vec3(.41,.416,.426),vec3(.49,.34,.14),uDusk)*max(0.,nd)*uSunlight;
        shade=mix(shade,vec3(.148,.207,.333)+.06*n.x+.06*n.y,uNight);
        vec3 col=tex*surface.rgb*shade;
        bool east=at.x>250.&&at.x<1035.&&at.z< -490.&&at.z> -1190.;
        bool pearl=at.x>312.&&at.x<440.&&abs(at.z+600.)<62.;
        if(id==0.||id==1.||id==-3.||id==-4.) {
          vec3 ray=normalize(at-cameraPosition);
          vec3 reflected=reflect(ray,n);
          vec2 skyUV=vec2(.48+.44*dot(reflected,vec3(n.z,0.,-n.x)),clamp(.45+reflected.y*.52+at.y*.00048,.045,.995));
          vec3 sky=sampleTile(15.,skyUV);
          sky=mix(sky,sky*vec3(.21,.34,.61),uNight);
          sky*=1.-uCloud*.33;
          float shine=max(0.,dot(reflected,uSun));
          float fres=pow(max(0.,1.-abs(dot(ray,n))),3.);
          vec3 spec=vec3(1.,.77,.5)*(pow(shine,13.)*.38 + pow(shine,160.)*.78)*uSunlight;
          float blendAmt=id<0.?.37:.49;
          vec3 reflection=sky*surface.rgb+spec;
          if(id==-4.) {
            col=col*.8+sky*vec3(.35,.13,.19)+spec;
            col+=vec3(.1,.18,.32)*fres;
          }else{
            col=mix(col,reflection,blendAmt+fres*.27);
          }
        }
        if(id>=0.&&id<6.) {
          float lum=smoothstep(.61,.88,tex.r)*smoothstep(.12,.34,tex.r-tex.b);
          if(id<1.5) lum=max(lum,smoothstep(.71,.9,tex.g));
          col=mix(col,tex*1.06,lum*.95*(1.-uNight)*(.22+.78*uDusk));
          if(uLit>.005){
            vec2 tile=vec2(mod(id,4.),3.-floor(id*.25));
            vec3 window=textureGrad(rooms,(tile+fract(coords)*.994+.003)*.25,clamp(dFdx(coords)*.25,-.008,.008),clamp(dFdy(coords)*.25,-.008,.008)).rgb;
            col+=window*uLit*mix(.65,1.18,tex.r);
          }
        }
        if(id==6.)col+=uLit*(vec3(.19,.11,.042)*tex.r+tex*vec3(.92,.87,.71))*smoothstep(.24,.7,tex.r);
        if(id==-2.||(id>=8.&&id<=12.))col=tex*surface.rgb;
        // The Bund gets amber uplights. Across the river, bands of coloured
        // light climb the observation decks and wrap the glass crowns.
        if(uLit>.005){
          if(at.x< -278.&&at.x> -380.&&at.y>1.&&abs(n.y)<.9){
            float foot=exp(-mod(at.y,8.)*.31);
            float beam=pow(.5+.5*cos(at.z*.625+at.x*.12),3.);
            col+=tex*vec3(.66,.412,.168)*(.35+foot+.37*beam)*uLit;
          }
          if(pearl&&at.y>11.){
            vec3 neon=mix(vec3(1.,.12,.426),vec3(.26,.668,1.),.5+.5*sin(at.y*.025-uTime*.53));
            float ring=.76+.24*sin(at.y*1.97+uTime*.49);
            if(id==-4.)col+=neon*(.89+.49*abs(n.y))*ring*uLit;
            if(id==-1.)col+=neon*.94*(.72+.25*n.x)*uLit;
            if(id==-2.)col=mix(col,vec3(1.,.87,.75),uLit*.76);
          }else if(east&&at.y>80.){
            float wave=pow(.5+.5*sin(at.y*.036-uTime*.57),3.);
            vec3 edge=mix(vec3(.13,.58,1.),vec3(.83,.267,1.),wave);
            if(id==-3.)col+=edge*.81*uLit;
            if(id==-2.&&at.x<720.)col=mix(col,edge+.3,uLit*.88);
            if(at.x>565.&&at.x<690.&&at.z< -780.&&at.z> -900.)col+=edge*uLit*.18*(.65+.35*wave);
          }
        }
        if(id==11.) {
          vec2 dial=coords-.5;
          for(int hand=0;hand<2;hand++){
            float a=uHour*(hand==0?.5235988:6.2831853);
            vec2 axis=vec2(sin(a),cos(a));
            float r=length(dial-axis*clamp(dot(dial,axis),-.045,hand==0?.264:.384));
            float aa=clamp(fwidth(r),.002,.036);
            col=mix(col,vec3(.18,.145,.17),1.-smoothstep(.016,.016+aa,r));
          }
        }
        float lamp=beamAt(at);
        col+=lamp*(.225+.539*tex*surface.rgb)*vec3(.715,.835,1.);
        gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #ifdef USE_FOG
         float farLight=1.-.28*uLit*(1.-uHaze)*(east?.95:.54);
         gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogMix(vFogDepth*farLight));
        #endif
      }
    `
  });
}

function batch() {return {vertices:[],indices:[]};}
function bake(b,material) {
  const geo = new THREE.BufferGeometry();
  const v=new THREE.InterleavedBuffer(new Float32Array(b.vertices),12);
  for(const [name,n,offset] of [['position',3,0],['normal',3,3],['uv',2,6],['paint',4,8]])
    geo.setAttribute(name,new THREE.InterleavedBufferAttribute(v,n,offset));
  geo.setIndex(b.indices);
  geo.computeBoundingSphere();
  return new THREE.Mesh(geo,material);
}
function face(b,a,p,q,r,id,color,u=1,v=1,du=0,dv=0,ao=1) {
  const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2];
  const X=r[0]-a[0],Y=r[1]-a[1],Z=r[2]-a[2];
  let nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
  let d=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
  if(!Number.isFinite(d))return;
  nx*=d;ny*=d;nz*=d;
  const vertices=b.vertices,i=vertices.length/12;
  const red=(color>>16)/255, green=((color>>8)&255)/255, blue=(color&255)/255;
  vertices.push(a[0],a[1],a[2],nx,ny,nz,du,dv,red*ao,green*ao,blue*ao,id,
    p[0],p[1],p[2],nx,ny,nz,du+u,dv,red*ao,green*ao,blue*ao,id,
    q[0],q[1],q[2],nx,ny,nz,du+u,dv+v,red,green,blue,id,
    r[0],r[1],r[2],nx,ny,nz,du,dv+v,red,green,blue,id);
  b.indices.push(i,i+1,i+2,i,i+2,i+3);
}
function square(x,z,w,d,y) {
  const x1=x-w*.5,x2=x+w*.5,z1=z-d*.5,z2=z+d*.5;
  return [[x1,y,z2],[x2,y,z2],[x2,y,z1],[x1,y,z1]];
}
function flat(b,x,z,w,d,y,color,id=PLAIN,repeat=1) {
  const p=square(x,z,w,d,y);
  face(b,p[0],p[1],p[2],p[3],id,color,repeat,repeat);
}
function box(b,x,z,w,d,y,h,color,id=PLAIN,roof=PLAIN,row=0) {
  const low=square(x,z,w,d,y),high=square(x,z,w,d,y+h);
  const wrap=id>=0&&id<=6;
  const tileH=id===6?.25:id===4?.25:id===5?Math.round(h/5)/4:Math.max(1,Math.round(h/4))/16;
  for(let i=0;i<4;i++){
    const j=(i+1)%4,length=i%2?d:w;
    const tileW=id===6?Math.max(1,Math.round(length/22)):
      id===4||id===5?Math.max(1,Math.round(length/5))/4:
      Math.max(1,Math.round(length/(id===2?3.9:3.2)))/16;
    face(b,low[i],low[j],high[j],high[i],id,color,wrap?tileW:1,wrap?tileH:1,0,id===6?row*.25:0,h>8?.8:.94);
  }
  if(roof!==null) {
    const c=roof===7?0xe1dfe1:color;
    face(b,high[0],high[1],high[2],high[3],roof,c,roof===7?w/28:1,roof===7?d/28:1);
  }
}
function panel(b,x,z,width,y,h,id,col,side=0) {
  const u=[1,0,-1,0][side]*width*.5, v=[0,-1,0,1][side]*width*.5;
  face(b,[x-u,y,z-v],[x+u,y,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v],id,col);
}
function band(b,lower,upper,id,col,u=1,v=1,offset=0) {
  const n=lower.length;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    face(b,lower[i],lower[j],upper[j],upper[i],id,col,u/n,v,u*i/n,offset);
  }
}
function poly(x,z,y,r,n=16,phase=0) {
  const ring=[];
  for(let i=0;i<n;i++)ring.push([x+r*sin(i*TAU/n+phase),y,z+r*cos(i*TAU/n+phase)]);
  return ring;
}
function cap(b,ring,col,id) {
  for(let i=1;i<ring.length-1;i++)face(b,ring[0],ring[i],ring[i+1],ring[i+1],id,col);
}
function pillar(b,x,z,y,h,r,col,id=PLAIN,topR=r,n=12) {
  const bottom=poly(x,z,y,r,n),top=poly(x,z,y+h,topR,n);
  band(b,bottom,top,id,col,r*.12,h*.016);
  if(topR>.01)cap(b,top,col,id<0?id:PLAIN);
}

function sphere(b,x,z,y,r,col,id=PLAIN,rows=10,n=24) {
  const lat=i=>poly(x,z,y+r*sin(i),Math.max(.01,r*cos(i)),n);
  let ring=lat(-PI*.5);
  for(let i=1;i<=rows;i++) {
    const next=lat(PI*(i/rows-.5));
    band(b,ring,next,id,col);
    ring=next;
  }
}

// A slender lattice tower with observation decks and glazed scarlet globes.
function pearl(b,x,z,solid) {
  pillar(b,x,z,0,7,59,W,0,46,28);
  pillar(b,x,z,7,.8,46,STONE,PLAIN,46,28);
  pillar(b,x,z,7.8,8,30,0xdee1ff,1,23,28);
  solid(x,z,90,90,8);
  for(let j=0;j<3;j++){
    const a=j*TAU/3;
    const p=x+sin(a)*7.2,q=z+cos(a)*7.2;
    const u=x+sin(a)*49,v=z+cos(a)*49;
    pillar(b,p,q,0,224,4.3,0xe8d7d5,PLAIN,3.7);
    band(b,poly(u,v,2,6,10),poly(p,q,74,4,10),PLAIN,0xf3d9d2);
    for(let f=0;f<4;f++){
      const h=10+f*17, k=(h-2)/72;
      solid(u+(p-u)*k,v+(q-v)*k,17,17,17,h-8);
    }
  }
  for(let j=0;j<5;j++){
    const a=j*TAU/5+.18,rad=13;
    const p=x+sin(a)*rad,q=z+cos(a)*rad;
    pillar(b,p,q,77,41,1.3,0xafa3b3);
    sphere(b,p,q,118,5.5,0xb95979,RUBY,6,14);
    pillar(b,p,q,117.5,1.5,5.6,GLINT,LAMP);
  }
  solid(x,z,24,24,225);
  pillar(b,x,z,215,68,4.8,0xe2cec1,PLAIN,3);
  solid(x,z,13,13,68,215);
  for(const [h,r] of [[80,24],[225,19],[278,9.5]]){
    solid(x,z,1.75*r,1.75*r,r*1.65,h-.82*r);
    sphere(b,x,z,h,r,0xc7456d,RUBY,16,32);
    pillar(b,x,z,h-.11*r,r*.22,r*1.04,0xb6c5e1,1,r*1.04,32);
    for(const k of [-1,1]) {
      pillar(b,x,z,h+k*.11*r-.65,1.3,r*1.07,0xffdfbc,LAMP,r*1.07,32);
      pillar(b,x,z,h+k*.5*r-.31,.62,r*.885,0xff9dac,LAMP,r*.885,32);
    }
    if(r>12) {
      pillar(b,x,z,h-r-1.7,2,r*.69,0xdbd6d6,PLAIN,r*.79,24);
      pillar(b,x,z,h+r-2,1.4,r*.63,0xd5c5c3,PLAIN,r*.68,24);
    }
  }
  pillar(b,x,z,183,3,13,0xf1d4c5);
  pillar(b,x,z,254,2,8,0xffd5d0,LAMP);
  for(let i=0;i<9;i++){
    pillar(b,x,z,284+i*8,8,3.5-.33*i,i%2?0xab264f:0xffe6d4,PLAIN,3.17-.33*i,8);
  }
  solid(x,z,5,5,72,284);
  sphere(b,x,z,356,1.3,0xff5265,LAMP,4,8);
}
function twistingTower(b,x,z,solid) {
  box(b,x,z,120,127,0,18,0xcddefa,0,7);
  solid(x,z,120,127,18);
  function shell(t,r=0) {
    const ring=[];
    for(let i=0;i<30;i++) {
      const a=i*TAU/30,angle=a+t*2.1;
      const radius=(48-17*t)*(1+cos(3*a)*.093)+r;
      ring.push([x+radius*sin(angle),18+t*456,z+radius*cos(angle)]);
    }
    return ring;
  }
  for(let j=0;j<10;j++){
    const d=88-j*3;
    solid(x,z,d,d,45.6,18+j*45.6);
  }
  for(let i=0;i<50;i++){
    const t=i/50;
    const lower=shell(t),upper=shell(t+.02);
    band(b,lower,upper,0,0xd5efff,5,2/16,i*2/16);
    if(i%5===4)band(b,shell(t+.016,.25),shell(t+.02,.25),METAL,0xcadfff);
    if(i%5===4)band(b,shell(t+.015,.35),shell(t+.016,.35),LAMP,0xbce9ff);
    for(const j of [0,10,20]){
      const a=shell(t,.24),d=shell(t+.02,.24);
      const bend=(ring,j)=>ring[j].map((p,k)=>p+(ring[j+1][k]-p)*.24);
      face(b,a[j],bend(a,j),bend(d,j),d[j],METAL,0xc1cdde);
    }
  }
  cap(b,shell(1),CAP,PLAIN);
  const crown=shell(1),top=crown.map(([u,y,v],i)=>[u,y+12+sin(i*TAU/30)*9,v]);
  band(b,crown,top,1,W,5,.35);
  band(b,top,top.map(([u,y,v])=>[u,y+.97,v]),LAMP,0xa1f9ff);
  cap(b,top,0x5f6e89,PLAIN);
  solid(x,z,56,56,15,474);
}
function tieredTower(b,x,z,solid){
  box(b,x,z,115,118,0,14,W,1,7);solid(x,z,115,118,14);
  let y=14;
  for(let i=0;i<14;i++) {
    const r=47-2.42*i, h=43-i*2.68;
    const layer=(k,y)=>poly(x,z,y,k,8,PI/8);
    const a=layer(r,y), d=layer(r,y+h-3);
    band(b,a,d,1,0xebeeff,5,(h-3)/64);
    for (let j=0;j<8;j++){
      const v=a[j],p=a[(j+1)%8];
      const corner=(frac,h)=>[v[0]+(p[0]-v[0])*frac+(v[0]-x)*.015,h,v[2]+(p[2]-v[2])*frac+(v[2]-z)*.015];
      face(b,corner(.03,y),corner(.12,y),corner(.12,y+h-3),corner(.03,y+h-3),METAL,STONE);
    }
    band(b,d,layer(r+1.6,y+h-.8),PLAIN,0xe0dcde);
    band(b,layer(r+1.6,y+h-.8),layer(r+1.7,y+h),LAMP,GLINT);
    cap(b,layer(r+1.7,y+h),CAP,PLAIN);
    solid(x,z,r*1.84,r*1.84,h,y);
    y+=h;
  }
  pillar(b,x,z,y,18,11,0xbddfff,1,7,8);
  pillar(b,x,z,y+18,13,8,0xe0d9d5,METAL,2.2,8);
  pillar(b,x,z,y+31,30,1.8,0xdcd4c5,PLAIN,.4);
  sphere(b,x,z,y+61,.9,0xff6970,LAMP,4,10);
  solid(x,z,12,12,60,y);
}
function skyGate(b,x,z,solid) {
  const a=square(x,z,111,88,0),d=square(x,z,81,35,365);
  band(b,a,d,0,0xc2e1fc,6,6);
  cap(b,d,CAP,PLAIN);
  for(let i=0;i<4;i++)solid(x,z,107-7*i,82-i*13,91.25,91.25*i);
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    const blend=(layer,k)=>layer[i].map((v,a)=>v+(layer[j][a]-v)*k);
    const shift=p=>[p[0]+Math.sign(p[0]-x)*.15,p[1],p[2]+Math.sign(p[2]-z)*.15];
    face(b,shift(a[i]),shift(blend(a,.05)),shift(blend(d,.05)),shift(d[i]),METAL,0xd0e1fb);
  }
  for(const sign of [-1,1]){
    const lo=square(x+sign*29,z,23,35,365);
    const hi=square(x+sign*33,z,12,25,419);
    band(b,lo,hi,0,0xd3edff,2,.82);
    solid(x+sign*31,z,18,30,54,365);
  }
  box(b,x,z,78,25,419,17,W,1,7);
  box(b,x,z,78.3,25.2,434,1.3,0x96efff,LAMP,null);
  solid(x,z,78,25,17,419);
}
function landingRoof(b,x,z,solid) {
  box(b,x,z,117,115,0,14,W,0,7);
  solid(x,z,117,115,14);
  box(b,x,z,74,74,14,119,0xd0e4ff,1,null);
  for(const i of [0,1,2,3]) {
    const a=square(x,z,74.25,74.25,17)[i];
    box(b,a[0],a[2],2,2,14,119,0x69e1eb,LAMP);
  }
  for(const h of [40,71,102,130])box(b,x,z,75,75,h,1.5,0xb8c7d5,METAL,null);
  box(b,x,z,76,76,133,2,0x8de4eb,LAMP,7);
  flat(b,x,z,58,58,135.09,W,12);
  for(let j=0;j<4;j++){
    const [a,,d]=square(x,z,71,71,135)[j];
    box(b,a,d,2,2,135,.5,0x7ffdf1,LAMP,LAMP);
  }
  solid(x,z,76,76,121,14);
}

const stoneTints = [0xe2e0db,0xfff1df,0xf8fffb,0xe6e9f1,0xe7c5ab,0xf8dace];
const officeTints = [0x99e3f5,0xffe9fd,0xffdfb4,0xb2cefd,0xece8e6,0x95afd7,0xc0efed];
function ordinary(b,near,x,z,w,d,h,style,rnd,solid) {
  const panelCol=style<2?officeTints:stoneTints;
  const col=panelCol[Math.floor(rnd()*panelCol.length)];
  const podium=h>80?14:6;
  const step=h>50?.75+rnd()*.2:1,bodyW=w*step,bodyD=d*step;
  const shadow=square(x,z,w+2,d+2,.082);
  const shift=Math.min(5,h*.14);
  const cast=shadow.map(([px,py,pz])=>[px-shift*.55,py,pz+shift]);
  face(b,cast[0],cast[1],shadow[2],shadow[3],PLAIN,0x877f8a);
  face(b,cast[0],shadow[3],shadow[3],cast[3],PLAIN,0x877f8a);
  face(b,cast[1],shadow[1],shadow[2],shadow[2],PLAIN,0x877f8a);
  box(b,x,z,w,d,0,6,W,6,7,Math.floor(rnd()*4));
  solid(x,z,w,d,podium);
  box(near,x,z,w+1.2,d+1.2,5.8,.35,CAP,PLAIN);
  if(h>70) {
    for(const s of [-1,1]) {
      box(near,x,z+s*(d*.5+.94),w*.52,2.7,4.7,.55,CAP);
      panel(near,x,z+s*(d*.5+2.32),w*.5,4.8,.26,LAMP,GLINT,s===1?0:2);
    }
  }
  if(podium>6)box(b,x,z,w-.4,d-.4,6,podium-6,col,3,7);
  box(b,x,z,bodyW,bodyD,podium,h-podium,col,style,7);
  solid(x,z,bodyW,bodyD,h-podium,podium);
  const lip=rnd()<.5?0xcccbc9:0x94949a;
  box(b,x,z,bodyW+.8,bodyD+.8,h-1.5,1.6,lip,PLAIN,7);
  if(style<2 && h>=52) {
    const accent=rnd()<.62?0xffcf89:0xb7e8f8;
    box(b,x,z,bodyW+1,bodyD+1,h-2.2,.6,accent,LAMP,null);
    if(rnd()<.52) {
      for(let s=-1;s<=1;s+=2){
        box(near,x+s*(bodyW*.5-.95),z,1.2,bodyD+.5,podium,h-podium-2,lip,METAL);
      }
    }
    if(rnd()<.6) {
      const logo=8+Math.floor(rnd()*3);
      panel(b,x,z+bodyD*.5+.21,bodyW*.67,h-10,6,logo,W);
      panel(b,x-bodyW*.5-.21,z,bodyD*.73,h-10,6,logo,W,3);
    }
    if(h>108 && rnd()<.33) {
      box(b,x,z,bodyW*.72,bodyD*.72,h,12,lip,1,7);
      band(b,square(x,z,bodyW*.76,bodyD*.76,h+12),square(x,z,bodyW*.55,bodyD*.55,h+21),METAL,lip);
      flat(b,x,z,bodyW*.55,bodyD*.55,h+21,CAP);
      solid(x,z,bodyW*.72,bodyD*.72,21,h);
      box(near,x,z,1,1,h+21,12,lip);
      box(near,x,z,1.2,1.2,h+33,1,0xff5353,LAMP,LAMP);
      return;
    }
  }
  const coreH=4+rnd()*5;
  box(b,x,z,bodyW*.41,bodyD*.27,h+.1,coreH,lip,PLAIN,7);
  solid(x,z,bodyW*.41,bodyD*.27,coreH+.1,h);
  for(let j=0;j<3;j++) {
    const ax=x+(j-1)*6,az=z+bodyD*.3;
    box(near,ax,az,5,4,h+.08,2,0xdad3d0);
    flat(near,ax,az,3.8,3.2,h+2.13,0x494751);
  }
}
function streetBlock(b,near,x,z,rnd,solid) {
  const business=x>0?Math.hypot(x-644,z+740):Math.hypot(x+895,z+210);
  const limit=(x>0?215:109)*Math.exp(-business*.00145)+55;
  const count = rnd()<.45?3:2;
  const mix=rnd()<.4;
  const swap=rnd()<.5;
  const rect=(i,j,n)=>{
    const dx=(i-.5)*90;
    const dz=((j+.5)/n-.5)*178;
    const w=84-rnd()*15,d=178/n-5-rnd()*14;
    const tall=x>0&&i===1&&j===0&&business<760;
    const h=18+Math.floor((rnd()**(tall?.58:1.75)*limit)/4)*4+(tall?32:0);
    const style=h>74?(rnd()*2|0):rnd()*4|0;
    ordinary(b,near,x+(swap?dz:dx),z+(swap?dx:dz),swap?d:w,swap?w:d,h,style,rnd,solid);
  };
  for(let i=0;i<2;i++){
    const n=i===1&&mix?1:count;
    for(let j=0;j<n;j++) rect(i,j,n);
  }
}
function bund(b,near,x,z,rnd,solid) {
  const hotel=x+51;
  const col=stoneTints[Math.floor(rnd()*stoneTints.length)];
  const height=23+Math.round(rnd()*3)*5;
  for(const side of [-1,1]) {
    const mid=z+side*50;
    ordinary(b,near,x-41,mid,83,71,22+Math.round(rnd()*8)*4,2,rnd,solid);
    box(b,hotel,mid,61,72,0,8,col,4);
    box(b,hotel,mid,61,72,8,height-8,col,5,7);
    solid(hotel,mid,61,72,height);
    for(const h of [7.6,height-5.6,height-.4]) {
      box(b,hotel,mid,62,73,h,.6,STONE);
      box(near,hotel,mid,62.6,73.3,h-.2,.22,GLINT,LAMP,null);
    }
    const row=hotel+30.4;
    for(let j=-3;j<=3;j++) {
      box(near,row,mid+j*10,1.5,1.3,8,height-13,STONE);
      box(near,row,mid+j*10,1.9,2,height-6.5,1,0xddcaba);
    }
    for (let j=0;j<3;j++) {
      const awningZ=mid+(j-1)*20.6;
      const col=z>0?0x752744:0x276059;
      band(near,square(row+1,awningZ,3.6,4.6,3.6),square(row+.1,awningZ,1,4.6,5.3),PLAIN,col);
      box(near,row+1,awningZ,3.6,4.6,3.25,.35,col);
      panel(near,row+2.85,awningZ,4.65,3.3,.11,LAMP,GLINT,1);
    }
    band(b,square(hotel,mid,60,71,height+.18),square(hotel,mid,52,60,height+4),METAL,0x648184);
    flat(b,hotel,mid,52,60,height+4,CAP,7);
    solid(hotel,mid,54,61,4,height);
  }
  box(b,hotel+1,z,69,31,0,9,col,4);
  box(b,hotel+1,z,67,30,9,height-5,col,5,7);
  const portico=hotel+37;
  for(let j=-3;j<=3;j++) {
    const cz=z+j*4.5;
    pillar(b,portico,cz,.1,16,.94,0xffeacc,PLAIN,.68,8);
    box(near,portico,cz,2.6,2.6,.1,1.7,STONE);
    box(near,portico,cz,2.4,2.4,15,1.4,STONE);
  }
  box(b,portico-1,z,7,33,16,2.5,STONE);
  panel(b,portico+2.6,z,23,16.15,2.05,8,W,1);
  solid(hotel+2,z,73,31,height+4);
  const towerX=hotel+17;
  if(z===120||z===-1080) {
    const start=height+4;
    box(b,towerX,z,20,20,start,21,0xf3dbbd,5);
    box(b,towerX,z,22,22,start+20,1.8,STONE);
    box(b,towerX,z,19,19,start+21.8,18,0xe2c8af,PLAIN);
    box(b,towerX,z,21,21,start+39.8,1.2,STONE);
    for(let i=0;i<4;i++) {
      const t=i*PI*.5;
      panel(b,towerX+9.65*sin(t),z+9.65*cos(t),14,start+23,14,11,W,i);
    }
    pillar(b,towerX,z,start+41,7,9,W,5,8,8);
    pillar(b,towerX,z,start+48,10,10,0x609494,METAL,3,8);
    pillar(b,towerX,z,start+58,9,2,0xe7bf77,METAL,.2,8);
    sphere(b,towerX,z,start+68,.7,GLINT,LAMP,4,8);
    solid(towerX,z,20,20,59,start);
  } else if(z===-120||rnd()<.5) {
    pillar(b,towerX,z,height+4,10,14,STONE,5,14,16);
    pillar(b,towerX,z,height+13,1.4,15,GLINT,LAMP);
    sphere(b,towerX,z,height+14,14,0x528c85,METAL,10,16);
    pillar(b,towerX,z,height+27,5,2.5,GLINT,PLAIN,1.5);
    solid(towerX,z,27,27,29,height+4);
  }
}
function park(b,near,x,z,rnd,solid) {
  flat(b,x,z,180,180,.093,W,13,9);
  flat(b,x,z,8,180,.11,W,14,2);
  flat(b,x,z,180,8,.12,W,14,2);
  pillar(b,x,z,.05,.5,33,STONE,PLAIN,33,24);
  pillar(b,x,z,.55,.16,30,0x5595b4,METAL,30,24);
  pillar(b,x,z,.72,3,6,CAP,METAL,3,8);
  pillar(b,x,z,3.72,12,2,0xc9a162,METAL,.05,6);
  solid(x,z,11,11,10);
  for(let i=0;i<35;i++) {
    const px=x+(rnd()<.5?1:-1)*(23+rnd()*59),pz=z+(rnd()<.5?1:-1)*(23+rnd()*59);
    const h=8+rnd()*8;
    box(b,px,pz,1.15,1.15,0,h*.55,0x77534b);
    pillar(b,px,pz,h*.3,h*.54,4+rnd()*2,rnd()<.5?0x4f805b:0x849454,PLAIN,.75,6);
    flat(near,px,pz,4,4,.113,0x576845);
  }
}

// Terraced retail plazas around the landmark towers.
function plaza(b,near,x,z,rnd) {
  for(const i of [-1,1])for(const j of [-1,1]) {
    const cx=x+i*72,cz=z+j*72;
    box(b,cx,cz,30,30,.09,.5,0xb49d8c,PLAIN,13);
    for(let t=0;t<4;t++){
      const px=cx+(t%2?1:-1)*9,pz=cz+(t>1?1:-1)*9;
      const h=7+rnd()*6;
      box(b,px,pz,1,1,0,h*.55,0x5b4d45);
      pillar(b,px,pz,h*.31,h*.42,4.2,rnd()<.5?0x556c58:0xa69859,PLAIN,2.1,6);
      pillar(near,px,pz,h*.73,h*.27,2.8,0x7d9455,PLAIN,.3,6);
    }
    for(let k=0;k<3;k++)box(near,cx+(k-1)*7,cz+j*16,4,1.45,0,.6,0x73594c);
  }
}

export function buildCity(scene,addBox,uniforms) {
  const material=cityMaterial(uniforms);
  const groups=[];
  for(let side of [-1,1])for(let i=0;i<7;i+=2)for(let j=-8;j<8;j+=2){
    const shell=batch(),details=batch();
    for(let k=i;k<i+2&&k<7;k++)for(let l=j;l<j+2;l++){
      const x=side*(384+k*240),z=120+240*l;
      if(k===0&&Math.abs(z)===360)continue;
      const rng=randomSource(742396+k*13757+side*169+l*8757);
      flat(shell,x,z,183,183,.048,W,14,11);
      if(x===384&&z===-600)pearl(shell,375,z,addBox);
      else if(x===624&&z===-840)twistingTower(shell,x,z,addBox);
      else if(x===864&&z===-840)tieredTower(shell,x-9,z+27,addBox);
      else if(x===864&&z===-1080)skyGate(shell,x+35,z+42,addBox);
      else if(x===624&&z===-360)landingRoof(shell,625,z,addBox);
      else if(x===-384)bund(shell,details,x,z,rng,addBox);
      else if((x===384&&Math.abs(z)===120)||rng()<.043)park(shell,details,x,z,rng,addBox);
      else streetBlock(shell,details,x,z,rng,addBox);
      if(x===624&&z===-840||x===384&&z===-600)plaza(shell,details,x,z,rng);
    }
    const city=bake(shell,material),near=bake(details,material);
    city.name='Jiangwan · City';near.name='Jiangwan · Details';
    city.layers.enable(1);scene.add(city,near);
    groups.push({city,near,x:side*(504+i*240),z:240+240*j});
  }
  // Use the original window and storefront atlas in the new outer districts.
  // Leave a complete block empty around interchanges and private entrances.
  for(const [baseX,baseZ] of [[2184,-1920],[2664,-1920],[3144,-1920],[2184,-720],[2664,-720],[3144,-720],
   [2184,480],[2664,480],[3144,480],[-2184,2400],[-2184,2880],[-2184,3360],[-1224,2880],[264,2880],
   [1224,1920],[744,1920],[-1944,1920],[-984,1920],[-2424,1680],[-2904,1680],[-3384,1680]]) {
    const rng=randomSource((baseX*9859+baseZ*4781)|0)
    const shell=batch(),details=batch()
    const east=baseX>2010
    for(let i=0;i<2;i++)for(let j=0;j<(east?5:2);j++){
      const x=baseX+120+i*240,z=baseZ+120+j*240
      if(east&&(Math.abs(x-2440)<165||z>1360||Math.abs(x-2784)<145&&Math.abs(z+1014)<198))continue
      if(!east&&(z>3680||Math.abs(z-3000)<150&&Math.abs(x+1520)<183||z<2150&&Math.abs(x+1344)<180))continue
      if(baseZ===1920&&(j===1||baseX<0&&x===-1584))continue
      if(rng()<.25)continue
      flat(shell,x,z,185,185,.015,W,14,11)
      streetBlock(shell,details,x,z,rng,addBox)
    }
    if(!shell.indices.length)continue
    const city=bake(shell,material),near=bake(details,material)
    city.layers.enable(1);scene.add(city,near)
    groups.push({city,near,x:baseX+240,z:baseZ+(east?600:240)})
  }
  return {
    roof:{x:625,y:135,z:-360},
    update(x,z,quality=1) {
      const primary=[1750,2330,3050][quality]**2;
      const details=[470,755,1040][quality]**2;
      for(const g of groups){
        const d=(g.x-x)**2+(g.z-z)**2;
        g.city.visible=d<primary;
        g.near.visible=d<details;
      }
    }
  };
}
