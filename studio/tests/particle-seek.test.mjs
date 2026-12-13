import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
after(() => server.close());
const { CompatibilityCore } = await server.ssrLoadModule('/src/core.ts');
const { ParticleSession } = await server.ssrLoadModule('/src/particle-session.ts');
const core = await CompatibilityCore.load(await readFile('public/studio-core.wasm'));
const matrix = new Map([['source', [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]]]);

function session(rate) {
  const source = { modelName: 'sceneParticleEmitterConfig', birthratePerSec: rate,
    initialVelocityMagnitude: 1, initialVelocityMagnitudePercentageDelta: 0, lifetimeInSeconds: 0.6, worldSpace: true };
  const sim = new ParticleSession(core, [{ id:'source', name:'source', source, billboarding:true }], 181);
  sim.step(0, matrix);
  return sim;
}

for (const rate of [40, 80, 600]) {
  test('recorded seek respects the age of each particle at rate ' + rate, () => {
    const recorded = session(rate), regular = session(rate);
    const ns = 10_000_000_000;
    const first = regular.snapshot().emitters[0].state.last_birth_ns;
    const [expected] = regular.step(ns, matrix);
    const [frame] = recorded.step(ns, matrix, undefined, true);
    assert.equal(frame.births, expected.births);
    assert.equal(frame.removals, expected.removals);
    assert.deepEqual(recorded.snapshot().random, regular.snapshot().random);
    // Native spacing truncates to whole microseconds. At 600/s the last
    // birth can precede the requested time by several milliseconds.
    const interval = Math.floor((ns - first) / 1000 / expected.births) * 1000;
    const earliest = ns - 600_000_000;
    const alive = expected.births - Math.ceil((earliest - first) / interval) + 1;
    assert.equal(frame.particles.length, alive);
    assert.ok(alive > 0);
    assert.deepEqual(frame.particles.map(p=>p.particle.id), expected.particles.map(p=>p.particle.id));
    for (const record of frame.particles) {
      const age = (ns/1e6 - record.birth_ms)/1000;
      const distance = Math.hypot(...record.particle.position);
      assert.ok(distance <= age + 1e-6);
      assert.ok(age - distance <= (rate > 100 ? 0.011 : 1e-6));
    }
    recorded.reset();
    recorded.step(0, matrix);
    assert.deepEqual(recorded.step(ns, matrix, undefined, true)[0], frame);
  });
}
test('normal recorded frame intervals still match the native tick exactly', () => {
  const recorded = session(40), regular = session(40);
  for (let ms = 16; ms <= 800; ms += 16) {
    assert.deepEqual(recorded.step(ms*1e6, matrix, undefined, true), regular.step(ms*1e6, matrix));
  }
});
