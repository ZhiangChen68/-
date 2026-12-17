import * as THREE from 'three'
import {greenhouse,sportMirror} from './coachwork.js'
import {glazing,cabinDetail,roadWheels,sinkCabin,panelNormals} from './automotive.js'
import {meshScreen} from './mesh-screen.js'

const sides=[-1,1],halfPi=Math.PI/2
const mix=(a,b,t)=>a+(b-a)*t
const sat=t=>THREE.MathUtils.clamp(t,0,1)
const smooth=THREE.MathUtils.smoothstep

export function coupe(body,m,kit) {
  const {led,steps,sample,loft,rail,box,facet,pod,strut,signals,collectWing,cyl,badge,bake,bloom,contact}=kit
  const windows=glazing()
  const {paint,trim,chrome,vent,metal,red,white}=m;
  const lamps=led('#ff3739'),boost=led('#45e5ff',{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const frame=new THREE.Group();body.add(frame)
  const screen=meshScreen(kit,frame,'#414245',.01)
  const clear=glazing();clear.color.set(0x59748e);clear.opacity=.21;clear.name='lens cover'
  const underside=led('#101219',{side:THREE.DoubleSide})
  const carbon=kit.std(0x171b21,.45,.354,{side:THREE.DoubleSide})
  const black=kit.std(0x0c0c11,.19,.525,{side:THREE.DoubleSide})
  const cap=(x,y,z)=>{
    const k=smooth(Math.abs(z),1.938,2.445)
    const bow=(z<0?.181:.137)*k*(Math.max(0,Math.abs(x)-.266)/.754)**2
    return [x,y,z-Math.sign(z)*bow]
  }
  // z, half width, hood/deck height, outer fender height, belt
  const shape=[
    [-2.35,.898,.535,.555,.43],[-2.22,.986,.598,.622,.49],[-1.89,1.022,.645,.765,.61],
    [-1.49,1.044,.681,.835,.65],[-1.14,1.037,.73,.813,.638],[-.83,1.015,.761,.763,.63],
    [.01,.978,.793,.762,.61],[.58,1.029,.814,.778,.63],[1.01,1.076,.83,.842,.674],
    [1.486,1.087,.807,.904,.683],[1.902,1.07,.803,.897,.68],[2.27,1.011,.845,.868,.667],
    [2.367,.972,.829,.834,.662]
  ];
  const axles=[-1.407,1.442],radius=.414
  const arch=z=>{
    const d=Math.min(...axles.map(a=>Math.abs(z-a)))
    return d<radius?.354+Math.sqrt(radius*radius-d*d):.156
  }
  // Resolve the circular lip by angle. Sampling uniformly by depth leaves
  // long diagonal triangles below the centre of the wheel.
  const stations=steps(139,-2.35,2.367,z=>z)
  for(const a of axles){
    stations.push(...steps(46,0,Math.PI,t=>a-(radius-.0001)*Math.cos(t)))
    for(const s of sides)stations.push(a+s*(radius+.0001))
  }
  stations.sort((a,b)=>a-b)
  for(const s of sides){
    const ext=(x,y,z)=>[s*x,y,z]
    const section=z=>{
      const [,w,top,f,b]=sample(shape,z),base=arch(z),edge=Math.max(b,base+.019)
      const at=(x,y)=>ext(w*x,y,z)
      return [[0,top,z],at(.302,top-.001),at(.494,top-.008),at(.542,top-.006),
        at(.659,Math.max(top-.018,f-.063)),at(.739,Math.max(top-.017,f-.031)),
        at(.813,f-.004),at(.857,f+.002),at(.907,f-.002),at(.964,Math.max(edge+.003,f-.032)),
        at(.993,Math.max(edge+.002,f-.084)),at(1,edge),at(.999,edge*.94+base*.06),
        at(.993,edge*.855+base*.145),at(.967,edge*.539+base*.461),
        at(.956,edge*.387+base*.613),at(.958,edge*.251+base*.749),
        at(.973,edge*.073+base*.927),at(.978,base),at(.899,base-.007)]
    }
    function hullTop(x,z){
      const row=section(z)
      for(let i=1;i<=11;i++){
        const a=row[i-1],b=row[i]
        if(Math.abs(b[0])>=x)return mix(a[1],b[1],sat((x-s*a[0])/((b[0]-a[0])*s)))
      }
      return row[11][1]
    }
    const hull=stations.map(section)
    sinkCabin(hull,-.882,1.043,.836)
    panelNormals(loft(frame,paint,hull,s<0),hull[0].length)
    for(const axle of axles){
      const inner=(z,y)=>{
        const w=sample(shape,z)[1]
        return [[s*(w+.004),y,z],[s*(w-.014),y-.013,z],[s*(w-.235),y-.016,z]]
      }
      const flange=steps(42,0,Math.PI,t=>inner(axle-radius*Math.cos(t),.355+radius*Math.sin(t)))
      flange.unshift(inner(axle-radius,.157));flange.push(inner(axle+radius,.157))
      loft(frame,trim,flange,s>0)
      rail(frame,paint,flange.map(row=>row[0]),.011,55)
      for(const end of [flange[0],flange.at(-1)]){
        const [,,z]=end[0]
        const w=sample(shape,z)[1]
        loft(frame,paint,steps(9,.154,.387,h=>[ext(w+.005,h,z),ext(w*.987,h,z),ext(w*.953,h,z+(z<axle?-.031:.031))]))
      }
    }
    // Lower edges, intakes, mirrors, and inset running lights.
    const rocker=steps(48,-.992,1.027,z=>{
      const k=smooth(z,.12,1)
      const x=.982+.082*k+.047*smooth(-z,.5,1)
      return [ext(x-.05,.217+.07*k,z),ext(x,.176+.085*k,z),
        ext(x+.018,.164+.039*k,z),ext(x+.027,.135,z),ext(x+.025,.109,z),ext(.751,.113,z)]
    })
    loft(frame,paint,rocker.map(row=>row.slice(0,3)),s<0)
    loft(frame,carbon,rocker.map(row=>row.slice(2)),s<0)
    rail(frame,metal,rocker.map(row=>row[3]),.004,47)
    for(const row of [rocker[0],rocker.at(-1)])facet(frame,black,row)
    // Three-sided scoop. The upper surface grows into the shoulder, while
    // the lower strake twists into the rocker under a perforated rear duct.
    const wall=(u,v,dx=0)=>{
      const z=mix(.128+.526*(1-v)**1.64,.929-.036*v,u)
      const y=mix(.241+.021*u,.58+.052*u,v)
      const row=section(z)
      let j=10;while(j<17&&row[j+1][1]>y)j++
      const a=row[j],b=row[j+1]
      const x=mix(s*a[0],s*b[0],sat((a[1]-y)/Math.max(.0001,a[1]-b[1])))
      return ext(x+.004+.012*u+dx,y,z)
    }
    const mouth=steps(29,0,1,v=>steps(28,0,1,u=>wall(u,v)))
    loft(frame,black,mouth,s<0)
    screen(steps(24,.724,1,u=>steps(13,.064,.964,v=>wall(u,v,.002))),s,true)
    const lip=steps(28,0,1,t=>{
      const [x,y,z]=wall(t,1)
      const gap=.019+.026*t
      return [[x,y,z],[x+s*gap,y+.01,z],[x+.017*s,y+.02,z],
        [sample(shape,z)[1]*s,y+.051,z]]
    })
    loft(frame,paint,lip,s>0)
    rail(frame,carbon,lip.map(r=>r[0]),.005,29)
    const under=steps(31,0,1,t=>{
      const [x,y,z]=wall(0,t),q=Math.sin(t*Math.PI)
      return [[x,y,z],[x+s*(.007+.041*q),y-.005,z-.01],[x+s*.02*q,y-.034*q,z-.045*q],[x-s*.008,y-.041*q,z-.088*q]]
    })
    loft(frame,paint,under,s>0)
    const scoop=steps(19,.047,.968,t=>{
      const [x,y,z]=wall(.961,t),q=Math.sin(t*Math.PI)**.7
      return [[x-.013*s,y,z+.063],[x+s*.041*q,y,z+.042],[x+s*.042*q,y,z-.008],[x+s*.003,y,z-.009]]
    })
    loft(frame,paint,scoop.map(r=>r.slice(0,3)),s<0)
    loft(frame,carbon,scoop.map(r=>r.slice(2)),s>0)
    for(const y of [.32,.575]){
      loft(frame,carbon,steps(25,.48,1,u=>[wall(u,y-.014,.005),wall(u,y+.015,.016),wall(u,y+.021,.004)]))
    }
    // Recessed grip and two subtle shut lines on the curved skin.
    const grip=sample(shape,.371)[1]
    pod(frame,trim,s*grip,.651,.369,.017,.018,.093)
    pod(frame,paint,s*(grip+.01),.655,.369,.017,.013,.084)
    for(const side of [-1,1]){
      const seam=steps(48,0,1,k=>{
        const u=Math.min(1,k/.68)
        const z=side>0?.569-.23*(1-u)**2-.04*k:-.883-.026*Math.sin(Math.PI*k)
        const y=.209+.555*k,row=section(z)
        let j=8;while(j<17&&row[j+1][1]>y)j++
        const a=row[j],b=row[j+1]
        const x=mix(s*a[0],s*b[0],sat((a[1]-y)/Math.max(.0001,a[1]-b[1])))
        return ext(x+.001,Math.min(a[1]+.001,y),z)
      })
      rail(frame,vent,seam,.0036,49)
    }
    sportMirror(frame,kit,s,m,[.849,.754,-.689],[1.069,.875,-.667],[.121,.058,.079])
    // Air channels across the engine lid and black hood blades.
    rail(frame,trim,steps(17,-2.256,-.973,z=>ext(.33+.148*(z+2.256),sample(shape,z)[2]-.004,z)),.006,18);
    for(let j=0;j<4;j++) {
      const z=-1.752+.084*j;
      const [,w,h,f]=sample(shape,z);
      strut(frame,trim,ext(.691*w,f-.048,z),ext(.829*w,f-.003,z-.037),.011);
    }
    for(let j=0;j<4;j++) {
      const z=1.16+.098*j;
      box(frame,vent,s*.94,sample(shape,z)[3]-.007,z,.128,.019,.047,-.12,0,s*-.03);
    }
    // A lens curls from the fascia over the wheel arch. Cross sections
    // sample the painted hood so the optic cannot float over the fender.
    const lens=(t,u,k=0)=>{
      const span=Math.sin(Math.PI*t)**.57
      const x=.468+.447*(1-(1-t)**2.49)+u*.052*span*(t-.174)
      const z=-2.355+.409*t**2-(u*.041+.008)*span*(1-t*t)
      const y=hullTop(x,Math.max(-2.35,z))
      const low=.084*(1-smooth(t,.19,.482))*span
      return ext(x,y+.009+.017*span-low*(u*.5+.5)+k,z-k*.66)
    }
    const housing=steps(39,0,1,t=>steps(7,-1,1,u=>lens(t,u)))
    loft(frame,black,housing,s<0)
    const cover=steps(39,0,1,t=>steps(7,-1,1,u=>lens(t,u,(1-u*u)*.028*Math.sin(Math.PI*t))))
    loft(frame,clear,cover,s<0)
    for(const edge of [0,7])rail(frame,trim,housing.map(r=>r[edge]),.006,40)
    const guide=(a,b,u,k=.009)=>steps(28,a,b,t=>lens(t,u,k))
    rail(frame,white,guide(.027,.961,-.784),.009,33)
    rail(frame,white,guide(.101,.651,.681),.005,23)
    for(let j=0;j<3;j++){
      const x=.19+.084*j,pt=lens(x,-.04,.013)
      pod(frame,metal,...pt,.036,.018,.015)
      pod(frame,m.emitter,pt[0],pt[1]+.005,pt[2]-.008,.026,.01,.012)
    }
    for(let j=0;j<5;j++){
      const t=.508+.07*j
      strut(frame,metal,lens(t,-.409,.008),lens(t-.035,.396,.006),.003)
    }
    signals(frame,s,guide(.11,.69,.71,.022),
      [ext(.57,.618,2.42),ext(.703,.618,2.42),ext(.856,.664,2.418)],
      [ext(.282,.618,2.415),ext(.348,.618,2.415),ext(.404,.618,2.415)],.011)
    // Base fascia with a radiused outer corner and a pair of brake ducts.
    for(const a of [-1,1]){
      const z=a<0?-2.35:2.367,w=sample(shape,z)[1]
      const wall=section(z).slice(11,19)
      const nodes=steps(53,0,1,t=>t)
      for(const pt of section(z).slice(1,11))nodes.push(s*pt[0]/w)
      const fascia=nodes.sort((a,b)=>a-b).map(t=>{
        const x=w*t,y=hullTop(x,z),h=a<0?.426:.61
        const taper=smooth(t,.88,1)
        return wall.map(([xx,yy],i)=>{
          const u=[0,.06,.145,.461,.613,.749,.927,1][i]
          const bulge=1-taper
          return ext(mix(x,s*xx,taper),mix(mix(y,.156,u),yy,taper),
            z+a*(.007*Math.sin(Math.PI*u)+.003*smooth(h-.03,h+.03,y))*bulge*Math.min(1,u*6))
        })
      })
      panelNormals(loft(frame,paint,fascia,a*s<0),8)
      const seal=section(z).slice(7,14).map(([x,y,d])=>[[x,y,d-.001*a],[x*.995,y,d],[x*.955,y-.053,d-.022*a]])
      loft(frame,paint,seal,s*a<0)
      loft(frame,underside,fascia.map(r=>{
        const end=r.at(-1)
        return [end,[end[0],.137,z],[.94*end[0],.135,z-a*.399]]
      }))
    }
    const face=(x,y,k=0)=>ext(x,y,-2.359-k)
    const scoopRow=(a,b,c,d,lo,hi)=>steps(24,0,1,t=>[face(mix(a,b,t),lo,.01),face(mix(c,d,t),hi,.01)])
    const inlet=scoopRow(0,.623,0,.462,.179,.405)
    screen(inlet,s)
    const cheek=scoopRow(.678,.859,.563,.867,.19,.432)
    screen(cheek,s)
    for(const hole of [inlet,cheek]){
      for(const row of [0,1]){
        const rim=hole.map(a=>a[row])
        loft(frame,carbon,rim.map(([x,y,z])=>[[x,y,z],[x,y+(row?.011:-.005),z-.039],[x,y+(row?.023:-.009),z-.041]]),s<0)
      }
    }
    const frameRail=steps(22,0,1,t=>{
      const x=mix(.629,.472,t),y=mix(.182,.411,t)
      return [face(x,y,.006),face(x+.003,y,.058),face(x+.033,y+.006,.064),
        face(x+.046+.045*t,y+.016*t,.041),face(x+.046+.044*t,y,.005)]
    })
    loft(frame,paint,frameRail,s<0)
    for(let j=0;j<3;j++){
      const y=.237+j*.068
      loft(frame,carbon,steps(18,.661-.032*j,.881,x=>[face(x,y,.007),face(x,y+.009,.038),face(x,y+.02,.038),face(x,y+.018,.003)]),s<0)
      rail(frame,metal,steps(12,.661-.032*j,.881,x=>face(x,y+.019,.039)),.003,12)
    }
    const splitter=steps(32,0,1,t=>{
      const x=t*1.003,y=.151+.011*t**4,z=-2.467+.027*t+.261*smooth(t,.866,1)
      return [ext(x,y,z+.265),ext(x,y+.027,z+.013),ext(x,y+.018,z),ext(x,y-.017,z),ext(x,y-.029,z+.166)]
    })
    loft(frame,carbon,splitter,s>0)
    rail(frame,metal,splitter.map(r=>r[2]),.003,33)
    // Flared outer lip, aligned to the brake duct's outer edge.
    const corner=steps(22,0,1,t=>{
      const y=.183+.263*t,z=-2.401+.014*t
      const x=.858+.011*t
      return [ext(x,y,z),ext(x+.009,y,z-.001),ext(x+.023,y,z+.012),ext(x+.038,y,z+.078),ext(x+.048,y,z+.16)]
    })
    loft(frame,paint,corner,s<0)
    const skirt=steps(23,0,1,t=>{
      const z=-2.306+t*.482,x=sample(shape,z)[1]
      return [ext(x*.964,.173,z),ext(x*.993,.16,z),ext(x,.129,z),ext(x*.96,.113,z),ext(.657,.119,z)]
    })
    loft(frame,underside,skirt,s<0)
    loft(frame,underside,steps(21,0,1,t=>{
      const z=-2.425+.307*t,x=.838+.187*smooth(t,0,.967)
      return [ext(x,.15,z),ext(x,.126,z),ext(.59,.119,z)]
    }),s<0)
    rail(frame,chrome,steps(15,0,.055,x=>face(x,.465+.023*x/.055,.011)),.004,15)
  }
  box(frame,vent,0,.185,0,1.706,.123,4.465);
  // Canopy cross sections.
  const canopy=[
    [-1.022,.752,.737,.728],[-.827,.812,.816,.731],[-.344,.85,1.123,.756],
    [-.075,.853,1.228,.767],[.286,.84,1.261,.779],[.621,.808,1.235,.796],
    [1.042,.785,1.115,.801],[1.475,.743,.969,.814],[1.931,.629,.81,.798]
  ];
  const cabin=(z,s)=>{
    const [,w,h,b]=sample(canopy,z);
    return [[0,h,z],[w*.45*s,h-.005,z],[w*.73*s,h-.027,z],[w*.801*s,h-.055,z],
      [w*.832*s,h-.082,z],[w*.905*s,(b+h)/2-.016,z],[w*s,b,z],[w*s,b-.07,z]];
  };
  for(const s of sides) {
    greenhouse(frame,kit,s,windows,m,z=>cabin(z,s),-1.021,1.923,3,
      [-.808,-.808,-.808,-.808,-.808],[.43,.451,.493,.531,.531])
    rail(frame,paint,steps(29,-.896,1.768,z=>cabin(z,s)[3]),.037,36);
    rail(frame,m.rubber,steps(26,-.858,.7,z=>{
      const [x,y]=cabin(z,s)[3]
      return [x-.019*s,y-.021,z]
    }),.034,33)
    // The upper screen rubber and the windscreen posts stay in the frame.
    rail(frame,trim,cabin(-.808,s).slice(3,7),.023,11);
    loft(frame,paint,steps(17,.57,1.913,z=>{
      const a=cabin(z,s);
      return [...a.slice(2,5).map(([x,y])=>[x+.007*s,y+.009,z]),
        [s*(.83+.035*(z-.57)),sample(shape,z)[3]+.009,z]];
    }),s<0);
  }
  // Vented rear engine cover.
  for(let i=0;i<6;i++) {
    const z=1.256+i*.133, y=sample(canopy,z)[2];
    box(frame,trim,0,y+.005,z,1.02-.034*i,.016,.058,.217);
    box(frame,metal,0,y+.017,z+.018,.982-.034*i,.01,.012,.217);
  }
  // Recessed rear lamps, diffuser, rear deck and wing.
  const lowerBumper=steps(91,-.942,.942,x=>{
    const k=smooth(Math.abs(x),.645,.962)
    return [[x,.484+.032*k,2.373],[x,.463+.021*k,2.395],
      [x,.322,2.39],[x,.192-.067*k,2.408],[x,.139,2.426],[x,.119,2.179]]
  })
  loft(frame,carbon,lowerBumper)
  rail(frame,trim,lowerBumper.map(r=>r[1]),.009,86)
  rail(frame,metal,lowerBumper.map(r=>r[4]),.005,86)
  const fasciaTop=steps(99,-.958,.958,x=>{
    const k=smooth(Math.abs(x),.57,.996)
    return [[x,.798+.004*k,2.361],[x,.786+.011*k,2.388],[x,.768+.018*k,2.396],
      [x,.577+.058*k,2.397],[x,.552+.051*k,2.388],[x,.546+.05*k,2.363]]
  })
  loft(frame,trim,fasciaTop)
  screen(fasciaTop.map(r=>r.slice(2,4).map(([x,y,z])=>[x,y,z+.002])),1)
  rail(frame,black,fasciaTop.map(r=>r[1]),.009,99)
  const lensRows=fasciaTop.map(r=>r.slice(2,4).map(([x,y,z])=>[x,y,z+.03]))
  loft(frame,clear,lensRows)
  for(let i=-3;i<=3;i++){
    const x=.116*i
    facet(frame,carbon,[[x,.129,2.091],[x,.171,2.405],[x,.082,2.453],[x,.075,2.363]],.015)
    box(frame,carbon,x,.125,2.279,.022,.102,.334,-.078)
  }
  box(frame,vent,0,.361,2.399,.491,.154,.025)
  for(const s of sides){
    const band=(t,k=0)=>[s*t,.706+.048*t**4+k,2.416-.012*t*t]
    rail(frame,lamps,steps(41,0,.956,t=>band(t)),.016,43)
    rail(frame,red,steps(41,0,.952,t=>band(t,-.037)),.0075,42)
    for(let k=0;k<13;k++){
      const x=.465+.035*k,h=.609+.053*x*x
      strut(frame,lamps,[x*s,h,2.41],[(x+.032)*s,h+.019,2.41],.0055)
    }
    rail(frame,lamps,[[s*.472,.609,2.407],[s*.704,.622,2.407],[s*.887,.657,2.407]],.008)
    const start=frame.children.length
    strut(frame,trim,[s*.522,.822,2.045],[s*.589,.996,2.158],.031,.042);
    rail(frame,trim,[[0,.992,2.15],[s*.69,.997,2.155],[s*.998,1.043,2.179]],.025);
    facet(frame,trim,[[0,.998,2.032],[s*.754,1.015,2.026],[s*1.009,1.048,2.125],
      [s*1.002,1.05,2.271],[s*.612,1.025,2.228],[0,1.017,2.227]],.033);
    box(frame,paint,s*.995,1.038,2.19,.033,.11,.239,-.104);
    collectWing(frame,start)
    const extreme=(x,y,z)=>[s*x,y,z]
    const wrap=steps(24,0,1,t=>{
      const z=2.408-.515*t,x=sample(shape,Math.min(z,2.367))[1],blend=smooth(t,0,.318)
      const w=mix(.941,x*.976,blend)
      const q=.042*smooth(t,0,.096)*(1-smooth(t,.237,.51))
      return [extreme(w-.009,.498-.328*blend,z),extreme(w+.003+q*.55,.438-.279*blend,z),
        extreme(w+.006+q,.265-.127*blend,z),extreme(w+.014+q,.139,z),extreme(.75,.116,z)]
    })
    loft(frame,carbon,wrap.map(row=>row.slice(0,4)),s<0)
    loft(frame,underside,wrap.map(row=>row.slice(3)),s<0)
    loft(frame,carbon,steps(12,0,1,t=>{
      const y=.119+.35*t
      return [extreme(.911,y,2.389),extreme(.947,y,2.407),extreme(.961,y,2.378)]
    }),s<0)
    const tailEdge=fasciaTop[s<0?0:fasciaTop.length-1]
    loft(frame,black,tailEdge.map(([x,y,z])=>[[x,y,z],[x,y,z+.031],[x+s*.018,y,z-.032],[x+s*.024,y,z-.078]]))
    const exhaust=steps(22,.34,.794,x=>[[s*x,.405,2.399],[s*x,.398,2.415],[s*x,.389,2.409]])
    loft(frame,metal,exhaust,s<0)
    screen(steps(26,.285,.805,x=>[[s*x,.185,2.413],[s*x,.386,2.402]]),s)
    box(frame,trim,s*.824,.403,2.388,.069,.239,.04,0,0,-s*.727);
    for(const x of [.471,.661]) {
      cyl(frame,chrome,s*x,.291,2.391,.088,.088,.103,halfPi);
      kit.hoop(frame,metal,s*x,.291,2.44,.083,.006)
      kit.hoop(frame,chrome,s*x,.291,2.446,.079,.004)
      cyl(frame,vent,s*x,.291,2.432,.076,.076,.031,halfPi);
      cyl(frame,boost,s*x,.291,2.544,.012,.065,.254,halfPi);
    }
  }
  badge(frame,0,.367,2.414,.449,.131,'P J   •   0 7','#152637','#ecf8ff');
  badge(frame,0,.614,2.411,.393,.079,'P U J I A N G','#070913','#b7c4cf');
  box(frame,lamps,0,.841,2.364,.54,.024,.018);
  bake(frame);
  // Bend grille inserts, signal paths and bulbs with the bumper. Rotate the
  // normals by the inverse transpose of the same local deformation.
  function roundEnds(obj){
    if(!obj.isMesh||obj.position.lengthSq()||obj.parent.name==='stockWing')return
    const {position:p,normal:n}=obj.geometry.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      if(Math.abs(z)<=1.938||Math.abs(x)<=.266)continue
      const w=cap(x,y,z)[2]
      const hx=(cap(x+.0001,y,z)[2]-w)/.0001,hz=(cap(x,y,z+.0001)[2]-w)/.0001
      const a=n.getX(i)-n.getZ(i)*hx/hz,b=n.getY(i),c=n.getZ(i)/hz,len=Math.hypot(a,b,c)||1
      n.setXYZ(i,a/len,b/len,c/len)
      p.setZ(i,w)
    }
  }
  frame.traverse(roundEnds)
  const glow=bloom(frame,'#ff1323',0,.694,2.439,2.731,.483);
  cabinDetail(body,m,kit,'gt')
  const drive=roadWheels(body,m,kit,[[-1.407,.9,.36,.285,20,'285 / 35 ZR20'],[1.442,.93,.36,.315,21,'315 / 30 ZR21']],'gt')
  contact(body,false);
  return ({speed,steer,brake,boost:on,dt})=>{
    drive(dt,speed,steer);
    lamps.color.set(brake?'#ffb4ad':'#ff4245');
    glow.opacity=brake ? .69 : .19;
    boost.opacity=on ? .99 : 0;
  };
}
