import {Vector3} from 'three'

// The body factory can scale, reshape and merge headlamps. Derive both
// origins from the finished emitter surfaces, including the folding lamps.
// Only a new position buffer or an impact requires resampling the vertices.
function centres(node){
 const local=[new Vector3(),new Vector3()],counts=[0,0]
 let attribute,revision
 return points=>{
  const p=node.geometry.attributes.position
  if(attribute!==p||revision!==p.version){
   attribute=p;revision=p.version
   for(let i=0;i<2;i++){local[i].set(0,0,0);counts[i]=0}
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),k=+(x>0),v=local[k]
    v.x+=x;v.y+=p.getY(i);v.z+=p.getZ(i);counts[k]++
   }
   for(let i=0;i<2;i++)if(counts[i])local[i].multiplyScalar(1/counts[i])
  }
  node.updateWorldMatrix(true,false)
  for(let i=0;i<2;i++)if(counts[i])points[i].copy(local[i]).applyMatrix4(node.matrixWorld)
 }
}

export function projectorRig(frame){
 const near=[],far=[]
 const low=[new Vector3(),new Vector3()],high=[new Vector3(),new Vector3()]
 let relay
 frame.traverse(node=>{
  const mat=node.material
  if(mat?.name==='matrix projectors'||mat?.name==='retractable low beam'){
   near.push(centres(node))
   if(mat.name==='retractable low beam')relay=mat.userData
  }else if(mat?.name==='high beam projectors'||mat?.name==='retractable high beam')far.push(centres(node))
 })
 const forward=new Vector3(),right=new Vector3()
 return {low,high:far.length?high:null,forward,right,update(main){
  if(!near.length||relay&&!relay.powered)return false
  for(const sample of near)sample(low)
  if(main)for(const sample of far)sample(high)
  forward.set(0,0,-1).transformDirection(frame.matrixWorld)
  right.set(1,0,0).transformDirection(frame.matrixWorld)
  return true
 }}
}
