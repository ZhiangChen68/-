import {gtRear} from './gt07-tail.js'
import * as THREE from 'three'
import {greenhouse,sportMirror} from './coachwork.js'
import {glazing,cabinDetail,roadWheels,sinkCabin,panelNormals} from './automotive.js'
import {meshScreen} from './mesh-screen.js'

const sides=[-1,1],halfPi=Math.PI/2
const mix=(a,b,t)=>a+(b-a)*t
const sat=t=>THREE.MathUtils.clamp(t,0,1)
const smooth=THREE.MathUtils.smoothstep

// One continuous airfoil. The low centre preserves the driver's sight
// line above the trailing edge. Curve the tips into painted end plates.
function gtWing(frame,{paint,chrome,metal,trim},carbon,kit){
 const {steps,loft,rail,cyl,collectWing}=kit,start=frame.children.length
 const point=(x,t,dy)=>{
  const tip=smooth(Math.abs(x),.586,1.003)
  const z=2.047+.053*tip+.201*t
  const y=.953+.009*x*x+.051*tip+t*(.024+.013*tip)
  return [x,y+dy,z]
 }
 const section=x=>{
  const side=(t,q)=>point(x,t,q*Math.pow(Math.sin(Math.PI*t),.557)*(.024-.017*t))
  return [...steps(21,0,1,t=>side(t,1)),...steps(21,1,0,t=>side(t,-1)).slice(1)]
 }
 const wing=steps(64,-.996,.996,section)
 loft(frame,carbon,wing)
 rail(frame,trim,wing.map(row=>row[21]),.0039,64)
 for(const s of sides){
  const contour=(y,z,w)=>[s*(.99+w+.036*(y-1)),y,z]
  const tip=steps(45,0,2*Math.PI,t=>{
   const a=Math.cos(t),b=Math.sin(t),q=Math.sign(a)*Math.pow(Math.abs(a),.562),p=Math.sign(b)*Math.pow(Math.abs(b),.604)
   const outline=(t,d)=>contour(1.036+t*(.019*q+.062*p+.011*p*q),2.192+t*(.139*q-.006*p),d)
   return [outline(0,-.008),outline(.925,-.008),outline(1,-.005),outline(1,.003),
    outline(.949,.008),outline(.74,.0095),outline(0,.01)]
  })
  loft(frame,paint,tip,s<0)
  rail(frame,trim,tip.map(r=>r[2]),.0021,45)
  for(const t of [.174,.691]){
   const [,h,z]=point(.983,t,0)
   cyl(frame,chrome,s*1.003,h,z,.005,.005,.008,0,halfPi,10)
  }
  const post=(h,t,v)=>{
   const rise=h*.166,dx=.523+h*.045+.015*t
   return [s*(dx+v),.803+rise+.009*t,2.047+.077*h+.119*t-.031*Math.sin(h*Math.PI)]
  }
  const profile=steps(16,0,1,t=>{
   const w=.012+.013*(1-t)**2
   return [post(t,-.042,0),post(t,.082,-w),post(t,.81,-w),post(t,1,0),post(t,.81,w),post(t,.082,w),post(t,-.042,0)]
  })
  loft(frame,carbon,profile.map(row=>row.slice(0,2)),s>0)
  loft(frame,metal,profile.map(row=>row.slice(1,3)),s>0)
  loft(frame,carbon,profile.map(row=>row.slice(2)),s>0)
  const pad=steps(32,0,2*Math.PI,t=>{
   const x=.53+.042*Math.sin(t),z=2.105+.083*Math.cos(t)
   return [[s*x,.788,z],[s*x,.828,z],[s*(.53+.879*(x-.53)),.838,z],[s*.53,.838,2.105]]
  })
  loft(frame,trim,pad,s>0)
  for(const t of sides)cyl(frame,metal,s*(.53+t*.029),.838,2.111,.005,.005,.005,0,0,6)
 }
 collectWing(frame,start)
}

export function coupe(body,m,kit) {
  const {led,steps,sample,loft,rail,facet,pod,strut,signals,bake,bloom,contact}=kit
  const windows=glazing()
  const {paint,trim,chrome,vent,metal,white}=m;
  const lamps=led('#ff3739',{side:THREE.DoubleSide,name:'GT stop lights'}),boost=led('#45e5ff',{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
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
  const stations=steps(139,-2.285,2.312,z=>z).filter(z=>axles.every(a=>Math.abs(z-a)>.54))
  for(const a of axles){
    for(const sign of sides)stations.push(...steps(16,.418,.54,d=>a+sign*d))
    stations.push(...steps(58,0,Math.PI,t=>a-(radius-.0001)*Math.cos(t)))
    for(const s of sides)stations.push(a+s*(radius+.0001))
  }
  stations.sort((a,b)=>a-b)
  for(const s of sides){
    const ext=(x,y,z)=>[s*x,y,z]
    const section=z=>{
      const [,w,top,f,b]=sample(shape,z),base=arch(z),edge=Math.max(b,base+.019)
      const at=(x,y)=>ext(w*x,y,z)
      const row=[[0,top,z],at(.302,top-.001),at(.494,top-.008),at(.542,top-.006),
        at(.659,Math.max(top-.018,f-.063)),at(.739,Math.max(top-.017,f-.031)),
        at(.813,f-.004),at(.857,f+.002),at(.907,f-.002),at(.964,Math.max(edge+.003,f-.032)),
        at(.993,Math.max(edge+.002,f-.084)),at(1,edge),at(.999,edge*.94+base*.06),
        at(.993,edge*.855+base*.145),at(.967,edge*.539+base*.461),
        at(.956,edge*.387+base*.613),at(.958,edge*.251+base*.749),
        at(.973,edge*.073+base*.927),at(.978,base),at(.899,base-.007)]
      // Shape the lip and the stamped quarter panel as one surface.
      // Width follows height independently of how much of a vertical
      // section the opening removes, so the shoulder stays continuous.
      const dz=Math.min(...axles.map(a=>Math.abs(z-a)))
      if(dz<.535){
        const fall=1-smooth(dz,.439,.535)
        const crown=f-.002
        const wall=[.046,.118,.229,.386,.537,.69,.816,.911,.978,1]
        for(let i=9;i<=18;i++){
          const pt=row[i],y0=Math.max(base,.354-.198*smooth(dz,radius,radius+.09))
          const y=mix(crown,y0,wall[i-9])-(y0-base)*(i<17?0:i===17?.42:1)
          const d=Math.hypot(dz,Math.max(0,y-.354))-radius
          const q=1-smooth(d,.011,.114)
          const under=.044*smooth(b-y,-.01,.279)-.019*(1-smooth(y,.153,.344))
          const width=w*(1-.093*Math.exp((y-crown)/.037)-under)
          pt[0]=mix(pt[0],s*mix(width,w+.005-.006*smooth(d,.011,.079),q),fall)
          pt[1]=mix(pt[1],y,fall)
        }
        row[19][0]=s*mix(w*.899,w-.014,1-smooth(dz,radius+.001,radius+.061))
      }
      return row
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
    // Carry the same painted strip right around the bumper corners. The
    // last few rings cushion the highlights as the skin rolls onto the face.
    for(const a of sides){
      const z=a<0?-2.35:2.367,bound=a<0?stations[0]:stations.at(-1)
      const depth=Math.abs(z-bound),front=a<0
      const bevel=steps(13,0,halfPi,t=>{
        const dz=depth*Math.sin(t),u=1-Math.cos(t)
        return section(bound+a*dz).map(([x,y,z],j)=>{
          const side=smooth(j,6,12)
          const r=(front?.033:.025)+(front?.026:.021)*side
          return [x-s*u*r*side,y-u*r*(1-side),z]
        })
      }).slice(1)
      const rim=bevel.at(-1)
      rim[19]=[0,.145,z]
      const face=steps(12,1,0,t=>rim.map(([x,y])=>{
        // Keep the centre below the rising fenders so the fan never folds.
        const h=front?.201:.344
        return [x*t,mix(h,y,t),z+a*.003*(1-t*t)]
      })).slice(1)
      const panel=[...bevel,...face]
      if(front)hull.unshift(...panel.reverse())
      else hull.push(...panel)
    }
    loft(frame,paint,hull,s<0).userData.columns=hull[0].length
    for(const axle of axles){
      const opening=hull.filter(r=>Math.abs(r[18][2]-axle)<=radius+.000101)
      const flange=opening.map(row=>{
        const [x,y,z]=row[19]
        return [row[19],[x-s*.021,y-.008,z],[s*.79,Math.min(y-.011,hullTop(.79,z)-.023),z],
          [s*.637,Math.min(y-.017,hullTop(.637,z)-.051),z],[s*.622,.131,z]]
      })
      loft(frame,underside,flange,s>0)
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
    // The shut line follows the crown, then wraps across the front.
    const shut=steps(18,0,halfPi,t=>{
      const x=.336*Math.sin(t)**.548,z=-2.145-.129*Math.cos(t)**.609
      return ext(x,hullTop(x,z)+.0008,z)
    })
    shut.push(...steps(34,-2.145,-.973,z=>{
      const x=.336+.153*(z+2.145)
      return ext(x,hullTop(x,z)+.0008,z)
    }).slice(1))
    rail(frame,vent,shut,.0034,59)
    // Thin aero blades over dark slots in the crown of each fender.
    function ventBlade(x0,w,z0,slant){
      const blade=steps(24,0,Math.PI,t=>{
        const c=Math.cos(t),q=Math.sin(t)**.475
        const x=x0+w*c,z=z0+slant*c
        const point=(p,h)=>{
          const d=z+p*q
          return ext(x,hullTop(x,d)+.002+h*q,d)
        }
        return [point(-.03,.001),point(-.024,.008),point(-.014,.014),
         point(.009,.021),point(.013,.021),point(.013,.016),point(.017,.005),
         point(.027,.002),point(.03,.001)]
      })
      loft(frame,carbon,blade.map(r=>r.slice(0,4)),s<0)
      loft(frame,metal,blade.map(r=>r.slice(3,6)),s<0)
      loft(frame,underside,blade.map(r=>r.slice(5)),s<0)
      rail(frame,trim,blade.map(r=>r[0]),.0024,25)
    }
    for(let j=0;j<4;j++){
      ventBlade(.798+.004*j,.091-.004*j,-1.742+.082*j,-.021)
      ventBlade(.938,.069,1.16+.098*j,.012)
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
      const x=.19+.084*j,pt=lens(x,-.04,.01)
      pod(frame,chrome,...pt,.035,.016,.017)
      pod(frame,black,pt[0],pt[1]+.003,pt[2]-.005,.032,.016,.016)
      pod(frame,m.emitter,pt[0],pt[1]+.008,pt[2]-.011,.023,.012,.015)
    }
    for(let j=0;j<5;j++){
      const t=.508+.07*j
      strut(frame,metal,lens(t,-.409,.008),lens(t-.035,.396,.006),.003)
    }
    const lampRow=(a,b,h,rise)=>steps(13,0,1,t=>{
      const x=mix(a,b,t)
      return ext(x,h+rise*t**2,2.393-.011*(x/.934)**2)
    })
    signals(frame,s,guide(.11,.69,.71,.022),
      lampRow(.568,.861,.596,.044),lampRow(.275,.404,.618,.001),.0085)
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
      loft(frame,carbon,steps(18,.661-.032*j,.862,x=>[face(x,y,.007),face(x,y+.009,.038),face(x,y+.02,.038),face(x,y+.018,.003)]),s<0)
      rail(frame,metal,steps(12,.661-.032*j,.862,x=>face(x,y+.019,.039)),.003,12)
    }
    const splitter=steps(32,0,1,t=>{
      const x=t*1.003,y=.151+.011*t**4,z=-2.467+.027*t+.261*smooth(t,.866,1)
      return [ext(x,y,z+.265),ext(x,y+.027,z+.013),ext(x,y+.018,z),ext(x,y-.017,z),ext(x,y-.029,z+.166)]
    })
    loft(frame,carbon,splitter,s>0)
    rail(frame,metal,splitter.map(r=>r[2]),.003,33)
    // Flared outer lip, aligned to the brake duct's outer edge.
    const corner=steps(26,0,1,t=>{
      const y=.165+.276*t,z=-2.41+.018*t
      const x=.851+.011*t-.019*t**11
      return [ext(x-.012,y,z+.045),ext(x,y,z+.002),ext(x+.008,y,z),ext(x+.019,y,z+.004),
        ext(x+.032,y,z+.018),ext(x+.042,y,z+.034),ext(x+.049,y,z+.058),ext(x+.058,y,z+.119),
        ext(x+.046,y,z+.186)]
    })
    loft(frame,black,corner.map(row=>row.slice(0,2)),s<0)
    loft(frame,paint,corner.map(row=>row.slice(1)),s<0)
    for(const row of [corner[0],corner.at(-1)])facet(frame,paint,row)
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
  // The chassis narrows behind each wheel, leaving the inner liners exposed.
  loft(frame,underside,stations.map(z=>{
    const w=.622+.242*smooth(Math.min(...axles.map(a=>Math.abs(z-a))),radius,radius+.076)
    return [[-w,.231,z],[-w,.131,z],[w,.131,z],[w,.231,z],[-w,.231,z]]
  }))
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
  // Keep a clear centre channel through the engine cover. Twin banks of
  // curved slats follow the rear glass and roll down into the outer rails.
  for(const s of sides){
    const lid=(t,z,k)=>{
      const [,w,h]=sample(canopy,z)
      const u=.291+.457*t
      const y=h-(u<.45?.005*u/.45:.005+.022*(u-.45)/.28)
      return [s*w*u,y+k,z]
    }
    for(const t of [0,1])rail(frame,trim,steps(36,1.163,1.921,z=>lid(t,z,.013)),.012,36)
    for(let i=0;i<6;i++){
      const bank=steps(17,0,1,t=>{
        const z=1.233+i*.114+.07*t
        const edge=.009*Math.sin(Math.PI*t)
        return [lid(t,z-.045,.009),lid(t,z-.029,.024+edge),
          lid(t,z+.021,.031+edge),lid(t,z+.028,.027+edge),
          lid(t,z+.028,.02+edge),lid(t,z-.045,.009)]
      })
      loft(frame,carbon,bank,s>0)
      rail(frame,metal,bank.map(row=>row[2]),.0027,19)
    }
  }
  gtWing(frame,m,carbon,kit)
  const tail=gtRear(frame,m,kit,{carbon,clear,black,screen,lamps,boost})
  bake(frame);
  // Bend grille inserts, signal paths and bulbs with the bumper. Rotate the
  // normals by the inverse transpose of the same local deformation.
  function roundEnds(obj){
    if(!obj.isMesh||obj.position.lengthSq()||obj.parent.name==='stockWing')return
    for(const panel of obj.geometry.userData.panels||[])panelNormals(obj,...panel)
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
  const glow=sides.map(s=>bloom(frame,'#ff1525',s*.667,.685,2.424,.911,.318))
  cabinDetail(body,m,kit,'gt')
  const drive=roadWheels(body,m,kit,[[-1.407,.9,.36,.285,20,'285 / 35 ZR20'],[1.442,.93,.36,.315,21,'315 / 30 ZR21']],'gt')
  contact(body,false);
  return ({speed,steer,brake,boost:on,dt,light='off'})=>{
    drive(dt,speed,steer);
    tail(brake,light);
    for(const side of glow)side.opacity=brake?.578:light==='off'?.052:.217
    boost.opacity=on ? .99 : 0;
  };
}
