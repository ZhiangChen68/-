// Object URLs are local to this page. Leave enough time for the browser
// to start a download before releasing the backing store.
export function download(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.download=name;a.href=url
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}

export async function downloadPNG(canvas,name){
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw new Error('PNG export failed')
 download(blob,'浦江飞驰-'+name+'-'+Date.now()+'.png')
}
