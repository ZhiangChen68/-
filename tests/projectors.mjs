// Measure the live meshes in world coordinates after the car is posed.
// Both road projection and spot lights must follow the same pieces.
export function checkProjectors(){
 const g=window.testGame,{cam,sky}=g,eye=cam.position.clone(),{uBeam,uOptics}=sky.u
 const select=i=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+i,bubbles:true}))
 const pilot={kind:'car',x:-317.51,y:4.1,z:253.6,yaw:1.05}
 let samples=0,highlights=0
 try{
  for(const key of [8,7,6,5,4,3,2,1]){
   select(key)
   const car=g.vehicles.car,{body}=car,id=body.name,frame=body.children[0]
   const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg)}
   const lights=body.parent.children.filter(o=>o.isSpotLight)
   const flares=body.parent.children.find(o=>o.geometry?.attributes.loc?.count===4)
   check(lights.length===2&&flares,'missing projector hardware')
   const saved=body.position.clone(),attitude=body.rotation.clone()
   const v=body.position.clone(),centre=v.clone()
   const reset={car:g.p.car,steer:0,speed:0,time:0,dt:0,light:'off',popup:1}
   function render(ride,load,light,popup=1,first=false){
    const spec={...g.p.car,mods:{...g.p.car.mods,ride}}
    body.position.set(pilot.x,pilot.y,pilot.z)
    body.rotation.set(.09,pilot.yaw,-.046,'YXZ')
    car.animate({...reset,car:spec,light,popup,damage:load,dents:{frontX:.76,rear:0},
     squat:ride?.01:-.011,roll:.019})
    body.updateMatrixWorld(true)
    cam.position.set(0,1,-8).applyMatrix4(body.matrixWorld)
    sky.update(cam,pilot,first,{...g.climate.env,light},body)
   }
   render(0,0,'off')
   const dark=()=>lights.every(l=>!l.intensity)&&!flares.visible&&uBeam.value.z===0
   check(dark(),'lamps left on')
   if(key===2){
    render(0,0,'low',.7)
    check(dark(),'road lit before pop-up clearance')
   }
   for(const [ride,load] of [[0,0],[1,.74],[2,.26],[0,0]])for(const light of ['low','high']){
    render(ride,load,light)
    check(lights.every(l=>l.intensity>0)&&flares.visible&&uBeam.value.z>0,'lamp not lit')
    check(uBeam.value.y===+(light==='high'),'beam selection')
    const aux=light==='high'&&[2,5,6].includes(key)
    check(flares.geometry.instanceCount===(aux?4:2),'optical pair count')
    const {loc}=flares.geometry.attributes
    for(const side of [-1,1])for(let main=0;main<=+aux;main++){
     centre.set(0,0,0)
     let n=0
     frame.traverse(o=>{
      if(!(main?['high beam projectors','retractable high beam']:['matrix projectors','retractable low beam']).includes(o.material?.name))return
      const p=o.geometry.attributes.position
      for(let i=0;i<p.count;i++)if(side*p.getX(i)>0){
       v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
       centre.add(v);n++
      }
     })
     check(n>10,'no emitter vertices')
     centre.multiplyScalar(1/n)
     const j=+(side>0)
     check(centre.distanceTo(v.fromBufferAttribute(loc,j*(1+Number(aux))+main))<.00004,'floating glow')
     if(!main){
      check(lights[j].position.distanceTo(centre)<.00001,'lamp left behind its lens')
      samples++
     }else highlights++
    }
    centre.lerpVectors(lights[0].position,lights[1].position,.5)
    check(v.set(uOptics.value.x,uBeam.value.x,uOptics.value.y).distanceTo(centre)<.00001,'road aim')
    check(uOptics.value.z>.5&&uOptics.value.z<.94,'beam width')
    const f=v.set(0,0,-1).transformDirection(frame.matrixWorld)
    check(Math.abs(f.y/Math.hypot(f.x,f.z)-uBeam.value.w)<1e-6,'suspension pitch')
   }
   render(0,0,'high',1,true)
   check(!flares.visible&&uBeam.value.z>0,'glare in cockpit')
   body.position.copy(saved);body.rotation.copy(attitude);car.animate(reset)
  }
 }finally{
  select(1);cam.position.copy(eye);g.draw()
 }
 return samples+' headlamp origins and '+highlights+' separate high beams, banking, ride, impact, repair and pop-up clearance verified'
}
