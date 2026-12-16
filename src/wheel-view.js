// Isolate the inspection pose. The garage borrows the actual vehicle,
// including its chosen wheel style, so undo every override after rendering.
export function wheelStudy(){
 let rear=false,cutaway=false,rolling=false,angle=0,center=true
 function reset(){
  rear=cutaway=rolling=false
  angle=0;center=true
 }
 function action(k){
  if(k==='roll')rolling=!rolling
  if(k==='axle'){rear=!rear;center=true}
  if(k==='rotor'){cutaway=!cutaway;center=true}
 }
 function tick(dt){
  if(!rolling)return false
  angle=(angle+Math.min(.075,Math.max(0,dt))*.865)%(2*Math.PI)
  return true
 }
 const title=()=>(rear?'后轮':'前轮')+(cutaway?'制动盘':'轮毂')
 function update(button,active){
  for(const [k,flag,txt] of [['rotor',cutaway,cutaway?'装回':'制动'],['axle',rear,rear?'前轮':'后轮'],['roll',rolling,rolling?'停止':'慢转']]){
   const b=button(k)
   b.hidden=!active
   b.lastChild.textContent=txt
   b.setAttribute('aria-pressed',String(flag))
  }
 }
 function find(body){
  return body.children.find(j=>j.children[0]?.userData.rim&&j.position.x<0&&(j.position.z>0)===rear)
 }
 function aim(body,focus,hint){
  if(!center)return
  center=false
  const joint=find(body),hub=joint.children[0]
  const {h,mark}=hub.userData.rim
  const plane=hub.getObjectByName('swept track').position.x
  focus.copy(joint.position)
  focus.x+=cutaway?plane:-h
  focus.y+=cutaway?.042:.077
  hint.textContent=title()+' '+(cutaway?'Ø'+joint.userData.disc+' mm':mark)+'　P 前后　H 制动　R 慢转'
 }
 function render(body,draw){
  const hub=find(body).children[0]
  const hidden=[],initial=hub.rotation.x
  try{
   hub.rotation.x-=angle
   if(cutaway)for(const o of hub.children){
    if(o.visible&&o.name!=='brake disc'){hidden.push(o);o.visible=false}
   }
   draw()
  }finally{
   hub.rotation.x=initial
   for(const o of hidden)o.visible=true
  }
 }
 return {aim,render,action,tick,reset,update,title,get cutaway(){return cutaway}}
}
