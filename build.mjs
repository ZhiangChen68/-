import {build} from 'esbuild'
import fs from 'node:fs'
fs.mkdirSync('outputs',{recursive:true})
const code = await build({entryPoints:['src/game.js'],bundle:true,loader:{".png":"dataurl"},define:{__TESTS__:'false'},write:false,minify:true,format:'iife',target:'es2020',legalComments:'none',charset:'utf8'})
const licence = fs.readFileSync('node_modules/three/LICENSE','utf8')
const html = fs.readFileSync('src/screen.html','utf8')
.replace('/*STYLE*/',()=>['theme','garage','climate'].map(name=>fs.readFileSync('src/'+name+'.css','utf8')).join('\n'))
.replace('/*GAME*/',()=>code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
.replace('<!--NOTICE-->',()=>'<!--\nThree.js\n'+licence+'\n-->')
fs.writeFileSync('outputs/浦江飞驰.html',html)
console.log('Built 浦江飞驰.html',Buffer.byteLength(html),'bytes')
