import * as T from 'three'

const {sin,cos,PI}=Math
const {lerp,clamp}=T.MathUtils
const start=-2.191,end=-1.766,inner=.406,outer=.795,swing=.502
const width=outer-inner

// Travel, rather than elapsed time, allows reversal midway through a cycle.
export function lampTravel(value,on,dt){
 const step=clamp(dt,0,.12)/.453
 return on?Math.min(1,value+step):Math.max(0,value-step)
}

export function lampStations(values){
 const rows=values.slice()
 rows.push(start,end)
 return rows.sort((a,b)=>a-b)
}

export function lampEdges(rows){
 // Insert both vertical edges into each cross section. The stationary
 // fender, ledge and well will all reuse the same corner coordinates.
 for(const row of rows){
  const edge=(a,b,x)=>{
   const t=clamp((x-Math.abs(a[0]))/Math.max(.001,Math.abs(b[0])-Math.abs(a[0])),.01,.99)
   return a.map((v,i)=>lerp(v,b[i],t))
  }
  const a=edge(row[0],row[1],inner),b=edge(row[2],row[3],outer)
  row.splice(3,0,b);row.splice(1,0,a)
 }
}

function well(frame,s,rows,geometry,m,kit){
 const {loft,rail,facet}=kit
 const first=rows.findIndex(row=>row[0][2]===start),last=rows.findIndex(row=>row[0][2]===end)
 // Delete only the faces under the moving lid. Preserve the surrounding
 // livery UVs and the smooth normals of the original bonnet.
 const index=geometry.index.array,keep=[],columns=rows[0].length
 for(let i=0;i<index.length;i+=6){
  const row=Math.floor(index[i]/columns),col=index[i]%columns
  if(row>=first&&row<last&&col>=1&&col<4)continue
  for(let j=0;j<6;j++)keep.push(index[i+j])
 }
 geometry.setIndex(keep)
 const field=rows.slice(first,last+1).map(row=>row.slice(1,5))
 const border=[...field[0],...field.slice(1).map(row=>row[3]),
  ...field.at(-1).slice(0,3).reverse(),...field.slice(0,-1).reverse().map(row=>row[0])]
 const seat=border.map(([x,y,z])=>[[x,y-.0005,z],[x,y-.013,z],[x,.442,z]])
 loft(frame,m.vent,seat,s>0)
 facet(frame,m.trim,[[inner*s,.442,start],[outer*s,.442,start],[outer*s,.442,end],[inner*s,.442,end]])
 rail(frame,m.rubber,seat.map(row=>row[0]),.0024,96)
 function deck(x,z){
  let i=1
  while(i<field.length-1&&field[i][0][2]<z)i++
  const height=row=>{
   let j=1
   while(j<3&&Math.abs(row[j][0])<x)j++
   const a=row[j-1],b=row[j]
   return lerp(a[1],b[1],(s*x-a[0])/(b[0]-a[0]))
  }
  const a=field[i-1],b=field[i]
  return lerp(height(a),height(b),(z-a[0][2])/(b[0][2]-a[0][2]))
 }
 return deck
}

export function popUp(frame,s,rows,geometry,m,kit){
 const {loft,rail,steps,facet,bake,std,led}=kit
 const deck=well(frame,s,rows,geometry,m,kit)
 const pivot=deck(inner+width*.5,end)+.005
 const joint=new T.Group(),lamp=new T.Group()
 joint.name='headlamp hinge';lamp.name='pop-up lamp'
 frame.add(joint);joint.position.set(0,pivot,end)
 joint.add(lamp);lamp.position.set(0,-pivot,-end)
 const point=(x,y,z)=>[s*x,y,z]
 const open=(x,y,z)=>point(x,pivot+(y-pivot)*cos(swing)+(z-end)*sin(swing),
  end-(y-pivot)*sin(swing)+(z-end)*cos(swing))
 const shell=std(0x141823,.359,.261,{side:T.DoubleSide})
 const edge=std(0x373b45,.425,.374,{side:T.DoubleSide})
 const lip=steps(16,0,1,v=>steps(16,0,1,u=>{
  const bevel=Math.abs(u*2-1)**12,bow=Math.abs(v*2-1)**20
  const x=inner+.004+u*(width-.008)+.008*(1-2*u)*bevel*bow
  const z=lerp(start+.014,end-.004,v)+.008*(1-2*v)*bevel*bow
  return point(x,deck(x,z)+.0025-.0013*(bevel+bow),z)
 }))
 loft(lamp,m.paint,lip,s<0)
 const border=[...lip[0],...lip.slice(1).map(row=>row.at(-1)),
  ...lip.at(-1).slice(0,-1).reverse(),...lip.slice(0,-1).reverse().map(row=>row[0])]
 loft(lamp,m.paint,border.map(([x,y,z])=>[[x,y,z],[x,y-.006,z],[x*.997,y-.01,z+.001]]),s>0)
 const underside=lip.map(row=>row.map(([x,y,z])=>[x,y-.009,z+.001]))
 loft(lamp,shell,underside,s>0)
 // Layer the outer frame, rubber seal and perforated sides over the two
 // actual reflectors. Transform the deployed profiles back to rest space.
 const middle=(inner+outer)/2
 const face=(x,h,d=0)=>open(middle+x,.769+h,-2.138+.094*h+d)
 const rounded=(w,h,d,u=0,n=48)=>{
  const power=t=>Math.sign(t)*Math.pow(Math.abs(t),.336)
  return steps(n,0,2*PI,t=>face(u+w*power(cos(t)),h*power(sin(t)),d))
 }
 const seal=rounded(.182,.078,.007)
 const bezel=rounded(.179,.075,-.002)
 const back=rounded(.178,.072,.082)
 loft(lamp,shell,[back,seal,bezel,rounded(.169,.064,-.004),rounded(.16,.059,.018)])
 facet(lamp,shell,back)
 const crown=underside[0]
 loft(lamp,shell,crown.map(([x,y,z])=>[[x,y,z],open(Math.abs(x),.841,-2.139),open(Math.abs(x),.83,-2.124)]))
 loft(lamp,shell,steps(18,-.183,.183,x=>[face(x,-.059,.009),face(x,-.079,.001),
  open(middle+x,.676,-2.136),open(middle+x,.641,-2.081)]))
 const floor=steps(23,0,1,t=>[-1,1].map(w=>open(middle+w*.181,.684+.029*t*t,-2.133+.346*t)))
 loft(lamp,edge,floor)
 for(let j=0;j<2;j++){
  const side=j?1:-1
  loft(lamp,shell,underside.map((row,i)=>{
   const t=i/(underside.length-1)
   const t0=row[j?row.length-1:0]
   return [t0,open(middle+side*.183,.684+.029*t*t,-2.133+.346*t)]
  }))
  const x=middle+.184*side
  facet(lamp,shell,[open(x,.663,-2.121),open(x,.685,-2.143),open(x,.827,-2.141),
   open(x,.836,-2.062),open(x,.702,-2.025)])
  for(let i=0;i<4;i++){
   const z=-2.071+i*.036
   const fin=[open(x,.706,z),open(x,.807-i*.015,z+.019)]
   rail(lamp,edge,fin,.0028,5)
  }
 }
 const chrome=std(0xd5dadc,.916,.158,{side:T.DoubleSide})
 const ribs=std(0xa2aab7,.62,.196,{side:T.DoubleSide})
 const glass=std(0xb2d7ee,.236,.139,{side:T.DoubleSide,transparent:true,opacity:.241,depthWrite:false})
 glass.name='lens cover'
 const diodes=[]
 for(const side of [-1,1]){
  const offset=.083*side
  const guide=led(0x5b6b77,{side:T.DoubleSide})
  guide.name=side===1?'retractable low beam':'retractable high beam'
  diodes.push(guide)
  const rim=(w,h,d)=>rounded(w,h,d,offset,44)
  loft(lamp,chrome,[rim(.082,.059,.018),rim(.081,.056,-.003),rim(.076,.052,-.005),rim(.074,.05,.004)])
  const bowl=[rim(.074,.05,.002),rim(.064,.046,.029),rim(.047,.033,.052),rim(.024,.016,.068)]
  // Adjacent reflector facets meet along a common edge. Duplicating the
  // underlying bowl would leave two metals competing at the same depth.
  for(let j=0;j<44;j++)loft(lamp,j%2?ribs:chrome,bowl.map(row=>[row[j],row[j+1]]))
  const lens=[rim(.075,.051,.001),rim(.073,.049,-.006),rim(.047,.034,-.01),rim(.019,.012,-.012)]
  loft(lamp,glass,lens);facet(lamp,glass,lens.at(-1))
  const hot=rim(.049,.031,.031)
  loft(lamp,guide,[rim(.067,.043,.027),hot])
  facet(lamp,guide,hot)
  for(let j=0;j<12;j++){
   const x=(j-5.5)*.0118,y=.047-.006*(x/.065)**4
   rail(lamp,glass,steps(7,-1,1,t=>face(offset+x,y*t,-.013+.003*(t*t+(x/.064)**2))),.00087,8)
  }
 }
 for(const x of [-.16,.16])for(const h of [-.066,.066]){
  const screw=kit.pod(lamp,chrome,...face(x,h,-.004),.003,.003,.002)
  screw.rotation.x=-swing
 }
 bake(lamp)
 return (t,light)=>{
  joint.rotation.x=swing*t*t*(3-2*t)
  const lit=t>.74&&light!=='off'
  diodes[1].userData.powered=lit
  diodes[1].color.set(!lit?0x526575:light==='high'?0xffffff:0xfff3cb)
  diodes[0].color.set(lit&&light==='high'?0xf9fdff:0x35424c)
 }
}
