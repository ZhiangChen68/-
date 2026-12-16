import * as T from 'three'

// Hinge X, front/rear door edges, sill, belt, window top, rear light Y/Z, nose.
export const outline={
 gt:[.997,-.9,.55,.205,.748,1.182,.669,2.419,-2.37],
 drift:[.954,-.898,.42,.211,.798,1.257,.734,2.337,-2.30],
 trail:[1.014,-.92,.19,.455,1.192,1.845,1.032,2.242,-2.35],
 electric:[.975,-.923,.27,.267,.88,1.354,.87,2.469,-2.43],
 model3:[.932,-.904,.22,.245,.886,1.337,.813,2.376,-2.363],
 modely:[.964,-.92,.19,.32,.985,1.509,.866,2.392,-2.382],
 porsche:[.923,-.88,.48,.218,.798,1.212,.765,2.29,-2.28],
 ferrari:[.943,-.893,.432,.192,.73,1.121,.674,2.369,-2.34]
}

// Split the actual baked exterior into hinge pieces on first use. Preserve
// normals on every cut edge, including the mirror and curved side glass.
function cutMesh(mesh,planes){
 const g=mesh.geometry,verts=g.attributes.position.array,norm=g.attributes.normal.array
 const uv=mesh.material.map?g.attributes.uv.array:null,size=uv?8:6
 const inner=[],outer=[],ids=g.index?.array
 function at(i){
  const k=(ids?ids[i]:i)*3
  const point=[verts[k],verts[k+1],verts[k+2],norm[k],norm[k+1],norm[k+2]]
  if(uv)point.push(uv[k/3*2],uv[k/3*2+1])
  return point
 }
 function emit(poly,buffer){
  for(let i=2;i<poly.length;i++)buffer.push(...poly[0],...poly[i-1],...poly[i])
 }
 for(let i=0,n=ids?ids.length:verts.length/3;i<n;i+=3){
  let poly=[at(i),at(i+1),at(i+2)]
  for(const plane of planes){
   const a=[],b=[]
   let prev=poly[poly.length-1],d=plane(prev)
   for(const pt of poly){
    const h=plane(pt)
    if((d<0)!==(h<0)){
     const v=prev.map((u,j)=>u+(pt[j]-u)*d/(d-h))
     a.push(v);b.push(v)
    }
    ;(h>=0?a:b).push(pt)
    prev=pt;d=h
   }
   emit(b,outer)
   poly=a
   if(poly.length<3)break
  }
  emit(poly,inner)
 }
 if(!inner.length)return null
 function part(data){
  const geo=new T.BufferGeometry()
  const n=data.length/size,pos=new Float32Array(n*3),nor=new Float32Array(n*3)
  const coords=uv?new Float32Array(n*2):null
  for(let i=0;i<n;i++){
   for(let j=0;j<3;j++){pos[i*3+j]=data[i*size+j];nor[i*3+j]=data[i*size+3+j]}
   if(uv){coords[i*2]=data[i*size+6];coords[i*2+1]=data[i*size+7]}
  }
  if(uv)geo.setAttribute('uv',new T.BufferAttribute(coords,2))
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(nor,3))
  return new T.Mesh(geo,mesh.material)
 }
 return [part(inner),part(outer)]
}
function makeDoors(frame,shape,m,kit,originals){
 const [w,z1,z2,sill,belt,top]=shape
 const {box,rail,pod,bake,facet}=kit
 const doors=[],hidden=[],openShell=new T.Group()
 frame.add(openShell)
 const n=(top-belt),length=z2-z1,base=belt-sill
 for(const s of [-1,1]){
  const joint=new T.Group(),panel=new T.Group()
  joint.position.set(s*w,0,z1);panel.position.set(-s*w,0,-z1)
  joint.add(panel);openShell.add(joint);doors.push({joint,s})
  const planes=[p=>p[2]-z1,p=>z2-p[2],p=>p[1]-sill,p=>top-p[1],
   p=>p[0]*s-w*.69+.28*(p[1]-belt),
   p=>p[2]-z1-.47*(p[1]-belt)/n]
  for(const mesh of [...originals,...openShell.children.filter(o=>o.isMesh)]){
   if(!mesh.visible||mesh.material.transparent)continue
   const cut=cutMesh(mesh,planes)
   if(!cut)continue
   const [a,b]=cut
   panel.add(a);openShell.add(b)
   mesh.visible=false
   if(mesh.parent===frame)hidden.push(mesh)
   else{openShell.remove(mesh);mesh.geometry.dispose()}
  }
  // Trim, arm rest, latches, sill and seat are visible through the opening.
  const trim=new T.Group(),seat=new T.Group()
  panel.add(trim);openShell.add(seat)
  const z=(z1+z2)/2
  box(trim,m.trim,s*(w-.105),sill+base*.47,z,.127,base*.94,length*.97)
  box(trim,m.vent,s*(w-.165),sill+base*.72,z,.039,.11,length*.86)
  box(trim,m.chrome,s*(w-.189),sill+base*.68,z-.212,.016,.026,.175)
  box(trim,m.trim,s*(w-.17),sill+base*.34,z,.14,.062,length*.59)
  const rim=[[s*(w-.113),belt-.03,z1+.03],[s*w*.699,top-.01,z1+.52],[s*w*.677,top,z2-.02],[s*(w-.11),belt,z2]]
  rail(trim,m.rubber,rim,.021)
  facet(trim,m.glass,rim)
  facet(seat,m.vent,[[s*.33,sill,z1],[s*.33,belt,z1],[s*.33,top-.038,z1+.56],[s*.33,top-.038,z2],[s*.33,sill,z2]])
  if(s<0)kit.hoop(seat,m.rubber,-.46,belt-.085,z1+.268,.166,.021,-.29)
  box(seat,m.trim,s*.58,sill-.03,z,.743,.114,length)
  box(seat,m.rubber,s*.54,sill+.12,z+.04,.54,.17,.53)
  box(seat,m.vent,s*.52,sill+.377,z+.269,.515,.61,.14,.15)
  pod(seat,m.trim,s*.52,sill+.69,z+.305,.171,.137,.098)
  box(seat,m.paint,s*.939*w,sill,z,.076,.065,length)
  bake(trim);bake(seat)
 }
 return k=>{
  openShell.visible=k>0
  for(const mesh of hidden)mesh.visible=!openShell.visible
  for(const {joint,s} of doors)joint.rotation.y=s*k*k*(3-2*k)*1.035
 }
}

export function bodywork(body,id,m,kit){
 const {bloom,led}=kit,frame=body.children[0],shape=outline[id]
 const [w,,,,,,y,z,front]=shape
 const originals=frame.children.filter(a=>a.isMesh&&(!a.material.map||a.geometry.attributes.position.count>50&&a.position.lengthSq()===0))
 // Project each lamp onto the body instead of guessing a flat bumper depth.
 frame.updateMatrixWorld(true)
 const ray=new T.Raycaster(),skin=originals.filter(a=>!a.material.transparent)
 function surface(x,y,end){
  const sign=Math.sign(end)
  for(let off=0;off<.34;off+=.055){
   ray.set(new T.Vector3(x,y-off,sign*3.4),new T.Vector3(0,0,-sign))
   const point=ray.intersectObjects(skin,false)[0]?.point
   if(point&&point.z*sign>1.64)return [x,y-off,point.z+.014*sign]
  }
  return [x,y,end]
 }
 const indicators=[],lamp=led('#ffab22'),reverse=led('#eeffff')
 const back=new T.Group();frame.add(back);back.visible=false
 for(const side of [-1,1]){
  const lights=new T.Group();lights.visible=false;frame.add(lights)
  const strip=(x,h,end,len)=>Array.from({length:4},(_,i)=>surface(side*w*(x+len*(i/3-.5)),h,end))
  const tail=strip(.733,y,z,.223)
  kit.rail(lights,lamp,tail,.021)
  kit.rail(lights,lamp,strip(.727,y-.115,front,.205),.019)
  const glow=bloom(lights,'#ff8700',tail[1][0],tail[1][1],tail[1][2]+.042,.78,.36)
  glow.opacity=.95
  kit.rail(back,reverse,strip(.498,y-.07,z,.134),.018)
  indicators.push({side,lights})
 }
 let open,wasOpen=0,prev=0,atBack=false
 const original=new Map()
 function dent(damage,rear){
  if(prev===damage&&(!damage||rear===atBack))return
  prev=damage;atBack=rear
  for(const mesh of originals){
   const attr=mesh.geometry.attributes.position
   if(!original.has(mesh))original.set(mesh,attr.array.slice())
   const a=original.get(mesh),sign=rear?1:-1
   for(let i=0;i<a.length;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2]
    const d=Math.max(0,sign*z-1.63)*damage
    attr.array[i]=x-d*x*.099
    attr.array[i+1]=y+d*(.106+.064*Math.sin(13*x-5*y))
    attr.array[i+2]=z-d*sign*(.27+.075*Math.sin(11*x+14*y))
   }
   attr.needsUpdate=true
  }
 }
 function animate(state){
  for(const {side,lights} of indicators)lights.visible=(state.turn===side||state.turn===2)&&state.blink<.4
  back.visible=state.speed<-.4
  const k=state.opening||0
  if(k!==wasOpen){
   if(!open){
    dent(0,false)
    open=makeDoors(frame,shape,m,kit,originals)
   }
   open(k);wasOpen=k
  }
  dent(state.damage||0,!!state.hitRear)
 }
 return animate
}
