import css from './editor.css';
import type { Settings } from '../settings';
import type { Atom, Layout, VisualRow } from './layout';
import { glyphLifetime, glyphPose, editPose } from '../motion/effects';
import { revealed, upperBound } from '../timing/timeline';
import { frameAt } from '../motion/frame';
type Frame = ReturnType<typeof frameAt>;
function el(tag: string, cls: string, parent: ParentNode, text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  parent.appendChild(node);
  return node;
}
export class Editor {
  host = document.createElement('div');
  shadow = this.host.attachShadow({mode:'open'});
  stage = el('div','stage',this.shadow);
  tabs = el('div','tabs',this.stage);
  crumb = el('div','crumb',this.stage);
  viewport = el('div','viewport',this.stage);
  lens = el('div','lens',this.viewport);
  world = el('div','world',this.lens);
  band = el('div','active-band',this.lens);
  fx = el('div','lens-fx',this.stage);
  map = document.createElement('canvas');
  terminal = el('div','terminal',this.stage);
  status = el('div','status',this.stage);
  position = el('span','',this.status);
  suggest = el('div','suggest',this.viewport);
  caret = document.createElement('i');
  private nodes = new Map<number,{root:HTMLElement; number:HTMLElement; source:HTMLElement; signature:string; glyphs:{node:HTMLElement; onset:number}[]}>();
  constructor(container: HTMLElement, title: string) {
    const style = document.createElement('style'); style.textContent = css; this.shadow.prepend(style);
    const tab = el('div','tab',this.tabs);
    el('i','go',tab,'GO'); el('span','',tab,'main.go'); el('span','close',tab,'×');
    this.crumb.textContent = (title || 'song') + '  ›  src  ›  main.go';
    el('b','',this.terminal,'TERMINAL'); el('span','',this.terminal,'› go run main.go');
    el('span','',this.status,'UTF-8     Go');
    this.map.className = 'map'; this.stage.appendChild(this.map);
    this.caret.className = 'caret'; this.caret.setAttribute('aria-hidden','true');
    this.suggest.hidden = this.terminal.hidden = true;
    container.appendChild(this.host);
  }
  configure(s:Settings, size:number, lh:number, gutter:number, top:number, height:number, transparent:boolean, font:string) {
    const st = this.stage.style;
    st.setProperty('--size',size+'px'); st.setProperty('--lh',lh+'px'); st.setProperty('--gutter',gutter+'px');
    st.setProperty('--font',font); st.setProperty('--alpha',String(s.opacity/100));
    st.setProperty('--tab-height', Math.round(size*1.35)+'px');
    Object.assign(this.stage.dataset,{theme:s.theme,transparent:String(transparent),glow:String(s.glow),fx:String(s.backgroundFx)});
    this.tabs.hidden = !s.tabs; this.crumb.hidden = !s.breadcrumbs; this.status.hidden = !s.status; this.map.hidden = !s.minimap;
    this.terminal.style.bottom = s.status ? '26px' : '0';
    this.viewport.style.top = top+'px'; this.viewport.style.height = height+'px';
    this.caret.dataset.style = s.cursor;
  }
  clear() { this.world.replaceChildren(); this.nodes.clear(); }
  updateMap(l:Layout) {
    if (this.map.hidden) return;
    this.map.width = 64; this.map.height = 256;
    const c = this.map.getContext('2d'); if (!c) return;
    c.clearRect(0,0,64,256); c.fillStyle = '#98aaa6';
    // Only structural silhouettes are shown; the minimap contains no lyric text.
    for (let y=0;y<256;y+=3) {
      const row = l.rows[Math.floor(y*l.rows.length/256)];
      if (row) c.fillRect(4,y, Math.min(56,row.atoms.length),1);
    }
  }
  private drawRow(pos:number, row:VisualRow, count:number, active:boolean, ghost:string | undefined, pair:number | undefined, s:Settings, lh:number, time:number, strength:number) {
    let n = this.nodes.get(pos);
    if (!n) {
      const root = el('div','row',this.world), number = el('span','gutter',root), source = el('span','source',root);
      let following = Infinity;
      for (const existing of this.nodes.keys()) if (existing > pos && existing < following) following = existing;
      if (Number.isFinite(following)) this.world.insertBefore(root,this.nodes.get(following)!.root);
      n = {root,number,source,signature:'',glyphs:[]}; this.nodes.set(pos,n);
      root.style.top = pos*lh+'px';
    }
    const line = row.row.line;
    const animated = strength > 0 && line && !line.untimed;
    const firstFresh = animated ? upperBound(line.times, time - glyphLifetime, onset => onset) + 1 : Infinity;
    const signature = [count, active, ghost, pair, animated ? Math.min(firstFresh, count + 1) : 0].join('/');
    const animate = () => {
      for (const {node, onset} of n!.glyphs) {
        const pose = glyphPose(time - onset, strength, s.visualFx);
        node.style.opacity = String(pose.opacity);
        node.style.transform = 'translateY('+pose.translate+'px) scale('+pose.scale+')';
        node.style.setProperty('--spark', String(pose.glow));
      }
    };
    if (signature === n.signature) {
      animate();
      return;
    }
    n.glyphs = [];
    n.signature = signature;
    n.root.className = 'row'+(active?' current':'')+(s.highlight?' on':'')+(ghost?' ghost':'');
    n.number.textContent = s.numbers && row.first && !ghost ? String(row.logical+1).padStart(2,'0') : '';
    const fragment = document.createDocumentFragment();
    let role = '', run:HTMLElement | null = null, text = '';
    function finish() { if (run && text) run.appendChild(document.createTextNode(text)); }
    const atoms: Atom[] = ghost ? [{role:'punctuation',text:ghost,count:0}] : row.atoms;
    for (const atom of atoms) {
      if (!ghost && atom.count > count) break;
      const nextRole = pair !== undefined && atom.pair === pair ? 'matching' : atom.role;
      if (nextRole !== role) {
        finish(); role = nextRole; text = '';
        run = el('span',role+(role==='string'?' str-run':''),fragment);
      }
      if (animated && run && atom.glyph && atom.count >= firstFresh && /\S/u.test(atom.text)) {
        if (text) run.appendChild(document.createTextNode(text));
        text = '';
        const node = el('span','fresh',run,atom.text);
        n.glyphs.push({ node, onset: line.times[atom.count - 1] });
      } else text += atom.text;
    }
    finish();
    if (active) {
      // Keep the marker in the same bidi isolate as the last revealed grapheme.
      if (run) run.appendChild(this.caret);
      else fragment.appendChild(this.caret);
    }
    n.source.replaceChildren(fragment);
    animate();
  }
  paint(l:Layout, frame:Frame, t:number, s:Settings, lh:number, visible:number, still:boolean, show:boolean, reduced = false) {
    this.viewport.hidden = !show; this.map.hidden = !show || !s.minimap;
    this.terminal.hidden = !show || !(s.terminal && frame.final > 0.65);
    this.suggest.hidden = true;
    if (!show) { this.fx.hidden = true; return; }
    const start = Math.max(0,Math.floor(frame.top)-2), end = Math.min(l.rows.length,Math.ceil(frame.top+visible/frame.zoom)+2);
    const live = new Set<number>();
    const focused = l.rows[frame.active];
    const focusedLine = focused?.row.line;
    const lastGlyph = focusedLine?.times[frame.count - 1];
    const pose = editPose(t, frame.sinceSection, lastGlyph === undefined ? Infinity : t - lastGlyph, s, reduced);
    this.lens.style.transform = 'translate('+pose.x+'px,'+pose.y+'px) rotate('+pose.roll+'deg)';
    this.fx.hidden = pose.grade === 0;
    this.fx.style.setProperty('--grade',String(pose.grade));
    this.fx.style.setProperty('--pulse',String(pose.pulse * pose.grade));
    this.stage.style.setProperty('--depth',String(pose.depth));
    this.stage.style.setProperty('--chromatic',String(pose.grade * (pose.pulse + pose.hit * .55)));
    const complete = !focusedLine || focusedLine.untimed || t >= focusedLine.end;
    const pair = s.brackets ? focused?.atoms.findLast(atom => atom.pair && (complete || atom.count <= frame.count))?.pair : undefined;
    for (let pos=start;pos<end;pos++) {
      const row = l.rows[pos], line = row.row.line;
      const hidden = t < row.onset && !line?.untimed;
      const active = l.rows[frame.active];
      const ghost = hidden && pos === frame.active+1 && active?.logical !== row.logical
        ? active?.closing : undefined;
      if (hidden && !ghost) continue;
      let count = line && !line.untimed && t < line.end ? revealed(line,t) : Infinity;
      if (line && t < line.start && !line.untimed && row.row.at < line.start) {
        const progress = Math.max(0,(t-row.row.at)/(line.start-row.row.at));
        count = Math.floor(row.row.prefix.length*progress)-row.row.prefix.length+1;
      }
      this.drawRow(pos,row,count,pos===frame.active,ghost,pair,s,lh,t,pose.letters);
      live.add(pos);
    }
    for (const [pos,n] of this.nodes) if (!live.has(pos)) { n.root.remove(); this.nodes.delete(pos); }
    const active = l.rows[frame.active], lyric = active?.row.line;
    this.world.style.transform = 'translateX(0px) scale('+frame.zoom+') translateY('+(-frame.top*lh)+'px)';
    this.band.hidden = !s.highlight || !lyric;
    this.band.style.height = (lh * frame.zoom) + 'px';
    this.band.style.transform = 'translateY('+((frame.band - frame.top) * lh * frame.zoom)+'px)';
    const typing = lyric && t >= lyric.start && t < lyric.end && frame.count > 0 &&
      t - lyric.times[frame.count-1] < .32;
    this.caret.style.opacity = String(still || !s.blink || typing ? 1 : .15+.85*(.5+.5*Math.cos(t*2*Math.PI)));
    this.suggest.hidden = !(s.autocomplete && lyric && frame.sinceSection>=0 && frame.sinceSection<.55 && !still);
    if (!this.suggest.hidden) {
      this.suggest.textContent = 'ƒ  '+ (lyric && active.row.prefix.includes('emit')?'emit(line)':'verse()');
      this.suggest.style.top = Math.min(visible-1,(frame.active-frame.top+1)*frame.zoom)*lh+'px';
    }
    const current = this.nodes.get(frame.active);
    current?.source.classList.toggle('diagnostic',s.errors && !!lyric && lyric.index%7===4 && t>=lyric.end);
    if (s.glitch && !reduced && frame.sinceSection>=0 && frame.sinceSection<.12)
      this.world.style.filter = 'drop-shadow(2px 0 #e46e9c)'; else this.world.style.filter = '';
    if (s.status && active) this.position.textContent = 'Ln '+(active.logical+1)+'   Col '+(frame.count+1);
  }
  destroy() { this.clear(); this.host.remove(); }
}
