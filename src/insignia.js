import {Shape} from 'three'
import {gradient,fill,stroke,panel,label} from './cabin-tools.js'

// Small enamel insert and switch legends, drawn locally at double resolution.
export function horse(c,color='#171517'){
 fill(c,'M-7 -34L-4 -29Q6 -30 13 -17Q10 -18 9 -16Q16 -8 12 0Q17 5 22 -5Q26 -13 21 -18Q32 -13 26 -3Q32 -4 31 -10Q35 1 19 6L13 6Q17 14 9 18L13 24L19 27L16 30L8 26L4 21L1 29L-5 32L-8 30L-2 26L-3 18L2 12Q-3 9 -8 -2L-15 -4L-21 1L-24 -1L-19 -7L-8 -7L-13 -11L-21 -11L-24 -6L-26 -10L-23 -15L-12 -15L-7 -12L-5 -19L-9 -22L-15 -20L-17 -23L-11 -28L-12 -34L-8 -30Z',color)
}
export function crest(c){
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

// The two pieces are also stamped into the centres of the wheel covers.
export function teslaBadge(){
 const arc=new Shape(),stem=new Shape()
 arc.moveTo(-48,33);arc.quadraticCurveTo(0,52,48,33)
 arc.lineTo(46,28);arc.quadraticCurveTo(0,46,-46,28);arc.closePath()
 stem.moveTo(0,24);stem.lineTo(7,34)
 stem.quadraticCurveTo(25,33,45,26);stem.lineTo(36,17)
 stem.bezierCurveTo(35,23,28,24,8,23);stem.lineTo(0,-46)
 stem.lineTo(-8,23);stem.bezierCurveTo(-28,24,-35,23,-36,17)
 stem.lineTo(-45,26);stem.quadraticCurveTo(-25,33,-7,34);stem.closePath()
 return [arc,stem]
}

// Same stamped lettering on the small rotating wheel and the cabin view.
export const teslaLetters=[
  [[[0,17],[20,17],[18.5,14.6],[1.5,14.6]],[[8.3,13],[11.7,13],[10.8,0],[9.2,0]]],
  [0,7.3,14.6].map(y=>[[0,y+2.4],[20,y+2.4],[18.3,y],[1.6,y]]),
  [[[0,17],[20,17],[18.3,14.6],[3,14.6],[3,9.7],[20,9.7],[20,0],[0,0],[1.6,2.4],[17,2.4],[17,7.3],[0,7.3]]],
  [[[1,17],[4,17],[4,2.4],[19,2.4],[17.5,0],[1,0]]],
  [[[0,17],[20,17],[18.6,14.6],[1.4,14.6]],[[.6,0],[.6,10.2],[19.4,10.2],[19.4,0],[16.6,0],[16.6,7.7],[3.4,7.7],[3.4,0]]]
 ]

export function gt3Letters(c,color='#111319'){
 c.translate(50,8);c.transform(1,0,-.38,1,0,0)
 c.fillStyle=color
 // Broad, slanted outlines keep the die-cut letters legible at a distance.
 for(const d of [
  'M139 24H78Q44 24 38 56Q32 89 67 89H108L112 69H71L75 49H146L135 108H59Q8 107 9 62Q11 3 76 3H147Z',
  'M161 3H301L297 26H243L228 108H199L213 26H157Z',
  'M320 4H428Q463 4 457 32Q455 48 428 55Q450 61 445 81Q439 108 404 108H298L302 86H398Q413 86 414 76Q416 65 397 65H342L346 44H401Q423 44 425 34Q427 25 408 25H315Z'
 ])c.fill(new Path2D(d))
}
