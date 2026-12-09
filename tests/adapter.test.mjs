import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import activate from '../dist/go-code-lyrics/client.mjs';
import { makeSurface, mountFixture } from './surface.mjs';
const fixture=JSON.parse(await readFile(new URL('./fixtures/host-samples.json',import.meta.url)));
test('registered client renders exact frames, repaints while paused and releases all mount resources',async()=>{
  const surface=makeSurface(), app=mountFixture(surface,activate,fixture);
  assert.equal(app.def.id,'editor');
  app.tick(10.55);const before=app.text();
  app.tick(21);assert.notEqual(app.text(),before);app.tick(10.55);assert.equal(app.text(),before);
  app.state.paused=true;app.change({theme:'olive',minimap:true});assert.equal(app.stage().dataset.theme,'olive');
  app.tick(2);assert.ok(!app.text().includes('Тише'));
  app.state.show=false;app.change({});assert.equal(app.find('viewport').hidden,true);
  app.state.show=true;app.change({});assert.equal(app.find('viewport').hidden,false);
  const still=mountFixture(surface,activate,fixture,{staticMode:true,staticLineIndex:2});
  const cover=still.text();still.tick(23);assert.equal(still.text(),cover);assert.match(cover,/Тише/);
  assert.equal(still.clockListeners.size,0);
  still.dispose();app.dispose();
  for(let i=0;i<50;i++)mountFixture(surface,activate,fixture).dispose();
  assert.equal(surface.observers.size,0);assert.equal(surface.fonts.size,0);assert.equal(app.root.children.length,0);
  assert.equal(app.clockListeners.size,0);assert.equal(app.changes.size,0);
  await Promise.resolve();
});
test('1,000-line track bounds DOM rows and supports seeking late and early',()=>{
  const surface=makeSurface(),song=Array.from({length:1000},(_,i)=>({fullText:'line '+i,startTime:i,endTime:i+.9,words:[]}));
  const app=mountFixture(surface,activate,song);
  for(const t of [900,5,999.5,35,800]) {
    app.tick(t);assert.ok(app.find('world').children.length<28);
  }
  app.dispose();
});
test('empty track and transparent export surface',()=>{
  const app=mountFixture(makeSurface(),activate,[],{transparent:true});
  assert.equal(app.stage().dataset.transparent,'true');assert.match(app.text(),/No lyrics available/);app.dispose();
});

test('cinematic effects follow the lyric clock and do not reveal future glyphs', () => {
  const app = mountFixture(makeSurface(),activate,fixture,{values:{template:'calls'}});
  app.tick(.8);
  assert.match(app.find('fresh').textContent,/^L$/);
  const lens = app.find('lens');
  const firstPose = lens.style.transform;
  app.tick(2);
  assert.notEqual(lens.style.transform, firstPose);
  app.tick(.8);
  assert.equal(lens.style.transform,firstPose);
  assert.equal(app.find('fresh').textContent,'L');
  app.change({visualFx:'off'});
  assert.equal(lens.style.transform,'translate(0px,0px) rotate(0deg)');
  assert.equal(app.find('lens-fx').hidden,true);
  assert.equal(app.find('fresh'),undefined);
  app.dispose();
});

test('credits and subtitles stay out of the editor while CJK lyrics remain intact', () => {
  const song = [
    { fullText: '作詞：担当者', words: [], startTime: 0, endTime: 1.9 },
    { fullText: '夜空に星が咲く', translation: 'В небе загораются звёзды', words: [], startTime: 2, endTime: 4 },
    { fullText: 'В небе загораются звёзды', words: [], startTime: 2, endTime: 4 },
    { fullText: '歌词来源: demo', words: [], startTime: 4.1, endTime: 6 },
    { fullText: '继续往前走', words: [], startTime: 6.1, endTime: 8 },
  ];
  const app = mountFixture(makeSurface(),activate,song,{values:{mode:'literal'}});
  assert.equal(app.def.hostLayers.subtitles,false);
  app.tick(7.9);
  assert.match(app.text(),/夜空に星が咲く/);
  assert.match(app.text(),/继续往前走/);
  assert.doesNotMatch(app.text(),/作詞|歌词来源|загораются/);
  app.change({hideCredits:false});
  assert.match(app.text(),/歌词来源/);
  app.dispose();
});

test('unmarked Chinese translations stop becoming Go code while Japanese tracks still render', () => {
  const at = (fullText,startTime,endTime) => ({fullText,startTime,endTime,words:[]});
  const song = [
    at('I watch the dawn', 1, 2.8),
    at('我知道你爱什么', 1.5, 2.2),
    at('A quiet train is leaving', 3, 5),
    at('I wish the lights would stay', 5.2, 6.9),
    at('我希望灯光不要熄灭', 6.1, 7.7),
    at('But the station fades away', 7.8, 10.1),
    at('We count the empty seats', 10.2, 12.2),
  ];
  const surface = makeSurface(), app = mountFixture(surface,activate,song,{values:{mode:'creative',template:'calls'}});
  app.tick(8.9);
  assert.match(app.text(),/wish/);
  assert.match(app.text(),/But/);
  assert.doesNotMatch(app.text(),/我多希望/);
  app.change({lyricLanguage:'all'});
  assert.match(app.text(),/我希望灯光不要熄灭/);
  app.change({lyricLanguage:'nonCjk'});
  assert.doesNotMatch(app.text(),/我多希望/);
  app.dispose();
  const japanese = mountFixture(surface,activate,[
    at('夜空に星が咲く',0,1.9),at('この声を聴いて',2,4.2),at('One last melody',4.3,5.5),at('星の向こうへ',5.6,7)
  ],{values:{mode:'literal'}});
  japanese.tick(7);
  assert.match(japanese.text(),/夜空に星が咲く/);
  assert.match(japanese.text(),/One last melody/);
  assert.match(japanese.text(),/星の向こうへ/);
  japanese.dispose();
});

test('language override is available on an expanded mod row and updates the current frame', () => {
  const song = [
    {fullText:'Oh, the evening leaves its silver on the window',startTime:75,endTime:78,words:[]},
    {fullText:'银色的暮光落在窗上',startTime:78.5,endTime:80,words:[]},
    {fullText:'Lights on the river',startTime:80.2,endTime:84,words:[]},
  ];
  const app = mountFixture(makeSurface(),activate,song,{values:{mode:'literal',lyricLanguage:'all'}});
  assert.equal(app.section.id,'lyrics');
  assert.ok(app.section.settings[0].options.some(option=>option.value==='nonCjk'));
  app.tick(82);
  assert.match(app.text(),/暮光落在窗上/);
  app.overrideLanguage('nonCjk');
  assert.doesNotMatch(app.text(),/暮光落在窗上/);
  assert.match(app.text(),/Lights on/);
  app.overrideLanguage('inherit');
  assert.match(app.text(),/暮光落在窗上/);
  app.dispose();
  assert.equal(app.sectionChanges.size,0);
});

test('editor opts into the Folia background and respects transparent surfaces', () => {
  const app = mountFixture(makeSurface(),activate,fixture);
  assert.equal(app.def.hostLayers.background,true);
  assert.equal(app.stage().dataset.transparent,'false');
  app.change({transparentBg:true});
  assert.equal(app.stage().dataset.transparent,'true');
  app.change({transparentBg:false});
  assert.equal(app.stage().dataset.transparent,'false');
  app.state.transparent = true;
  app.change({});
  assert.equal(app.stage().dataset.transparent,'true');
  app.dispose();
});

test('portrait filling is optional and the row cap still applies in landscape', () => {
  const app = mountFixture(makeSurface(),activate,fixture,{width:500,height:1100,values:{maxLines:4}});
  const viewportHeight = () => parseFloat(app.find('viewport').style.height);
  const lineHeight = () => parseFloat(app.stage().style['--lh']);
  const fullHeight = viewportHeight();
  assert.ok(fullHeight > 8 * lineHeight());

  app.change({fillPortrait:false});
  assert.equal(viewportHeight(),4 * lineHeight());
  app.change({maxLines:8});
  assert.equal(viewportHeight(),8 * lineHeight());
  app.change({fillPortrait:true});
  assert.equal(viewportHeight(),fullHeight);

  app.root.clientWidth = 1100;
  app.root.clientHeight = 500;
  app.change({maxLines:4});
  assert.equal(viewportHeight(),4 * lineHeight());
  app.change({fillPortrait:false});
  assert.equal(viewportHeight(),4 * lineHeight());
  app.dispose();
});
