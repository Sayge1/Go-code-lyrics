import type { FoliumStageContext, FoliumClientApi, FoliumSettingAccess } from '../../types/folium';
import { duplicateAlternates, isCredit } from './credits';
import { unmarkedTranslations } from './lyricLanguage';
import { readSettings } from '../settings';
import { timeline } from '../timing/timeline';
import { compose } from '../go/document';
import { layout } from '../editor/layout';
import { Editor } from '../editor/view';
import { cameraKeys, focusKeys, frameAt } from '../motion/frame';

const family = 'FoliaGoCodeJetBrains';
let font: FontFace | undefined, owners = 0;
function acquireFont() {
  if (!font) {
    const url = new URL('./assets/fonts/JetBrainsMono-Regular.woff2',import.meta.url);
    font = new FontFace(family,'url("'+url.href+'") format("woff2")');
    document.fonts.add(font);
  }
  owners++;
  const ready = font.load();
  return { ready, release() { if (--owners === 0 && font) {document.fonts.delete(font); font = undefined;} } };
}

export function mount(container:HTMLElement, ctx:FoliumStageContext, folium:FoliumClientApi, language:FoliumSettingAccess) {
  const view = new Editor(container,ctx.song?.title ?? '');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pen = document.createElement('canvas').getContext('2d')!;
  const fontRef = acquireFont();
  const alternates = duplicateAlternates(ctx.lines);
  const content = ctx.lines.flatMap((line,index) => isCredit(line) || alternates.has(index) ? [] : [{line,index}]);
  const languageLines = content.map(entry => entry.line);
  let alive = true;
  function getSettings() {
    const values = ctx.getSettings();
    const override = language.get().languageOverride;
    return readSettings(typeof override === 'string' && override !== 'inherit' ? {...values,lyricLanguage:override} : values);
  }
  let settings = getSettings();
  let lines:ReturnType<typeof timeline> = [], program:ReturnType<typeof compose>, geometry:ReturnType<typeof layout>;
  let keys:ReturnType<typeof cameraKeys> = [], focus:ReturnType<typeof focusKeys> = [];
  let visible = 10, lh = 32, strength = 0, lastDuration = NaN;
  let width = -1, height = -1, lastScale = -1, wasTransparent = false;
  function paint(time = ctx.lyricTime.get()) {
    if (!alive || !geometry) return;
    let hostLine = ctx.getLineIndex();
    if (ctx.staticMode) {
      hostLine = ctx.staticLineIndex ?? -1;
      const selected = lines[hostLine];
      if (selected) time = selected.times[selected.times.length-1] ?? selected.end;
    }
    const f = frameAt(geometry,lines,keys,program.sectionTimes,time,hostLine,visible,strength,focus);
    view.paint(geometry,f,time,settings,lh,visible*(1+.65*strength),ctx.staticMode || ctx.isPaused() || motion.matches,ctx.getDisplay().showText,motion.matches || ctx.staticMode);
  }
  function refresh(force = false) {
    if (!alive) return;
    const previous = settings, next = getSettings();
    const changed = (fields: (keyof typeof settings)[]) => fields.some(k => previous[k] !== next[k]);
    const duration = ctx.getDuration();
    const timingChanged = !program || lastDuration !== duration || changed(['smooth']);
    settings = next;
    if (timingChanged) lines = timeline(ctx.lines,duration,next.smooth,line => folium.lyrics.segmentWords(line));
    const docChanged = timingChanged || changed(['mode','density','template','boilerplate','hideCredits','lyricLanguage']);
    if (docChanged) {
      const unmarked = unmarkedTranslations(languageLines, next.lyricLanguage);
      const excluded = new Set(alternates);
      for (const index of unmarked) excluded.add(content[index].index);
      const primary = lines.filter(line => !excluded.has(line.index) && (!next.hideCredits || !isCredit(line.source)));
      program = compose(primary, next, ctx.seed);
    }
    const display = ctx.getDisplay(), transparent = next.transparentBg || ctx.getSurface().transparent;
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    if (force || docChanged || w!==width || h!==height || lastScale!==display.lyricsFontScale ||
        wasTransparent!==transparent || Object.keys(next).some(k => previous[k as keyof typeof next]!==next[k as keyof typeof next])) {
      const fontSize = Math.min(h*.14,Math.max(10, Math.min(1.7,Math.max(.5,Math.min(w/1040,h/670)))*next.size*display.lyricsFontScale));
      const fontStack = (next.font==='jetbrains' ? family+', ' : '') + 'ui-monospace, Menlo, Consolas, monospace';
      pen.font = fontSize+'px '+fontStack;
      const gutter = next.numbers ? fontSize*(1.9+Math.max(2,String(program.rows.length).length)*.35) : fontSize*.85;
      lh = fontSize*next.lineHeight;
      const top = (next.tabs?Math.round(fontSize*1.35):0)+(next.breadcrumbs?29:0);
      const safeBottom = Math.max(h*.09, next.terminal?70:0)+(next.status?26:0);
      const available = Math.max(lh,h-top-safeBottom);
      // Portrait phones are much taller than wide: the old fixed maxRows cap
      // left a centered code block with large empty bands above and below it.
      // In portrait, expand the row budget to consume the available height.
      const portrait = h > w;
      const maxRows = portrait ? Math.max(next.maxLines, Math.ceil(available / lh)) : next.maxLines;
      const viewport = Math.min(available,lh*maxRows);
      strength = motion.matches ? 0 : next.zoom*next.intensity/10000;
      const maxZoom = 1+.65*strength;
      visible = Math.max(1,viewport/lh/maxZoom);
      const measures = new Map<string,number>();
      const reflow = force || docChanged || w !== width || h !== height || lastScale !== display.lyricsFontScale ||
        changed(['font','size','lineHeight','numbers','minimap','zoom','intensity','tabs','breadcrumbs','maxLines','status','terminal']);
      if (reflow) geometry = layout(program,Math.max(fontSize*2,(w*(next.minimap ? .92 : .98))/maxZoom-gutter-fontSize),text => {
        let n = measures.get(text);
        if (n === undefined) { n = pen.measureText(text).width; measures.set(text,n); }
        return n;
      });
      if (reflow || changed(['scroll'])) {
        const duration = motion.matches || next.scroll === 0 ? 0 : .24 + .44 * next.scroll / 100;
        keys = cameraKeys(geometry, visible, duration);
        focus = focusKeys(geometry, duration === 0 ? 0 : .12);
      }
      view.configure(next,fontSize,lh,gutter,top+(available-viewport)/2,viewport,transparent,fontStack);
      if (reflow || changed(['glow','highlight','numbers','brackets','cursor','errors','visualFx','letterFx','intensity'])) view.clear();
      if (reflow) view.updateMap(geometry);
      width=w; height=h; lastScale=display.lyricsFontScale; wasTransparent=transparent;
    }
    lastDuration = duration;
    paint();
  }
  refresh();
  fontRef.ready.then(() => refresh(true), () => refresh(true));
  const observer = new ResizeObserver(() => refresh());
  observer.observe(container);
  const preferenceChanged = () => refresh(true);
  motion.addEventListener('change',preferenceChanged);
  const stopClock = ctx.staticMode ? undefined : ctx.onLyricTime(paint);
  const stopChanges = ctx.onChange(() => refresh());
  const stopLanguage = language.onChange(() => refresh());
  return () => {
    alive=false;
    stopClock?.(); stopChanges(); stopLanguage(); observer.disconnect();
    motion.removeEventListener('change',preferenceChanged); fontRef.release(); view.destroy();
  };
}
