import * as T from 'three'
import {makeGTWheel} from './gt-wheel.js'
import {canvasLayer,gradient,fill,stroke,panel,disc,radial,label} from './cabin-tools.js'

// Small enamel insert and switch legends, drawn locally at double resolution.
function horse(c){
 fill(c,'M-7 -34L-4 -29Q6 -30 13 -17Q10 -18 9 -16Q16 -8 12 0Q17 5 22 -5Q26 -13 21 -18Q32 -13 26 -3Q32 -4 31 -10Q35 1 19 6L13 6Q17 14 9 18L13 24L19 27L16 30L8 26L4 21L1 29L-5 32L-8 30L-2 26L-3 18L2 12Q-3 9 -8 -2L-15 -4L-21 1L-24 -1L-19 -7L-8 -7L-13 -11L-21 -11L-24 -6L-26 -10L-23 -15L-12 -15L-7 -12L-5 -19L-9 -22L-15 -20L-17 -23L-11 -28L-12 -34L-8 -30Z','#171517')
}
function crest(c){
 const gold=gradient(c,-34,-44,24,44,'#77532e','#ffe7a4','#ac7640','#ffe1a0','#9c632f')
 const outline='M-39 -38Q0 -48 39 -38L36 4Q35 31 0 46Q-35 31 -36 4Z'
 fill(c,outline,gold);stroke(c,outline,'#503628',2)
 stroke(c,'M-35 -25Q-2 -31 35 -25L32 4Q30 28 0 42Q-30 28 -32 4Z M-34 5L34 5 M0 42V-28','#503827',1.3)
 label(c,'P O R S C H E',0,-34,8.8,'#30231b','900')
 for(const s of [-1,1]){
  c.save();c.rotate(s===1?0:Math.PI)
  for(let i=0;i<4;i++){
   const x=s===1?32:29-i*3
   panel(c,1,-24+i*7,x,5,.8,i%2?'#191519':'#a01415')
  }
  for(let i=0;i<3;i++){
   c.save();c.translate(s===1?-23:-22,-6-i*7)
   stroke(c,'M-8 3Q-5 -3 8 0 M-4 1L-6 -3 M0 0L1 -4 M5 0L7 -3','#271b15',1.9);c.restore()
  }
  c.restore()
 }
 fill(c,'M-16 -14L16 -14L15 11Q8 20 0 22Q-12 18 -15 10Z',gold)
 label(c,'STUTTGART',0,-10,4,'#34211b','900')
 c.save();c.translate(0,5);c.scale(.41,.39);horse(c);c.restore()
}
function switchFaces(root,f8){
 const face=canvasLayer(root,648,288,-324,-124,102,2)
 face.mesh.material.transparent=true;face.mesh.material.alphaTest=.02
 const c=face.c
 c.translate(324,124)
 const white='#fcefe4',dim='#c9beb7',silver=gradient(c,0,-62,0,62,'#8a7365','#ebdccd','#6d5c55','#e3d2be','#1d1919')
 if(f8){
  disc(c,0,0,59,'#100f10');disc(c,0,0,56,silver);disc(c,0,0,53,'#221e19')
  disc(c,0,0,50,radial(c,-5,-24,74,'#fff5a5','#ffd316','#efa303'))
  c.save();c.scale(.92,1.22);horse(c);c.restore()
  stroke(c,'M-29 -37Q-10 -52 14 -43','#fff4bd',2)
  for(const s of [-1,1]){
   c.save();c.translate(282*s,4);c.scale(s,1)
   fill(c,'M-12 -4H2V-11L14 0L2 11V4H-12Z',white)
   c.restore()
  }
  disc(c,-200,59,39,gradient(c,-230,23,-168,83,'#2e0e0a','#f84534','#a4090b','#5f0507'))
  stroke(c,'M-233 49Q-224 17 -188 27','#ff9482',2)
  label(c,'ENGINE',-200,48,11,white,800);label(c,'START',-200,61,13.3,white,800);label(c,'STOP',-200,74,11,white,800)
  for(const [i,s] of ['WET','SPORT','RACE','CT OFF','ESC'].entries()){
   const t=(i-2)*.69,u=200+57*Math.sin(t),v=57-56*Math.cos(t)
   c.save();c.translate(u,v);c.rotate(t)
   label(c,s,0,0,9.7,i>=3?'#ff5e4d':white,'bold');panel(c,-1,7,2,7,1,'#f7e5d1')
   c.restore()
  }
  c.save();c.translate(200,57);c.rotate(.045)
  disc(c,0,0,36,'#131011');disc(c,0,0,32,silver)
  fill(c,'M-15 24Q-29 3 -14 -15L-7 -40Q0 -47 7 -40L14 -15Q28 3 15 24Z',gradient(c,-18,0,18,0,'#6a0a0b','#ff4742','#b00812','#600007'))
  panel(c,-2,-38,4,10,2,white);c.restore()
  label(c,'AIRBAG',0,84,10,'#a18e77')
  for(const s of [-1,1]){
   const x=253*s
   label(c,s===1?'AUTO':'LIGHTS',x,-62,10.4,white,'bold')
   panel(c,x-12,-49,24,2,1,dim)
  }
 }else{
  crest(c)
  for(const s of [-1,1]){
   c.save();c.translate(s*213,-22);c.rotate(.085*s)
   for(const t of [-1,1]){
    const x=50*t
    label(c,s===1?(t===1?'⟩':'⟨'):(t===1?'+':'−'),x,0,20,white)
    stroke(c,'M'+(t*32)+' -26v48','#524845',2)
   }
   panel(c,-27,-15,54,30,3,'#060507')
   panel(c,-23,-12,46,24,3,gradient(c,-22,0,18,0,'#4a3e36','#f1e2d1','#857368','#423b3a','#c7b5a4','#292625'))
   for(let i=-20;i<=20;i+=4)panel(c,i,-12,1.6,24,0,'#272021')
   c.restore()
  }
  label(c,'AIRBAG',0,91,10,'#70635f',700)
  disc(c,213,108,39,'#09080b');disc(c,213,108,37,silver)
  disc(c,213,108,33,radial(c,208,98,36,'#534747','#1e1b1c','#070608'))
  label(c,'DRIVE',213,100,11,white);label(c,'MODE',213,113,11,white)
  panel(c,212,77,3,6,1,'#ffd649')
  label(c,'GT3',-230,106,19,dim,'italic 900')
 }
 return face.mesh.material
}
function threeSpoke(b){
 const {rim,raised,polygon,disc,ring,GRIP,YELLOW,ANODIZED,RUBBER,BRASS,VOID,ALCANTARA}=b
 rim(-Math.PI,Math.PI,0,ALCANTARA,256,0)
 rim(-.032,.032,1.15,YELLOW,10,0)
 for(const s of [-1,1]){
  const spoke=new T.Shape()
  spoke.moveTo(74,117);spoke.quadraticCurveTo(124,102,186,99);spoke.lineTo(290,92)
  spoke.bezierCurveTo(323,89,331,133,365,117);spoke.lineTo(373,-55)
  spoke.bezierCurveTo(335,-20,315,-25,260,-31);spoke.lineTo(124,-49);spoke.lineTo(96,-30);spoke.closePath()
  raised(spoke,GRIP,-22,39,13,s)
  raised(polygon([[79,113],[294,88],[318,1],[305,-22],[124,-48]]),BRASS,19,16,5,s)
  raised(polygon([[110,75],[281,63],[297,-10],[132,-28]]),VOID,32,11,5,s)
  raised(polygon([[125,63],[276,54],[286,-5],[132,-20]]),RUBBER,42,7,4,s)
  raised(polygon([[88,104],[288,81],[293,66],[114,77]]),ANODIZED,37,7,2,s)
  raised(polygon([[114,-43],[301,-18],[294,-27],[136,-59]]),ANODIZED,20,8,2,s)
  raised(polygon([[75,-60],[100,-65],[57,-383],[23,-370]]),BRASS,-6,25,6,s)
  disc(VOID,s*213,-108,9,42,35)
  ring(BRASS,s*213,-108,26,39,3)
 }
 disc(RUBBER,0,0,16,151,48,100);ring(ANODIZED,0,0,30,146,7,100)
 disc(GRIP,0,0,46,138,45,100);ring(BRASS,0,0,60,125,3,100)
 disc(VOID,0,0,70,121,13,100);ring(RUBBER,0,0,73,120,3,100)
 disc(GRIP,0,0,78,116,17,100);ring(GRIP,0,0,83,112,5,100)
}
function carbon(b){
 const {rim,raised,polygon,disc,ring,GRIP,ALCANTARA,BRASS,VOID,RUBBER,SCARLET}=b
 rim(-Math.PI,Math.PI,0,ALCANTARA,256,.0039)
 rim(-.792,.792,1.6,16,90)
 for(const s of [-1,1]){
  const spoke=new T.Shape()
  spoke.moveTo(84,70);spoke.lineTo(258,83)
  spoke.bezierCurveTo(293,92,300,146,358,161);spoke.lineTo(361,-75)
  spoke.bezierCurveTo(302,-50,273,-92,260,-126);spoke.lineTo(116,-79);spoke.lineTo(102,-78);spoke.closePath()
  raised(spoke,GRIP,-31,50,10,s)
  raised(polygon([[80,49],[237,76],[296,26],[293,-30],[241,-123],[155,-94],[87,-71]]),17,22,8,6,s)
  raised(polygon([[120,28],[245,45],[307,22],[315,-24],[261,-31],[237,10],[131,5]]),BRASS,30,5,3,s)
  raised(polygon([[127,34],[269,48],[304,22],[309,-15],[271,-19],[247,15],[136,9]]),RUBBER,37,6,4,s)
  raised(polygon([[24,-76],[114,-86],[87,-343],[22,-350]]),17,-20,34,6,s)
  raised(polygon([[41,-81],[70,-89],[55,-328],[37,-336]]),BRASS,20,6,4,s)
  disc(VOID,s*282,-4,44,23,19)
  disc(RUBBER,s*282,-4,56,20,9)
  disc(VOID,s*200,-58,42,s===1?59:50,18)
  ring(BRASS,s*200,-58,56,s===1?57:47,2.5)
  if(s<0)ring(SCARLET,s*200,-58,58,40,4)
 }
 const pad=new T.Shape()
 pad.moveTo(-122,70);pad.bezierCurveTo(-92,114,94,114,122,70)
 pad.bezierCurveTo(144,44,116,-40,80,-93)
 pad.quadraticCurveTo(71,-111,41,-113);pad.lineTo(-43,-113)
 pad.quadraticCurveTo(-72,-111,-80,-93)
 pad.bezierCurveTo(-116,-40,-144,44,-122,70)
 raised(pad,VOID,26,19,16)
 raised(pad,GRIP,48,21,12)
 ring(BRASS,0,0,84,61,2)
}
function revLights(root){
 const layer=canvasLayer(root,242,52,-121,-419,47,1.5),c=layer.c
 layer.texture.generateMipmaps=false;layer.texture.minFilter=T.LinearFilter
 let last=-1
 return p=>{
  const level=p.engine?Math.max(0,Math.min(9,Math.floor((p.rpm-4660)/350))):0
  if(level===last)return
  last=level
  c.clearRect(0,0,242,52)
  c.save();c.translate(121,27)
  const slot='M-112 1Q0 -31 112 1Q124 7 113 23Q0 -6 -113 23Q-124 7 -112 1Z'
  fill(c,slot,'#100e10');stroke(c,slot,'#847369',1.4)
  for(let i=0;i<9;i++){
   const x=(i-4)*24,y=-4+x*x/832,lit=i<level,col=i<5?'#ff2c0d':i<7?'#4c98ff':'#fbf8ff'
   disc(c,x,y,8.6,'#07070a');disc(c,x,y,7.5,lit?col:'#372120')
   if(lit){c.shadowBlur=19;c.shadowColor=col}
   disc(c,x,y,6.4,lit?col:'#211214')
   disc(c,x,y-1,lit?4:2,lit?'#fff9ed':'#453333')
   c.shadowBlur=0
  }
  c.restore();layer.texture.needsUpdate=true
 }
}
export function makeSportWheel(light,f8){
 const root=makeGTWheel(light,b=>{
  if(f8)carbon(b);else threeSpoke(b)
  const face=switchFaces(b.root,f8),led=f8?revLights(b.root):null
  b.root.name=f8?'F8 · carbon and shift lamps':'GT3 · three spoke'
  const pigment=new T.Color()
  b.root.drive=p=>{
   pigment.set(p.car.stitch||(f8?'#f6c136':'#d63328')).convertLinearToSRGB()
   b.uniforms.threadColor.value.copy(pigment).multiplyScalar(.82)
   face.color.setScalar(1-light.cabinNight.value*.54)
   led?.(p)
  }
 })
 return root
}
