import * as THREE from 'three';
import {cityVehicle,dimensions} from './street-fleet.js'
import {halos} from './lighting.js'

// Right-hand lanes. A route consists of tangent straights and quarter circles,
// indexed by distance so speed stays continuous when a car enters a corner.
const Q = Math.PI / 2;
const LAYOUT = [
  // West/east block indices, north/south rows, turn sign, vehicle count per bank.
  [0,1,-3,2, 1,4], [0,1,-1,3,-1,4], [0,2,-2,1, 1,3],
  [0,3,-3,3,-1,3], [1,3,-5,-1,1,2], [1,2,1,5,-1,2],
  [2,5,-3,3,1,2], [3,6,2,7,-1,1], [3,7,-7,-2,-1,1]
];

function junction(nodes,x,z){
  const key=x+','+z
  if(!nodes.has(key)){
    const offset=((Math.abs(x)-264)/240*4+(z/240-1)*3+(x>0?6:0)+60)%30
    nodes.set(key,{x,z,offset,owner:null})
  }
  return nodes.get(key)
}
function route(bank, spec, nodes) {
  const [a,b,north,south,turn] = spec;
  const x0=bank*(264+240*a), x1=bank*(264+240*b);
  const l=Math.min(x0,x1), r=Math.max(x0,x1), t=north*240, btm=south*240;
  const corners = [[l,t],[r,t],[r,btm],[l,btm]];
  if(turn<0) corners.reverse();
  const lane=turn>0 ? 9 : 3, radius=17-turn*lane;
  const edges=[], stops=[];
  let length=0;
  for(let i=0;i<4;i++) {
    const [x,z]=corners[i], [xx,zz]=corners[(i+1)%4];
    const dx=Math.sign(xx-x), dz=Math.sign(zz-z);
    const run=Math.abs(xx-x)+Math.abs(zz-z);
    edges.push({x:x+17*dx-lane*dz,z:z+17*dz+lane*dx,dx,dz,s:length,straight:run-34});
    for(let j=240;j<=run;j+=240){
      const cx=x+j*dx, cz=z+j*dz;
      if(cz%960===0 && Math.abs(cx)<700) continue;
      const corner=j===run;
      stops.push({s:length+j-17-22,node:junction(nodes,cx,cz),ns:dz!==0,corner,
        clearance:corner ? 14+radius*Q : 49});
    }
    length+=run-34+radius*Q;
  }
  return {length,edges,stops,radius,turn};
}

function sample(car) {
  const {edges,turn,radius}=car.route;
  let i=3;
  while(i>0 && car.s<edges[i].s) i--;
  const e=edges[i], d=car.s-e.s, rad=Math.max(0,d-e.straight)/radius;
  const sn=Math.sin(rad), cs=Math.cos(rad);
  const fwd=Math.min(d,e.straight)+sn*radius, side=turn*radius*(1-cs);
  car.x=e.x+e.dx*fwd-e.dz*(side+car.shift);
  car.z=e.z+e.dz*fwd+e.dx*(side+car.shift);
  car.dx=e.dx*cs-e.dz*turn*sn;
  car.dz=e.dz*cs+e.dx*turn*sn;
  car.yaw=Math.atan2(-car.dx,-car.dz)-Math.atan2(car.lateral,Math.max(5,car.speed));
  car.freeRun=e.straight-d;
  car.straight=d;
  car.curve=rad>0;
}

// A short all-red interval separates perpendicular traffic phases.
export function signal(time,node,ns){
  const t=(time+node.offset+(ns?0:15))%30;
  return t<11.8 ? 2 : t<13.6 ? 1 : 0;
}

// Check the destination lane in both directions. Finish overtaking before a junction.
function clearance(car,others,player,delta){
  for(let i=0;i<=others.length;i++){
    const a=i===others.length?player:others[i]
    if(!a||a===car||a.y>2.2)continue
    const x=a.x-car.x,z=a.z-car.z
    const gap=x*car.dx+z*car.dz
    if(Math.abs(z*car.dx-x*car.dz-delta)<3.2&&Math.abs(gap)<car.half+(a.half||2.4)+4+.68*Math.max(car.speed,a.speed))return false
  }
  return true
}
function step(car,dt,time,player,cars) {
  const {route:r,speed:v}=car;
  if(car.claim && car.claim.remaining<=0){
    car.claim.node.owner=null;
    car.claim=null;
  }
  const cornerSpeed=(r.turn>0?6.4:9.7)*(car.half>3?.79:1);
  let target=car.curve?cornerSpeed:car.cruise;
  const stop=r.stops[car.next];
  let gap=stop.s-car.s;
  if(gap<0)gap+=r.length
  const nose=car.half-2.23
  if(gap<r.length*.5)gap=Math.max(0,gap-nose)
  const delta=-r.turn*6
  car.signal=0
  if(car.avoid>0)car.avoid=Math.max(0,car.avoid-dt)
  const canShift=car.freeRun>88&&car.straight>20&&gap>88&&!car.claim&&car.model!==3
  if(gap<44||car.freeRun<44)car.avoid=0
  let overtake=false
  if(gap<60){
    const node=stop.node;
    if(stop.corner) target=Math.min(target, Math.sqrt(cornerSpeed**2+6.6*(gap+5)));
    if(node.owner!==car.id){
      const green=signal(time,node,stop.ns)===2;
      // A reservation keeps oncoming traffic out of a turning car's path.
      if(green && !node.owner && gap<Math.max(3,v*v/9+3)){
        node.owner=car.id;
        car.claim={node,remaining:gap+stop.clearance+Math.max(0,2*nose)};
      }else if(!green || node.owner) target=Math.min(target,Math.sqrt(9.6*gap));
    }
  }

  for(let i=0;i<=cars.length;i++){
    const other=i===cars.length?player:cars[i];
    if(!other || other===car || other.y>2.2) continue;
    const x=other.x-car.x, z=other.z-car.z;
    if(Math.abs(x)>45 || Math.abs(z)>45) continue;
    const dist=x*car.dx+z*car.dz;
    const wide=other.kind==='air';
    if(dist<=0 || dist>42 || Math.abs(x*car.dz-z*car.dx)>(wide?5.7:2.25)) continue;
    const dot=other===player?
      -(Math.sin(other.yaw)*car.dx+Math.cos(other.yaw)*car.dz):other.dx*car.dx+other.dz*car.dz;
    if(dot<0.4 && dist>10 && !wide) continue;
    const followSpeed=Math.max(0,other.speed*dot);
    const room=dist-car.half-(wide?6.57:(other.half||2.23)+1.74)
    if(dot>.87 && room>3 && room<29 && followSpeed<car.cruise-2 && other!==player && !other.brake)overtake=true
    if(other===player && !wide && dot>.8 && room>3 && room<26 && other.speed<2)overtake=true
    target=Math.min(target,Math.sqrt(followSpeed**2+11*Math.max(0,room)),
      Math.max(0,followSpeed+0.85*(room-0.6*v)));
  }
  if(canShift&&!car.avoid&&Math.abs(car.shift)<.1&&(car.yieldUntil>time||overtake)
    &&clearance(car,cars,player,delta))car.avoid=4.35
  if(!car.avoid&&Math.abs(car.shift)>5.9&&gap>35&&car.freeRun>35&&!clearance(car,cars,player,-car.shift))car.avoid=.7
  const desired=car.avoid?delta:0,remain=desired-car.shift
  const rate=Math.min(3.7,v*.39)
  const dx=THREE.MathUtils.clamp(remain*2.75,-rate,rate)*dt
  car.shift+=dx
  car.lateral=dx/dt
  if(Math.abs(remain)>.28)car.signal=Math.sign(remain)
  else if(stop.corner&&gap<31||car.curve)car.signal=r.turn
  car.brake=target<v-0.35 || v<0.45;
  car.speed=v+THREE.MathUtils.clamp(target-v,-7*dt,2.9*dt);
  // Keep a positive tolerance so a fractional final step cannot cross a red line.
  const locked=stop.node.owner!==car.id && gap<10;
  const travel=(car.speed+v)*0.5*dt;
  const move=locked? Math.min(travel,Math.max(0,gap-.004)):travel;
  if(move<travel)car.speed=0;
  if(car.claim) car.claim.remaining-=move;
  if(move>=gap && !locked) car.next=(car.next+1)%r.stops.length;
  car.s=(car.s+move)%r.length;
  sample(car);
}

// Batch trim, glazing and wheels into one vertex-coloured mesh per body style.
function batch(){
  const p=[], colors=[];
  const color=new THREE.Color();
  function vertex(x,y,z){p.push(x,y,z);colors.push(color.r,color.g,color.b)}
  function add(geo,hex,x,y,z,rx=0,ry=0,rz=0){
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const position=geo.attributes.position, index=geo.index;
    color.set(hex);
    for(let i=0;i<(index?index.count:position.count);i++){
      const j=index?index.getX(i):i;
      vertex(position.getX(j),position.getY(j),position.getZ(j));
    }
    geo.dispose();
  }
  function box(c,x,y,z,w,h,d,rx,ry,rz){
    add(new THREE.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
  }
  function quad(c,a,b,d,e){
    color.set(c);
    for(const item of [a,b,d,a,d,e]) vertex(...item);
  }
  function cylinder(c,x,y,z,rt,rb,h,segments,rx,rz){
    add(new THREE.CylinderGeometry(rt,rb,h,segments),c,x,y,z,rx,0,rz);
  }
  function geometry(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    return g;
  }
  return {box,quad,cylinder,geometry};
}

const PAINTS=[0xf8f4e8,0x517796,0xf6f4ee,0x435664,0x95aaad,0xc6d1e1,0xf4efec,0x478e96,0x623b4c,0x2f394a];
function carShape(model){
  const body=batch(), trim=batch(), hatch=model===1, taxi=model===2;
  const paint=0xffffff, glass=0x203541, black=0x141822, chrome=0xc7ccd0;
  const y=hatch?1.52:1.42, tail=hatch?1.20:0.74, back=hatch?1.69:1.62;
  const profiles=[
    [-2.26,.73,.69],[-2.06,.90,.79],[-1.79,.94,.84],[-1.58,.96,.85],[-1.39,.96,.87],
    [-1.15,.96,.89],[-.96,.95,.89],[-.55,.94,.89],[.94,.95,.91],
    [1.12,.96,.91],[1.36,.96,.91],[1.58,.96,.91],[1.79,.94,.90],[2.06,.90,.88],[2.19,.76,.81]
  ].map(([z,w,h])=>{
    const d=Math.abs(z)-1.365, bottom=Math.abs(d)<.40 ? .34+Math.sqrt(.16-d*d) : .18;
    const half=[[0,.16,z],[w-.055,bottom,z],[w,Math.max(.39,bottom+.03),z],[w,h-.09,z],[w-.13,h,z],[0,h+.014,z]];
    return half.concat(half.slice(1,-1).reverse().map(([x,y,z])=>[-x,y,z]));
  });
  for(let i=1;i<profiles.length;i++){
    const a=profiles[i-1], b=profiles[i];
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      body.quad(paint,a[j],b[j],b[k],a[k]);
    }
  }
  body.box(paint,0,.40,-2.225,1.50,.50,.09);
  body.box(paint,0,.49,2.14,1.58,.62,.11);
  body.box(paint,0,y-.015,(tail-.34)/2,1.33,.074,tail+.36);
  trim.quad(glass,[-.79,.86,-1.20],[.79,.86,-1.20],[.65,y,-.34],[-.65,y,-.34]);
  trim.quad(0x29404d,[.79,.88,back],[-.79,.88,back],[-.65,y,tail],[.65,y,tail]);
  trim.box(black,0,.33,-2.28,1.16,.23,.036);
  trim.box(black,0,.145,-2.231,1.52,.066,.195);
  trim.box(0x244b82,0,.36,-2.304,.47,.145,.02);
  trim.box(chrome,0,.37,-2.316,.31,.055,.005);
  trim.box(chrome,0,.546,-2.283,.13,.036,.02);
  trim.box(black,0,.20,2.205,1.44,.105,.04);
  trim.box(0x244b82,0,.465,2.20,.47,.145,.02);
  trim.box(chrome,0,.468,2.215,.32,.05,.005);
  trim.box(chrome,0,.605,2.20,.16,.031,.018);
  trim.box(0x27303b,0,.20,0,1.61,.12,3.91);
  if(taxi){
    trim.box(0xe8c04d,0,y+.12,.12,.72,.20,.26);
    trim.box(0x126563,0,y+.12,.12,.52,.11,.274);
  }
  for(const side of [-1,1]){
    const a=[side*.835,.85,-1.21], b=[side*.66,y,-.34], c=[side*.66,y,tail], d=[side*.84,.88,back];
    trim.quad(glass,a,b,c,d);
    body.quad(paint,a,[.77*side,.85,-1.21],[.595*side,y,-.34],b);
    body.quad(paint,c,[.515*side,y,tail],[.67*side,.87,back],d);
    trim.quad(black,[.845*side,.864,.18],[.675*side,y,.13],[.675*side,y,.245],[.845*side,.864,.325]);
    trim.box(black,side*.936,.31,0,.025,.068,1.93);
    trim.box(black,side*.907,.942,-.755,.27,.102,.15);
    body.box(paint,side*.96,.977,-.78,.16,.061,.155);
    for(const z of [.04,1.02]) trim.box(chrome,side*.935,.794,z,.034,.033,.184);
    if(taxi) trim.box(0x137476,side*.958,.55,0,.014,.205,1.93);
    for(const z of [-1.365,1.365]){
      trim.cylinder(black,side*.837,.34,z,.339,.339,.226,16,0,Q);
      trim.cylinder(0x455361,side*.954,.34,z,.222,.24,.018,12,0,Q);
      const point=(a,r)=>[side*.97,.34+r*Math.cos(a),z+r*Math.sin(a)];
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3;
        trim.quad(chrome,point(a-.59,.044),point(a-.16,.207),point(a+.14,.207),point(a+.59,.044));
      }
    }
  }
  return [body.geometry(),trim.geometry()];
}

function lampShape(front){
  const g=batch();
  for(const s of [-1,1]){
    g.box(0xffffff,s*.57,front ? .587 : .698,front?-2.281:2.209,.38,front ? .084 : .103,.047);
    g.box(0xffffff,s*.798,front ? .585 : .695,front?-2.215:2.14,.071,.090,.225,0,(front?1:-1)*s*.57);
  }
  if(!front) g.box(0xffffff,0,.691,2.208,.8,.026,.035);
  return g.geometry();
}

function signalMast(){
  // Seen while heading north. The next three orientations are instanced.
  const m=batch(), steel=0x657587, dark=0x172435, back=0x314556;
  m.cylinder(steel,14.5,3.45,0,.105,.159,6.90,8);
  m.cylinder(dark,14.5,.70,0,.18,.22,1.4,8);
  for(const y of [.44,.88])m.cylinder(0xe9b35b,14.5,y,0,.217,.217,.17,8);
  m.cylinder(steel,9.1,6.65,0,.091,.124,10.8,8,0,Q);
  m.box(steel,12.85,6.15,0,3.32,.106,.106,0,0,.305);
  m.box(back,6,6.19,.10,2.66,.966,.25);
  m.box(dark,6,6.19,.25,2.55,.891,.103);
  for(const x of [5.2,6,6.8]){
    m.cylinder(0x0e1721,x,6.19,.316,.298,.298,.06,12,Q);
    m.box(dark,x,6.53,.443,.687,.06,.417);
  }
  return m.geometry();
}

function gradient(light){
  const size=64, pixels=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++){
    const r=Math.hypot((i%size-31.5)/32,(Math.floor(i/size)-31.5)/32);
    const a=light? (r<.355 ? 1:Math.max(0,1-r)**3*1.4) : Math.max(0,1-r**3)**1.8;
    pixels.set([255,255,255,Math.round(a*255)],i*4);
  }
  const tex=new THREE.DataTexture(pixels,size,size);
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

export function makeTraffic(scene){
  const nodes=new Map(), fleet=[],cars=[]
  let density=2,peak=false,closed=false
  function setDensity(amount,hour=12){
    density=amount
    peak=(hour>=7&&hour<9.5)||(hour>=17&&hour<19.5)
    const wanted=closed?0:([0,24,64,128,peak?148:44][density]??64)
    if(cars.length===wanted)return
    for(let i=wanted;i<cars.length;i++){
      const a=cars[i]
      if(a.claim?.node.owner===a.id)a.claim.node.owner=null
      a.claim=null
    }
    cars.length=0;cars.push(...fleet.slice(0,wanted))
  }
  function honk(player,time){
    const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw)
    for(const car of cars){
      const dx=car.x-player.x,dz=car.z-player.z,d=dx*fx+dz*fz
      if(d>1&&d<38&&Math.abs(dx*fz-dz*fx)<2.6&&fx*car.dx+fz*car.dz>.84)car.yieldUntil=time+2.5
    }
  }
  function crossing(oldX,oldZ,p,time){
    if(p.y>1||p.deck||p.speed<1)return false
    const cx=Math.sign(p.x)*(264+240*Math.round((Math.abs(p.x)-264)/240)),cz=240*Math.round(p.z/240)
    const node=nodes.get(cx+','+cz)
    if(!node)return false
    const ns=Math.abs(p.z-oldZ)>Math.abs(p.x-oldX)
    const before=ns?oldZ-cz:oldX-cx,after=ns?p.z-cz:p.x-cx
    const side=ns?p.x-cx:p.z-cz
    return Math.abs(side)<=12.4&&Math.abs(before)>=21.9&&Math.abs(after)<21.9&&signal(time,node,ns)===0
  }
  let seed=4581;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let cycle=0;cycle<4;cycle++)for(const bank of [-1,1])for(const spec of LAYOUT){
    const path=route(bank,spec,nodes);
    for(let i=0;i<spec[5];i++){
      const j=fleet.length
      const model=j%17===7?3:j%13===9?4:j%9===3?5:j%5===0?2:j%3===1?1:0
      const d=dimensions[Math.max(0,model-2)]
      const car={id:j+1,route:path,x:0,y:.05,z:0,dx:0,dz:0,yaw:0,speed:10,cruise:(model>=3?7:11)+random()*5.8,
        ...d,shift:0,lateral:0,avoid:0,yieldUntil:-1,signal:0,
        claim:null,next:0,model,brake:false,paint:model===3?0x1eb497:model===4?0x47a6fa:model===5?0xfabe33:model===2?0xffbc36:PAINTS[Math.floor(random()*PAINTS.length)]};
      for(let trial=0;trial<50;trial++){
        car.s=random()*path.length;
        if(!cycle&&bank===-1&&i===0&&spec===LAYOUT[0])car.s=path.edges[1].s+720-17+195;
        if(!cycle&&bank===-1&&i===0&&spec===LAYOUT[1])car.s=path.edges[1].s+720-17-285;
        sample(car);
        if(Math.hypot(car.x+255,car.z-330)<42 || car.curve) continue;
        const along=car.dz?car.z:car.x-24*Math.sign(car.x);
        if(Math.abs(along-240*Math.round(along/240))<44) continue;
        if(!fleet.some(c=>(c.x-car.x)**2+(c.z-car.z)**2<(trial>30?15:cycle?30:58)**2)) break;
      }
      car.next=Math.max(0,path.stops.findIndex(p=>p.s>=car.s));
      fleet.push(car);
    }
  }

  // Complete the street grid outside the NPC loops. Skip grade-separated ramps.
  for(const side of [-1,1])for(let i=0;i<7;i++)for(let j=-7;j<8;j++){
    if(i<2&&j%4===0)continue
    junction(nodes,side*(264+240*i),240*j)
  }
  setDensity(density)
  const capacity=fleet.length
  const glow=halos(scene,360)
  const group=new THREE.Group();
  group.name='滨江车流';
  scene.add(group);
  function inst(geometry,material,count){
    const batch=new THREE.InstancedMesh(geometry,material,count);
    batch.frustumCulled=false;
    batch.layers.enable(1);
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(batch);
    return batch;
  }
  const paint=new THREE.MeshStandardMaterial({roughness:.32,metalness:.30,side:THREE.DoubleSide});
  const trim=new THREE.MeshStandardMaterial({roughness:.47,metalness:.18,vertexColors:true,side:THREE.DoubleSide});
  const models=[0,1,2,3,4,5].map(model=>(model<3?carShape(model):cityVehicle(model,batch)).map((g,i)=>inst(g,i?trim:paint,capacity)));
  const amber=inst(new THREE.BoxGeometry(.237,.128,.076),new THREE.MeshBasicMaterial({color:0xffab14,toneMapped:false}),capacity)
  const stretch=new THREE.Matrix4()
  const front=inst(lampShape(true),new THREE.MeshBasicMaterial({color:0xfff2ce,toneMapped:false}),capacity);
  const rear=inst(lampShape(false),new THREE.MeshBasicMaterial({toneMapped:false}),capacity);
  const shade=inst(new THREE.PlaneGeometry(3.15,6.55).rotateX(-Q).translate(0,.031,0),
    new THREE.MeshBasicMaterial({color:0x150e1e,map:gradient(false),transparent:true,opacity:.74,depthWrite:false}),capacity);
  const groundLight=inst(new THREE.PlaneGeometry(5.8,15.6).rotateX(-Q).translate(0,.018,-9.3),
   new THREE.MeshBasicMaterial({color:0xa7d6ff,map:gradient(false),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),capacity)
  groundLight.layers.disable(1)
  shade.layers.disable(1)
  const mobile=[...models.flat(),front,rear,shade,groundLight,amber];
  const red=new THREE.Color(0xe32615), brake=new THREE.Color(2.12,.085,.032);
  const m=new THREE.Matrix4(), tint=new THREE.Color();
  const poles=inst(signalMast(),trim,nodes.size*4);
  const lamps=inst(new THREE.PlaneGeometry(1.56,1.56),
    new THREE.MeshBasicMaterial({map:gradient(true),transparent:true,depthWrite:false,toneMapped:false}),nodes.size*4);
  const colors=[new THREE.Color(0xff3623),new THREE.Color(0xffc21d),new THREE.Color(0x33ff95)];
  const lens=new THREE.Matrix4();
  let lastTime=Infinity, lastX=Infinity,lastZ=Infinity;
  function updateSignals(time,x,z){
    if(Math.abs(lastTime-time)<.10 && Math.abs(lastX-x)+Math.abs(lastZ-z)<60) return;
    lastTime=time;lastX=x;lastZ=z;
    let count=0;
    for(const node of nodes.values()){
      if((node.x-x)**2+(node.z-z)**2>800*800)continue;
      for(let side=0;side<4;side++){
        const yaw=side*Q;
        const state=signal(time,node,side%2===0);
        m.makeRotationY(yaw).setPosition(node.x-18.8*Math.sin(yaw),0,node.z-18.8*Math.cos(yaw));
        poles.setMatrixAt(count,m);
        lens.makeTranslation(5.2+state*.8,6.19,.357);
        m.multiply(lens);
        lamps.setMatrixAt(count,m);
        lamps.setColorAt(count,colors[state]);
        count++;
      }
    }
    for(const obj of [poles,lamps]){
      obj.count=count;
      obj.instanceMatrix.needsUpdate=true;
      if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
    }
  }
  function update(dt,time,player,env){
    const x=player?.x??-255, z=player?.z??330;
    const lit=env?.lit??0
    if(density===4)setDensity(4,env?.hour??12)
    amber.count=0
    front.material.color.setRGB(.36+.64*lit,.43+.55*lit,.51+.49*lit)
    groundLight.visible=lit>.02
    groundLight.material.opacity=.29*lit
    let n=0;
    for(const [a,b] of models) a.count=b.count=0;
    for(const car of cars){
      if(dt>0) step(car,dt,time,player,cars);
      if((car.x-x)**2+(car.z-z)**2>970*970)continue;
      m.makeRotationY(car.yaw).setPosition(car.x,car.y,car.z);
      const [a,b]=models[car.model];
      a.setColorAt(a.count,tint.setHex(car.paint));
      a.setMatrixAt(a.count++,m);
      b.setMatrixAt(b.count++,m);
      if(car.signal&&time%.8<.4){
        lens.makeTranslation(car.signal*(car.radius*.76),car.height+.1,car.half+.065)
        amber.setMatrixAt(amber.count++,stretch.multiplyMatrices(m,lens))
      }
      if(car.model>=3){
        lens.makeScale(car.model===5?.26:1.36,car.height/.63,car.half/2.17)
        m.multiply(lens)
      }
      front.setMatrixAt(n,m);
      rear.setMatrixAt(n,m);
      rear.setColorAt(n,car.brake?brake:red);
      shade.setMatrixAt(n,m);
      groundLight.setMatrixAt(n,m)
      if(lit>.02 && (car.x-x)**2+(car.z-z)**2<250**2){
        for(const side of [-car.radius*.5,car.radius*.5]){
          glow.add(car.x+(car.half+.1)*car.dx+side*car.dz,car.height+.05,car.z+(car.half+.1)*car.dz-side*car.dx,2.3,0xcee5ff,lit)
          glow.add(car.x-(car.half+.1)*car.dx+side*car.dz,car.height+.14,car.z-(car.half+.1)*car.dz-side*car.dx,1.65,0xff2127,lit*(car.brake?.95:.58))
        }
      }
      n++;
    }
    front.count=rear.count=shade.count=groundLight.count=n;
    for(const obj of mobile){
      obj.instanceMatrix.needsUpdate=true;
      if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
    }
    updateSignals(time,x,z);
    if(lit>.02){
      const pos=lamps.instanceMatrix.array
      for(let i=0;i<lamps.count;i++){
        const j=i*16,px=pos[j+12],pz=pos[j+14]
        const d=Math.hypot(px-x,pz-z)
        if(d>315 || (x-px)*pos[j+8]+(z-pz)*pos[j+10]<0)continue
        lamps.getColorAt(i,tint)
        const hue=tint.r<.5?0x23ff95:tint.g>.35?0xffbd29:0xff2919
        glow.add(px,pos[j+13],pz,3.3+.019*d,hue,lit*(1-d/395))
      }
    }
    glow.flush()
  }
  update(0,0,null);
  return {update,cars,crossing,honk,setDensity,
    closeRoad(on,hour=12){closed=on;setDensity(density,hour)},
    get peak(){return peak}};
}
