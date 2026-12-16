import {streetAxles,tyreRadius} from './street-car.js'
import {runningGear} from './fleet-wheels.js'

// Contact samples for vehicle collisions, separate from the visual axles.
// Point light offsets are measured on each fascia, including the scooter.
export const dimensions=[
 {half:2.23,radius:1.1,axles:[-.92,.92],height:.63},
 {half:4.65,radius:1.28,axles:[-3.5,-1.17,1.17,3.5],height:.76},
 {half:3.35,radius:1.3,axles:[-2.21,0,2.21],height:.76},
 {half:1.07,radius:.51,axles:[-.53,.53],height:.64}
]
export const lampCenters=[
 [.618,.59,-2.24,.714,2.205],
 [.897,.741,-4.642,.933,4.642],
 [.854,.741,-3.326,.611,3.347],
 [0,1.043,-.759,.656,1.035]
]
export const tagPositions=[
 [[.472,-2.263],[.535,2.233]],
 [[.553,-4.684],[.553,4.687]],
 [[.553,-3.389],[.567,3.349]],
 [null,[.521,.986]]
]
export const smallGear={axles:streetAxles,r:tyreRadius,track:.814,dual:0}
export const gearByType=[smallGear,...runningGear]
