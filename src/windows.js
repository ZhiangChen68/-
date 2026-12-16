// Aperture of the left front, right front and the pair of rear panes.
// UI commands change the requested stop, not the position of the glass.
export const glassKeys={BracketLeft:'windowLeft',BracketRight:'windowRight',Backslash:'windowRear',Slash:'windowAll'}
const buttons={windowLeft:0,windowRight:1,windowRear:2,windowAll:3}
const names=['主驾车窗','副驾车窗','后排车窗','全部车窗']
const sequence=[.5,1,0]

export const hasRearWindows=id=>id==='modely'||id==='model3'
export const glassState=()=>({panes:[0,0,0],stops:[0,0,0]})

export function switchGlass(target,action,rear){
 if(!Object.hasOwn(buttons,action))return
 const i=buttons[action]
 if(i===2&&!rear)return '本车后侧窗固定'
 const {stops}=target
 const all=i===3
 const n=rear?3:2
 const prev=stops[all?0:i]
 const mixed=all&&stops.slice(1,n).some(v=>v!==prev)
 const next=mixed?0:sequence[prev*2]
 if(all)stops.fill(next,0,n)
 else stops[i]=next
 return names[i]+' · '+['升起','半开','降下'][next*2]
}

export function moveGlass(target,dt){
 if(!target.stops)return false
 let moving=false
 const step=Math.min(.1,Math.max(0,dt))*.932
 for(let i=0;i<target.panes.length;i++){
  const d=target.stops[i]-target.panes[i]
  if(!d)continue
  moving=true
  target.panes[i]+=Math.max(-step,Math.min(step,d))
 }
 return moving
}
