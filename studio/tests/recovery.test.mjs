import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { zipSync, strToU8 } from 'fflate';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => server.close());
const { originalExportSettings } = await server.ssrLoadModule('/src/export-playback.ts');
const original = zipSync({
  'Example.arproj': strToU8('{"name":"Example"}'),
  'textures/example.bin': new Uint8Array([0, 32, 64, 128, 255]),
});
const declared = 'folder/Example.arprojpkg';
async function archive(project, members, level = 0) {
  const metadata = { files: { basic: 'example.arfx', project } };
  const contents = {
    'export.json': strToU8(JSON.stringify(metadata)),
    'example.arfx': zipSync({ 'main.json': strToU8('{}') }),
    ...members,
  };
  const file = new File([zipSync(contents, { level })], 'Example.arexport', { lastModified: 12345 });
  return originalExportSettings(file);
}

for (const level of [0, 6]) {
  test('recovers the declared project byte for byte, compression ' + level, async () => {
    const result = await archive(declared, { [declared]: original }, level);
    const source = result.project();
    assert.equal(source.name, 'Example.arprojpkg');
    assert.equal(source.size, original.length);
    const file = await source.read();
    assert.equal(file.lastModified, 12345);
    assert.deepEqual(new Uint8Array(await file.arrayBuffer()), original);
  });
}
test('never infers source from playback or undeclared files', async () => {
  const result = await archive(undefined, { [declared]: original });
  assert.equal(result.project(), undefined);
  assert.equal(result.profiles.length, 1);
});
test('missing project does not block reading the playback profile', async () => {
  const result = await archive(declared, {});
  assert.throws(() => result.project(), /missing/);
  assert.ok((await result.profile('example.arfx'))['main.json']);
});
test('rejects an unsafe name or a playback profile claimed to be source', async () => {
  for (const name of ['../Example.arprojpkg', 'example.arfx']) {
    const result = await archive(name, {});
    assert.throws(() => result.project(), /unsupported/);
  }
});
test('checks the nested package on demand before returning a file', async () => {
  const broken = await archive(declared, { [declared]: strToU8('not a ZIP') });
  await assert.rejects(broken.project().read());
  const compiled = await archive(declared, { [declared]: zipSync({ 'main.json': strToU8('{}') }) });
  await assert.rejects(compiled.project().read(), /No .arproj/);
});
