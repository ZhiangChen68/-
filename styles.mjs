import fs from 'node:fs'
const names=fs.readdirSync('src').filter(name=>name.endsWith('.css')&&name!=='theme.css').sort()
export const styles=()=>['theme.css',...names].map(name=>fs.readFileSync('src/'+name,'utf8')).join('\n')
