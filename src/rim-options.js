import * as T from 'three'
import {wheelBolts} from './brake-set.js'

const tau=2*Math.PI,half=Math.PI/2
// A set of interchangeable rims uses the same bead seat as the factory
// wheel. The tyre and disc stay on the spinning hub, the caliper stays put.
export function interchangeableRims(body,kit,id){
 const {loft,bake,cyl,hoop,facet,steps,std}=kit
 const ds={side:T.DoubleSide}
 const alloy=[null,std(0xd3d9e4,.74,.232,ds),std(0xd1a455,.672,.258,ds),std(0xf1f2f5,.341,.249,ds)]
 const dark=std(0x292d36,.57,.342,ds),polish=std(0xadadb1,.806,.213,ds)
 const recess=std(0x191b21,.33,.564,ds),wall=std(0x313438,.62,.701,{...ds,envMapIntensity:.128})
 const fits=[]
 for(const joint of body.children){
  const hub=joint.children[0],mount=hub?.userData.rim
  if(!mount)continue
  const original=id==='trail'?[hub.getObjectByName('off-road rim')]:
   hub.children.filter(part=>!['tyre tread','tyre wall','brake disc'].includes(part.name))
  fits.push({hub,original,s:Math.sign(joint.position.x),...mount,sets:[]})
 }
 function build({hub,s,h,edge:r},style){
  const frame=new T.Group()
  frame.name='replacement rim'
  const metal=alloy[style],gold=style===2,turbine=style===3,n=[0,5,12,9][style]
  const point=(t,k,d)=>[s*(h+d),r*k*Math.cos(t),s*r*k*Math.sin(t)]
  const ring=(mat,k,d,width)=>hoop(frame,mat,s*(h+d),0,0,r*k,width,0,half,72)
  const band=(mat,profile)=>loft(frame,mat,steps(80,0,tau,t=>profile.map(([k,x])=>point(t,k,x))))
  band(wall,[[.986,-h*2+.024],[.956,-h*2+.032],[.942,-h*2+.055],[.931,-.034],[.918,-.016]])
  band(gold?dark:metal,[[.918,-.016],[.919,-.004],[.927,.003],[.941,.006],[.978,.009],[.996,.006],[1,.002],[.993,-.011]])
  ring(gold?metal:polish,.982,.007,.003)
  ring(gold?polish:dark,.953,.007,.0018)
  for(let i=0;i<n;i++){
   const phase=i*tau/n
   // Half-width and rake vary along the spoke. Its four bevels roll down
   // to a closed underside with room for the fixed brake assembly.
   const profile=turbine?
    [[.247,.237,-.187,.002],[.367,.255,-.134,.007],[.51,.243,.021,.012],
     [.757,.196,.216,.014],[.846,.173,.267,.012],[.907,.151,.296,.009],[.956,.133,.316,.006]]:
    gold?
    [[.235,.198,0,.001],[.312,.14,.011,.004],[.405,.097,.023,.007],
     [.607,.054,.052,.01],[.814,.046,.068,.011],[.898,.054,.074,.006],[.945,.073,.074,.003]]:
    [[.198,.585,0,.002],[.251,.482,.004,.003],[.304,.341,.008,.004],
     [.428,.213,.019,.008],[.584,.13,.037,.013],[.799,.089,.065,.014],[.88,.098,.079,.011],
     [.92,.131,.086,.008],[.953,.147,.096,.004]]
   function spoke(data,mat,twist=1){
    const rows=data.map(([k,a,u,d])=>{
     const v=(t,x)=>point(phase+twist*(u+t*a),k,d+x)
     const rise=turbine?.006:.002
     return [v(-.94,-.019),v(-1,-.004),v(-.94,-.0014),v(-.838,.0004),v(-.47,rise),
      v(.18,gold?.001:.0004),v(.674,turbine?-.005:.0019),v(.944,-.002),v(1,-.006),v(.91,-.019)]
    })
    loft(frame,mat,rows.map(row=>row.slice(1,-1)))
    loft(frame,gold?metal:polish,rows.map(row=>row.slice(0,2)))
    loft(frame,dark,rows.map(row=>[row[8],row[9],row[0]]))
    facet(frame,mat,rows.at(-1))
    facet(frame,mat,rows[0])
   }
   spoke(profile,gold?dark:metal)
   if(gold)spoke([[.37,.084,.011,.006],[.515,.041,.074,.009],[.725,.031,.124,.012],
    [.87,.026,.151,.009],[.944,.035,.161,.003]],metal,-1)
  }
  const disc=(mat,d,radius,thickness,n=52)=>cyl(frame,mat,s*(h+d),0,0,radius,radius,thickness,0,half,n)
  const mid=id==='porsche'?.055:id==='trail'?.092:.074
  disc(dark,-.019,mid,.035)
  disc(gold?dark:metal,.001,mid,.014)
  if(id!=='porsche'){
   for(const [angle,distance] of wheelBolts(id)){
    const [,y,z]=point(angle,distance/r,0)
    const fastener=(mat,d,size,sides)=>cyl(frame,mat,s*(h+d),y,z,size,size,.006,0,half,sides)
    fastener(recess,.011,.0154,18);fastener(polish,.0145,.01,6);fastener(dark,.018,.0051,6)
   }
  }else{
   disc(recess,.015,.047,.019,16)
   for(let i=0;i<16;i++){
    const t=i*tau/16
    kit.box(frame,polish,s*(h+.022),.043*Math.cos(t),.043*Math.sin(t),.01,.006,.006,t)
   }
  }
  const cap=id==='porsche'?.027:.018
  disc(recess,cap-.003,.031,.012)
  ring(metal,.029/r,cap+.002,.002)
  const sign=(u,v)=>[s*(h+cap+.004),u*.016,v*.016*s]
  facet(frame,metal,[sign(.034,-1),sign(.81,-.8),sign(.221,.959),sign(-.28,1)])
  facet(frame,metal,[sign(-.31,-1),sign(-.737,-.94),sign(-.516,.301)])
  const stem=point(.5*tau/n+(turbine?.28:.014),.89,-.009)
  cyl(frame,recess,...stem,.005,.007,.033,0,half,12)
  cyl(frame,polish,stem[0]+s*.018,stem[1],stem[2],.0047,.0047,.005,0,half,12)
  bake(frame);hub.add(frame)
  return frame
 }
 return i=>{
  for(const fit of fits){
   if(i&&!fit.sets[i])fit.sets[i]=build(fit,i)
   for(const node of fit.original)node.visible=!i
   fit.sets.forEach((node,j)=>node.visible=j===i)
  }
 }
}
