import * as THREE from 'three';
import {windowLifts} from './window-lift.js'
import {lean} from './ride.js'
import {coupe} from './gt07.js'
import {mirrorPane,prepareMirrors} from './door-mirror.js'
import {reflectiveCoat} from './clearcoat.js'
import {makeAvatar} from './avatar.js'
import {makeCosmetics} from './cosmetics.js'
import {bodywork} from './bodywork.js'
import {makeWiperRig} from './wiper-rig.js'
import {drift} from './drift.js'
import {trail} from './trail.js'
import {electric} from './electric.js'
import {model3} from './model3.js'
import {modelY} from './modely.js'
import {porsche} from './porsche.js'
import {ferrari} from './ferrari.js'

// Geometry is built in metres. Both vehicles rest at y=0 and drive down local -Z.
const V = THREE.Vector3, tau = Math.PI * 2, halfPi = Math.PI / 2;
const sides = [-1, 1];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const std = (color, metalness, roughness, opts) => new THREE.MeshStandardMaterial({
  color, metalness, roughness, ...opts
});
const led = (color, opts) => new THREE.MeshBasicMaterial({color, toneMapped:false, ...opts});
function mesh(parent, geo, mat, x=0,y=0,z=0,rx=0,ry=0,rz=0) {
  const obj = new THREE.Mesh(geo, mat);
  obj.position.set(x,y,z); obj.rotation.set(rx,ry,rz);
  parent.add(obj); return obj;
}
function box(p,m,x,y,z,w,h,d,rx,ry,rz) {
  return mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
}
function pod(p,m,x,y,z,w,h,d) {
  const o = mesh(p,new THREE.SphereGeometry(1,24,12),m,x,y,z);
  o.scale.set(w,h,d);return o;
}
function cyl(p,m,x,y,z,rt,rb,h,rx=0,rz=0,n=28) {
  return mesh(p,new THREE.CylinderGeometry(rt,rb,h,n),m,x,y,z,rx,0,rz);
}
function hoop(p,m,x,y,z,r,d,rx=0,ry=0,n=44) {
  return mesh(p,new THREE.TorusGeometry(r,d,8,n),m,x,y,z,rx,ry);
}
function strut(p,m,a,b,r,rb=r) {
  const v = new V(...a), w = new V(...b), dir = w.clone().sub(v);
  const o = cyl(p,m,0,0,0,r,rb,dir.length(),0,0,10);
  o.position.copy(v.lerp(w,.5));
  o.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());return o;
}
function rail(p,m,pts,r,steps=0) {
  const path = new THREE.CatmullRomCurve3(pts.map(a=>new V(...a)));
  return mesh(p,new THREE.TubeGeometry(path,steps || pts.length*3,r,7,false),m);
}
// Join sampled transverse sections. Duplicate profile knots allow sharp creases.
function loft(p,m,rows,reverse=false) {
  const pos = [], ix = [], cols=rows[0].length;
  for (let i=0; i<rows.length; i++) for (let j=0;j<cols;j++) {
    pos.push(...rows[i][j]);
    const k=i*cols+j;
    if(i && j) {
      const a=k-cols-1,b=k-1,c=k,d=k-cols;
      if(reverse) ix.push(a,d,b,b,d,c); else ix.push(a,b,d,b,c,d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(ix);g.computeVertexNormals();
  return mesh(p,g,m);
}
function facet(p,m,pts,bevel=0) {
  const g=new THREE.BufferGeometry(),idx=[],vertices=pts.flat(),n=pts.length;
  for(let i=1;i<n-1;i++)idx.push(0,i,i+1);
  if(bevel) {
    for(const [x,y,z] of pts)vertices.push(x,y-bevel,z);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;idx.push(i+n,j+n,j,j,i,i+n);
    }
    for(let i=1;i<n-1;i++)idx.push(n,n+i+1,n+i);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(idx);g.computeVertexNormals();
  return mesh(p,g,m);
}
function sample(table,z) {
  let i=0;
  while(i<table.length-2 && table[i+1][0]<z)i++;
  const a=table[i],b=table[i+1],u=(z-a[0])/(b[0]-a[0]);
  const prev=table[Math.max(0,i-1)],next=table[Math.min(table.length-1,i+2)];
  return a.map((v,k)=>{
    const t0=(b[k]-prev[k])*(b[0]-a[0])/(b[0]-prev[0]);
    const t1=(next[k]-v)*(b[0]-a[0])/(next[0]-a[0]);
    return v+(b[k]-v)*u*u*(3-2*u)+u*(1-u)*(t0*(1-u)-t1*u);
  });
}
function steps(n,lo,hi,fn) {
  return Array.from({length:n+1},(_,i)=>fn(lo+(hi-lo)*i/n,i));
}
// Paired body sections share their centreline. Match their surface normals
// so a single reflection can travel across the bonnet with no central seam.
// Retain real vertical edges, such as the walls of the intake openings.
function smoothCentre(frame,paint){
  for(const mesh of frame.children.flatMap(o=>o.userData.section?o.children:[o])){
    if(mesh.material!==paint)continue
    const {position:p,normal:n}=mesh.geometry.attributes
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getX(i))>.00005||Math.abs(n.getX(i))>.53)continue
      const y=n.getY(i),z=n.getZ(i),r=Math.hypot(y,z)
      if(r>.0001)n.setXYZ(i,0,y/r,z/r)
    }
  }
}
// Bake static parts into one indexed buffer per finish. Moving pieces stay separate.
function bake(group) {
  const byFinish=new Map(), offsets=new Map();
  for(const node of [...group.children]) {
    if(!node.isMesh || node.material.map)continue;
    const m=node.material;
    if(!byFinish.has(m)) byFinish.set(m,{p:[],norm:[],ix:[],panels:[],seams:[],prints:[]});
    const {p,norm,ix,panels,seams,prints}=byFinish.get(m),off=p.length/3;
    if(node.userData.screenPrint)prints.push([off*2,node.userData.screenPrint])
    offsets.set(node,off);
    for(const {source,links} of node.userData.seams||[]){
      const base=offsets.get(source);
      for(const [dst,a,b,t,span] of links)seams.push([off+dst,base+a,base+b,t,span]);
    }
    node.updateMatrix();
    const g=node.geometry.applyMatrix4(node.matrix);
    if(node.userData.columns)panels.push([node.userData.columns,off,g.attributes.position.count]);
    for(const v of g.attributes.position.array)p.push(v);
    for(const v of g.attributes.normal.array)norm.push(v);
    if(g.index) for(const v of g.index.array)ix.push(v+off);
    else for(let i=0;i<g.attributes.position.count;i++)ix.push(i+off);
    group.remove(node);g.dispose();
  }
  for(const [m,{p,norm,ix,panels,seams,prints}] of byFinish) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
    if(prints.length||m.userData.printed){
      const uv=new Float32Array(p.length/3*2)
      for(const [offset,values] of prints)uv.set(values,offset)
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2))
    }
    if(panels.length)g.userData.panels=panels;
    if(seams.length)g.userData.seams=seams;
    g.setIndex(ix);mesh(group,g,m);
  }
}
function texture(w,h,draw) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;return map;
}
function badge(p,x,y,z,w,h,label,bg,fg,ry=0) {
  const map=texture(512,128,c=>{
    c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;
    c.font='bold 82px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(label,256,70,475);
  });
  const sign=mesh(p,new THREE.PlaneGeometry(w,h,Math.ceil(w*48),4),led('white',{map}),x,y,z,0,ry)
  if(/^P\s*J\s*•/.test(label))sign.name='license'
  return sign
}
// The car and each tyre share one soft shadow layer. All coordinates here
// are local to the chassis and stay put while the wheels rotate.
function groundShadow(body){
  const large=body.name==='trail'
  const tires=body.children.filter(o=>o.isGroup&&o.position.y>.2&&Math.abs(o.position.x)>.45)
  return texture(256,448,(c,w,h)=>{
    const patch=(x,z,width,depth,r,blur,alpha)=>{
      c.filter='blur('+blur+'px)'
      c.fillStyle='rgba(9,14,21,'+alpha+')'
      c.beginPath()
      c.roundRect(w/2+64*(x-width/2),h/2+64*(z-depth/2),width*64,depth*64,r*64)
      c.fill()
    }
    patch(.024,.036,2.11,4.85,.84,19,.46)
    patch(0,0,1.91,4.37,.534,9,large?.41:.64)
    patch(0,0,1.69,4.21,.46,6,large?.33:.61)
    for(const {position:{x,z,y}} of tires){
      patch(x,z,y*.93,y*1.96,.115,5,.61)
      patch(x,z,y*.73,y*.824,.063,1.92,.96)
    }
  })
}
function contact(p,air) {
  const map=air?texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,5,64,64,64);
    g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.56,'rgba(0,0,0,.78)');g.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  }):groundShadow(p);
  const m=led(air?'#151223':'#ffffff',{transparent:true,depthWrite:false,map,opacity:air?.82:.96,polygonOffset:true,polygonOffsetFactor:-1});
  mesh(p,new THREE.PlaneGeometry(air?10:4,air?11:7),m,0,air?.034:.013,0,-halfPi);
  return m;
}
function bloom(p,color,x,y,z,width,height) {
  const map=texture(192,64,c=>{
    c.scale(3,1);
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'white');g.addColorStop(.63,'rgba(255,255,255,.36)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const mat=led(color,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,map});
  mesh(p,new THREE.PlaneGeometry(width,height),mat,x,y,z);
  return mat;
}
function finishes(air) {
  const ds={side:THREE.DoubleSide};
  return {
    paint:air ? std('#eef8ff',.34,.27,{...ds,emissive:0x222a32}) :
      new THREE.MeshPhysicalMaterial({color:0xf51924,metalness:.42,roughness:.23,...ds,emissive:0x390002,envMapIntensity:.91,clearcoat:.94,clearcoatRoughness:.13}),
    trim:std('#171c2a',.28,.4,ds),
    glass:std('#172a40',.58,.115,{...ds,envMapIntensity:1.08}),
    chrome:std('#b7c5ce',.75,.24,ds),
    rubber:std('#10111a',.05,.84,ds),
    vent:std('#070913',.24,.57,ds),
    metal:std('#535e70',.58,.32,ds),
    red:led('#ff2230',ds),blue:led('#36eaff',ds),white:led('#e7fbff',ds)
  };
}

// Preserve the authored contours of the frameless door glass and mirrors.
// The pivot is installed lazily, when the player first opens the doors.
function collectDoor(frame,from,side,name,rear=false){
  const part=new THREE.Group()
  part.userData.swing=side;part.userData.rearDoor=rear;part.name=name
  part.add(...frame.children.slice(from))
  bake(part);frame.add(part)
  return part
}
// Signal optics are sampled directly from each car's lens contours. They
// are separate from the brake lamps and respond to the same state as the HUD.
function signals(frame,s,front,tail,reverse,r=.011){
  const amber=led('#ffaf11'),white=led('#e8fbff')
  const lamps=new THREE.Group()
  frame.add(lamps);lamps.userData.indicator=s
  lamps.name='turn signal';lamps.visible=false
  const paths=Array.isArray(front[0][0])?front:[front]
  for(const path of paths)rail(lamps,amber,path,r).name='front indicator'
  rail(lamps,amber,tail,r).name='rear indicator'
  const [x,y,z]=tail[Math.floor(tail.length/2)]
  bloom(lamps,'#ff8800',x,y,z+.022,.428,.181).opacity=.45
  let back=frame.getObjectByName('reverse lamps')
  if(!back){
    back=new THREE.Group();back.name='reverse lamps'
    frame.add(back);back.visible=false
  }
  rail(back,white,reverse,.009)
}
function collectWing(frame,from){
  let wing=frame.children.find(o=>o.name==='stockWing')
  const pieces=frame.children.slice(from)
  if(!wing){wing=new THREE.Group();wing.name='stockWing';frame.add(wing)}
  wing.add(...pieces)
}
function tiltRotor(body,m) {
  const {paint,trim,glass,chrome,blue,vent,metal,red,white}=m;
  const frame=new THREE.Group();body.add(frame);
  const cyan=std('#0974af',.36,.29,{side:THREE.DoubleSide});
  const shapes=[
    [-4.24,.036,1.527,.04],[-4.028,.509,1.551,.41],[-3.14,.839,1.562,.807],
    [-1.987,1.045,1.579,1.054],[-1.045,1.09,1.601,1.086],[.556,1.06,1.601,1.051],
    [1.811,.845,1.604,.82],[2.57,.588,1.697,.57],[3.42,.421,1.798,.416],[4.13,.342,1.884,.328]
  ];
  function skinPoint(z,a,offset=0) {
    const [,w,h,r]=sample(shapes,z);
    return [(w+offset)*Math.sin(a),h+(r+offset)*Math.cos(a),z];
  }
  function cover(mat,z1,z2,a,b,offset=0,n=24,div=24) {
    loft(frame,mat,steps(n,z1,z2,z=>steps(div,a,b,t=>skinPoint(z,t,offset))));
  }
  cover(paint,-4.24,4.13,0,tau,0,52,36);
  cover(glass,-4.175,-1.002,-1.779,1.779,.014);
  cover(trim,-.971,1.372,-.266,.266,.018,11,8);
  for(let j=0;j<9;j++){
    const z=-.823+j*.251;
    rail(frame,metal,steps(9,-.232,.232,a=>skinPoint(z,a,.045)),.024,8);
  }
  for(const s of sides){
    cover(glass,-.855,1.322,s*.726,s*1.739,.016,14,12);
    cover(cyan,-3.87,3.418,s*1.765,s*2.01,.015,34,5);
    rail(frame,blue,steps(36,-3.887,3.353,z=>skinPoint(z,s*1.769,.034)),.021,36);
    rail(frame,paint,steps(19,-4.148,-.929,z=>skinPoint(z,s*.844,.015)),.031,20);
    rail(frame,paint,steps(19,.755,1.741,a=>skinPoint(.382,s*a,.031)),.031,20);
    rail(frame,white,steps(10,-4.081,-3.713,z=>skinPoint(z,s*2.028,.021)),.039,10);
    rail(frame,trim,steps(24,1.332,2.23,z=>skinPoint(z,s*1.223,.022)),.104,18);
    for(let j=0;j<4;j++) {
      const z=1.488+j*.166;
      rail(frame,metal,steps(7,1.106,1.339,a=>skinPoint(z,s*a,.134)),.02,7);
    }
    cover(cyan,1.454,3.831,s*.52,s*.648,.022,22,5);
    rail(frame,blue,steps(19,1.611,3.74,z=>skinPoint(z,s*.612,.039)),.016,19);
    // Landing skids and braces.
    rail(frame,trim,[[s*.825,.31,-2.71],[s*.825,.118,-2.29],[s*.825,.074,-1.948],
      [s*.825,.074,1.574],[s*.825,.181,1.922]],.071);
    for(const z of [-1.709,1.204]){
      strut(frame,metal,[s*.547,.888,z+.182],[s*.826,.12,z],.076,.115);
      strut(frame,chrome,[s*.547,.888,z-.426],[s*.826,.115,z],.032);
    }
    // Swept twin fins, beacon tips and tailplane.
    const fin=(x,y,z)=>[s*(x+.46*(y-1.756)),y,z];
    const plane=[[s*.16,1.864,2.938],[s*1.699,1.895,3.525],[s*2.179,1.966,4.013],
      [s*2.169,1.972,4.25],[s*.236,1.861,3.942]];
    facet(frame,paint,plane,.079);
    rail(frame,blue,plane.slice(2),.019);
    facet(frame,paint,[fin(.823,1.849,3.309),fin(.823,2.942,4.024),fin(.823,3.043,4.366),
      fin(.823,1.868,4.056)],.062);
    facet(frame,cyan,[fin(.785,2.565,3.776),fin(.785,2.93,4.021),fin(.785,3.024,4.375),fin(.785,2.715,4.322)]);
    rail(frame,blue,[fin(.837,2.902,4.015),fin(.837,2.998,4.37)],.027);
    pod(frame,s<0?red:blue,s*2.143,1.953,4.16,.065,.066,.069);
    // Each duct rotates around the axis through its wingtip bearing.
    for(const side of [-1,1]) {
      const z=side*2.435;
      const wing=steps(9,0,1,t=>{
        const x=(.626+1.237*t)*s, y=1.517+t*.155, center=z-side*.973*(1-t);
        const d=1.274-.835*t;
        return [[x,y,center-d*.554],[x,y+.089,center-d*.34],[x,y+.089,center+d*.225],
          [x,y+.026,center+d*.461],[x,y-.054,center+d*.324],[x,y-.115,center-d*.276],[x,y,center-d*.554]];
      });
      loft(frame,paint,wing,true);
      rail(frame,cyan,wing.map(seg=>seg[3]),.054,12);
      rail(frame,blue,wing.map(seg=>seg[3].map((k,i)=>k+[0,.027,.036][i])),.014,10);
      cyl(frame,trim,s*1.739,1.673,z,.173,.173,.346,0,halfPi);
    }
  }
  // Rear thrust nozzles and racetrack LEDs.
  cyl(frame,trim,0,1.88,4.126,.346,.338,.221,halfPi);
  cyl(frame,vent,0,1.88,4.247,.268,.268,.045,halfPi);
  hoop(frame,blue,0,1.88,4.251,.291,.028);
  for(const x of [-.142,0,.142])box(frame,metal,x,1.88,4.274,.019,.357,.041);
  const light=led('#e9fbff');
  pod(frame,light,0,2.689,-.038,.07,.057,.073);
  bake(frame);
  const glow=bloom(frame,'#1deaff',0,1.88,4.308,1.04,1.04);
  const duct=new THREE.Group(),rotor=new THREE.Group(),sets=[];
  const lathe=(mat,profile)=>mesh(duct,new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),52),mat);
  lathe(paint,[[1.38,-.167],[1.49,-.17],[1.537,-.092],[1.585,.054],[1.562,.141],[1.49,.168],[1.387,.156],[1.346,.121]]);
  lathe(trim,[[1.346,.121],[1.325,.082],[1.327,-.091],[1.38,-.167]]);
  for(const [r,h] of [[1.585,.049],[1.554,-.048],[1.372,.149]])hoop(duct,blue,0,h,0,r,.014,halfPi,0,56);
  for(let i=0;i<3;i++){
    const a=i*tau/3+Math.PI;
    strut(duct,metal,[0,-.081,0],[1.36*Math.cos(a),-.126,1.36*Math.sin(a)],.042);
  }
  cyl(duct,trim,0,-.058,0,.248,.187,.489);
  hoop(duct,blue,0,-.168,0,.23,.017,halfPi);
  cyl(duct,paint,0,.217,0,.14,.25,.197);pod(duct,paint,0,.309,0,.143,.04,.143);
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    const tip=(r,ang,h=0)=>[Math.cos(a+ang)*r,h,Math.sin(a+ang)*r];
    facet(rotor,trim,[tip(.17,-.07),tip(.731,.028,.024),tip(1.293,.227,.036),tip(1.289,.354,-.031),tip(.875,.304,-.023),tip(.227,.292,-.03)]);
    facet(rotor,white,[tip(1.191,.204,.058),tip(1.249,.222,.064),tip(1.247,.349,.012),tip(1.194,.339,.008)]);
  }
  bake(duct);bake(rotor);
  const blur=led('#34435b',{side:THREE.DoubleSide,transparent:true,depthWrite:false});
  mesh(duct,new THREE.RingGeometry(.227,1.323,44),blur,0,.002,0,-halfPi);
  for(const x of sides)for(const z of sides){
    const mount=duct.clone(),blades=rotor.clone();
    mount.position.set(3.32*x,1.674,z*2.435);
    blades.rotation.y=(x+z)*.719;
    body.add(mount);mount.add(blades);sets.push({mount,blades,x,z});
  }
  const shadow=contact(body,true);
  let tilt=0,rpm=.2;
  return ({dt,time,speed,altitude,boost,throttle,steer})=>{
    const k=1-Math.exp(-dt*4.8),forward=clamp(speed/59,-.38,1);
    tilt+=(-forward*(boost ? .96 : .743)-tilt)*k;
    rpm+=(((altitude>.08 ? .68 : .09)+Math.max(throttle,Math.abs(forward))*.31)-rpm)*k;
    glow.opacity=.105+Math.abs(forward)*.375+(boost ? .25 : 0);
    blur.opacity=rpm*.349;shadow.opacity=clamp(.72-altitude*.15,0,.72);
    light.color.set(time%1.28<.15?'#ff292f':'#4e1f2a');
    for(const {mount,blades,x,z} of sets) {
      mount.rotation.x=tilt-steer*x*.13;
      blades.rotation.y=(blades.rotation.y+Math.min(.46,dt*42*rpm)*x*z)%tau;
    }
  };
}

function flightDeck(cockpit,m) {
  const fascia=new THREE.Group();
  cockpit.add(fascia);
  const sign=m.blue;
  // The dashboard is built in camera space, at a constant field of view.
  box(fascia,m.trim,0,-.784,-1.141,4,.698,.276);
  box(fascia,m.rubber,0,-.675,-.9,3.9,.43,.187);
  box(fascia,m.vent,0,-.402,-1.021,.734,.27,.118);
  box(fascia,m.metal,0,-.279,-1.037,.786,.017,.232);
  box(fascia,sign,0,-.28,-.934,.744,.006,.032);
  for(const s of sides){
    const A=[[1.197*s,-.587,-.994],[1.018*s,-.142,-1],[.793*s,.356,-1],[.704*s,.565,-1]];
    rail(fascia,m.trim,A,.069);
    rail(fascia,m.metal,A.map(([x,y,z])=>[x-.058*s,y,z]),.012);
    rail(fascia,m.rubber,[[.782*s,.645,-1],[.517*s,.668,-1],[0,.677,-1]],.112);
    rail(fascia,sign,[[s*.391,-.422,-.96],[s*.784,-.411,-.96],[s*1.211,-.442,-.96]],.007);
    for(let j=0;j<6;j++)box(fascia,m.metal,s*(.424+j*.037),-.476,-.799,.028,.007,.019);
    const podX=.712*s;
    box(fascia,m.vent,podX,-.408,-.906,.19,.12,.143);
    for(let i=0;i<5;i++)box(fascia,m.metal,podX,-.365-i*.018,-.828,.142,.005,.008);
  }
  bake(fascia);
  const controller=new THREE.Group();cockpit.add(controller);
  for(const s of sides){
    strut(controller,m.trim,[s*.05,.03,0],[s*.286,.102,0],.024);
    strut(controller,m.rubber,[s*.274,.224,0],[s*.299,.04,0],.025,.033);
    box(controller,sign,s*.275,.226,.017,.029,.017,.009);
  }
  controller.position.set(0,-.543,-.637);
  controller.rotation.x=-.108;
  bake(controller);

  const map=texture(768,192,()=>{}),c=map.image.getContext('2d');
  map.generateMipmaps=false;map.minFilter=THREE.LinearFilter;
  const dial=led('white',{map,fog:false});
  mesh(cockpit,new THREE.PlaneGeometry(.712,.16),dial,0,-.378,-.953);
  const accent='#30ebff';
  let last='';
  function render({speed,altitude,steer,boost}) {
    if(!cockpit.visible)return;
    controller.rotation.z=-.456*steer;
    const km=Math.round(Math.abs(speed)*3.6),h=Math.round(altitude);
    const label=km+'/'+h+'/'+boost;
    if(last===label)return;
    last=label;
    c.fillStyle='#0c1423';c.fillRect(0,0,768,192);
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#eafaff';c.font='bold 92px Arial';
    c.fillText(String(km).padStart(3,'0'),384,84);
    c.font='bold 27px Arial';
    c.fillStyle=boost?'#63f8ff':accent;
    c.fillText(boost?'BOOST':'KM/H',384,149);
    c.fillStyle='#b7d3ef';
    c.fillText('ALT  M',116,46);c.fillText('VTOL',652,46);
    c.fillStyle='#f1ffff';c.font='bold 64px Arial';
    c.fillText(String(h),116,118);
    c.fillText(h<1?'LD':'FL',652,118);
    for(let i=0;i<8;i++)for(const s of sides) {
      c.fillStyle=i<km/26?accent:'#37435a';
      c.fillRect(376+s*(136-i*3),149-18*i,17,11);
    }
    map.needsUpdate=true;
  }
  return render;
}

const builders={gt:coupe,drift,trail,electric,model3,modely:modelY,porsche,ferrari}
const kit={mirrorPane,collectWing,collectDoor,signals,mesh,box,pod,cyl,hoop,strut,rail,loft,facet,sample,steps,bake,texture,badge,contact,bloom,std,led}

export function makeVehicle(kind,id='gt') {
  const air=kind==='air',m=finishes(air);
  // Isolate the bulbs from the surrounding running lights before batching.
  if(!air&&['gt','trail','electric'].includes(id)){
    m.emitter=m.white.clone();m.emitter.name='matrix projectors'
  }
  const body=new THREE.Group(),cockpit=new THREE.Group();
  body.name=air?'PJ-X4':id;cockpit.name=body.name+' interior';
  const exterior=air?tiltRotor(body,m):builders[id](body,m,kit),inside=air?flightDeck(cockpit,m):()=>{};
  const wing=body.getObjectByName('stockWing')
  if(wing)bake(wing)
  if(!air)smoothCentre(body.children[0],m.paint)
  const sweep=air?null:makeWiperRig(body.children[0],id,kit)
  const customize=air?null:makeCosmetics(body,id,m,kit)
  const parts=air?null:bodywork(body,id,m,kit)
  const windows=air?null:windowLifts(body.children[0],kit,m)
  const reflections=air?null:reflectiveCoat(body,m)
  if(!air)reflections.mirrors=prepareMirrors(body,reflections)
  const cabin=body.getObjectByName('passenger compartment'),wheel=cabin?.getObjectByName('steering wheel')
  const panes=new Map()
  if(cabin)body.children[0].traverse(o=>{
    const mat=o.material
    if(mat?.transparent&&mat.name==='glazing')panes.set(mat,mat.opacity)
  })
  let occupant,seated=false
  return {body,cockpit,customize,reflections,seat:cabin?.userData.seat,animate(state) {
    if(!air){
      customize(state.car?.mods,state)
      reflections.tint.value=[0,.174,.524,.837][state.car?.mods?.film]||0
      lean(body.children[0],id,state)
    }
    // Door sections reference the original pane materials. Return each pane
    // to its own factory tint whenever the driver steps out or enters photo mode.
    if(seated!==!!state.seated){
      seated=!!state.seated
      for(const [mat,opacity] of panes)mat.opacity=seated?Math.min(.33,opacity*opacity*.36+.024):opacity
    }
    parts?.(state)
    windows?.(state)
    sweep?.(state.wipe)
    body.children[0].userData.lift?.(state.lift)
    if(cabin){
      wheel.rotation.z=-(state.steer||0)*.615
      cabin.userData.update(state)
      if(state.occupied){
        if(!occupant){occupant=makeAvatar(undefined,true);cabin.add(occupant.body)}
        occupant.seated(cabin.userData.seat,state.steer||0,!!state.seated)
      }
      if(occupant)occupant.body.visible=!!state.occupied
    }
    if(!air)m.white.color.set(state.light==='off'?0x718398:state.light==='high'?0xffffff:0xe7fbff);
    if(m.emitter)m.emitter.color.copy(m.white.color)
    exterior(state);inside(state);
  }};
}
