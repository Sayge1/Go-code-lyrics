// Minimal host/DOM double for package-level lifecycle tests. Browser QA uses the real DOM.
class Element {
  children=[];style={setProperty(k,v){this[k]=v}};dataset={};hidden=false;_text='';
  className='';classList={toggle:(name,on)=>{
    const names=new Set(this.className.split(' ').filter(Boolean));
    on?names.add(name):names.delete(name);this.className=[...names].join(' ');
  }};
  constructor(tag){this.tag=tag;}
  get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
  set textContent(value){this.replaceChildren();this._text=value;}
  setAttribute(){}
  attachShadow(){return this.shadowRoot=new Element('shadow');}
  appendChild(n){
    if(n.tag==='fragment'){for(const c of [...n.children])this.appendChild(c);return n;}
    n.remove();n.parent=this;this.children.push(n);return n;
  }
  insertBefore(n,ref){n.remove();n.parent=this;this.children.splice(this.children.indexOf(ref),0,n);return n;}
  prepend(n){n.remove();n.parent=this;this.children.unshift(n);}
  replaceChildren(...nodes){for(const c of this.children)c.parent=undefined;this.children=[];this._text='';nodes.forEach(n=>this.appendChild(n));}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=undefined;}}
  getContext(){return {font:'',measureText(s){return {width:[...s].length*parseFloat(this.font)*.6}},clearRect(){},fillRect(){}};}
}
export function makeSurface(){
  const observers=new Set(),fonts=new Set();
  globalThis.document={createElement:t=>new Element(t),createDocumentFragment:()=>new Element('fragment'),createTextNode:text=>Object.assign(new Element('#text'),{_text:text}),fonts};
  globalThis.FontFace=class{load(){return Promise.resolve(this);}};
  globalThis.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  globalThis.ResizeObserver=class{observe(){observers.add(this)}disconnect(){observers.delete(this)}};
  return {observers,fonts};
}
export function mountFixture(surface,activate,lines,initial={}){
  const root=new Element('div');
  root.clientWidth=initial.width??1280;root.clientHeight=initial.height??720;
  const state={t:0,paused:false,show:true,values:{},...initial},clockListeners=new Set(),changes=new Set();
  let def, section;const sectionChanges = new Set(), sectionValues = {};const segment=new Intl.Segmenter('en',{granularity:'word'});
  const hook=(set,fn)=>{set.add(fn);return ()=>set.delete(fn);};
  activate({registries:{
    visualizers:{register:v=>def=v},
    settingsSections:{register:def=>{section=def;return {settings:{get:()=>sectionValues,onChange:fn=>hook(sectionChanges,fn)}};}},
  },lyrics:{segmentWords:l=>[...segment.segment(l.fullText)]}});
  const dispose=def.mount(root,{
    lines,song:{title:'After the Rain'},seed:'rain',staticMode:!!state.staticMode,staticLineIndex:state.staticLineIndex??null,
    lyricTime:{get:()=>state.t},getDuration:()=>lines.at(-1)?.endTime??0,getLineIndex:()=>lines.findLastIndex(l=>l.startTime<=state.t&&l.endTime>state.t),
    getSettings:()=>state.values,getDisplay:()=>({showText:state.show,lyricsFontScale:1}),getSurface:()=>({transparent:!!state.transparent}),
    isPaused:()=>state.paused,onChange:fn=>hook(changes,fn),onLyricTime:fn=>hook(clockListeners,fn),
  });
  const stage=()=>root.children[0].shadowRoot.children.find(n=>n.className==='stage');
  const find=name=>{const walk=n=>n.className.split(' ').includes(name)?n:n.children.map(walk).find(Boolean);return walk(stage());};
  return {root,state,clockListeners,changes,sectionChanges,section,dispose,stage,def,find,text:()=>find('world').textContent,
    overrideLanguage(value){sectionValues.languageOverride=value;sectionChanges.forEach(fn=>fn());},
    tick(t){state.t=t;clockListeners.forEach(fn=>fn(t));},change(patch){Object.assign(state.values,patch);changes.forEach(fn=>fn());}};
}
