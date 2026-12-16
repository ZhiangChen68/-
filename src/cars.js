// Stable ids are saved locally. Speeds are in m/s and dimensions are in metres.
export const cars=[
 {id:'gt',code:'GT-07',label:'赛道超跑',tint:'#ff414c',description:'长直道上开启氮气，冲击全车库最高时速。',
  max:72.2,cruise:64,launch:13.2,fade:7.1,boost:16,braking:23,turn:1,slide:.46,dirt:1,eye:1.09,height:1.28,tone:1},
 {id:'drift',code:'DR-86',label:'漂移街车',tint:'#448aff',description:'转向灵敏，拉起手刹就能让车尾滑出弯道。',
  max:66.1,cruise:57,launch:14.7,fade:8.7,boost:15,braking:22,turn:1.15,slide:.69,dirt:1.04,eye:1.13,height:1.36,tone:1.19},
 {id:'trail',code:'RX-4',label:'越野 SUV',tint:'#ffb32e',description:'坐姿更高，驶离柏油路后依旧加速有力。',
  max:58.9,cruise:50,launch:11.7,fade:5.9,boost:13,braking:20,turn:.89,slide:.31,dirt:.21,eye:1.55,height:2.11,tone:.79},
 {id:'electric',code:'E-9',label:'纯电轿跑',tint:'#69ffeb',description:'电机起步最快，松开油门时减速更明显。',
  max:70,cruise:60,launch:18.2,fade:13,boost:14,braking:26,turn:1.03,slide:.35,dirt:1,eye:1.22,height:1.5,tone:0}
]

export const acceleration=(car,speed)=>car.launch-car.fade*Math.min(speed/68,1)
export function sprint(car){
 // Use the same fixed step and on-road resistance as driving, without boost.
 let speed=0,ticks=0
 while(speed<100/3.6){
  speed+=(acceleration(car,speed)-.22-.028*speed)/90
  ticks++
 }
 return (ticks/90).toFixed(2)
}
