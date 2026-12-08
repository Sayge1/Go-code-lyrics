// Exports model frames for the fallback preview when a Chromium capture is unavailable.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { makeSurface, mountFixture } from '../tests/surface.mjs';
import activate from '../dist/go-code-lyrics/client.mjs';

const fixture = JSON.parse(await readFile('tests/fixtures/host-samples.json','utf8'));
await mkdir('dist/preview-model',{recursive:true});
const cases = [
  {name:'intro',width:1280,height:720,time:.66,theme:'dark'},
  {name:'typing',width:1280,height:720,time:10.68,theme:'dark'},
  {name:'square',width:720,height:720,time:6.95,theme:'olive'},
  {name:'portrait',width:720,height:1280,time:13.6,theme:'olive'},
  {name:'final',width:1280,height:720,time:24,theme:'night'},
];
for (const scene of cases) {
  const {name,width,height,time,theme} = scene;
  const editor = mountFixture(makeSurface(),activate,fixture,{
    width,height,values:{theme,template:'calls',terminal:true},
  });
  editor.tick(time);
  function nodeTree(node) {
    return {className:node.className,text:node._text,style:node.style,children:node.children.map(nodeTree)};
  }
  const world = editor.find('world');
  const lens = editor.find('lens');
  const data = {...scene,world:world.style,lens:lens.style,stage:editor.stage().style,viewport:editor.find('viewport').style,
    rows:world.children.map(nodeTree),terminal:!editor.find('terminal').hidden};
  await writeFile('dist/preview-model/'+name+'.json',JSON.stringify(data));
  editor.dispose();
}
