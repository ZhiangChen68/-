import * as T from 'three'
import {makeRack} from './rack.js'
import {el,zone} from './hud.js'
import {canvasLayer,gradient,fill,stroke,panel,fabric} from './cabin-tools.js'

// The fixed trim is painted once. Steering, rear view and navigation update separately.
function trim(c){
 const paint=(d,g)=>fill(c,d,g),line=(d,g,w)=>stroke(c,d,g,w)
 const vertical=(a,b,...colors)=>gradient(c,0,a,0,b,...colors)
 const across=(...colors)=>gradient(c,0,0,1672,0,...colors)
 // Headliner, windshield gasket and raked A pillars.
 paint('M0 0H1672V31Q930 -1 352 27Q219 32 24 76H0Z',vertical(0,59,'#110f14','#342e31','#080a0d'))
 for(const side of [1,-1]){
  c.save()
  if(side===-1){c.translate(1672,0);c.scale(-.71,1)}
  paint('M0 0H209Q129 23 126 65Q134 192 289 516L184 544Q91 273 0 168Z',
   gradient(c,0,215,150,151,'#07090d','#0e0e10','#29282b','#534749','#26232b','#19171c'))
  line('M120 77 Q132 192 281 515','#86736b',2)
  line('M0 137Q73 206 194 532','#0b0a0b',12)
  line('M0 144Q65 205 187 531','#484045',2)
  line('M135 152L148 191','#19191b',6)
  c.restore()
 }
 // The upper dash, wide air outlet and satin trim meet the driver's door at the same seam.
 const brow='M0 531Q529 478 1123 490Q1492 491 1672 503'
 paint(brow+'V958H0Z',vertical(488,765,'#765d55','#392e30','#17151a','#080810','#201d23','#07080c'))
 line(brow,'#14151a',5)
 const seam='M0 549Q241 546 343 541Q1141 516 1672 540'
 line(seam,'#17171b',4)
 c.setLineDash([6,4]);line(seam,'#94827b',1.2);c.setLineDash([])
 const vent='M218 598 Q260 565 354 564 Q834 553 1676 561'
 paint(vent+'V693L225 694Z',vertical(559,616,'#000104','#1d1c20','#0b0b0e','#030409'))
 line(vent,across('#222324','#d6c1ac','#877775','#e8ccac','#948a86'),4)
 line('M244 615Q279 590 351 588L1676 584','#6f6363',2)
 const fascia='M216 633 Q265 612 354 611 Q1097 601 1672 602'
 paint(fascia+'V715Q720 695 210 740Z',vertical(602,712,'#726865','#d1c5bb','#ede0cf','#dfd4ca','#a69fa2','#5e5451'))
 line(fascia,'#f7efdf',3)
 line('M218 697Q939 665 1672 675','#4b4445',2)
 paint('M216 711Q622 684 1672 688V950H210Z',vertical(687,925,'#0a0a10','#27252a','#17161c','#0e0f13','#08090d'))
 paint('M0 521Q127 510 263 504L309 525Q289 551 270 585L235 687L173 956H0Z',
  gradient(c,80,486,257,841,'#766562','#312b30','#19191e','#252124','#0e0e10'))
 line('M0 532Q176 515 267 514','#90817b',2)
 paint('M0 626L253 594L228 679Q135 710 0 829Z',gradient(c,0,683,242,751,'#a89792','#efe2d5','#e6d8ce','#978886'))
 line('M0 647L242 612','#f6ede7',3)
 paint('M0 784L100 720Q125 709 171 707L166 742L0 872Z',vertical(716,846,'#07090e','#353038','#101019'))
 line('M0 786L105 720L165 712','#86756d',5)
 // Keep the steering column shadow on the unlit dashboard.
 const shade=c.createRadialGradient(614,839,105,614,824,324)
 shade.addColorStop(0,'#050609');shade.addColorStop(.5,'#05060997');shade.addColorStop(1,'#05060900')
 c.globalCompositeOperation='source-atop';c.fillStyle=shade;c.fillRect(0,480,1672,470)
 c.fillStyle=across('#160f2077','#0e121500','#7d54431a','#ffd7a72b','#311b1d0c')
 c.fillRect(0,0,1672,952);c.globalCompositeOperation='source-over'
 fabric(c,14)
}
function sideMirror(parent,rearTexture){
 const group=new T.Group();parent.add(group)
 const {c}=canvasLayer(group,220,156,0,375,1)
 fill(c,'M65 88L205 134L208 145H80Z','#090909')
 fill(c,'M0 13 Q131 -7 159 83L136 122Q126 136 0 135Z',gradient(c,112,10,128,126,'#d0b9b3','#645757','#241f26','#080a0d','#272126'))
 fill(c,'M0 24Q72 11 104 39Q144 97 102 126L0 128Z','#0b090d')
 const s=new T.Shape()
 s.moveTo(0,-404);s.quadraticCurveTo(69,-393,99,-418)
 s.quadraticCurveTo(139,-472,98,-495);s.lineTo(0,-498);s.closePath()
 const geo=new T.ShapeGeometry(s),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,1-uv.getX(i)/128,(uv.getY(i)+499)/105)
 const glass=new T.Mesh(geo,new T.MeshBasicMaterial({map:rearTexture,toneMapped:false}))
 glass.position.z=2;group.add(glass)
 return group
}

// Driver display, in local screen coordinates. Reuse the HUD radar so its routes,
// stations and moving traffic are always identical in both camera modes.
function display(c,p,km,dark){
 const label=(s,x,y,size,color='#1d2229',weight=500)=>{
  if(dark&&x<252&&color!=='#fff')color=size>22?'#fff':'#bacbdd'
  c.fillStyle=color;c.font=weight+' '+size+'px Arial,"Microsoft YaHei UI",sans-serif'
  c.textBaseline='middle';c.textAlign='center';c.fillText(s,x,y)
 }
 panel(c,0,0,606,352,22,'#9e9492')
 panel(c,1,2,604,350,22,'#101013')
 panel(c,4,4,598,344,19,'#04060a')
 c.save()
 const bg=dark?['#192431','#182432','#16212e','#293b4e']:['#ffffff','#f8f9fa','#e6e9ef','#d5d8dd']
 panel(c,15,15,576,322,9,gradient(c,0,15,0,337,...bg))
 c.clip()
 // Gear and speed above an animated lane guide.
 for(const [i,g] of ['P','R','N','D'].entries()){
  const active=p.gear===g||g==='D'&&Number(p.gear)>0
  if(active)panel(c,30+i*28,29,26,26,6,dark?'#168673':'#20262b')
  label(g,43+i*28,43,17,active?'#fff':'#828691',700)
 }
 label(p.car.code,194,43,p.car.code.length>8?14:18,'#41444a',600)
 label(km,133,102,79,'#191b21',600);label('km/h',133,151,19,'#636770')
 const curve=p.steer*31
 for(const side of [-1,1]){
  if((p.turn===side||p.turn===2)&&p.blink<.4){
   c.save();c.translate(133+side*80,153);c.scale(side,1)
   fill(c,'M-10 -3H1V-9L13 0L1 9V3H-10Z',dark?'#56f7bc':'#0c9158')
   c.restore()
  }
  stroke(c,'M'+(133+side*92)+' 293 Q'+(133+side*59)+' 208 '+(133+side*24+curve)+' 175',
   gradient(c,0,175,0,293,'#9da4ad00','#a8aeb7','#fff'),4)
 }
 c.save();c.translate(133,237);c.rotate(p.steer*.19)
 const y=p.car.id==='modely'
 c.scale(y?1.06:1,y?.97:1.08)
 c.shadowColor='#1518298a';c.shadowBlur=11;c.shadowOffsetY=5
 panel(c,-24,-43,48,88,15,'#1d1e22')
 c.shadowColor='transparent'
 const base=p.car.paint||p.car.tint
 panel(c,-24,-44,48,87,14,base)
 panel(c,-24,-44,48,87,14,gradient(c,-23,0,23,0,'#19172870','#ffffff26','#fffcfc17','#0e132b53'))
 const roof=y?'M-19 -19Q-17 -26 0 -27Q17 -26 19 -19L19 20Q17 33 0 33Q-17 33 -19 20Z':
  'M-19 -15Q0 -28 19 -15L19 7L16 28Q0 32 -16 28L-19 7Z'
 fill(c,roof,gradient(c,0,-25,0,30,'#202531','#758597','#252934','#141a22'))
 if(!y)panel(c,-19,1,38,1.8,.9,'#181e27')
 for(const s of [-1,1]){
  c.save();c.translate(21*s,-13);c.rotate(-s*p.opening*.98)
  panel(c,-2,-2,5,26,2,base);panel(c,s*3-3,-2,7,4,2,base);c.restore()
  const flash=(p.turn===s||p.turn===2)&&p.blink<.4
  panel(c,s*14-(y?9:7),36,y?18:14,3.5,1.7,flash?'#ffa511':p.brake?'#ff2417':'#871526')
  panel(c,s*15-6,-38,12,2,1,flash?'#ffa511':'#e3f5ff')
 }
 if(y)panel(c,-8,36,16,3.5,1.5,'#ac1429')
 c.restore()
 const energy=p.boost?'#f78a25':dark?'#5af4d8':'#128d69'
 panel(c,35,306,139,8,4,dark?'#536177':'#aeb6be')
 if(p.charge>0)panel(c,35,306,139*p.charge,8,4,energy)
 label(Math.round(p.charge*100)+'%',211,311,17,'#454953',700)
 c.fillStyle='#101826';c.fillRect(252,15,340,322)
 c.drawImage(el('radar'),252,6,340,340)
 panel(c,267,29,123,40,10,'#0f1929ed')
 label(zone(p),329,50,20,'#f4f8ff',600)
 c.restore()
}

export function makeTeslaCabin(cabin,rearTexture,light){
 const group=new T.Group(),shell=new T.Group(),instruments=new T.Group()
 cabin.add(group);group.add(shell,instruments)
 const panels=canvasLayer(shell,1672,956,0,0,0)
 trim(panels.c)
 // An additive strip follows the door onto the dash, behind the instruments.
 const strip=canvasLayer(shell,1672,166,0,490,3)
 const led='M-5 123L251 85Q277 66 352 65Q932 54 1675 62'
 strip.c.shadowColor='#fff';strip.c.shadowBlur=24
 stroke(strip.c,led,'white',5)
 strip.c.shadowBlur=7;stroke(strip.c,led,'white',2)
 const glow=strip.mesh.material
 glow.alphaTest=0;glow.transparent=true;glow.depthWrite=false;glow.blending=T.AdditiveBlending
 const mirror=sideMirror(shell,rearTexture)
 const lever=new T.Group();instruments.add(lever)
 lever.position.set(612,-788,58)
 const stalk=canvasLayer(lever,396,105,-393,-76,0,1.5)
 const h=stalk.c
 fill(h,'M16 20Q9 19 5 31V42Q8 55 18 54L125 54L285 95L374 78L123 24Z',
  gradient(h,0,15,0,62,'#8b898d','#43444b','#161820','#0d0f14','#21222a','#04060a'))
 stroke(h,'M19 21L120 25L308 64','#73727a',1.8)
 stroke(h,'M43 24V51','#040609',2)
 stroke(h,'M54 36H31M39 31L31 36L39 41M47 31L54 36L47 41','#dedfec',1.5)
 const wheel=makeRack(light,true)
 wheel.position.set(620,-805,205);instruments.add(wheel)
 const screen=canvasLayer(instruments,606,352,989,529,98,1.5)
 screen.mesh.rotation.z=-.011
 screen.texture.generateMipmaps=false;screen.texture.minFilter=T.LinearFilter
 let next=0
 function update(p,km,view,time,snap){
  const w=view*941/1672,k=Math.min(w,1.07)
  const night=light.cabinNight.value
  panels.mesh.material.color.setRGB(1-night*.895,1-night*.849,1-night*.728)
  glow.color.set(0x559add).multiplyScalar(1-night).add(light.interiorGlow.value)
  shell.position.x=-836*w;shell.scale.x=w
  mirror.visible=view>=1.12
  instruments.scale.set(k,k,1)
  instruments.position.set(-836*k,-705*(1-k)+(p.brake?2:0)-2*p.throttle,0)
  if(p.car.stitch){
   glow.color.set(p.car.stitch).multiplyScalar(.64+night*.36)
   panels.mesh.material.color.lerp(glow.color,.22)
  }
  lever.visible=p.car.id==='modely'
  if(lever.visible){
   lever.rotation.z=Math.abs(p.turn)===1?-.073*p.turn:0
   stalk.mesh.material.color.copy(panels.mesh.material.color)
  }
  wheel.select(p.car)
  wheel.rotation.z=-p.steer*(.4+.12*Math.exp(-km/38))
  if(snap||time>=next){
   display(screen.c,p,km,night>.52)
   screen.texture.needsUpdate=true;next=time+(snap?0:.035)
  }
 }
 return {group,update}
}
