import {styles} from '../styles.mjs'
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import fs from 'node:fs';

export async function launch(){
 const failures=[]
 const game = await build({entryPoints:['src/game.js'],write:false,format:'iife',bundle:true,loader:{".png":"dataurl",".webp":"dataurl"},target:'es2020',define:{__TESTS__:'true'}});
const html=fs.readFileSync('src/screen.html','utf8').replace('/*STYLE*/',styles).replace('/*GAME*/',()=>('window.requestAnimationFrame=()=>{};'+game.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
const page=await browser.newPage({viewport:{width:720,height:400}});
page.on('pageerror',e=>failures.push(String(e)));
page.on('console',m=>{if(m.type()==='error') failures.push(m.text())});
await page.setContent(html);

if(process.env.WEATHER)await page.evaluate(value=>{
 const climate=window.testGame.climate
 climate.set('weather',value)
 climate.update(0,false,true)
},process.env.WEATHER);

 return {page,browser,async finish(){
  await browser.close()
  if(failures.length)throw Error(failures.join('\n'))
 }}
}
