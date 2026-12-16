// Game time is measured in minutes after midnight. Weather evolves independently of
// the time slider, so a player can freeze the sun and still get passing showers.
export const times=[
 {minute:380,name:'清晨'}, {minute:730,name:'白天'},
 {minute:1025,name:'黄昏'}, {minute:1210,name:'夜晚'}
]
export const weather={
 clear:{name:'晴',cloud:.04,rain:0,haze:0},
 cloudy:{name:'多云',cloud:.72,rain:0,haze:.085},
 drizzle:{name:'小雨',cloud:.83,rain:.42,haze:.14},
 rain:{name:'大雨',cloud:1,rain:1,haze:.25},
 fog:{name:'雾',cloud:.64,rain:0,haze:1},
 auto:{name:'自动'}
}
export const lamps={auto:'自动',low:'近光',high:'远光',off:'关闭'}
export const wipers={auto:'自动',slow:'慢速',fast:'快速',off:'关闭'}
export const ambient={ice:'#53dcff',violet:'#b28aff',amber:'#ffab4f',rose:'#ff6086',off:null}
export const rates={0:'固定',1:'24 分钟',4:'6 分钟'}
const cycle=['clear','cloudy','drizzle','rain','drizzle','cloudy','fog','clear','cloudy','clear']
const pick=(list,v,fallback)=>(typeof v==='string'||typeof v==='number')&&Object.hasOwn(list,v)?v:fallback
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const lerp=(a,b,t)=>a+(b-a)*t
function smooth(a,b,x){
 const t=clamp((x-a)/(b-a),0,1)
 return t*t*(3-2*t)
}
export function clockText(t){
 const pad=n=>String(Math.floor(n)).padStart(2,'0')
 return pad(t/60)+':'+pad(t%60)
}

export function makeClimate(saved){
 const data={
  minute:Number.isFinite(saved?.minute)?clamp(saved.minute,0,1439):times[3].minute,
  rate:Number(pick(rates,saved?.rate,1)),
  weather:pick(weather,saved?.weather,'clear'),
  lamps:pick(lamps,saved?.lamps,'auto'),
  wipers:pick(wipers,saved?.wipers,'auto'),
  ambient:pick(ambient,saved?.ambient,'ice')
 }
 const film=new Float32Array(128).fill(1)
 const env={time:0,wet:0,film,beads:0,rain:0,cloud:0,haze:0,sweep:0,arm:0,previousArm:0,crossedTop:false,sheltered:false}
 let autoTime=0,phase=0,rest=0,period=.86
 // A single motor drives the exterior linkage, cockpit sweep and swish.
 // Turning off mid-stroke lets it finish at the selected speed and park.
 function motor(dt){
  if(dt<=0)return
  env.previousArm=env.arm
  const before=phase,setting=env.wiper
  const drive=Math.max(0,dt-rest)
  rest=Math.max(0,rest-dt)
  if(setting!=='off')period=setting==='slow'?1.48:.86
  if(phase>0||setting!=='off')phase+=drive/period
  env.crossedTop=before<.5&&phase>=.5
  if(phase>=1){
   rest=setting==='slow'?.62:setting==='fast'?.069:0
   phase=0
  }
  env.arm=.5-.5*Math.cos(phase*Math.PI*2)
  env.sweep=Math.abs(Math.sin(phase*Math.PI*2))
 }
 function update(dt,preview=false,instant=false){
  env.time+=dt
  if(!preview){
   data.minute=(data.minute+dt*data.rate)%1440
   if(data.weather==='auto')autoTime+=dt
  }
  const automatic=data.weather==='auto'
  const index=Math.floor(autoTime/62)%cycle.length
  const current=automatic?cycle[index]:data.weather
  const following=automatic?cycle[(index+1)%cycle.length]:current
  const f=automatic?smooth(40,62,autoTime%62):0
  env.weather=f>.5?following:current
  const target=k=>lerp(weather[current][k],weather[following][k],f)
  const speed=instant?1:1-Math.exp(-dt*(preview?6:2.1))
  for(const k of ['cloud','rain','haze']){
   env[k]=lerp(env[k],target(k),speed)
   if(Math.abs(env[k]-target(k))<.001)env[k]=target(k)
  }
  const wet=smooth(0,.7,env.rain)
  env.wet=lerp(env.wet,wet,instant?1:1-Math.exp(-dt*(preview?7:wet>env.wet?2.7:.28)))
  if(env.wet<.001)env.wet=0
  const angle=(data.minute/720-.5)*Math.PI
  const alt=Math.sin(angle)
  env.hour=data.minute/60
  env.night=1-smooth(-.26,.075,alt)
  env.dusk=(1-smooth(.2,.56,Math.abs(alt)))*(1-env.cloud*.94)
  env.sunStrength=(1-env.night)*(1-env.cloud*.93)*(1-env.haze*.8)
  env.sunX=-Math.cos(angle)*.49
  env.sunY=alt
  env.sunZ=-.87+.6*alt
  env.lit=Math.max(1-smooth(-.025,.24,alt),env.rain*.72,env.haze*.8)
  env.ambient=ambient[data.ambient]
  env.light=data.lamps==='auto'?(env.lit>.22?'low':'off'):data.lamps
  env.wiper=data.wipers==='auto'?(env.rain>.69?'fast':env.rain>.09?'slow':'off'):data.wipers
  motor(dt)
  const rain=(env.carSheltered??env.sheltered)?0:env.rain
  env.beads=lerp(env.beads,rain,instant?1:1-Math.exp(-dt*(rain>env.beads?2.3:.218)))
  if(env.beads<.001)env.beads=0
  if(dt>0){
   for(let i=0;i<film.length;i++)film[i]=Math.min(1,film[i]+dt*rain*.55)
   if(env.arm||env.previousArm||env.crossedTop){
    const lo=Math.min(env.arm,env.previousArm),hi=env.crossedTop?1:Math.max(env.arm,env.previousArm)
    film.fill(0,Math.max(0,Math.floor(lo*(film.length-1))-1),Math.ceil(hi*(film.length-1))+2)
   }
  }
  return env
 }
 function set(key,value){
  if(key==='minute')data.minute=clamp(Math.round(value),0,1439)
  else if(key==='rate')data.rate=Number(value)
  else if(Object.hasOwn(data,key))data[key]=value
  if(key==='weather'&&value==='auto'){
   // Continue from similar conditions instead of jumping abruptly to clear skies.
   autoTime=62*Math.max(0,cycle.indexOf(env.weather))
  }
  update(0,true)
 }
 function nextTime(){
  const next=times.find(t=>t.minute>data.minute+1)||times[0]
  set('minute',next.minute)
  return next.name
 }
 function nextWeather(){
  const names=Object.keys(weather)
  set('weather',names[(names.indexOf(data.weather)+1)%names.length])
 }
 function switchLamp(high){
  set('lamps',high?(env.light==='high'?'low':'high'):env.light==='off'?'low':'off')
 }
 function nextWiper(){
  const next={auto:'slow',slow:'fast',fast:'off',off:'auto'}
  set('wipers',next[data.wipers])
 }
 update(0,true,true)
 return {data,env,update,set,nextTime,nextWeather,switchLamp,nextWiper}
}
