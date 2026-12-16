// Front doors face south. The driveway is shared by normal travel, map
// arrivals, new sessions and the exit from the walkable private collection.
export const homes=[
 {name:'梧桐里公寓',district:'武康路',x:-1344,z:2106,price:6500,finish:'#fb9066',view:'红砖里弄 · 法桐街景'},
 {name:'云端公馆',district:'浦东外环',x:2784,z:-1014,price:24800,finish:'#5ce9fc',view:'玻璃天幕 · 高架夜景'},
 {name:'东滩庭院',district:'崇明岛',x:1134,z:-2934,price:39800,finish:'#d7ea80',view:'木色庭廊 · 风车稻田'}
]
export const driveway=h=>({x:h.x,z:h.z+29,yaw:Math.PI})
export function closeHome(p){
 if(p.kind==='air'||p.y>2||p.y<0||p.grade)return -1
 return homes.findIndex(h=>Math.abs(p.x-h.x)<16&&p.z>=h.z&&p.z<h.z+43)
}
export const destinations=[
 {name:'外滩大道',x:-255,z:422,yaw:0},
 {name:'陆家嘴',x:268,z:-453,yaw:0},
 {name:'南浦螺旋引桥',x:-2198,z:1332,yaw:Math.PI/2},
 {name:'越江隧道',x:-1158,z:2644,yaw:-Math.PI/2},
 {name:'浦东高架路',x:2444,z:1820,yaw:0},
 {name:'武康路',x:-1300,z:2156,yaw:Math.PI/2},
 {name:'虹桥跑道',x:-3330,z:404,yaw:0},
 {name:'崇明西桥',x:508,z:-1901,yaw:0},
 {name:'东滩公路',x:1740,z:-3364,yaw:Math.PI/2},
 {name:'浦江赛车场',x:-3180,z:-2150,yaw:0},
 {name:'东港集装箱码头',x:3120,z:3604,yaw:-Math.PI/2}
]
