import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'

// Import the model factories from the last pre-redesign commit, without
// checking it out or mixing files from the two builds in the working tree.
const commit='a33b9bd479afe69d82415364b98f1887334be196'
const previous={
 name:'baseline-models',
 setup(build){
  build.onResolve({filter:/^before\//},a=>({namespace:'baseline',path:'src/'+a.path.slice(7)}))
  build.onResolve({filter:/^\.\//,namespace:'baseline'},a=>({
   namespace:'baseline',path:path.posix.join(path.posix.dirname(a.importer),a.path)
  }))
  build.onLoad({filter:/^src\/[\w-]+\.js$/,namespace:'baseline'},a=>({
   contents:execFileSync('git',['show',commit+':'+a.path],{encoding:'utf8',windowsHide:true}),
   resolveDir:process.cwd(),loader:'js'
  }))
 }
}
const code=await build({entryPoints:['tests/compare-view.js'],bundle:true,write:false,minify:true,plugins:[previous],
 format:'iife',target:'es2020',charset:'utf8',legalComments:'none'})
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
const html=fs.readFileSync('tests/compare.html','utf8')
 .replace('/*COMPARISON*/',()=>code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
 .replace('<!--THREE-->',()=>'<!--\n'+license+'\n-->')
fs.mkdirSync('outputs',{recursive:true})
fs.writeFileSync('outputs/车型对比.html',html)
console.log('Built 车型对比.html',Buffer.byteLength(html),'bytes')
