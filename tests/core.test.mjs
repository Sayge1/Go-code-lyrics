import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { timeline,revealed,compose,layout,cameraKeys,focusKeys,frameAt,defaults,readSettings,highlight,unmarkedTranslations,duplicateAlternates } from '../dist/tests/modules.mjs';
const data = JSON.parse(await readFile(new URL('./fixtures/host-samples.json',import.meta.url)));
const line = (fullText,startTime,endTime,words=[]) => ({fullText,startTime,endTime,words});
const word = (text,startTime,endTime) => ({text,startTime,endTime});
const make = lines => timeline(lines,24,50);
const shown = (l,t) => l.glyphs.slice(0,revealed(l,t)).join('');

test('host words preserve trailing whitespace, respect gaps and seek backward',() => {
  const [l]=make(data);
  assert.equal(shown(l,.7999),''); assert.equal(shown(l,.8),'L');
  assert.equal(shown(l,1.59),'Listen '); assert.equal(shown(l,1.60),'Listen t');
  assert.equal(shown(l,3.4),l.source.fullText); assert.equal(shown(l,.8),'L');
});
test('syllable onsets, graphemes, malformed anchors and fallback',() => {
  const a=word('лето',0,2); a.syllables=[word('ле',0,.3),word('то',1,2)];
  const source=[line('лето',0,2,[a]),line('e\u0301👨‍👩‍👧‍👦雨',3,4),line('one ? end',5,9,[word('one',5,6),word('wrong',6,7),word('end',8,9)])];
  const [l,u,missing]=make(source);
  assert.equal(shown(l,.99),'ле'); assert.equal(shown(l,1),'лет');
  assert.deepEqual(u.glyphs,['e\u0301','👨‍👩‍👧‍👦','雨']); assert.equal(shown(missing,7.99),'one ? ');
  assert.equal(shown(missing,8),'one ? e'); assert.equal(missing.exact[4],false);
  assert.ok(make(data)[1].exact.every(x=>!x));
});
test('overlap, short words, duplicate lines and missing durations',() => {
  const [l,q,repeat] = make([line('abcXYZ',1,2,[word('abc',1,1.9),word('XYZ',1.4,1.45)]),line('я',1.1,1.11),line('я',2,NaN)]);
  assert.equal(shown(l,1.4),'abcX'); assert.equal(shown(q,1.1),'я'); assert.equal(shown(repeat,1.999),'');assert.equal(repeat.end,24);
  assert.equal(make([line('static',NaN,NaN)])[0].untimed,true);
  assert.equal(timeline([line('last',3,NaN)],0,70)[0].end,5.5);
});
test('Literal preserves word order, boilerplate and escapes in a real Go process',async () => {
  const fixture=['  начало  ','quote " and backslash \\', '雨 👩🏽‍🚀 e\u0301','a\tb\nc\0','<img src=x>', 'مرحبا Go','', '  начало  '];
  const lines=make(fixture.map((s,i)=>line(s,i*2,i*2+1)));
  const folder=await mkdtemp(path.join(tmpdir(),'go-code-test-'));
  try {
    for(const [mode,template] of [['literal','auto']]) {
      const o={...defaults,mode,template};
      const d=compose(lines,o,'fixture'), compact=compose(lines,{...o,boilerplate:false},'fixture');
      assert.equal(compact.fullSource,d.fullSource);
      await writeFile(path.join(folder,'main.go'),d.fullSource);
      const output=await new Promise((ok,fail)=>{
        const child=spawn('go',['run','main.go'],{cwd:folder,env:{...process.env,GOCACHE:path.join(tmpdir(),'go-code-build-cache'),GOTOOLCHAIN:'local',GO111MODULE:'off'},stdio:['ignore','pipe','pipe']});
        let stdout='',stderr='';child.stdout.setEncoding('utf8');child.stdout.on('data',s=>stdout+=s);child.stderr.on('data',s=>stderr+=s);
        child.on('error',fail);child.on('close',c=>c===0?ok(stdout):fail(new Error(stderr)));
      });
      assert.equal(output,fixture.join('\n')+'\n');
    }
  } finally {await rm(folder,{recursive:true,force:true});}
});
test('layout, palette and time-derived camera are independent of sampling history',() => {
  const lines=make(data),doc=compose(lines,defaults,'abc'),geo=layout(doc,180,s=>[...s].length*9);
  const keys=cameraKeys(geo,8,.28),at=t=>frameAt(geo,lines,keys,doc.sectionTimes,t,-1,8,.25);
  const expected=Array.from({length:200},(_,i)=>at(i/8));
  for(let i=199;i>=0;i--) assert.deepEqual(at(i/8),expected[i]);
  assert.ok(geo.byLine.get(0).length>1); assert.equal(at(25).final,1);
  assert.equal(highlight('func verse() []string {')[0].role,'keyword');
  assert.equal(readSettings({zoom:111,theme:'bad'}).zoom,100);assert.equal(readSettings({theme:'bad'}).theme,'olive');
});

test('Creative lyrics form calls, arguments, bindings and branches at the original grapheme times', () => {
  const lines = make([
    line('I wish you knew', 1, 3, [word('I ',1,1.1),word('wish ',1.4,1.6),word('you ',2,2.1),word('knew',2.4,3)]),
    line('take me home', 3.2, 4.5),
  ]);
  const calls = compose(lines, {...defaults, template:'calls'}, 'fixed');
  assert.match(calls.fullSource, /go I\.wish\("you knew"\)/);
  assert.match(calls.fullSource, /take\("me home"\)/);
  const structure = compose(lines, {...defaults, template:'struct'}, 'fixed');
  assert.match(structure.fullSource, /if I\("wish you knew"\) \{/);
  assert.match(structure.fullSource, /take := me\("home"\)/);
  for (const program of [calls, structure]) {
    const geo = layout(program, 1200, text => text.length * 10);
    for (const expected of lines) {
      const row = geo.rows[geo.byLine.get(expected.index)[0]];
      assert.equal(row.row.line, expected);
      for (const atom of row.atoms.filter(atom => atom.glyph)) {
        assert.equal(atom.text, expected.glyphs[atom.count - 1]);
      }
    }
  }
});

test('scroll, zoom and highlight are continuous at fast line and section boundaries', () => {
  const lines = make(Array.from({length:50},(_,i) => ({
    ...line('reach for the light',2+i*.13,2.1+i*.13),
    blockIndex: Math.floor(i/5),
  })));
  const doc = compose(lines,defaults,'motion');
  const geo = layout(doc,260,text => text.length * 10);
  const keys = cameraKeys(geo,11,.5);
  const focus = focusKeys(geo,.12);
  const at = t => frameAt(geo,lines,keys,doc.sectionTimes,t,-1,11,.54,focus);
  for (const t of [...geo.cues.map(c=>c.time), ...keys.map(k=>k.time), ...doc.sectionTimes]) {
    const before = at(t-1e-6), after = at(t+1e-6);
    assert.ok(Math.abs(before.top-after.top) < .01, 'scroll jumped at ' + t);
    assert.ok(Math.abs(before.zoom-after.zoom) < .01, 'zoom jumped at ' + t);
    assert.ok(Math.abs(before.band-after.band) < .01, 'highlight jumped at ' + t);
  }
  for(const time of lines.map(l=>l.start)){
    const frame = at(time);
    assert.ok(frame.active - frame.top < 11, 'active row fell below the viewport at ' + time);
  }
});

test('Creative changes section layouts and structures across a track', () => {
  const lines = make(Array.from({length:30},(_,i) => ({
    ...line('we remember the night',2+i,2.8+i),
    blockIndex: Math.floor(i/6),
  })));
  const {fullSource} = compose(lines,defaults,'variety');
  for (const construct of ['go func()', 'switch {', 'map[string]string', '[]string{', 'for we := range', 'defer', ' <- ']) {
    assert.ok(fullSource.includes(construct),construct);
  }
});

test('language auto distinguishes tightly paired translations from a bilingual verse', () => {
  const sources = ['I hold the light', 'I hear the rain', 'Let the evening go'];
  const translations = ['我握住光', '我听见雨声', '让夜晚过去'];
  const sequence = delay => sources.flatMap((text,i) => {
    const start = 2 + i * 5;
    return [line(text,start,start+2),line(translations[i],start+delay,start+delay+1)];
  });
  assert.deepEqual([...unmarkedTranslations(sequence(.25),'auto')],[1,3,5]);
  assert.deepEqual([...unmarkedTranslations(sequence(2.5),'auto')],[]);
  assert.deepEqual([...unmarkedTranslations(sequence(2.5),'nonCjk')],[1,3,5]);
});

test('auto preserves an isolated sung phrase and a duet by separate singers', () => {
  const title = line('My words stay with you',0,2);
  const cjk = line('你会记得我',2.2,4.2,[word('你会',2.2,2.7),word('记得我',2.7,4.2)]);
  const ending = line('We will meet again',4.4,6);
  assert.deepEqual([...unmarkedTranslations([title,cjk,ending,line('One more day',6.2,8)],'auto')],[]);
  const duet = [0,4,8].flatMap(t => [
    {...line('Stay with me',t,t+3),agentId:'lead'},
    {...line('留在我身边',t+.2,t+3),agentId:'duet'},
  ]);
  assert.deepEqual([...unmarkedTranslations(duet,'auto')],[]);
});
test('auto leaves a separately timed CJK verse in an otherwise English song', () => {
  const lines = [
    line('Day breaks',0,2), line('Hold the light',2.2,4.2), line('Nothing moves',4.3,6.1),
    line('昨天的歌',6.4,8.2), line('明天再见',8.4,10.2), line('We are still here',10.4,12),
    line('Follow the road',12.1,14.4),
  ];
  assert.deepEqual([...unmarkedTranslations(lines,'auto')],[]);
});
test('an explicitly marked translation tolerates small cue drift, preserving sung repeats and separate singers', () => {
  const lines = [
    {...line('Hear the rain',4,7),translation:' 夜里   下雨 ',agentId:'lead'},
    {...line('夜里 下雨',4.25,8),agentId:'lead'},
    {...line('夜里 下雨',4.26,7.9),agentId:'duet'},
    {...line('夜里 下雨',18,21),agentId:'lead'},
  ];
  assert.deepEqual([...duplicateAlternates(lines)],[1]);
});

test('auto removes provider echoes attached to line ends, including paraphrases and synthetic word cues', () => {
  const shard = (text,start) => [...text].map((glyph,i) => word(glyph,start+i*.005,start+(i+1)*.005));
  const pair = (text,translation,inserted,start,span) => [
    {...line(text,start,start+2),translation},
    line(inserted,start+2,start+2+span,shard(inserted,start+2)),
  ];
  const lines = [
    ...pair('The sky stays blue','天空依然蔚蓝','天空依然蔚蓝',1,.035),
    ...pair('Say it aloud','大声说出来','说出来吧',4,.3),
    ...pair('Keep the light on','请不要关灯','请不要关灯',8,2),
    ...pair('Ah','', '太阳升起',13,1.3).map((item,i)=>i===0?{...item,startTime:14.85}:item),
    line('Oh',16.3,16.4),line('The clouds pass',16.4,16.9),
    ...pair('Come back soon','早点回来','快点回来',17,.04),
    line('We will meet again',21,24),
  ];
  assert.deepEqual([...unmarkedTranslations(lines,'auto')],[1,3,5,7,11]);
  assert.deepEqual([...unmarkedTranslations(lines,'all')],[]);
  const duet = lines.map((item,index)=>({...item,agentId:[1,3,5,7,11].includes(index) ? 'guest' : 'lead'}));
  assert.deepEqual([...unmarkedTranslations(duet,'auto')],[]);
});
