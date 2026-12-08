// Runs inside the browser with the production ESM entry, browser layout and font.
const params = new URLSearchParams(location.search);
const player = document.querySelector('main');
const report = document.querySelector('output');
const segmenter = new Intl.Segmenter('en',{granularity:'word'});
let definition;
activate({ registries:{visualizers:{register:v=>definition=v}, settingsSections:{register:()=>({settings:{get:()=>({}),onChange:()=>()=>{}}})}}, lyrics:{segmentWords:l=>[...segmenter.segment(l.fullText)]} });
const sample = JSON.parse(document.querySelector('#fixture').textContent);
const lines = params.has('perf') ? Array.from({length:1000},(_,i)=>({...sample[0],startTime:i,endTime:i+.9,words:[]})) : sample;
const changes = new Set(), ticks = new Set();
const subscribe = (set,fn) => { set.add(fn); return () => set.delete(fn); };
let time=0, paused=true;
const values = {theme:params.get('theme') || 'dark',template:params.get('template') || 'calls',terminal:true};
const ctx = {
  lines, song:{title:'After the Rain'}, seed:'rain', staticMode:false, staticLineIndex:null,
  getDuration:()=>lines.at(-1).endTime+2, getLineIndex:()=>lines.findLastIndex(l=>l.startTime<=time && time<l.endTime),
  lyricTime:{get:()=>time},onChange:fn=>subscribe(changes,fn),onLyricTime:fn=>subscribe(ticks,fn),
  getSettings:()=>values,getSurface:()=>({transparent:params.has('alpha')}),isPaused:()=>paused,
  getDisplay:()=>({showText:true,lyricsFontScale:1}),
};
function seek(t){time=t;ticks.forEach(fn=>fn(time));}
const dispose=definition.mount(player,ctx);
await document.fonts.ready;
await new Promise(requestAnimationFrame);
const tree=player.firstElementChild.shadowRoot;
function snapshot(){
  return JSON.stringify([tree.querySelector('.world').style.transform,tree.querySelector('.lens').style.transform,...[...tree.querySelectorAll('.row')].map(r=>[r.textContent,r.className,r.style.top])]);
}
function verify(condition,msg){if(!condition)throw Error(msg);}
function runChecks(){
  verify(document.fonts.check('16px FoliaGoCodeJetBrains'),'Embedded font missing');
  for(const [w,h] of [[1280,720],[1920,1080],[720,720],[720,1280],[2560,1080]]){
    player.style.width=w+'px';player.style.height=h+'px';changes.forEach(fn=>fn());
    const frames=[];
    for(let i=0;i<110;i++){seek(i/5);frames.push(snapshot());}
    for(let i=109;i>=0;i--){seek(i/5);verify(snapshot()===frames[i],'Seek '+w+'×'+h+' / '+time);}
    seek(10.5);
    const cursor=tree.querySelector('.caret').getBoundingClientRect(),area=tree.querySelector('.viewport').getBoundingClientRect();
    verify(cursor.x>=area.x && cursor.x<=area.right && cursor.y>=area.y && cursor.bottom<=area.bottom,'Caret clipped '+w+'×'+h);
  }
  player.style.width=player.style.height='';
  changes.forEach(fn=>fn());
}
try {
  runChecks(); report.textContent='PASS';
} catch(error){report.textContent='FAIL '+error.message;}
seek(Number(params.get('t') || '10.68'));
let anchor=0;
function play(now){
  if(paused)return;
  seek(Math.min(ctx.getDuration(),(now-anchor)/1000));
  if(time<ctx.getDuration())requestAnimationFrame(play);else paused=true;
}
window.addEventListener('keydown',e=>{
  if(e.code==='Space'){e.preventDefault();paused=!paused;anchor=performance.now()-time*1000;changes.forEach(fn=>fn());if(!paused)requestAnimationFrame(play);}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){seek(Math.max(0,Math.min(ctx.getDuration(),time+(e.key==='ArrowRight'?1:-1))));anchor=performance.now()-time*1000;}
});
if(params.has('perf')){
  const deltas=[],costs=[];let last=0,start=0;paused=false;
  function profile(now){
    if(!start)start=now;
    if(last)deltas.push(now-last);last=now;
    const before=performance.now();seek(400+(now-start)/1000);costs.push(performance.now()-before);
    if(now-start<60000)requestAnimationFrame(profile);
    else {
      const p95=a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.95)];
      report.hidden=false;report.textContent=JSON.stringify({frames:deltas.length,frameP95:p95(deltas),paintP95:p95(costs)});
    }
  }
  requestAnimationFrame(profile);
}
addEventListener('pagehide',dispose,{once:true});
