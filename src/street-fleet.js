// Vertex-coloured detail meshes, instanced along the same routes as the taxis.
export function cityVehicle(model,batch){
 const hull=batch(),trim=batch(),bus=model===3,truck=model===4
 const tint=0xffffff,dark=0x111923,glass=0x1c3443,silver=0xc9d6dd,white=0xf8f7ef,trimBlue=0x183d60
 const wheel=(x,y,z,r,w)=>{
  trim.cylinder(dark,x,y,z,r,r,w,16,0,Math.PI/2)
  trim.cylinder(silver,x,y,z,r*.62,r*.62,w+.035,12,0,Math.PI/2)
  trim.cylinder(trimBlue,x,y,z,r*.27,r*.27,w+.057,8,0,Math.PI/2)
 }
 if(bus||truck){
  const len=bus?4.65:3.35,w=1.19
  hull.box(tint,0,.87,0,w*2,1.06,len*2)
  trim.box(dark,0,.42,0,2.29,.25,2*len+.09)
  trim.box(glass,0,1.93,-len+.02,2.29,1.32,.1)
  trim.box(silver,0,.91,-len,.95,.08,.05)
  trim.box(dark,0,1.12,-len,1.35,.16,.055)
  if(bus){
   trim.box(glass,0,2,0,2.36,1.39,len*2)
   trim.box(white,0,2.83,0,2.4,.31,len*2)
   trim.box(silver,0,3.02,.2,1.72,.28,4.8)
   trim.box(dark,0,2.68,-len-.042,2,.35,.099)
   for(let s=-7;s<8;s++)trim.box(0xffbb56,s*.113,2.68,-len-.098,.082,s%3?.15:.1,.01)
   for(const s of [-1,1]){
    for(let z=-len+.15;z<len+.2;z+=1.14)trim.box(dark,s*1.18,2,z,.037,1.49,.11)
    trim.box(white,s*w,1.21,0,.042,.17,2*len)
    trim.box(trimBlue,s*w,.83,0,.033,.16,2*len)
    trim.box(white,s*1.17,1.96,len-.15,.046,1.54,.29)
   }
   for(const z of [-3.88,1.13]){
    trim.box(dark,1.21,1.57,z,.04,2.33,1.23)
    for(const s of [-1,1])trim.box(glass,1.24,1.76,z+s*.294,.04,1.68,.51)
   }
   trim.box(dark,0,2.77,len+.03,.66,.23,.06)
   trim.box(0xffb456,0,2.75,len+.065,.45,.115,.01)
  }else{
   trim.box(glass,0,1.88,-len+1.05,2.31,1.29,2.03)
   trim.box(white,0,2.59,-len+1.04,2.38,.2,2.12)
   trim.box(0xc2cdd2,0,2.09,1.14,2.49,2.52,4.46)
   trim.box(white,0,2.16,1.14,2.5,2.23,4.47)
   for(let i=0;i<17;i++)trim.box(silver,0,2.13,-.98+i*.255,2.535,2.18,.052)
   for(const s of [-1,1]){
    trim.box(silver,s*.59,2.17,len+.05,.045,2.28,.056)
    trim.box(dark,s*.49,1.76,len+.07,.25,.05,.042)
    hull.box(tint,1.28*s,1.39,1.16,.04,.33,4.35)
   }
  }
  for(const s of [-1,1]){
   trim.box(dark,1.32*s,2.17,-len+.12,.22,.43,.15)
   trim.box(dark,1.2*s,2.33,-len+.12,.34,.06,.07)
   trim.box(0xe7351c,.99*s,.94,len+.035,.22,.36,.05)
   for(const z of [-(len-1.42),len-1.55])wheel(s*1.13,.46,z,.45,.29)
  }
  trim.box(0xf9b432,0,.72,len+.04,.51,.157,.027)
 }else{
  // Delivery scooter, top box, rider with a jacket and a two-piece helmet.
  for(const z of [-.637,.65])wheel(0,.235,z,.232,.142)
  hull.box(tint,0,.41,.35,.54,.46,.945)
  trim.box(dark,0,.69,.22,.51,.17,.74)
  hull.box(tint,0,.55,-.61,.45,.73,.29,.32)
  trim.box(dark,0,1.03,-.53,.73,.071,.09)
  trim.box(0xf8cf36,0,1.0,.74,.67,.61,.58)
  trim.box(dark,0,1.29,.74,.68,.061,.59)
  trim.box(white,0,1.05,.74,.68,.087,.62)
  trim.box(0xffc524,0,1.14,-.04,.47,.682,.35,.22)
  trim.box(white,0,1.18,-.04,.48,.073,.37,.22)
  trim.cylinder(dark,0,1.65,-.15,.185,.173,.297,12)
  trim.cylinder(0xffd741,0,1.789,-.15,.158,.219,.213,12)
  for(const s of [-1,1]){
   trim.box(dark,s*.239,.57,-.21,.139,.43,.156,-.22)
   trim.box(dark,s*.228,.72,-.063,.15,.168,.49)
   trim.box(0xffcd37,s*.253,1.22,-.319,.115,.169,.54,-.63)
  }
 }
 return [hull.geometry(),trim.geometry()]
}
export const dimensions=[
 {half:2.23,radius:1.1,axles:[-.92,.92],height:.63},
 {half:4.65,radius:1.28,axles:[-3.5,-1.17,1.17,3.5],height:.76},
 {half:3.35,radius:1.3,axles:[-2.21,0,2.21],height:.76},
 {half:1.07,radius:.51,axles:[-.53,.53],height:.64}
]
