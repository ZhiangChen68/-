// In-game travel at the wheel arches, based on the rim/tyre profiles.
// Lowering, lift and available compression at the front and rear in mm.
// Use the same ride height for the body, camera and clearance checks.
const travel={
 gt:[19,62,29,34],drift:[16,54,24,28],trail:[24,91,47,51],electric:[25,61,36,37],
 model3:[19,55,32,35],modely:[37,73,53,58],porsche:[12,31,22,19],ferrari:[14,42,24,25]
}
export function rideHeight(id,ride){
 const [drop,rise]=travel[id]
 return (ride===1?-drop:ride===2?rise:0)/1000
}

// When braking one axle compresses and the other extends, while roll
// always brings one wheel closer to the arch. Limit the combined motion
// at the first corner that runs out of room. Wheel hubs stay on the road.
export function lean(frame,id,state){
 const roll=state.roll||0,pitch=state.squat||0
 const [,,front,rear]=travel[id]
 const extra=Math.min(frame.position.y,.029)
 const lateral=Math.abs(roll)*1.07
 const scale=Math.min(1,(front*.001+extra)/Math.max(.0001,lateral-1.57*pitch),
  (rear*.001+extra)/Math.max(.0001,lateral+1.53*pitch))
 frame.rotation.set(pitch*scale,0,roll*scale,'ZXY')
}
