import {gradient,fill,stroke,panel} from './cabin-tools.js'

// Driver display, in local screen coordinates. Reuse the HUD radar so its routes,
// stations and moving traffic are always identical in both camera modes.
export function teslaDisplay(c,p,km,dark,radar,place='外滩大道'){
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
 if(radar)c.drawImage(radar,252,6,340,340)
 else{
  // A static waterfront map for standalone models and the comparison page.
  c.save();c.translate(252,14)
  for(let j=1;j<13;j++){
   c.fillStyle=j%3===0?'#465664':'#253341'
   c.fillRect(0,j*27,340,3);c.fillRect(j*28,0,3,322)
  }
  stroke(c,'M201 -12C110 75 279 181 166 341','#1c5b7e',58)
  stroke(c,'M10 189H115V135H323','#71e3d0',6)
  fill(c,'M105 172L115 142L125 172L115 167Z','#fff')
  c.restore()
 }
 panel(c,267,29,123,40,10,'#0f1929ed')
 label(place,329,50,20,'#f4f8ff',600)
 c.restore()
}
