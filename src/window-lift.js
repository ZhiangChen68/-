import * as T from 'three'

// The winding glass uses the stamped paths of the actual door, including
// its rake and curvature. Lower nodes stay seated in the sill channel. A
// moving cut along each path removes the part retracted into the door.
function lift(mesh,columns,sill,sign,kit){
 const geo=mesh.geometry,{position,normal}=geo.attributes
 const count=position.count/columns
 const points=position.array.slice(),normals=normal.array.slice()
 geo.computeBoundingSphere()
 let travel=0
 for(let i=0;i<count;i++){
  const off=i*columns*3
  travel=Math.max(travel,points[off+1]-points[off+sill*3+1])
 }
 // A ground and polished edge runs between the two surfaces of the glass.
 // Do not extend the edge along the sill where the pane has disappeared.
 const rim=new T.BufferGeometry(),ix=[],coords=new T.BufferAttribute(new Float32Array(count*12),3)
 rim.setAttribute('position',coords)
 for(let i=1;i<count;i++)for(let j=0;j<3;j++){
  const a=4*i+j
  ix.push(a-4,a,a-3,a-3,a,a+1)
 }
 rim.setIndex(ix)
 const trim=kit.std(0x73938f,.513,.234,{side:T.DoubleSide})
 const edge=kit.mesh(mesh,rim,trim)
 edge.name='exposed pane edge';edge.frustumCulled=false
 position.setUsage(T.DynamicDrawUsage)
 normal.setUsage(T.DynamicDrawUsage)
 coords.setUsage(T.DynamicDrawUsage)
 return k=>{
  edge.visible=k>0&&k<1
  if(k===1)return
  if(!k){
   position.array.set(points);normal.array.set(normals)
  }else{
   for(let i=0;i<count;i++){
    const row=i*columns,first=3*row+1,end=first+3*sill
    const h=points[first]-k*travel,bottom=points[end]
    let j=0
    while(j<sill&&points[first+3*(j+1)]>h)j++
    const b=first-1+3*j,c=b+3
    const t=j===sill?0:T.MathUtils.clamp((points[b+1]-h)/Math.max(.00001,points[b+1]-points[c+1]),0,1)
    for(let a=0;a<3;a++){
     const q=points[b+a],n=normals[b+a]
     const p=t?q+(points[c+a]-q)*t:q,m=t?n+(normals[c+a]-n)*t:n
     for(let v=0;v<=sill;v++){
      const u=3*(row+v)+a
      position.array[u]=v<=j?p:points[u]
      normal.array[u]=v<=j?m:normals[u]
     }
    }
    const x=position.getX(row),y=position.getY(row),z=position.getZ(row)
    const fade=T.MathUtils.smoothstep(h-bottom,0,.019),width=.00225*sign*fade
    coords.setXYZ(4*i,x-width,y-.001*fade,z)
    coords.setXYZ(4*i+1,x-width*.65,y+.00045*fade,z)
    coords.setXYZ(4*i+2,x+width*.79,y+.00042*fade,z)
    coords.setXYZ(4*i+3,x+width,y-.0014*fade,z)
   }
   coords.needsUpdate=true
   rim.computeVertexNormals()
  }
  position.needsUpdate=normal.needsUpdate=true
 }
}

export function windowLifts(frame,kit,m){
 const lifts=[]
 for(const part of frame.children){
  const {swing,rearDoor,guide}=part.userData
  if(!guide)continue
  const {columns,sill,bead}=guide
  const glass=part.children.find(o=>o.material?.name==='glazing')
  const strip=bead&&part.children.find(o=>o.material===m.metal)
  const index=rearDoor?2:swing>0?1:0
  let animate,last=0
  lifts.push(state=>{
   const k=T.MathUtils.clamp(state.panes?.[index]||0,0,1)
   // An already lowered frameless window clears the seal without having
   // to dip a second time when its door opens.
   glass.position.y=-(glass.userData.dip||0)*(1-T.MathUtils.smoothstep(k,0,.045))
   if(k===last)return
   glass.visible=k<1
   if(strip)strip.visible=k===0
   animate??=lift(glass,columns,sill,swing,kit)
   animate(k)
   last=k
  })
 }
 return state=>{for(const update of lifts)update(state)}
}
