// Run with ELECTRON_RUN_AS_NODE=1 through the installed Folia executable.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const [asar, zip] = process.argv.slice(2).map(p => path.resolve(p));
const { createZipInstall } = require(path.join(asar, 'electron/modSystem/zipInstall.cjs'));
const { version } = require(path.join(asar, 'package.json'));

async function verify() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'folia-go-code-install-'));
  try {
    let reloaded = 0;
    const installer = createZipInstall({
      app: { getPath: () => profile },
      isModSystemEnabled: () => true,
      isCommunityModsEnabled: () => true,
      loadAll: async () => ++reloaded,
      emitLog: () => {},
      serializeError: err => err.message,
    });
    const result = await installer.installModFromZip(zip);
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.equal(result.id, 'go-code-lyrics');
    assert.equal(reloaded, 1);
    const destination = path.join(installer.getUserModsDirectory(), result.id);
    for (const file of ['mod.json','client.mjs','preview.png','assets/fonts/JetBrainsMono-Regular.woff2']) {
      assert.ok((await fs.stat(path.join(destination, file))).size > 0, file);
    }
    console.log('Folia '+version+' installed '+result.id+' from ZIP in an isolated profile');
  } finally {
    await fs.rm(profile, { recursive: true, force: true });
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1; });
