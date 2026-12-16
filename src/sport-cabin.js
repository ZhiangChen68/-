import * as T from 'three'
import {makeRack} from './rack.js'
import {makeCluster} from './sport-cluster.js'
import {paddle} from './gt-paddles.js'
import {canvasLayer,gradient,radial,fill,stroke,panel,disc,stitching,label,fabric} from './cabin-tools.js'

const {PI}=Math
const width=1672,height=941,panelWidth=2240
const vertical=(c,y1,y2,...colors)=>gradient(c,0,y1,0,y2,...colors)
function weave(c,path){
 c.save()
 c.clip(new Path2D(path))
 const tile=document.createElement('canvas')
 tile.width=tile.height=32
 const ctx=tile.getContext('2d')
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  const x=4*i,y=4*j,up=(i+j)%4<2
  ctx.fillStyle=gradient(ctx,x,y,x+(up?4:0),y+(up?0:4),'#09090b',up?'#2b2b2d':'#1a1819','#0e0c0d')
  ctx.fillRect(x,y,4,4)
 }
 c.fillStyle=c.createPattern(tile,'repeat')
 c.rotate(.41);c.fillRect(-1200,-1500,4000,4000)
 c.restore()
}
function shell(c,f8,thread,paint){
 const black='#09080b',silver='#b9aa98'
 const v=(a,b,...colors)=>vertical(c,a,b,...colors)
 // Recessed front arches remain visible above the cowl on both cars.
 for(const s of [-1,1]){
  c.save()
  if(s>0){c.translate(1672,0);c.scale(-1,1)}
  const arch=f8?'M188 538 Q331 405 640 515L732 560Z':'M196 548Q358 428 626 520L679 560Z'
  fill(c,arch,v(460,532,'#fffddd',paint,paint,'#0e0b11'))
  stroke(c,arch,paint,3)
  c.globalCompositeOperation='source-atop'
  fill(c,'M248 497Q361 433 532 512Q385 468 270 524Z',gradient(c,290,500,447,498,'#241934cc','#fff8dcab','#e3e7ff00'))
  c.restore()
 }
 // Soft-touch A pillars, windscreen rubber, narrow visor and speaker grilles.
 fill(c,'M0 0H1672V26Q490 2 271 60L0 150Z',v(0,58,'#121012','#1e1b1c','#463f3d','#100f11'))
 for(const s of [-1,1]){
  c.save()
  if(s>0){c.translate(1672,0);c.scale(f8?-.62:-.53,1)}
  const edge=f8?'M260 17Q134 51 338 523':'M210 0Q128 52 294 525'
  stroke(c,edge,'#08090b',13)
  fill(c,edge+'L222 538Q92 213 -5 129V0Z',
   gradient(c,63,191,226,137,'#120e0d','#786861','#1a1618','#312c30','#4a4644','#19171c','#0a090d'))
  stroke(c,edge,'#6a6160',2.3)
  const seam='M4 0Q60 66 262 536'
  stroke(c,seam,'#1a141a',15);stroke(c,seam,'#392f2e',6)
  stitching(c,'M15 -2Q81 82 274 528',thread,1.77)
  fill(c,'M92 0L217 0Q143 21 152 104L91 91Z',v(0,90,'#100e10','#272428','#19171c'))
  stroke(c,'M114 3L145 106','#40373a',2.5)
  stroke(c,'M119 4L147 103','#100d0e',3)
  c.restore()
 }
 const top='M-5 539Q571 466 1292 510Q1512 518 1685 499'
 fill(c,top+'V960H-5Z',v(499,904,'#675952','#403b3b','#0b0b0e','#2c2a30','#0f0d10','#08080a'))
 stroke(c,top,black,7)
 const window='M0 534L195 515Q231 512 253 562L284 914L0 958Z'
 fill(c,window,gradient(c,0,532,60,895,'#8a7673','#42383a','#292328','#151318','#121013','#363035','#0d0c0f'))
 stroke(c,'M2 547L199 529Q230 527 251 571',black,4)
 for(const y of [0,9]){
  c.save();c.translate(0,y);stitching(c,'M0 557L201 538Q225 537 247 577',thread,1.9);c.restore()
 }
 fill(c,'M0 671L111 639Q170 619 172 590L225 580L224 639Q190 685 0 719Z','#08080a')
 weave(c,'M0 674L153 628L189 602L193 645L0 700Z')
 stroke(c,'M0 666L108 636Q174 614 165 591L201 585Q215 622 178 652',v(573,666,silver,'#423639','#978a78','#473839'),6)
 stroke(c,'M0 691L120 651Q175 636 180 595','#85756d',3)
 fill(c,'M0 943L115 788Q191 722 217 797L205 965Z',v(758,934,'#3a3331','#242124','#121013'))
 stroke(c,'M-5 901L123 765Q216 703 232 808',black,12)
 stitching(c,'M-5 888L118 756Q217 695 239 798',thread)
 const shade=radial(c,f8?797:739,765,574,'#030407','#040405da','#0d091055','#0000')
 c.globalCompositeOperation='source-atop';c.fillStyle=shade;c.fillRect(0,469,width,490)
 c.globalCompositeOperation='source-over'
 fabric(c,18)
}
function vent(c,x,y,r,thread){
 c.save();c.translate(x,y);c.scale(r/100,r/100)
 c.shadowBlur=16;c.shadowColor='#060507';c.shadowOffsetY=9
 disc(c,0,0,108,'#060608')
 c.shadowColor='transparent'
 const metal=gradient(c,-56,-89,77,81,'#302729','#d9cdb5','#837569','#40352e','#15171b','#919090','#1d1917')
 disc(c,0,0,104,metal);disc(c,0,0,99,'#101011')
 disc(c,0,0,94,thread)
 disc(c,0,0,92,radial(c,6,12,98,'#141318','#080709','#050509','#292428'))
 c.save()
 for(let i=0;i<14;i++){
  c.rotate(PI/7)
  fill(c,'M-7 -24L-20 -83L-13 -90L4 -25Z',gradient(c,-9,-42,3,-46,'#141212','#61564f','#0e0e10'))
  stroke(c,'M-5 -19L-15 -88','#594c44',1.5)
 }
 c.restore()
 disc(c,0,0,32,'#0c0b0c');disc(c,0,0,31,metal)
 disc(c,0,0,27,'#171414');disc(c,0,0,23,metal)
 stroke(c,'M-21 -10L26 -3M-26 3L19 12','#3e3630',2)
 c.restore()
}
function switchBank(c,x,y,span,items){
 const v=(a,b,...colors)=>vertical(c,a,b,...colors)
 c.save();c.translate(x,y)
 const w=span/items.length
 panel(c,-14,-13,span+28,81,22,v(-12,69,'#5f5551','#131216','#060507','#302727'))
 panel(c,-8,-6,span+16,66,16,'#050507')
 for(const [i,s] of items.entries()){
  const u=i*w
  panel(c,u,0,w-3,48,6,v(0,48,'#2b2729','#0b0a0c','#151418','#342e2e','#0b0a0b'))
  panel(c,u+7,4,w-17,14,3,v(5,18,'#352f29','#e7d7c8','#372d29','#776d68'))
  label(c,s,u+w*.5,33,12,s==='△'?'#f04935':'#ccc5be')
 }
 c.restore()
}
function cockpit(c,f8,thread){
 const dark='#080709',v=(a,b,...colors)=>vertical(c,a,b,...colors)
 const trim=gradient(c,254,554,1467,690,'#594942','#d7c8bf','#62544d','#dfd6cd','#312d2c','#97918b')
 if(f8){
  // Passenger-side display between a carbon shelf and the leather knee pad.
  const sweep='M1048 534Q1124 558 1354 557Q1625 560 1932 527Q2051 519 2109 577L2091 886L1348 825Q1248 811 1153 854Z'
  fill(c,sweep,v(534,857,'#8a7267','#292628','#111015','#060609','#262225','#69402a','#271c17'))
  stroke(c,'M1180 550Q1520 570 1988 537','#ae9285',2)
  stitching(c,'M1183 562Q1530 584 1995 549',thread)
  const path='M1274 583Q1419 647 1944 594L2050 775L1390 756L1200 851Z'
  weave(c,path);stroke(c,path,trim,4)
  panel(c,1399,641,342,108,11,dark)
  const leather='M1233 859Q1313 770 1392 780L1910 826Q1940 829 1922 957L1902 1000L1442 919L1316 1013Z'
  fill(c,leather,v(779,968,'#ca946e','#8c5536','#703e26','#3e251d','#201619'))
  stitching(c,'M1290 823Q1325 781 1392 792L1926 840','#f6cba0',2)
  stitching(c,'M1293 832Q1328 790 1392 801L1924 849','#dca880',1.85)
  vent(c,1867,677,102,thread)
  vent(c,1285,636,102,thread);vent(c,305,618,97,thread)
  switchBank(c,1213,838,208,['AUTO','A/C','SYNC'])
  panel(c,237,741,179,229,48,v(717,981,'#514749','#121013','#080708'))
  switchBank(c,260,774,115,['◀','▶'])
  for(const [k,s] of ['VIEW','BACK'].entries()){
   const x=282+k*69
   disc(c,x,890,36,'#070709');disc(c,x,890,33,trim);disc(c,x,890,29,'#272323');label(c,s,x,890,12.4)
  }
 }else{
  const shelf='M225 546Q327 531 450 532L1965 544V798H257L233 717Z'
  fill(c,shelf,v(518,800,'#93847e','#252224','#100f11','#080708','#242023','#060507'))
  stroke(c,'M238 565L424 545H1960','#98877d',3)
  panel(c,267,604,232,169,19,trim)
  panel(c,271,608,223,159,13,'#040407')
  for(let j=0;j<10;j++)panel(c,281+j*22,615,3,143,2,'#2d2727')
  for(let j=0;j<6;j++)panel(c,277,619+j*24,201,8,3,v(619+j*24,627+j*24,'#7c6a61','#331f1c','#0c0909'))
  panel(c,313,686,73,13,4,v(687,702,'#aba39d','#74675e','#292422','#aba19a'))
  panel(c,1150,559,506,230,13,'#09090b')
  panel(c,1155,563,497,221,10,v(563,789,'#353035','#181519','#08080a'))
  panel(c,1672,601,208,162,15,trim)
  panel(c,1675,605,201,154,13,'#040407')
  for(let j=0;j<6;j++)panel(c,1682,616+j*23,186,7,3,v(616+j*23,623+j*23,'#776b60','#2c2422','#121015'))
  const band='M242 791H1983V839L1239 835H267Z'
  weave(c,band)
  stroke(c,'M242 791H1980',trim,4);stroke(c,'M267 839H1980',trim,4)
  stitching(c,'M249 787H1960',thread)
  switchBank(c,1184,819,348,['P','△','DAMP','ESC','SPORT'])
  switchBank(c,276,838,148,['◉','AUTO'])
  const ignition=gradient(c,211,886,334,942,'#242023','#141015','#807269','#171317','#342d2e')
  disc(c,342,925,49,ignition);disc(c,342,925,39,'#0d0d10')
  panel(c,328,889,28,72,11,ignition)
  for(let j=0;j<4;j++)panel(c,1175,895+j*16,359,7,3,v(895+j*16,902+j*16,'#776a60','#140f0d','#060607'))
 }
 // Continue the passenger fascia out to the door on 21:9 displays.
 const edge='M1940 530Q2002 527 2149 511L2222 799L2130 978L1976 970Z'
 fill(c,edge,v(510,946,'#62544e','#463a35','#1e1919','#130f10','#3e322f','#110c0e'))
 stroke(c,'M1940 530L1976 970',dark,7)
 stitching(c,'M1955 547L1989 965',thread,2.2)
 stroke(c,'M1952 740Q2071 707 2142 602',trim,9)
 // Raised stitched shroud and the recessed instrument surround.
 const arch=f8?'M362 755C364 562 558 471 792 468C1023 468 1160 528 1219 755':
  'M321 606Q413 473 739 477Q1051 475 1163 600'
 fill(c,arch+'L1165 963H387Z',v(463,707,'#978275','#483f3f','#2f2829','#161418','#060608'))
 stroke(c,arch,'#e9dbcb',2)
 c.save();c.translate(0,9);stitching(c,arch,thread,2);c.translate(0,8);stitching(c,arch,thread,1.75);c.restore()
 const socket=f8?'M399 683C453 501 678 503 798 503Q1100 503 1197 681L1165 768L1010 836L567 841L427 758Z':
  'M377 595Q422 524 732 512Q1018 517 1118 587L1109 760Q729 812 397 760Z'
 fill(c,socket,v(505,824,'#09090b','#0e0e12','#060609','#121115','#040407'))
 stroke(c,socket,trim,4.5);stroke(c,socket,'#07070a',1.4)
 const ring=f8?'M409 698Q441 736 564 788L1043 784L1171 730L1218 830L1050 925L506 961L407 809Z':'M410 766Q719 794 1107 765L1149 809L1122 917H379Z'
 weave(c,ring);stroke(c,ring,'#756863',2)
 const x=f8?791:739
 disc(c,x,901,193,radial(c,x,894,187,'#060607','#08090b','#191517','#121113'))
 c.globalCompositeOperation='source-atop'
 c.fillStyle=radial(c,x,777,460,'#0000','#0003','#09070841','#0c0b0c00');c.fillRect(0,470,1672,490)
 c.globalCompositeOperation='source-over';fabric(c,12)
}

function sideMirror(shell,rearTexture,f8){
 const group=new T.Group();shell.add(group)
 const {c}=canvasLayer(group,238,161,0,368,5)
 const arm=f8?'M120 107L231 142L231 161L101 129Z':'M126 85L216 127L194 155L135 126Z'
 fill(c,arm,vertical(c,81,152,'#312e2b','#776962','#040407','#231f23'))
 const path=f8?'M-2 32Q123 -6 178 46L149 119Q114 142 -2 141Z':'M-3 12Q113 -8 163 57L175 85L143 131Q72 141 -3 135Z'
 fill(c,path,vertical(c,4,147,'#6e605b','#ccbbaa','#5d524e','#231f21','#110e10','#040406','#28262a'))
 stroke(c,path,'#201e21',3.4)
 fill(c,'M-2 26Q118 1 141 64Q144 102 119 123L-2 131Z','#09080b')
 const curve=new T.Shape()
 curve.moveTo(-1,-403);curve.quadraticCurveTo(111,-381,133,-434)
 curve.quadraticCurveTo(135,-472,109,-484);curve.lineTo(-1,-491);curve.closePath()
 const geo=new T.ShapeGeometry(curve),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,1-uv.getX(i)/136,(uv.getY(i)+491)/99)
 const glass=new T.Mesh(geo,new T.MeshBasicMaterial({map:rearTexture,toneMapped:false}))
 glass.position.z=6;group.add(glass)
 return group
}
export function makeSportCabin(parent,rearTexture,light,f8){
 const group=new T.Group(),trim=new T.Group(),main=new T.Group()
 parent.add(group);group.add(trim,main)
 const surround=canvasLayer(trim,width,964,0,0,0)
 const mirror=sideMirror(trim,rearTexture,f8)
 const detail=canvasLayer(main,panelWidth,964,0,0,10)
 const cx=f8?791:739
 const gauges=makeCluster(main,cx,f8)
 const wheel=makeRack(light,false,f8?5:4)
 const column=new T.Group();main.add(column)
 column.position.set(cx,f8?-830:-849,0)
 column.scale.setScalar(f8?.911:.941)
 column.add(wheel);wheel.position.z=215
 const levers=[-1,1].map(s=>{
  const a=paddle(s,f8?main:column)
  a.position.set((f8?cx:0)+s*(f8?241:266),f8?-655:148,89)
  a.scale.setScalar(f8?1.08:.59)
  return a
 })
 let paint,thread,gear=0,pull=0
 function update(p,km,view,dt,env,snap){
  const body=p.car.paint||p.car.tint,seam=p.car.stitch||(f8?'#edb127':'#cb4229')
  if(body!==paint||thread!==seam){
   surround.c.clearRect(0,0,width,964);shell(surround.c,f8,seam,body)
   surround.texture.needsUpdate=true;paint=body
  }
  if(thread!==seam){
   detail.c.clearRect(0,0,panelWidth,964);cockpit(detail.c,f8,seam)
   detail.texture.needsUpdate=true;thread=seam
  }
  const w=view*height/width,k=Math.min(w,1.04)
  trim.position.x=-836*w;trim.scale.x=w
  main.scale.set(k,k,1)
  const shift=(p.brake?2:0)-p.throttle*1.6+Math.sin(env.time*30)*Math.min(1,km/165)
  main.position.set(-836*k,-(1-k)*578+shift,0)
  mirror.visible=view>=1.12
  const night=light.cabinNight.value
  const brightness=(.96+.1*Math.cos(p.yaw))*(env.sheltered?.66:1)
  const color=surround.mesh.material.color
  color.setRGB(1-.855*night,1-.785*night,1-.66*night).multiplyScalar(brightness)
  color.lerp(light.interiorGlow.value,.045*night)
  detail.mesh.material.color.copy(color)
  const next=Number(p.gear)||0
  pull=snap?0:next&&gear&&next!==gear?(next>gear?1:-1):pull*Math.exp(-dt*13)
  gear=next
  for(let i=0;i<2;i++){
   const power=Math.max(0,pull*(i?1:-1))
   levers[i].rotation.x=power*.22;levers[i].position.z=89+power*17
  }
  wheel.select(p.car,p)
  column.rotation.z=-p.steer*(.43+.24*Math.exp(-km/40))
  gauges(p,km,env,snap)
 }
 return {group,update}
}
