// Keep the total scalar used for handling, prices and pre-2.0 saves.
// Each end carries its own share and a contact centre in vehicle space.
const bound=(v,min,max)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):0

export function dents(value,total){
 return {rear:bound(value?.rear,0,total),frontX:bound(value?.frontX,-1,1),rearX:bound(value?.rearX,-1,1)}
}

export function applyImpact(car,speed,rear,x){
 if(!Number.isFinite(speed)||speed<5)return
 const extra=Math.min(1-car.damage,.022+(speed-5)*.008)
 if(extra<=0)return
 const data=dents(car.dents,car.damage)
 const old=rear?data.rear:car.damage-data.rear
 const key=rear?'rearX':'frontX'
 data[key]+=(bound(x,-1,1)-data[key])*extra/(old+extra)
 if(rear)data.rear+=extra
 car.damage+=extra
 car.dents=data
}
