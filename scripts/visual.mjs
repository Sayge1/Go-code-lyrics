import { mkdir, readFile, writeFile, cp, mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
const dir='dist/qa';
await mkdir(dir,{recursive:true});
await cp('assets',dir+'/assets',{recursive:true});
const [bundle,fixture,harness]=await Promise.all([
  readFile('dist/go-code-lyrics/client.mjs','utf8'),readFile('tests/fixtures/host-samples.json','utf8'),readFile('tests/visual/harness.mjs','utf8')
]);
await writeFile(dir+'/index.html','<!doctype html><meta charset="utf-8"><title>Go Code · visual fixture</title><style>body{margin:0;background:#0d1117}main{position:absolute;inset:0;overflow:hidden}output{position:fixed;bottom:0;background:white;z-index:3}</style><main></main><output hidden></output><script type="application/json" id="fixture">'+fixture.replaceAll('<','\\u003c')+'</script><script type="module">'+bundle+'\n'+harness+'</script>');
if(process.argv.includes('--capture')){
  const browser=process.env.CHROMIUM || 'chromium';
  const profile=await mkdtemp(path.join(tmpdir(),'go-code-visual-'));
  try {
  const base=pathToFileURL(path.resolve(dir,'index.html')).href;
  const cases=[['intro',1280,720,.4],['typing',1280,720,10.68],['square',720,720,12.95],['portrait',720,1280,7.3],['final',1280,720,24]];
  for(const [name,w,h,t] of cases){
    const args=['--headless','--user-data-dir='+profile,'--disable-gpu','--hide-scrollbars','--run-all-compositor-stages-before-draw','--virtual-time-budget=3000','--window-size='+w+','+h,'--screenshot='+path.resolve('docs/screenshots',name+'.png'),'--dump-dom',base+'?t='+t];
    const html=await new Promise((ok,fail)=>{
      const p=spawn(browser,args,{stdio:['ignore','pipe','inherit']});let out='';p.stdout.on('data',s=>out+=s);
      p.on('error',fail);p.on('close',code=>code===0?ok(out):fail(new Error('Chromium exit '+code)));
    });
    if(!html.includes('>PASS</output>'))throw Error('Browser assertions failed: '+name);
  }
  await cp('docs/screenshots/typing.png','preview.png');
  } finally { await rm(profile,{recursive:true,force:true}); }
} else console.log(path.resolve(dir,'index.html'));
