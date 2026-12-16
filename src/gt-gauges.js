import * as THREE from 'three'

// The GT interior uses the concept's 1672 x 941 layout. Y runs down in the
// drawing routines and up in Three. All needles, bezels and displays have
// their own depth so the fixed paddles can sit ahead of the instruments.
const cx=825, cy=622, tau=2*Math.PI
const sweep=value=>(133+26.2*value)*Math.PI/180
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const stops=(g,colors)=>{
  for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
  return g
}
const radial=(c,x,y,r,...colors)=>stops(c.createRadialGradient(x,y,0,x,y,r),colors)
const vertical=(c,a,b,...colors)=>stops(c.createLinearGradient(0,a,0,b),colors)
function disc(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function band(c,r,a,b,w,color){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke()
}
function rect(c,x,y,w,h,r,color){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
}
function label(c,str,x,y,size,color,stretch=1){
  c.save()
  c.translate(x,y)
  c.transform(stretch,0,-.17,1,0,0)
  c.font='700 '+size+'px Arial, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=color;c.fillText(str,0,1)
  c.restore()
}
// Squared, forward-slanted figures share one typeface from the tiny scale
// markings to the wide digital speedometer. Each stroke fits a 24 x 36 cell.
const figures={
  0:'M9 3 H15 Q21 3 21 10 V26 Q21 33 15 33 H9 Q3 33 3 26 V10 Q3 3 9 3Z',
  1:'M2 11 L12 3 H14 V36',
  2:'M3 11 Q3 3 10 3 H15 Q21 3 21 10 Q21 15 15 17 L9 20 Q3 23 3 29 V33 H24',
  3:'M3 10 Q3 3 9 3 H15 Q21 3 21 10 Q21 17 15 17 H8 M15 17 Q21 17 21 25 Q21 33 15 33 H9 Q3 33 3 26',
  4:'M17 36 V3 H15 L3 20 V23 H24',
  5:'M23 3 H4 V17 Q6 15 11 15 H15 Q21 15 21 23 V26 Q21 33 15 33 H9 Q3 33 3 27',
  6:'M21 9 Q21 3 15 3 H11 Q3 3 3 13 V25 Q3 33 9 33 H15 Q21 33 21 25 V23 Q21 16 15 16 H10 Q3 16 3 23',
  7:'M0 3 H21 V6 L8 35',
  8:'M9 17 Q3 17 3 25 Q3 33 9 33 H15 Q21 33 21 25 Q21 17 15 17 H9 Q3 17 3 10 Q3 3 9 3 H15 Q21 3 21 10 Q21 17 15 17',
  9:'M3 27 Q3 33 9 33 H13 Q21 33 21 23 V11 Q21 3 15 3 H9 Q3 3 3 11 V13 Q3 20 9 20 H14 Q21 20 21 13',
  D:'M3 3 H11 Q21 3 21 15 V21 Q21 33 11 33 H3 Z',
  N:'M3 36 V3 H4 L20 33 H21 V0',
  R:'M3 36 V3 H15 Q21 3 21 11 Q21 19 15 19 H3 M12 19 L22 35',
}
function figuresAt(c,value,x,y,height,color,width=1,weight=5.8){
  const digits=String(value)
  c.save()
  c.translate(x,y)
  c.transform(width*height/36,0,-.23*height/36,height/36,0,0)
  c.translate(-12-(digits.length-1)*14.5,-18)
  c.strokeStyle=color;c.lineWidth=weight;c.lineJoin='round'
  for(const digit of digits){
    const path=figures[digit]
    if(path)c.stroke(new Path2D(path))
    c.translate(29,0)
  }
  c.restore()
}
function layer(parent,name,x,y,z,w,h,scale,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w*scale;canvas.height=h*scale
  const c=canvas.getContext('2d')
  c.scale(scale,scale);c.translate(-x,-y)
  if(draw)draw(c)
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  if(!draw){map.generateMipmaps=false;map.minFilter=THREE.LinearFilter}
  const mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,fog:false})
  const obj=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat)
  obj.name=name;obj.position.set(x+w/2,-y-h/2,z)
  parent.add(obj)
  return {obj,c,map}
}

// Anodized retaining rings. A conical texture reproduces the fine lathe
// grooves and local glints from the windscreen and the warning lights.
function bezel(parent,x,y,z,profile,tint){
  const colors=['#1a1414','#564a44','#f4c292','#453332','#150f10','#65524b','#30292a','#121419','#373537','#c09d86','#534946','#1a1414']
  const points=[],uv=[],ix=[],n=128
  const sample=document.createElement('canvas');sample.width=512;sample.height=48
  const c=sample.getContext('2d')
  for(let j=0;j<profile.length;j++){
    const [r,h,light]=profile[j]
    const lum=light/100
    const key=stops(c.createLinearGradient(0,0,512,0),colors)
    c.fillStyle=key;c.fillRect(0,48-(j+1)*6,512,6)
    c.fillStyle=lum<1?'rgba(0,0,0,'+(1-lum)+')':'rgba(255,230,206,'+(lum-1)+')'
    c.fillRect(0,48-(j+1)*6,512,6)
    c.fillStyle='#0003';c.fillRect(0,48-j*6-1,512,1)
    for(let i=0;i<=n;i++){
      const a=i*tau/n
      points.push(Math.cos(a)*r,Math.sin(a)*r,h)
      uv.push(i/n,(j+.5)/8)
      const k=points.length/3-1
      if(i&&j)ix.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
  }
  const map=new THREE.CanvasTexture(sample);map.colorSpace=THREE.SRGBColorSpace
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geo.setIndex(ix)
  const obj=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,color:tint,side:THREE.DoubleSide,toneMapped:false,fog:false}))
  obj.position.set(x,-y,z);obj.name='Turned tachometer bezel'
  parent.add(obj)
}
function backing(c){
  // A shallow arc joins the side instruments and curves up to the shift lights.
  c.beginPath();c.moveTo(569,687);c.lineTo(577,610);c.quadraticCurveTo(590,566,653,546)
  c.quadraticCurveTo(826,482,998,546);c.quadraticCurveTo(1070,568,1084,617)
  c.lineTo(1088,685);c.lineTo(1059,701);c.lineTo(594,701);c.closePath()
  c.fillStyle=vertical(c,530,706,'#111014','#3c3734','#0a0a0c','#161215','#030306');c.fill()
  c.strokeStyle='#715648';c.lineWidth=1.1;c.stroke()
  for(const x of [644,1005]){
    rect(c,x-73,565,146,126,11,vertical(c,566,691,'#080509','#070608','#423b35'))
    rect(c,x-69,569,138,120,9,'#08070a')
    rect(c,x-65,574,130,110,7,vertical(c,574,684,'#1b191b','#0a0b0e','#191617'))
    rect(c,x-63,575,126,108,6,radial(c,x+30,604,90,'#2c2420','#161518','#0e0c0f'))
    rect(c,x-57,577,114,1,.5,'#ae785c44')
  }
}
function tach(c){
  c.translate(cx,cy)
  disc(c,0,0,107,radial(c,-21,9,130,'#2e2520','#1f1a17','#171311','#0b090b'))
  c.save()
  c.beginPath();c.arc(0,0,102.5,0,tau);c.clip()
  for(let j=0;j<135;j++)band(c,100*j/135,0,tau,.25,j%2?'#ffe7bf0c':'#00000036')
  const glint=c.createLinearGradient(-61,22,64,-84)
  stops(glint,['#fff0cb00','#fff0cb10','#fff0cb05','#ffc0a400'])
  disc(c,0,0,105,glint)
  c.restore()
  const arcEnd=sweep(10)
  band(c,101,sweep(0),sweep(7.8),1,'#c79267')
  band(c,97.5,sweep(7.8),arcEnd,9.1,'#930700')
  band(c,97.5,sweep(7.8),arcEnd,7.3,'#f41505')
  band(c,101.3,sweep(7.8),arcEnd,1,'#ff5c27')
  for(let i=0;i<=100;i++){
    const a=sweep(i/10),major=i%10===0
    const r=major?87:i%5===0?92:96
    const hot=i>=78
    c.lineWidth=major?2.8:i%5===0?1.5:1
    c.beginPath();c.moveTo(r*Math.cos(a),r*Math.sin(a));c.lineTo(103*Math.cos(a),103*Math.sin(a))
    c.strokeStyle=hot?(i%5===0?'#450907':'#ff4a2244'):(major?'#ffe3bd':'#d5aa83')
    c.stroke()
    if(major){
      const r0=i===100?71:76
      c.save();c.shadowBlur=7;c.shadowColor='#ed8a3e66'
      figuresAt(c,i/10,r0*Math.cos(a),r0*Math.sin(a),i===100?13.8:14.8,'#ffe8c9',1.3,5.2)
      c.restore()
    }
  }
  band(c,85.5,sweep(7.76),arcEnd,1.7,'#ff1e13')
  band(c,84,sweep(.05),sweep(7.65),.5,'#a78d7944')
  c.font='bold 8.1px Arial';c.textAlign='center';c.fillStyle='#c08f6d'
  c.fillText('RPM  ×  1000',0,-27)
  disc(c,0,0,17,'#050505')
  disc(c,0,0,15,vertical(c,-16,14,'#6e5c45','#2f2924','#0f0c0a'))
  disc(c,0,0,13,'#0f0b0a')
}
function needleShape(c){
  c.save();c.shadowColor='#000';c.shadowBlur=10;c.shadowOffsetX=3;c.shadowOffsetY=6
  c.beginPath();c.moveTo(-8,-4);c.lineTo(97,-1.1);c.lineTo(97,.55);c.lineTo(-8,4);c.closePath()
  c.fillStyle='#b70a03';c.fill();c.shadowOffsetX=0;c.shadowOffsetY=0
  c.shadowBlur=12;c.shadowColor='#ff1700';c.fillStyle='#f3240b';c.fill()
  c.shadowBlur=0;c.fillStyle='#ffb395';c.beginPath();c.moveTo(-7,-3.4);c.lineTo(97,-1.1);c.lineTo(1,-2.15);c.closePath();c.fill()
  c.restore()
  disc(c,0,0,10,'#0e0a0a');disc(c,0,0,9,radial(c,-4,-4,14,'#a49580','#4a3a31','#151213'))
  disc(c,0,0,6,'#201916');disc(c,0,0,2.8,'#8e2020')
}
function ledBank(c,count){
  for(let j=0;j<9;j++){
    const x=833+(j-4)*22.5, y=498+Math.pow((j-4)/4,2)*10
    const tint=j<3?'#79ff00':j<6?'#ffbe00':'#ff1600'
    const hot=j<count
    disc(c,x,y,9,vertical(c,y-9,y+9,'#564032','#0e0d0c','#171311','#624836'))
    disc(c,x,y,8,'#090604')
    if(hot){
      disc(c,x,y,22,radial(c,x,y,22,tint,tint+'52',tint+'00'))
      disc(c,x,y,6.6,radial(c,x-1,y-2,9,'#fffde9',j<6?'#fffeb4':'#ff8b34',tint))
    }else{
      disc(c,x,y,6.5,radial(c,x-1,y-2,8,tint+'4f',tint+'13','#0d0d0d'))
    }
    disc(c,x-2,y-2.5,1.6,hot?'#fff9c5':'#fff4c642')
  }
}
export function makeGTGauges(){
  const group=new THREE.Group()
  group.name='GT-07 • instruments'
  layer(group,'Binnacle',565,510,0,525,194,2,backing)
  bezel(group,cx,cy,4,[[102,1,32],[103,3,135],[104,5,56],[106,6,117],[108,5,84],[109,4,38],[111,5,95],[113,0,25]],0xffffff)
  layer(group,'Tachometer',cx-108,cy-108,4.6,216,216,3,tach)
  const strip=layer(group,'Shift lights',718,476,11,230,55,2)
  const velocity=layer(group,'Speed',947,581,5,121,96,2)
  const energy=layer(group,'Nitrous',586,579,5,116,96,2)
  const needle=layer(group,'RPM pointer',-14,-15,13,122,30,3,needleShape)
  needle.obj.geometry.translate(47,0,0)
  needle.obj.position.set(cx,-cy,13)
  const gearPlate=layer(group,'Gear',779,613,19,92,101,2)
  let previousSpeed=-1,previousGear='',previousLevel=-1,previousLights=-1,displayRpm=0
  function update({rpm=900,gear='N',km=0,charge=1,boost=false,dt=0,electric=false}){
    const target=clamp(rpm,0,10000)
    displayRpm=displayRpm&&dt>0?THREE.MathUtils.damp(displayRpm,target,20,dt):target
    needle.obj.rotation.z=-sweep(displayRpm/1000)
    const lights=clamp(Math.floor((Math.round(displayRpm)-3800)/587.5)+1,0,9)
    if(previousLights!==lights){
      const c=strip.c;c.clearRect(718,476,230,55);ledBank(c,lights)
      strip.map.needsUpdate=true;previousLights=lights
    }
    if(previousSpeed!==km){
      const c=velocity.c;c.clearRect(947,581,121,96)
      c.save();c.shadowColor='#ffbf805c';c.shadowBlur=8
      figuresAt(c,km,1005,626,36,vertical(c,607,645,'#fffdf9','#ffebd0','#fff6e8'),1.07,6.1)
      label(c,'KM/H',1005,661,17,'#f3ded0',1.02)
      c.restore()
      velocity.map.needsUpdate=true;previousSpeed=km
    }
    if(previousGear!==gear){
      const c=gearPlate.c;c.clearRect(779,613,92,101)
      disc(c,cx,662,39,vertical(c,624,702,'#090607','#211916','#130f0e'))
      c.save();c.shadowColor='#ffb46d52';c.shadowBlur=12
      figuresAt(c,gear,cx,661,40,gear==='R'?'#ff673f':vertical(c,641,683,'#fffdf8','#ffe7cd','#fff6e8'),1.1,6.8)
      c.restore()
      gearPlate.map.needsUpdate=true;previousGear=gear
    }
    const level=Math.ceil(clamp(charge,0,1)*12),state=level+(boost?16:0)+(electric?32:0)
    if(previousLevel!==state){
      const c=energy.c;c.clearRect(586,579,116,96)
      const col=electric?'#8bffff':boost?'#fff89f':'#ffd19b'
      label(c,electric?'EV':'N₂O',645,607,19,col)
      c.save();c.translate(610,624);c.transform(1,0,-.18,1,0,0)
      for(let i=0;i<12;i++){
        const x=6.2*i,lit=i<level
        rect(c,x,0,4.5,17,.9,lit?vertical(c,0,17,col,electric?'#089efe':boost?'#ff4014':'#da7c37'):'#44372c')
      }
      c.restore()
      label(c,boost?'BOOST':electric?'POWER':'NITRO',645,654,10,boost?'#ff925d':'#bf977e',1.1)
      energy.map.needsUpdate=true;previousLevel=state
    }
  }
  return {group,update}
}
