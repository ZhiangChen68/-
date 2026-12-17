import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {build} from 'esbuild'
import {cars} from '../src/cars.js'

const selected=new Set(process.argv.slice(2))
for(const id of selected)if(!cars.some(car=>car.id===id))throw Error('Unknown car '+id+' (expected '+cars.map(c=>c.id).join(', ')+')')
const queue=cars.map((car,i)=>({car,i})).filter(({car})=>!selected.size||selected.has(car.id))

// Refresh only when stock car geometry, lighting or materials change.
// Use the same camera and renderer as customized cars in the garage.
const bundle=await build({stdin:{contents:`
import {makeGarage} from './src/garage.js'
import {makeVehicle} from './src/vehicles.js'
import {tune,modValues} from './src/mods.js'
const garage=makeGarage(car=>makeVehicle('car',car.id),car=>tune(car,modValues()))
window.picture=i=>garage.thumbnail(i,2).toDataURL('image/webp',.945).split(',')[1]
`,resolveDir:process.cwd()},loader:{'.png':'dataurl'},bundle:true,write:false})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.setContent('<script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
 const files=[]
 for(const {i,car} of queue){
  const image=Buffer.from(await page.evaluate(i=>window.picture(i),i),'base64')
  if(image.length<3800||image.toString('ascii',8,12)!=='WEBP'||files.some(other=>other.equals(image)))throw Error('Invalid '+car.id+' preview')
  files.push(image)
 }
 if(errors.length)throw Error(errors.join('\n'))
 fs.mkdirSync('src/cards',{recursive:true})
 for(const [i,{car}] of queue.entries()){
  fs.writeFileSync('src/cards/'+car.id+'.webp',files[i])
  console.log(car.id,files[i].length,'bytes')
 }
}finally{await browser.close()}
