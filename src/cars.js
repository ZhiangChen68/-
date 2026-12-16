// Stable ids are saved locally. Speeds are in m/s and dimensions are in metres.
// Each horn pairs two pitches in Hz, tuned for the game.
export const cars=[
 {id:'gt',horn:[396,488],code:'GT-07',label:'赛道超跑',tint:'#ff414c',description:'动力和转向均衡，适合初次挑战高架极速。',
  max:72.2,cruise:64,launch:13.2,fade:7.1,boost:16,braking:23,turn:1,slide:.46,dirt:1,eye:1.09,height:1.28,tone:1},
 {id:'drift',horn:[435,535],paint:'#2368ff',code:'DR-86',label:'漂移街车',tint:'#448aff',description:'转向灵敏，拉起手刹就能让车尾滑出弯道。',
  max:66.1,cruise:57,launch:14.7,fade:8.7,boost:15,braking:22,turn:1.15,slide:.69,dirt:1.04,eye:1.13,height:1.36,tone:1.19},
 {id:'trail',horn:[322,405],code:'RX-4',label:'越野 SUV',tint:'#ffb32e',description:'坐姿更高，驶离柏油路后依旧加速有力。',
  max:58.9,cruise:50,launch:11.7,fade:5.9,boost:13,braking:20,turn:.89,slide:.31,dirt:.21,eye:1.55,height:2.11,tone:.79},
 {id:'electric',horn:[421,514],ev:true,paint:'#f6fcff',code:'E-9',label:'纯电轿跑',tint:'#69ffeb',description:'电机起步最快，松开油门时减速更明显。',
  max:70,cruise:60,launch:18.2,fade:13,boost:14,braking:26,turn:1.03,slide:.35,dirt:1,eye:1.22,height:1.5,tone:0},
 {id:'model3',horn:[413,506],code:'Model 3',hasFrunk:true,label:'纯电轿车',brand:'特斯拉',ev:true,tesla:true,paint:'#b71832',tint:'#ff506a',description:'坐姿低，电机响应快，适合城市弯道。',
  max:72.8,cruise:60,launch:17.4,fade:11.2,boost:15,braking:26,turn:1.1,slide:.39,dirt:1,eye:1.17,height:1.442,tone:0},
 {id:'modely',horn:[374,467],code:'Model Y',hasFrunk:true,label:'纯电 SUV',brand:'特斯拉',ev:true,tesla:true,paint:'#f6fcff',tint:'#c3e4ff',description:'坐姿高，转向平稳，适合沿江巡航。',
  max:64.4,cruise:55,launch:15.3,fade:10,boost:14,braking:24,turn:.96,slide:.29,dirt:.57,eye:1.35,height:1.624,tone:0},
 {id:'porsche',horn:[402,490],code:'911 GT3',hasFrunk:true,brand:'保时捷',label:'赛道跑车',tint:'#35adff',description:'制动有力，转向精准，适合九曲弯道。',
  // 992.2 PDK ratios scaled to each tune's top speed. F8 shifts below are game targets.
  redline:9000,shifts:[3.75,2.38,1.72,1.34,1.11,.96,.84].map(n=>.84/n),cylinders:6,
  max:86.1,cruise:72,launch:15,fade:7,boost:19,braking:29,turn:1.12,slide:.37,dirt:1.06,eye:1.075,height:1.279,tone:1.31},
 {id:'ferrari',horn:[458,567],code:'F8 Tributo',brand:'法拉利',label:'中置超跑',tint:'#ffda2d',description:'中置 V8 高转爆发，长直道上全速冲刺。',
  redline:8000,shifts:[72,111,154,194,238,283,340].map(kph=>kph/340),cylinders:8,
  max:94.4,cruise:78,launch:15.8,fade:6.8,boost:21,braking:27,turn:1.04,slide:.51,dirt:1.1,eye:1.025,height:1.206,tone:1.43}
]

for(const car of cars)car.name=car.brand?car.brand+' '+car.code:car.code+' '+car.label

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


// The cockpit and the third-person cabin use one nine-segment shift strip.
export const shiftColor=i=>i<5?'#ff2c0d':i<7?'#4c98ff':'#fbf8ff'
export const shiftLevel=p=>p.engine?Math.max(0,Math.min(9,Math.floor(((p.rpm||0)-4660)/350))):0
