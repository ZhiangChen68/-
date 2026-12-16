import {glazing,cabinDetail,tireSidewall,sinkCabin} from './automotive.js'
import {greenhouse} from './coachwork.js'
import * as T from 'three'
import {brakeSet} from './brake-set.js'

// RX-4. The same knobbly tyre serves on all four corners and on the swing gate.
// Build the rim facing +Z, then turn it outboard when mounting it on the truck.
function tyre(m,{mesh,cyl,box,hoop,bake,texture}){
  const {paint,rubber,vent,trim,chrome,metal}=m
  const wheel=new T.Group(),shoe=new T.Group(),right=Math.PI/2
  wheel.name='off-road rim';shoe.name='tyre tread'
  const disk=(mat,z,r,h)=>cyl(wheel,mat,0,0,z,r,r,h,right,0,28)
  const contour=[[.25,-.145],[.38,-.146],[.417,-.12],[.432,-.086],
    [.432,.087],[.423,.116],[.393,.149],[.361,.156],[.268,.151],[.25,.14],[.25,-.145]]
  mesh(shoe,new T.LatheGeometry(contour.map(([r,z])=>new T.Vector2(r,z)),40),rubber,0,0,0,right)
  const at=(mat,a,r,z,w,h,d,group=wheel)=>box(group,mat,r*Math.sin(a),r*Math.cos(a),z,w,h,d,0,0,-a)
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16
    for(const s of [-1,1]){
      at(trim,a+s*.026,.427,s*.068,.067,.042,.144,shoe)
      at(rubber,a+s*.026,.389,s*.136,.054,.067,.041,shoe)
    }
  }
  // The drum is hollow. Leave a view of the rotor between the spokes.
  const lining=new T.LatheGeometry([[.25,-.145],[.23,-.139],[.229,.132],[.225,.154]].map(([r,z])=>new T.Vector2(r,z)),64)
  mesh(wheel,lining,vent,0,0,0,right)
  hoop(wheel,metal,0,0,.148,.223,.006,0,0,64)
  hoop(wheel,trim,0,0,.154,.249,.028,0,0,32)
  hoop(wheel,paint,0,0,.171,.252,.01,0,0,32)
  hoop(wheel,metal,0,0,.158,.279,.005,0,0,32)
  hoop(wheel,rubber,0,0,.154,.345,.006,0,0,32)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    at(trim,a,.147,.16,.08,.177,.027)
    at(metal,a,.15,.175,.047,.14,.008)
    at(chrome,a,.076,.185,.016,.013,.01)
    for(const t of [-.16,.16])at(chrome,a+t,.238,.18,.011,.013,.009)
  }
  disk(trim,.167,.093,.027)
  disk(metal,.187,.054,.017)
  disk(vent,.196,.046,.008)
  at(paint,-.47,0,.202,.045,.015,.006)
  const wall=new T.RingGeometry(.282,.394,64,3)
  const tex=new T.MeshStandardMaterial({roughness:.89,map:tireSidewall('285 / 70 R19   A / T',texture)})
  mesh(shoe,wall,tex,0,0,.157)
  bake(shoe);bake(wheel)
  const assembly=new T.Group()
  assembly.add(wheel,shoe)
  return assembly
}

export function trail(body,m,kit){
  const {box,mesh,facet,strut,loft,rail,sample,steps,contact,badge,led,std,bake,bloom}=kit
  const {paint,trim,rubber,metal,glass,vent,white}=m
  paint.color.set('#ffb32e')
  paint.emissive.set('#462003')
  paint.metalness=.32
  const pair=[-1,1],right=Math.PI/2,axles=[-1.46,1.42]
  const windows=glazing(),frame=new T.Group()
  body.add(frame)
  const bar=(...args)=>box(frame,...args)
  const edge=(...args)=>rail(frame,...args)
  const rod=(...args)=>strut(frame,...args)
  const panels=(...args)=>facet(frame,...args)
  const plates=(...args)=>loft(frame,...args)
  const signal=led('#ff9b22')
  const brakeLight=led('#ff2330')
  const tow=std('#f94b23',.32,.32,{emissive:0x5d0400})
  const jet=led('#4be3ff',{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const spare=tyre(m,kit)
  const brakes=brakeSet(kit,'trail',{dark:trim,black:vent,caliper:std(0x7a7a76,.33,.405,{side:T.DoubleSide})})
  const axlesMoving=[]
  const halos=[]
  for(const s of pair)for(const z of axles){
    const joint=new T.Group(),spin=new T.Group(),wheel=spare.clone()
    body.add(joint);joint.add(spin);spin.add(wheel)
    joint.position.set(s*.885,.448,z)
    wheel.rotation.y=s*right
    spin.userData.rim={h:.154,edge:.251,mark:'285 / 70 R19   A / T'}
    brakes(joint,spin,s,z,.154,.251)
    axlesMoving.push({joint,spin,front:z<0})
  }
  spare.position.set(0,1.134,2.333);spare.userData.mounted=true
  frame.add(spare)
  // Longitudinal profiles shape the bonnet and the rising shoulder.
  // Each row gives z, half-width, centre height and the top of the door skin.
  const shell=[
    [-2.295,.819,1.052,1.014],[-2.254,.947,1.081,1.031],
    [-2.119,.997,1.116,1.065],[-1.61,1.004,1.152,1.085],
    [-1.024,.988,1.172,1.107],[-.68,.985,1.174,1.107],
    [.81,.99,1.186,1.126],[1.845,1.002,1.207,1.144],
    [2.087,.984,1.211,1.15],[2.153,.93,1.208,1.14],[2.18,.843,1.188,1.124]
  ]
  const cutout=(z)=>{
    const dist=Math.min(...axles.map(a=>Math.abs(a-z)))
    return dist<.524?.448+Math.sqrt(.524**2-dist*dist):.327
  }
  // The hardtop tapers in three dimensions and sits on a thick black seal.
  const cab=[
    [-1.075,.866,1.157,1.148],[-.96,.906,1.289,1.146],
    [-.582,.938,1.693,1.147],[-.455,.93,1.79,1.149],
    [-.26,.929,1.825,1.148],[1.72,.935,1.829,1.168],
    [1.984,.923,1.797,1.177],[2.058,.904,1.718,1.177],
    [2.14,.899,1.356,1.182],[2.149,.853,1.177,1.176]
  ]
  const windowRow=(s,z)=>{
    const [,w,h,b]=sample(cab,z)
    const lift=h-b
    return [[0,h,z],[s*(w-.151),h-.017*lift,z],
      [s*(w-.098),h-.055*lift,z],[s*(w-.074),h-.114*lift,z],
      [s*(w-.058),h-.232*lift,z],[s*(w-.022),b+.26*lift,z],
      [s*w,b,z],[s*(w-.04),b-.035,z]]
  }
  bar(vent,0,.38,0,1.52,.193,4.227)
  for(const s of pair){
    const side=(x,y,z)=>[s*x,y,z]
    const row=z=>{
      const [,w,h,b]=sample(shell,z),lo=cutout(z)
      return [side(0,h,z),side(.49*w,h-.002,z),side(.57*w,h-.007,z),
        side(.634*w,h-.033,z),side(.87*w,h-.036,z),
        side(w-.036,b+.038,z),side(w-.01,b+.021,z),side(w,b,z),
        side(w,b-.048,z),side(w-.013,b-.069,z),side(w-.015,lo+.054,z),
        side(w-.031,lo,z),side(w-.225,lo-.019,z)]
    }
    const hull=steps(126,-2.295,2.18,row)
    sinkCabin(hull,-.987,1.896,.843)
    // The boot floor steps up before it meets the large rear wheel well.
    // Keep the outer flange of both arches at the stamped height.
    for(const row of hull){
      const z=row[0][2],d=Math.abs(z-axles[1])
      row.at(-1)[1]=cutout(z)-.019
      for(const p of row.slice(0,4))p[1]=Math.max(.318,p[1])
      if(d<.622){
        const ramp=1-T.MathUtils.smoothstep(d,.526,.622)
        row[3][0]=s*T.MathUtils.lerp(Math.abs(row[3][0]),.598,ramp)
        row[3][1]=Math.max(row[3][1],ramp*(.505+Math.sqrt(Math.max(0,.571**2-d*d))))
      }
    }
    plates(paint,hull,s<0)
    for(const sign of pair){
      const face=sign<0?hull[0]:hull[hull.length-1]
      panels(paint,[...face.slice(0,-1),[0,.309,face[0][2]]])
    }
    // Sculpted arch liners, painted eyebrows and exposed bead fasteners.
    for(const axle of axles){
      const lip=steps(26,0,Math.PI,t=>{
        const arc=(x,r)=>side(x,.448+r*Math.sin(t),axle-r*Math.cos(t))
        return [arc(.968,.589),arc(1.04,.579),arc(1.078,.561),
          arc(1.083,.522),arc(1.056,.505),arc(.695,.505)]
      })
      plates(trim,lip,s>0)
      edge(paint,lip.map(r=>r[1]),.014,26)
      for(let j=0;j<=24;j+=4){
        const [,y,z]=lip[j+1][3]
        bar(metal,s*1.084,y+.02,z,.009,.018,.018)
      }
      for(const d of pair)bar(trim,s*1.003,.403,axle+.544*d,.16,.16,.096)
      bar(vent,s*.88,.323,axle+.521,.29,.229,.043)
    }
    bar(trim,s*.933,.355,-.013,.172,.156,1.863)
    bar(rubber,s*1.008,.292,-.013,.221,.053,1.856)
    bar(metal,s*1.111,.294,-.013,.019,.039,1.814)
    // A wraparound greenhouse with sculpted roof rails and a floating rear quarter.
    const windowPath=(lo,hi,n=24)=>steps(n,lo,hi,z=>windowRow(s,z))
    greenhouse(frame,kit,s,windows,m,z=>windowRow(s,z),-1.075,2.149,3,
      [-.461,-.524,-.717,-.791,-.791],[.354,.354,.354,.354,.354],true)
    plates(trim,windowPath(-.456,2.055,22).map(r=>r.slice(0,4).map(([x,y,z])=>[x*1.018,y+.015,z])),s<0)
    edge(trim,windowPath(-1.049,-.79,10).map(r=>r[6]),.026)
    edge(trim,windowPath(-1.026,2.101,39).map(r=>r[3]),.036,40)
    edge(paint,windowPath(-.998,-.401,12).map(r=>r[3]),.024)
    for(const [z,d] of [[.404,.105],[1.285,.122]]){
      bar(trim,s*.888,1.469,z,.092,.585,d,0,0,s*.116)
    }
    plates(trim,windowPath(1.881,2.148,16).map(r=>r.slice(2).map(([x,y,z])=>[x*1.015,y+.008,z+.004])),s<0)
    // Swept triangular A-pillar and a slim diagonal division in the quarter glass.
    panels(trim,[side(.836,1.229,-1),side(.873,1.767,-.443),side(.921,1.525,-.538),side(.94,1.158,-.72)])
    edge(trim,[side(.836,1.776,-.478),side(.894,1.57,-.611),side(.94,1.164,-.805)],.037)
    edge(trim,[side(.869,1.748,1.391),side(.902,1.526,1.296),side(.941,1.178,1.134)],.033)
    for(let j=0;j<3;j++)bar(metal,s*(.928-j*.0055),1.533+j*.048,1.284,.012,.016,.076,-.17,0,s*.113)
    for(const z of [-.793,.37,1.243]){
      const seam=steps(6,z>1?.951:.465,1.123,y=>{
        const zz=z-(1.123-y)*(z>1?.354:.046)
        const [,w]=sample(shell,zz)
        return side(w-(y>1.055?0:.011),y,zz)
      })
      edge(trim,seam,.0045,8)
    }
    for(const z of [.213,1.037]){
      bar(trim,s*.99,.997,z,.05,.052,.19)
      bar(metal,s*1.02,1.005,z,.015,.019,.133)
    }
    // Lower two-tone graphic and a contrasting pair of diagonal trail stripes.
    const decal=(mat,coords)=>panels(mat,coords.map(([z,y])=>side(sample(shell,z)[1]-.011,y,z)))
    decal(trim,[[-.925,.438],[.91,.438],[.91,.615],[.182,.522],[-.925,.522]])
    for(let i=0;i<3;i++){
      const a=.33+.135*i
      decal(i===0?metal:trim,[[a,.56],[a+.092,.571],[a+.366,.888],[a+.282,.888]])
    }
    bar(vent,s*.981,.926,-.678,.044,.184,.123)
    for(let i=0;i<4;i++)bar(metal,s*1.007,.871+i*.039,-.674,.016,.009,.088)
    const mirror=frame.children.length
    rod(trim,side(.934,1.085,-.631),side(1.09,1.342,-.564),.033,.042)
    const span=s<0?.041:.056
    const shellRows=steps(50,0,Math.PI,a=>{
      const t=-Math.cos(a),round=Math.pow(1-Math.abs(t)**8,.267)
      const p=(y,d)=>[s*(1.103+.096*t),1.353+round*y,-.479+span*t+round*d]
      return [p(-.066,0),p(-.072,-.012),p(-.071,-.093),p(-.061,-.129),
       p(-.044,-.14),p(.044,-.14),p(.067,-.128),p(.073,-.099),p(.072,-.012),p(.066,0)]
    })
    plates(trim,shellRows,s<0)
    kit.mirrorPane(frame,m,kit,s,shellRows,s<0?.107:.047)
    plates(signal,shellRows.slice(21,45).map(row=>[row[4],row[5]].map(([x,y,z])=>[x,1.353+(y-1.353)*.154,z-.0012])),s<0)
    kit.collectDoor(frame,mirror,s,'door mirror')
    edge(trim,steps(15,-2.226,-1.057,z=>side(.687,sample(shell,z)[2]-.034,z)),.008)
    bar(vent,s*.421,1.15,-1.492,.161,.028,.334,-.045,0,0)
    for(let i=0;i<4;i++)bar(metal,s*.421,1.166,-1.61+.071*i,.138,.012,.018)
  }
  // Roof platform. The shallow ribbed cargo case sits between two amber lashing straps.
  for(const s of pair){
    for(const z of [-.197,.76,1.696])bar(trim,.68*s,1.867,z,.092,.084,.161)
    bar(trim,.697*s,1.932,.748,.072,.075,2.25)
    bar(metal,.727*s,1.952,.746,.023,.022,2.18)
    for(const z of [-.264,1.804])bar(trim,.681*s,1.988,z,.041,.134,.036)
    rod(trim,[.681*s,2.032,-.269],[.681*s,2.032,1.806],.017)
    bar(trim,0,1.929,.748+s*1.093,1.344,.069,.05)
  }
  for(let i=0;i<7;i++)bar(metal,0,1.902,-.208+i*.316,1.394,.026,.042)
  bar(trim,0,1.94,-.384,1.159,.071,.066)
  for(let i=-8;i<=8;i++)bar(i%4?white:signal,.063*i,1.943,-.418,.054,.033,.008)
  bar(trim,-.133,1.984,1.079,.883,.127,1.076)
  bar(metal,-.133,2.045,1.079,.888,.015,1.081)
  bar(trim,-.133,2.066,1.079,.868,.024,1.062)
  for(let i=-3;i<=3;i++)bar(metal,i*.121-.133,2.082,1.079,.031,.012,.86)
  for(const d of pair){
    const z=1.079+.274*d
    bar(paint,-.133,2.098,z,.917,.018,.05)
    for(const s of pair)bar(paint,-.133+s*.448,2.017,z,.019,.173,.05)
    bar(metal,.477,1.989,1.079+.399*d,.24,.099,.043)
  }
  // Recovery board.
  bar(tow,.477,2.024,1.079,.216,.04,1.148)
  for(let i=0;i<13;i++)bar(trim,.477,2.046,.566+i*.086,.162,.008,.018)
  for(const d of pair)bar(trim,.477,2.055,1.079+.276*d,.236,.017,.061)
  // Replaceable corner bumpers, brushed guards and flat underbody plates.
  for(const d of pair){
    const z=d<0?-2.284:2.168
    bar(trim,0,.494,z,1.889,.236,.216)
    bar(vent,0,.477,z+.111*d,1.307,.136,.021)
    bar(metal,0,.346,z+.071*d,1.232,.158,.065,d*.343)
    bar(vent,0,.398,z+.126*d,.613,.025,.025)
    for(let i=-3;i<=3;i++)bar(vent,i*.099,.334,z+.106*d,.049,.071,.013,d*.343)
    for(const s of pair){
      bar(trim,.922*s,.516,z-d*.149,.217,.244,.331,0,-s*d*.312)
      bar(metal,.804*s,.465,z+d*.109,.18,.102,.018)
      bar(vent,.804*s,.465,z+d*.122,.148,.076,.016)
      bar(d<0?white:brakeLight,.804*s,.466,z+d*.137,.12,.034,.011)
      bar(tow,s*.497,.374,z+.113*d,.031,.128,.022)
      mesh(frame,new T.TorusGeometry(.049,.014,6,18),tow,s*.497,.305,z+.119*d)
    }
  }
  // Headlights repeat the angular shape of the rear lenses.
  bar(vent,0,.819,-2.3,1.734,.372,.052)
  bar(trim,0,.819,-2.327,.904,.292,.032)
  for(let i=-7;i<=7;i++)bar(vent,i*.059,.822,-2.345,.044,.237,.016)
  for(let j=-1;j<=1;j++)bar(metal,0,.822+j*.063,-2.355,.913,.011,.012)
  badge(frame,0,.818,-2.364,.345,.085,'R X – 4','#131924','#ffd581',Math.PI)
  for(const s of pair){
    const x=s*.673
    bar(trim,x,.827,-2.329,.362,.286,.055)
    bar(vent,x,.827,-2.36,.321,.247,.02)
    edge(white,[[x-s*.113,.921,-2.377],[x+s*.071,.921,-2.377],[x+s*.13,.902,-2.377],
      [x+s*.13,.756,-2.377],[x+s*.06,.734,-2.377],[x-s*.113,.734,-2.377]],.013,20)
    for(const d of pair){
      bar(metal,x+.057*d,.825,-2.369,.098,.093,.018)
      bar(white,x+.057*d,.825,-2.382,.081,.044,.012)
    }
    bar(vent,s*.854,.829,-2.344,.026,.206,.027)
    bar(signal,s*.854,.829,-2.362,.016,.197,.009)
    bar(signal,s*.992,.849,-2.066,.047,.036,.096)
  }
  // Rear glass, wiper arm, hinged hatch, high-mounted stop and four vertical light blades.
  bar(trim,0,1.79,2.046,1.604,.076,.197,-.021)
  bar(brakeLight,0,1.776,2.148,.694,.028,.009)
  bar(trim,0,1.22,2.161,1.551,.043,.047)
  rod(trim,[-.547,1.236,2.164],[-.317,1.372,2.129],.012)
  bar(rubber,-.37,1.375,2.123,.622,.022,.019,-.15)
  bar(vent,0,1.029,2.215,.479,.473,.091)
  bar(vent,0,.49,2.298,.498,.166,.035)
  badge(frame,0,.49,2.317,.43,.13,'P J  •  0 4','#172834','#eef8ff')
  badge(frame,-.535,.765,2.186,.207,.057,'R X – 4','#171923','#ffd472')
  for(const s of pair){
    const x=s*.847
    bar(trim,s*.687,.898,2.181,.009,.579,.006)
    bar(trim,s*.959,.923,2.092,.083,.496,.154,0,-s*.228)
    bar(trim,x,.917,2.176,.218,.531,.075)
    bar(vent,x,.917,2.215,.182,.501,.016)
    for(const d of pair){
      bar(brakeLight,x+.046*d,.975,2.229,.04,.32,.015)
      bar(signal,x+.046*d,.773,2.229,.04,.035,.014)
    }
    bar(brakeLight,x,1.123,2.229,.12,.024,.015)
    bar(metal,x,.705,2.229,.124,.026,.015)
    const rear=(y,d)=>[-1,0,1].map(k=>[x+k*d,y,2.244])
    kit.signals(frame,s,[.737,.829,.92].map(y=>[s*.854,y,-2.37]),
      rear(.773,.064),rear(.705,.057),.013)
    bar(brakeLight,s*.996,.975,2.083,.024,.32,.035,0,-s*.228)
    halos.push(bloom(frame,'#ff1426',x,.977,2.247,.355,.659))
    for(const y of [.723,1.107]){
      bar(trim,s*.678,y,2.19,.092,.052,.045)
      bar(metal,s*.684,y,2.215,.018,.04,.006)
    }
    bar(metal,s*.747,.292,2.166,.212,.102,.174,-.067)
    bar(vent,s*.747,.292,2.255,.185,.077,.018)
    const flare=mesh(frame,new T.CylinderGeometry(.009,.078,.338,12),jet,s*.747,.292,2.43,right)
    flare.scale.z=.4
  }
  bake(frame)
  cabinDetail(body,m,kit,'trail')
  contact(body,false)
  return ({dt,speed,steer,brake,boost})=>{
    for(const {joint,spin,front} of axlesMoving){
      if(front)joint.rotation.y=-steer*.398
      spin.rotation.x=(spin.rotation.x-speed*dt/.448)%(Math.PI*2)
    }
    brakeLight.color.set(brake?'#ffb8a6':'#ff2636')
    for(const halo of halos)halo.opacity=brake?.84:.23
    jet.opacity=boost?.99:0
  }
}
