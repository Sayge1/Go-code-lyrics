import { spawn } from 'node:child_process';
import { cp, mkdir, access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

export const out = 'dist/go-code-lyrics';
await mkdir(out, { recursive: true });
const require = createRequire(import.meta.url);
const cli = path.join(path.dirname(require.resolve('esbuild/package.json')), 'bin', 'esbuild');
await new Promise((resolve,reject) => {
  const p = spawn(cli,['src/client.ts','--bundle','--format=esm','--target=es2021','--loader:.css=text','--outfile='+out+'/client.mjs'],{stdio:'inherit'});
  p.on('error',reject); p.on('close',code => code===0?resolve():reject(new Error('esbuild exit '+code)));
});
for (const name of ['mod.json','assets','LICENSE','THIRD_PARTY_NOTICES.md','README.md','preview.png','docs/compatibility.md']) {
  if (name==='preview.png') { try { await access(name); } catch { continue; } }
  const dest = path.join(out,name);
  await mkdir(path.dirname(dest),{recursive:true});
  await cp(name,dest,{recursive:true});
}
