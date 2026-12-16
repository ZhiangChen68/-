import {clockText} from './climate.js'
import {el,zone} from './hud.js'
import {clock,instruments,navigationScreen,passenger} from './instrument-art.js'

export function makeCluster(group,x,f8){
 const dial=instruments(group,x,f8?619:622,f8)
 const aux=f8?passenger(group):navigationScreen(group)
 const chrono=f8?null:clock(group)
 let frame=0,map=0
 return (p,km,env,force)=>{
  if(force||env.time>=frame){
   dial(p,km);frame=env.time+1/45
  }
  if(force||env.time>=map){
   if(f8)aux(p,env,km)
   else{
    chrono(p,env)
    aux(p,el('radar'),zone(p),clockText((env.hour??12)*60))
   }
   map=env.time+(force?0:f8?.05:.083)
  }
 }
}
