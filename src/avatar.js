import * as T from 'three'
const pi=Math.PI,tau=2*pi
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.76})
const polymer=new T.MeshStandardMaterial({color:0xeff4f6,metalness:.32,roughness:.24})
const lens=new T.MeshPhysicalMaterial({color:0x16364a,envMapIntensity:1.66,metalness:.61,roughness:.115,clearcoat:.94})
// Batch the seams and padding of each rigid segment. Elbows, knees, ankles,
// shoulders, neck and hips rotate independently of the torso.
function bake(node){
 const positions=[],normals=[],colors=[],faces=[]
 for(const piece of [...node.children]){
  if(!piece.isMesh||!piece.userData.color)continue
  const off=positions.length/3
  piece.updateMatrix()
  const g=piece.geometry.applyMatrix4(piece.matrix)
  positions.push(...g.attributes.position.array)
  normals.push(...g.attributes.normal.array)
  const rgb=piece.userData.color.toArray()
  for(let i=0;i<g.attributes.position.count;i++)colors.push(...rgb)
  for(const n of g.index.array)faces.push(n+off)
  node.remove(piece);g.dispose()
 }
 if(!positions.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(faces);node.add(new T.Mesh(g,cloth))
}
const black=0x101923,trim=0x283c4b,white=0xf4f7ee
function section(p,x=0,y=0,z=0){
 const node=new T.Group();node.position.set(x,y,z);p.add(node);return node
}
function part(p,g,c,x,y,z,rx=0,rz=0){
 const mesh=new T.Mesh(g,c.isMaterial?c:cloth)
 if(!c.isMaterial)mesh.userData.color=new T.Color(c)
 mesh.position.set(x,y,z);mesh.rotation.set(rx,0,rz);p.add(mesh)
 return mesh
}
const tube=(p,c,x,y,z,r1,r2,l)=>part(p,new T.CylinderGeometry(r1,r2,l,16),c,x,y,z)
const box=(p,c,x,y,z,w,h,d,rx,rz)=>part(p,new T.BoxGeometry(w,h,d),c,x,y,z,rx,rz)
function pod(p,c,x,y,z,w,h,d){
 const a=part(p,new T.SphereGeometry(1,18,12),c,x,y,z)
 a.scale.set(w,h,d);return a
}
function arm(body,s,accent){
 const upper=section(body,s*.221,.475,0),elbow=section(upper,0,-.29,0)
 pod(upper,black,0,0,0,.097,.096,.101)
 tube(upper,trim,0,-.152,0,.091,.067,.288)
 tube(upper,accent,0,-.077,0,.096,.091,.079)
 tube(upper,white,0,-.139,0,.086,.081,.023)
 box(upper,accent,.078*s,-.168,0,.013,.125,.046)
 pod(elbow,black,0,0,0,.074,.075,.077)
 tube(elbow,black,0,-.125,0,.076,.047,.251)
 tube(elbow,accent,0,-.085,0,.075,.065,.118)
 tube(elbow,white,0,-.188,0,.059,.054,.02)
 tube(elbow,trim,0,-.243,0,.053,.056,.054)
 pod(elbow,black,0,-.308,-.011,.044,.083,.065)
 pod(elbow,trim,-s*.031,-.286,-.061,.021,.048,.027)
 pod(elbow,accent,.036*s,-.318,-.014,.014,.039,.043)
 upper.rotation.z=s*.094
 bake(upper);bake(elbow)
 return {upper,elbow}
}
function leg(root,s,accent){
 const upper=section(root,s*.106),knee=section(upper,0,-.437),shoe=section(knee,0,-.433)
 tube(upper,black,0,-.21,0,.108,.077,.413)
 pod(upper,black,0,-.045,0,.109,.13,.11)
 box(upper,accent,s*.09,-.208,0,.015,.255,.038,0,-s*.066)
 box(upper,trim,s*.078,-.222,.058,.019,.173,.054)
 pod(knee,trim,0,0,-.01,.085,.094,.087)
 tube(knee,black,0,-.202,0,.079,.047,.419)
 pod(knee,trim,0,-.12,.025,.077,.134,.058)
 tube(knee,accent,0,-.281,0,.061,.059,.044)
 tube(knee,white,0,-.327,0,.058,.055,.018)
 tube(knee,trim,0,-.382,0,.057,.061,.088)
 pod(shoe,black,0,-.022,-.041,.064,.066,.128)
 box(shoe,black,0,-.071,-.059,.121,.037,.23)
 pod(shoe,accent,0,-.032,-.125,.067,.044,.071)
 box(shoe,white,0,-.063,-.064,.126,.013,.238)
 for(const g of [upper,knee,shoe])bake(g)
 return {upper,knee,shoe}
}
export function makeAvatar(accent=0x13d3bd){
 const body=new T.Group(),root=section(body,0,.92),chest=section(root),head=section(chest,0,.662,-.006)
 body.name='driver'
 pod(root,black,0,.004,0,.204,.136,.141)
 tube(chest,black,0,.269,0,.238,.176,.472).scale.z=.641
 pod(chest,trim,0,.444,0,.27,.135,.143)
 tube(chest,accent,0,.409,0,.24,.218,.12).scale.z=.661
 tube(chest,white,0,.334,0,.221,.212,.023).scale.z=.651
 tube(chest,trim,0,.102,0,.189,.193,.086).scale.z=.719
 box(chest,white,0,.102,-.14,.069,.039,.012)
 box(chest,black,0,.298,-.15,.011,.387,.018)
 for(const s of [-1,1]){
  box(chest,accent,s*.163,.194,.026,.03,.289,.132,0,-s*.17)
  box(chest,white,s*.146,.48,.096,.028,.142,.042,0,-s*.14)
 }
 // Diagonal racing flashes on the back of the overalls.
 for(let i=0;i<3;i++)box(chest,i===2?accent:white,(i-1)*.055,.259,.134,.032,.084,.026,-.08,-.49)
 tube(chest,black,0,.55,0,.112,.141,.103).scale.z=.838
 tube(chest,white,0,.57,0,.113,.115,.017).scale.z=.851
 pod(head,polymer,0,.078,.005,.147,.162,.166)
 pod(head,black,0,.056,-.049,.149,.104,.148)
 const visor=new T.SphereGeometry(1,32,16,pi*.924,pi*1.152,pi*.363,pi*.28)
 const shield=part(head,visor,lens,0,.081,-.018)
 shield.scale.set(.156,.169,.193)
 pod(head,white,0,-.011,-.076,.136,.062,.119)
 box(head,black,0,-.004,-.189,.089,.026,.014,-.123)
 for(const s of [-1,1]){
  pod(head,black,s*.147,.056,-.017,.012,.033,.033)
  pod(head,accent,s*.155,.055,-.018,.008,.02,.021)
  pod(head,accent,s*.037,.205,.004,.016,.038,.099)
 }
 const arms=[arm(chest,-1,accent),arm(chest,1,accent)]
 const legs=[leg(root,-1,accent),leg(root,1,accent)]
 bake(head);bake(chest);bake(root)
 const shade=new T.Mesh(new T.CircleGeometry(.399,32),new T.MeshBasicMaterial({color:0x03060b,transparent:true,opacity:.49,depthWrite:false}))
 shade.rotation.x=-pi/2;shade.position.y=.009;shade.scale.x=.77;body.add(shade)
 let clock=0,phase=0
 function pose(p,dt){
  const v=Math.abs(p.speed),k=T.MathUtils.smoothstep(v,0,1.9),run=T.MathUtils.smoothstep(v,2,6)
  clock+=dt
  phase=(phase+dt*k*(6.1+run*4.46))%tau
  const jump=!p.landed
  const stride=k*(.301+.161*run)
  body.position.set(p.x,p.y,p.z);body.rotation.y=p.bearing??p.yaw
  const lift=.909-(jump?.111:0)-k*(.019+run*.047)
  root.position.y=lift-k*(.017+.035*run)*Math.cos(phase*2)
  chest.rotation.x=-.045*k-.183*run+Math.sin(clock*2)*.0073
  chest.rotation.z=-.035*Math.sin(phase)*k
  chest.rotation.y=.139*k*Math.cos(phase)
  head.rotation.x=-chest.rotation.x*.75
  head.rotation.y=-chest.rotation.y*.57+.121*Math.sin(clock*.94)*(1-k)
  shade.visible=!jump
  for(let i=0;i<2;i++){
   const t=phase+i*pi,c=Math.cos(t),s=Math.sin(t)
   const leg=legs[i],arm=arms[i]
   const ankle=jump?.174+.147*i:.091+k*Math.max(0,-s)*(.119+.264*run)
   const dz=jump?-.221+i*.39:-stride*c+.039
   const dy=root.position.y-ankle,d=clampedDistance(Math.hypot(dy,dz))
   const offset=Math.acos((.437**2+d*d-.433**2)/(.874*d))
   const thigh=Math.atan2(-dz,dy)+offset
   const bend=Math.acos((.437**2+.433**2-d*d)/(2*.437*.433))-pi
   leg.upper.rotation.x=thigh;leg.knee.rotation.x=bend
   leg.shoe.rotation.x=-thigh-bend+.12*k*Math.min(0,s)+.18*run*Math.min(0,s)
   arm.upper.rotation.x=-.174-k*c*(.45+.337*run)-.14*run
   arm.elbow.rotation.x=.305+run*.985+k*.158
  }
 }
 function clampedDistance(d){return Math.min(.8699,Math.max(.11,d))}
 function seated({x,y,z,wheelY,wheelZ,scale},steer=0,inside=false){
  head.visible=!inside
  chest.scale.y=inside?.938:1
  for(const a of arms)a.upper.visible=!inside
  root.position.set(x,y,z);root.scale.setScalar(scale)
  shade.visible=false;chest.rotation.set(.163,-steer*.034,-steer*.024)
  head.rotation.set(-.157,-steer*.224,0)
  for(let i=0;i<2;i++){
   const s=i?1:-1,arm=arms[i],leg=legs[i]
   leg.upper.rotation.x=y>.8?1.474:1.628
   leg.knee.rotation.x=-.94;leg.knee.scale.y=.65
   leg.shoe.rotation.x=-.75
   // Planar two-link reach from shoulder to wheel grip. Height is measured
   // separately for the sedan, SUV and low bucket seats.
   const angle=steer*.615
   const down=.475-(wheelY-y-s*.168*Math.sin(angle))/scale
   const reach=(z+.072-wheelZ)/scale
   const r=Math.max(.073,Math.min(.619,Math.hypot(down,reach)))
   arm.upper.rotation.x=Math.atan2(reach,down)-Math.acos(T.MathUtils.clamp((r*r+.29**2-.33**2)/(.58*r),-1,1))-.163
   arm.upper.rotation.z=-s*(.039+.125*Math.abs(steer))
   arm.elbow.rotation.x=pi-Math.acos(T.MathUtils.clamp((.29**2+.33**2-r*r)/(.58*.33),-1,1))
  }
 }
 return {body,pose,seated}
}
