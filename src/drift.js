import {glazing,cabinDetail,roadWheels,sinkCabin} from './automotive.js'
import {greenhouse,sportMirror} from './coachwork.js'
import * as T from 'three'

// The graphics follow each flared side panel in body coordinates, including
// the wheel openings. Reverse only the roundel on the opposite side.
const blue='#2372ff',ice='#e5faff',half=Math.PI/2
const front=-1.345,rear=1.335,nose=-2.27,tail=2.27
function sidePaint(paint,texture,s){
 const map=texture(2048,448,(c,w,h)=>{
  c.fillStyle=blue;c.fillRect(0,0,w,h)
  c.scale(w/(tail-nose),h);c.translate(-nose,0)
  function patch(fill,...path){
   c.fillStyle=fill;c.beginPath()
   for(const [z,y] of path)c.lineTo(z,1-y)
   c.closePath();c.fill()
  }
  patch('#103b92',[-2.27,.14],[2.27,.16],[2.27,.65],[.36,.31])
  patch('#59d4ff',[-1.12,.21],[.73,.53],[1.16,.63],[.42,.34])
  patch(ice,[-.96,.16],[.33,.35],[1.13,.66],[1.71,.76],[.67,.31],[.18,.16])
  patch('#91ebff',[.63,.22],[1.88,.78],[2.28,.78],[2.28,.69],[1.07,.25])
  patch('#0b2f67',[-1.72,.61],[-.89,.55],[-.18,.52],[-.84,.46])
  patch(ice,[-2.27,.57],[-1.63,.6],[-.86,.5],[-1.76,.54])
  patch(ice,[.2,.63],[.75,.71],[1.01,.73],[.73,.674])
  c.save();c.translate(-.16,.51);c.scale(-s,1)
  c.beginPath();c.arc(0,0,.222,0,Math.PI*2)
  c.fillStyle='#102449';c.fill()
  c.beginPath();c.arc(0,0,.208,0,Math.PI*2)
  c.fillStyle=ice;c.fill()
  c.font='italic 900 .255px Arial';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#0a1f48';c.fillText('86',-.008,.012)
  c.restore()
 })
 const m=paint.clone()
 m.name='DR-86 livery';m.map=map;m.color.set(0xffffff)
 return m
}

export function drift(body,m,kit){
 const {box,cyl,pod,hoop,strut,rail,loft,facet,sample,steps,bake,texture,badge,contact,bloom,std,led}=kit
 const {paint,vent,metal,trim,glass,chrome,white,red}=m
 paint.color.set(blue);paint.emissive.set('#00164c')
 paint.roughness=.30;paint.metalness=.34
 glass.roughness=.24;glass.envMapIntensity=1.23
 const pearl=std(ice,.19,.32,{side:T.DoubleSide})
 const amber=led('#904514'),lens=led('#a20e1e'),stop=led('#ff253b')
 const windows=glazing(),frame=new T.Group();body.add(frame)
 const pack=[
  // z, half-width, deck height, shoulder height
  [nose,.855,.636,.56],[-2.22,.903,.677,.576],[-2.02,.952,.716,.633],
  [-1.76,.986,.743,.676],[front,1.016,.769,.721],[-1.02,.983,.791,.731],
  [-.791,.948,.802,.741],[.51,.949,.856,.782],[.86,.982,.87,.807],
  [rear,1.028,.891,.82],[1.805,.99,.899,.818],[2.18,.946,.89,.82],[tail,.913,.856,.811]
 ]
 const cabin=[
  // z, window base width, crown height, belt height, roof rail width
  [-.812,.829,.807,.787,.814],[-.72,.868,.873,.79,.787],
  [-.155,.888,1.266,.808,.672],[-.027,.891,1.318,.815,.665],
  [.28,.892,1.34,.827,.661],[.75,.894,1.329,.84,.663],[.913,.89,1.303,.846,.68],
  [1.143,.881,1.177,.856,.701],[1.554,.867,.914,.873,.758],[1.618,.817,.89,.877,.797]
 ]
 const roof=(z,s)=>{
  const [,w,h,b,k]=sample(cabin,z)
  const peak=h-b
  return [[0,h,z],[k*s*.68,h-peak*.008,z],[k*s*.94,h-peak*.035,z],[k*s,h-peak*.063,z],
   [(k+.025)*s,h-peak*.107,z],[(k+.035)*s,h-peak*.167,z],
   [(w-.069)*s,b+peak*.31,z],[w*s,b,z],[w*s,b-.042,z]]
 }
 const shell=(z,s)=>{
  const [,w,h,y]=sample(pack,z)
  const d=Math.min(Math.abs(z-front),Math.abs(z-rear))
  const low=d<.382?.345+Math.sqrt(.382**2-d*d):.122
  const belt=Math.max(y,low+.014)
  return [[0,h,z],[s*.51,h-.003,z],[s*.699,h-.014,z],[s*(w-.11),h-.018,z],
   [s*(w-.052),h-.031,z],[s*(w-.009),belt+.007,z],[s*w,belt,z],
   [s*w,belt*.85+low*.15,z],[s*(w-.011),belt*.18+low*.82,z],
   [s*(w-.018),low,z],[s*(w-.18),low,z]]
 }
 // Reuse the centre stripes over each separate painted panel.
 function stripe(s,from,to,height){
  for(const [a,b] of [[.041,.181],[.208,.234]]){
   loft(frame,pearl,steps(26,from,to,z=>[[a*s,height(z)+.004,z],[b*s,height(z)+.004,z]]),s<0)
  }
 }
 const yDeck=z=>sample(pack,z)[2]
 const yRoof=z=>sample(cabin,z)[2]
 box(frame,vent,0,.214,0,1.61,.188,4.28)
 for(const s of [-1,1]){
  const p=(x,y,z)=>[s*x,y,z]
  const plate=steps(176,nose,tail,z=>shell(z,s))
  sinkCabin(plate,-.857,1.16,.798,2)
  const flank=loft(frame,sidePaint(paint,texture,s),plate,s<0)
  const uv=[]
  for(const row of plate)for(const [,y,z] of row)uv.push((z-nose)/(tail-nose),y)
  flank.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  for(const z of [nose,tail]){
   facet(frame,paint,[[0,.121,z],...shell(z,s).slice(0,-1)])
  }
  stripe(s,nose,-.81,yDeck);stripe(s,1.606,tail,yDeck)
  // Bolted-on arch extensions and black inner wheel wells.
  for(const z0 of [front,rear]){
   const point=(i,r,offset)=>{
    const z=z0-r*Math.cos(i)
    return p(sample(pack,z)[1]+offset,.344+r*Math.sin(i),z)
   }
   const arc=steps(28,0,Math.PI,i=>[point(i,.401,-.016),point(i,.391,.019),point(i,.37,.018)])
   loft(frame,paint,arc,s<0)
   loft(frame,vent,steps(28,0,Math.PI,i=>[point(i,.37,.018),point(i,.373,-.26)]),s>0)
   for(let j=0;j<7;j++){
    const [x,y,z]=point(Math.PI*(j+.55)/7.1,.382,.021)
    cyl(frame,chrome,x,y,z,.009,.009,.011,0,half,7)
   }
  }
  box(frame,paint,s*.946,.161,0,.083,.114,1.936)
  box(frame,vent,s*.952,.104,0,.125,.039,1.957)
  box(frame,pearl,s*.992,.153,0,.014,.026,1.917)
  // The low bumper lips wrap around both wheel openings.
  facet(frame,trim,[p(.835,.12,1.737),p(1.001,.12,1.737),
   p(.94,.12,2.218),p(.86,.12,2.336),p(.72,.12,2.336)],.043)
  facet(frame,trim,[p(.794,.122,-1.759),p(.99,.122,-1.759),
   p(.992,.122,-2.067),p(.96,.122,-2.359),p(.734,.122,-2.359)],.041)
  const edge=(y,z)=>p(sample(pack,z)[1]-.002,y,z)
  for(let i=0;i<2;i++){
   const y=.227+i*.063
   facet(frame,trim,[edge(y,1.897),edge(y+.038,1.897),edge(y+.038,2.123),edge(y+.031,2.123)])
  }
  rail(frame,metal,[edge(.416,1.807),edge(.414,2.134),p(.929,.41,2.254),p(.885,.41,2.3)],.007)
  const door=(z,y)=>p(sample(pack,z)[1]-.004,y,z)
  rail(frame,trim,[door(-.775,.773),door(-.81,.374),door(-.77,.224),door(-.24,.21),
   door(.485,.214),door(.613,.282),door(.667,.689),door(.65,.809)],.005,40)
  box(frame,trim,s*.956,.733,.476,.015,.04,.165)
  box(frame,chrome,s*.967,.738,.48,.006,.013,.128)
  sportMirror(frame,kit,s,m,[.87,.816,-.587],[1.038,.897,-.53],[.119,.062,.075])
  greenhouse(frame,kit,s,windows,m,z=>roof(z,s),-.81,1.618,4,
   [-.765,-.765,-.765,-.765,-.765],[.54,.558,.611,.647,.647],true)
  loft(frame,paint,steps(20,-.055,.926,z=>roof(z,s).slice(0,5).map(([x,y])=>[x,y+.009,z])),s<0)
  stripe(s,-.055,.926,z=>yRoof(z)+.009)
  rail(frame,trim,roof(-.767,s).slice(4,8),.018,11)
  rail(frame,paint,steps(33,-.81,1.57,z=>roof(z,s)[3]),.032)
  rail(frame,m.rubber,steps(30,-.782,.972,z=>{
   const [x,y]=roof(z,s)[3]
   return [x-.018*s,y-.02,z]
  }),.032,35)
  rail(frame,trim,[roof(.54,s)[4],roof(.558,s)[5],roof(.611,s)[6],roof(.647,s)[7]],.037)
  loft(frame,paint,steps(17,.903,1.589,z=>{
   const a=roof(z,s),u=(z-.903)/.707
   return [a[2],a[3],a[4],a[5],a[6],a[7]].map(([x,y],i)=>[x+.017*s,y+.011,z+i*.027*(1-u)])
  }),s<0)
  rail(frame,trim,[roof(.911,s)[4],roof(.95,s)[5],roof(1.002,s)[6],roof(1.041,s)[7]],.02)
  // Flip-up rectangular headlights, amber corners and hood heat extractors.
  box(frame,trim,s*.633,.731,-2.129,.422,.17,.101,.111)
  box(frame,chrome,s*.633,.741,-2.175,.38,.128,.016,.111)
  box(frame,white,s*.633,.741,-2.186,.343,.107,.015,.111)
  box(frame,trim,s*.633,.741,-2.2,.018,.118,.01,.111)
  for(const x of [.421,.845]){
   facet(frame,trim,[p(x,.668,-2.173),p(x,.826,-2.173),p(x,.731,-1.763),p(x,.697,-1.763)])
  }
  box(frame,paint,s*.633,.794,-1.971,.443,.033,.439,.241)
  rail(frame,trim,steps(10,-1.727,-.813,z=>p(.622,yDeck(z)-.007,z)),.005)
  box(frame,vent,s*.716,.533,-2.282,.28,.066,.013)
  box(frame,amber,s*.759,.536,-2.292,.173,.043,.012)
  box(frame,white,s*.628,.536,-2.292,.073,.043,.012)
  for(let j=0;j<4;j++){
   const z=-1.325+.077*j
   box(frame,trim,s*.456,yDeck(z)-.001,z,.201,.018,.038,-.05,.137*s)
  }
  // Black rear garnish with two ring lamps on each side.
  for(const [x,r] of [[.522,.088],[.763,.101]]){
   cyl(frame,trim,x*s,.721,2.305,r+.012,r+.012,.019,half)
   cyl(frame,lens,x*s,.721,2.319,r,r,.012,half)
   hoop(frame,stop,x*s,.721,2.327,r-.015,.013)
   cyl(frame,vent,x*s,.721,2.331,r*.49,r*.49,.009,half)
   cyl(frame,lens,x*s,.721,2.337,r*.395,r*.395,.006,half)
   cyl(frame,stop,x*s,.721,2.342,r*.19,r*.19,.006,half)
  }
  box(frame,metal,.351*s,.671,2.308,.069,.034,.011)
  const strip=(x,y,z,d)=>[-1,0,1].map(k=>p(x+k*d,y,z))
  kit.signals(frame,s,strip(.759,.536,-2.304,.074),strip(.351,.754,2.32,.026),
   strip(.351,.671,2.32,.026),.017)
  box(frame,amber,.351*s,.754,2.308,.069,.036,.011)
  box(frame,trim,.778*s,.442,2.309,.206,.043,.016)
  box(frame,red,.778*s,.442,2.32,.179,.026,.01)
  facet(frame,trim,[p(.214,.52,2.304),p(.303,.52,2.304),p(.374,.344,2.304),p(.224,.344,2.304)])
  for(const [x,w] of [[.111,.14],[.221,.026]]){
   box(frame,pearl,x*s,.46,2.302,w,.214,.006)
   box(frame,pearl,x*s,.543,-2.278,w,.165,.009)
  }
  const startWing=frame.children.length
  // Twin pedestal track wing. Its feet sit on the trunk, clear of the glass.
  box(frame,trim,s*.65,.903,2.006,.107,.025,.237)
  facet(frame,trim,[p(.65,.91,1.936),p(.65,1.131,2.024),p(.65,1.13,2.176),p(.65,.91,2.082)])
  strut(frame,metal,p(.65,.909,2.047),p(.65,1.107,2.145),.014)
  const profile=[[1.039,1.978],[1.171,1.91],[1.216,2.07],[1.267,2.31],[1.115,2.28]]
  const cap=x=>profile.map(([y,z])=>p(x,y,z))
  facet(frame,paint,cap(.971));facet(frame,paint,cap(1.001))
  loft(frame,paint,[...profile,profile[0]].map(([y,z])=>[p(.971,y,z),p(1.001,y,z)]),s<0)
  facet(frame,pearl,[p(1.003,1.167,1.941),p(1.003,1.168,2.004),p(1.003,1.238,2.287),p(1.003,1.201,2.266)])
  for(const z of [2.034,2.182])cyl(frame,chrome,s*1.004,1.127,z,.011,.011,.009,0,half,8)
  kit.collectWing(frame,startWing)
 }
 for(let j=0;j<7;j++){
  const z=1.034+j*.068
  rail(frame,metal,[[-.563,yRoof(z)-.004,z],[0,yRoof(z)+.004,z],[.563,yRoof(z)-.004,z]],.0025)
 }
 // Front splitter, recessed grille, exposed intercooler and corner ducts.
 box(frame,vent,0,.538,-2.279,.918,.066,.016)
 box(frame,trim,0,.287,-2.283,1.677,.271,.031)
 box(frame,metal,0,.297,-2.302,.98,.206,.021)
 for(let i=0;i<7;i++)box(frame,vent,0,.211+.029*i,-2.316,.966,.009,.012)
 for(const s of [-1,1]){
  box(frame,paint,s*.566,.284,-2.314,.081,.285,.073,0,0,-s*.28)
  box(frame,white,s*.735,.303,-2.31,.151,.061,.02)
  box(frame,paint,s*.849,.262,-2.267,.086,.329,.12,0,s*.225)
 }
 box(frame,paint,0,.147,-2.311,1.813,.053,.104)
 facet(frame,vent,[[-.933,.123,-2.177],[-.972,.123,-2.327],[-.867,.123,-2.395],[0,.123,-2.447],
  [.867,.123,-2.395],[.972,.123,-2.327],[.933,.123,-2.177]],.047)
 // Visible rear valance, recessed number plate and single large titanium tip.
 box(frame,trim,0,.721,2.283,1.795,.258,.037)
 box(frame,paint,0,.461,2.281,1.817,.219,.034)
 box(frame,vent,0,.231,2.281,1.7,.226,.063)
 box(frame,trim,0,.435,2.307,.537,.181,.015)
 badge(frame,0,.437,2.319,.498,.145,'PJ  •  86','#f1f9ff','#122755')
 badge(frame,0,.718,2.307,.457,.088,'D R   /   8 6','#101626','#b7d9ff')
 box(frame,trim,0,.118,2.273,1.754,.034,.135)
 box(frame,metal,0,.568,2.301,1.776,.011,.013)
 for(const x of [-.409,-.21,0,.21,.41,.666])box(frame,trim,x,.193,2.249,.03,.138,.231,-.13)
 cyl(frame,chrome,-.69,.223,2.301,.116,.115,.177,half)
 cyl(frame,metal,-.69,.223,2.392,.108,.112,.027,half)
 cyl(frame,vent,-.69,.223,2.407,.095,.095,.009,half)
 hoop(frame,chrome,-.69,.223,2.41,.107,.006)
 hoop(frame,red,.525,.253,2.335,.042,.009)
 const startWing=frame.children.length
 box(frame,trim,0,1.125,2.1,1.975,.054,.265,-.09)
 box(frame,metal,0,1.148,2.229,1.959,.033,.021,-.09)
 kit.collectWing(frame,startWing)
 box(frame,stop,0,.862,2.281,.42,.018,.012)
 bake(frame)
 const halos=[-.649,.649].map(x=>bloom(body,'#ff1122',x,.719,2.36,.814,.394))
 const flame=led('#55dfff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const jet=cyl(body,flame,-.69,.223,2.55,.013,.098,.317,half)
 cabinDetail(body,m,kit,'drift')
 const drive=roadWheels(body,m,kit,[[front,.866,.344,.254,19,'255 / 40 R19'],[rear,.883,.344,.284,19,'285 / 35 R19']],'drift')
 contact(body,false)
 return ({dt,speed,steer,brake,boost,time=0})=>{
  drive(dt,speed,steer)
  stop.color.set(brake?'#ffd6a9':'#ff2942')
  lens.color.set(brake?'#ff1426':'#991226')
  for(const h of halos)h.opacity=brake?.83:.32
  jet.visible=!!boost
  if(boost){jet.scale.y=1+.22*Math.sin(time*45);jet.position.z=2.405+.154*jet.scale.y}
 }
}
