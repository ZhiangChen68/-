import {Frustum,Group,Matrix4} from 'three'

// Submit the material programs together before the driver has to provide
// uniforms for the first draw. Each pass gets its own lights, layers and
// output space. The cube probe needs all six faces, not just its first one.
export function warmMaterials(renderer,scene,camera,allDirections=false){
 scene.updateMatrixWorld()
 camera.updateWorldMatrix(true,false)
 const projection=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const view=new Frustum().setFromProjectionMatrix(projection)
 const batch=new Group()
 scene.traverseVisible(node=>{
  if(!node.material||node.material.visible===false||!node.layers.test(camera.layers))return
  if(!allDirections&&node.frustumCulled&&!node.isSprite&&!view.intersectsObject(node))return
  // A temporary list for compile only. Preserve each node's real parent.
  batch.children.push(node)
 })
 renderer.compile(batch,camera,scene)
}
