import {tesla} from './tesla-body.js'

export const model3=(body,m,kit)=>tesla(body,m,kit,false,highland)
function highland({front,rear,shell,stop,reflector,charge,silk,seam,m,kit,pt,line,surf,run,deck,s}){
 const {paint,vent,metal,trim,white,chrome}=m
 const {box,pod,badge,steps,facet}=kit
 const face=(x,y,d=.007)=>{const [a,b,z]=pt(x,y,front);return [a,b,z-d]}
 const back=(x,y,d=.007)=>{const [a,b,z]=pt(x,y,rear);return [a,b,z+d]}
 // Highland's lower daytime running light turns upwards under a dark eyebrow.
 const border=[
  face(.445,.597,.024),face(.579,.635,.027),face(.68,.678,.029),face(.725,.706,.023),
  pt(.788,.748,-2.294),pt(.829,.772,-2.244),pt(.85,.791,-2.185),pt(.859,.803,-2.106)
 ]
 const bottom=[
  face(.445,.594,.028),face(.579,.599,.035),face(.68,.608,.035),face(.725,.612,.034),
  pt(.795,.629,-2.303),pt(.838,.681,-2.252),pt(.855,.736,-2.19),pt(.859,.803,-2.106)
 ]
 const light=border.map(([x,y,z],i)=>{
  const [a,b,d]=bottom[i]
  return [[x,y,z],[(a+x)*.5+.006*s,(y+b)*.5,(z+d)*.5-.012],[a,b,d]]
 })
 surf(silk,light)
 line(silk,border,.01,30);line(silk,bottom,.014,30)
 line(white,bottom.map(([x,y,z])=>[x+s*.007,y+.007,z-.013]),.008,26)
 line(chrome,border.slice(1,6).map(([x,y,z])=>[x,y-.009,z-.004]),.0025)
 for(const x of [.666,.72]){
  const h=.642+(x-.68)*.12
  pod(shell,metal,...face(x,h,.042),.034,.019,.021)
  pod(shell,white,...face(x,h,.062),.017,.006,.006)
 }
 line(seam,steps(22,0,.45,x=>face(x,.581+.066*x*x,.012)),.0038)
 // Lower cooling opening, painted cheeks and the satin edge of the splitter.
 run(vent,0,1,32,t=>[face(.507*t,.309-.028*t**4,.033),
  face(.589*t,.254-.013*t**5,.04),face(.615*t,.187,.041)])
 for(let j=0;j<4;j++)line(trim,steps(28,0,.572-j*.011,x=>face(x,.201+j*.025,.046)),.0045)
 for(let i=1;i<9;i++)line(metal,[face(i*.062,.191,.043),face(i*.062,.292,.043)],.002)
 run(trim,0,.762,35,x=>[face(x,.192+.009*x,.048),face(x,.17,.051),face(x,.151,.013),face(x,.144,-.09)])
 line(paint,[face(.511,.314,.036),face(.646,.333,.033),face(.734,.35,.028),pt(.813,.361,-2.292),pt(.874,.377,-2.145)],.009)
 // The tail lamps sit in a continuous black surround on each rear quarter.
 const upper=[back(.371,.886,.021),back(.521,.91,.022),back(.736,.93,.025),back(.807,.941,.028),
  pt(.862,.951,2.331),pt(.899,.961,2.24),pt(.917,.978,2.128),pt(.926,.991,2.029)]
 const lower=[back(.371,.872,.021),back(.499,.777,.029),back(.736,.751,.022),back(.807,.757,.031),
  pt(.866,.776,2.331),pt(.899,.826,2.24),pt(.917,.914,2.128),pt(.926,.985,2.029)]
 const lens=upper.map(([x,y,z],i)=>{
  const [u,v,w]=lower[i]
  return [[x+.003*s,y+.009,z+.006],[x+.006*s,(y+v)*.5,z+.018],[u+s*.009,v,w+.015]]
 })
 surf(silk,lens)
 line(vent,upper,.012,36);line(vent,lower,.012,36)
 line(stop,[...upper.slice(0,4).map(([x,y,z])=>[x,y,z+.027]),
   back(.811,.887,.058),back(.811,.817,.057),back(.772,.792,.065),back(.615,.793,.062),back(.53,.797,.057)],.0135,44)
 line(stop,upper.slice(3).map(([x,y,z])=>[x+s*.015,y-.016,z+.021]),.012,20)
 line(reflector,steps(18,.526,.775,x=>back(x,.823,.056)),.016)
 line(white,steps(16,.559,.739,x=>back(x,.839,.057)),.005)
 line(seam,[back(.481,.824,.018),back(.491,.703,.015),back(.472,.614,.014),back(.422,.567,.014),back(.281,.556,.014),back(0,.549,.014)],.004)
 line(seam,steps(23,0,.79,x=>back(x,.955+.021*x,.012)),.0045)
 line(paint,steps(19,0,.789,x=>back(x,1.039-.007*x*x,.024)),.009)
 run(trim,0,.79,32,x=>[back(x,.169,.032),back(x,.138,.02),back(x,.129,-.064)])
 run(trim,0,1,25,t=>[back(.544*t,.349-.041*t**3,.023),back(.662*t,.284,.023),back(.741*t,.162,.019),back(.698*t,.132,-.071)])
 line(silk,steps(14,.459,.768,x=>back(x,.361+.084*(x-.54),.016)),.021)
 line(reflector,steps(14,.47,.76,x=>back(x,.361+.084*(x-.54),.035)),.012)
 line(charge,steps(27,0,.59,x=>back(x,.187+.087*x*x,.041)),.009)
 if(s===1){
  // Small chrome emblem sits on the actual bonnet slope.
  const [x,y,z]=deck(-2.224)[0]
  const mark=(x,a)=>[x,y+.012-.289*a,z-a]
  for(const d of [-1,1]){
   facet(shell,chrome,[mark(0,-.025),mark(.066*d,-.01),mark(.061*d,.001),mark(.014*d,-.008),mark(.004*d,.057),mark(0,.068)])
   line(chrome,[mark(0,-.034),mark(.034*d,-.029),mark(.068*d,-.016)],.003)
  }
  box(shell,vent,0,.433,-2.37,.47,.155,.062)
  badge(shell,0,.433,-2.403,.442,.142,'沪A·D38013','#abdcb7','#122739',Math.PI).name='frontLicense'
  box(shell,vent,0,.676,2.323,.513,.174,.025)
  badge(shell,0,.676,2.339,.49,.145,'P J   •   M 3','#182434','#edf8ff')
  const name=badge(shell,0,.864,2.275,.594,.064,'T   E   S   L   A','transparent','#f1f3f6')
  name.material.alphaTest=.19;name.material.transparent=true
 }
}
