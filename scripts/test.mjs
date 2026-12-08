import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const cli = path.join(path.dirname(require.resolve('esbuild/package.json')),'bin','esbuild');
async function run(command,args) {
  await new Promise((ok,fail) => {
    const p = spawn(command,args,{stdio:'inherit'});
    p.on('error',fail); p.on('close',code => code === 0 ? ok() : fail(new Error('Exit '+code)));
  });
}
await mkdir('dist/tests',{recursive:true});
await run(cli,['tests/modules.ts','--bundle','--format=esm','--outfile=dist/tests/modules.mjs']);
await run(process.execPath,['--test','--test-isolation=none','tests/core.test.mjs','tests/adapter.test.mjs']);
