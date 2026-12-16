import {checkModels} from './models.mjs'
import {styles} from '../styles.mjs'
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import fs from 'node:fs';
// Real simulation with a deterministic keyboard driver on all six courses.
const game = await build({entryPoints:['src/game.js'],write:false,format:'iife',bundle:true,loader:{".png":"dataurl"},target:'es2020',define:{__TESTS__:'true'}});
const html=fs.readFileSync('src/screen.html','utf8').replace('/*STYLE*/',styles).replace('/*GAME*/',()=>('window.requestAnimationFrame=()=>{};'+game.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
const page=await browser.newPage({viewport:{width:720,height:400}});
page.on('pageerror',e=>console.error(String(e)));
page.on('console',m=>{if(m.type()==='error') console.log(m.text())});
await page.setContent(html);
console.log(await page.evaluate(checkModels))
if(process.env.WEATHER)await page.evaluate(value=>{
 const climate=window.testGame.climate
 climate.set('weather',value)
 climate.update(0,false,true)
},process.env.WEATHER);
const res=await page.evaluate((opts)=>{
 const g=window.testGame, out=[];
 // A hot swap and retry keep the race and the selected model.
 const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}))
 g.action('enter0')
 g.keys.add('KeyW')
 for(let j=0;j<75;j++)g.simulate(1/90)
 const before=()=>[g.p.x,g.p.z,g.p.speed,g.p.charge,g.run.index,g.run.clock,g.run.m?.id].join(',')
 const racing=before()
 key('Digit2')
 if(g.p.car.id!=='drift'||before()!==racing)throw Error('Race restarted when switching cars')
 g.action('retry')
 if(g.p.car.id!=='drift'||g.run.clock!==0)throw Error('Retry lost selected car')
 key('Digit1')
 let sec=0;
 for(const id of opts){
  g.action('enter'+id);
  const p=g.p, m=g.missions[id];
  let log=[], last=-1, hit=0, topY=0, lowY=999, stage=0;
  const coords=()=>[g.run.index,+g.run.clock.toFixed(2),p.x|0,p.y|0,p.z|0, +p.speed.toFixed(2),+p.vy.toFixed(2),p.landed?'L':'',+p.yaw.toFixed(2)];
  const corners=[[-504,480],[-744,480],[-744,240],[-984,240],[-984,0],[-1224,0],[-1224,-224]];
  const air=[[264,38],[264,-210],[264,-481],[504,-480],[504,-700],[504,-960],[310,-960],[115,-960]];
  for(let i=0;i<130*90&&!g.run.result;i++){
   const idx=g.run.index, pt=m.points[idx];
   const use=(...k)=>{for(const code of k)g.keys.add(code)};
   g.keys.clear();
   if(idx!==last){log.push(coords());last=idx}
   if(id===0||id===1||id===4){
    use('KeyW','ShiftLeft');
   }else if(id===5){
    const dx=pt.x-p.x,dy=pt.y-p.y;
    if(dy>Math.max(0,p.vy*.16))use('Space');
    else if(dy<Math.min(0,p.vy*.16)) use('KeyX');
    if(idx===2 && p.x<603 && p.y<158){g.keys.delete('KeyX');if(p.y<151)use('Space')}
    if(idx===0&&p.y<51) {g.keys.delete('KeyW')}
    else if(idx===1&&p.y<122){g.keys.delete('KeyW')}
    else if(dx>p.speed*.39+p.vx*.154+1.2)use('KeyW');
   }else if(id===3){
    const [x,z]=air[idx],dx=x-p.x,dz=z-p.z,dy=pt.y-p.y;
    if(dy>Math.max(.25,p.vy*.16))use('Space');else if(dy<Math.min(-.25,p.vy*.16))use('KeyX');
    const run=(idx===0||idx===1||idx===4);
    if(dx>p.strafe*.244+p.vx*.16+.42) use('KeyF');
    else if(dx<p.strafe*.244+p.vx*.16-.42)use('KeyQ');
    if(run||-dz>p.speed*.386-p.vz*.155+1.5)use('KeyW','ShiftLeft');
    if(dz>12&&p.vz<0)use('KeyS');
   }else if(id===2){
    const v=p.speed;
    const turnSpeed=16, desiredCorner=turnSpeed*(1+turnSpeed*.034)/1.84+.126*turnSpeed;
    const active=corners[stage], north=stage%2===0;
    const ahead=north?p.z-active[1]:p.x-active[0];
    if(ahead<desiredCorner&&stage<corners.length-1)stage++;
    const currentlyNorth=stage%2===0, target=corners[stage];
    const cross=currentlyNorth?p.x-target[0]:p.z-target[1];
    const goal=(currentlyNorth?0:Math.PI/2)+(currentlyNorth?1:-1)*Math.max(-.54,Math.min(.54,cross/24));
    const err=goal-p.yaw+p.steer*.085*(1.84/(1+v*.034));
    if(err>.012)use('KeyA');else if(err<-.012)use('KeyD');
    const remaining=currentlyNorth?p.z-target[1]:p.x-target[0];
    const targetSpeed=Math.abs(err)>.11?turnSpeed:Math.min(40, Math.sqrt(turnSpeed**2+34*Math.max(0,remaining-desiredCorner-3)));
    if(v<targetSpeed-.25)use('KeyW');else if(v>targetSpeed+.4)use('KeyS');
   }
   let prev=p.hitDelay;
   g.simulate(1/90);
   sec+=1/90;
   if(i%3===2)g.traffic.update(1/30,sec,p);
   if(p.hitDelay>prev){hit++;if(hit<=4)log.push(['impact',...coords()]);}
   topY=Math.max(topY,p.y);lowY=Math.min(lowY,p.y);
   if(g.run.clock>0 && g.run.clock>(log.at(-1)?.[1]||0)+15 && i%450===0)log.push(['wait',...coords()]);
  }
  out.push({name:m.name,result:g.run.result,final:coords(),hit,topY,lowY,log});
 }
 return out;
},process.argv.slice(2).map(Number).length?process.argv.slice(2).map(Number):[0,1,4,5,2,3]);
for(const x of res){
 console.log(x.name, x.result?.v.toFixed(2)??'DNF', 'impacts', x.hit, 'height', x.topY.toFixed(2));
 if(!x.result || x.result.tier < 0 || x.result.tier>3 || !Number.isFinite(x.result.v)){
  console.error(x.log)
  process.exitCode=1
 }
}
await browser.close();
