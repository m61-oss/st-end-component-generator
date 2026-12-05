import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const source = await readFile(new URL('../index.js', import.meta.url), 'utf8');

test('world-info import reuses host state after its UI nodes become unavailable', async () => {
  const match = source.match(/import \{ getWorldInfoSettings \} from '([^']+)'/);
  assert.ok(match);
  const directory = await mkdtemp(join(tmpdir(), 'zhimu-host-module-'));
  const flag = Symbol.for('zhimu-test-host-dom-available');
  globalThis[flag] = true;
  try {
    await writeFile(join(directory, 'world-info.mjs'), `
if (!globalThis[Symbol.for('zhimu-test-host-dom-available')]) throw new TypeError('UI node unavailable');
let depth = 2;
export function getWorldInfoSettings() { return { world_info_depth: depth }; }
export function setDepth(value) { depth = value; }
`);
    const hostUrl = pathToFileURL(join(directory, 'world-info.mjs'));
    const host = await import(hostUrl.href);
    globalThis[flag] = false;
    const extensionUrl = new URL('extensions/third-party/zhimu/index.js', hostUrl);
    const resolved = new URL(match[1], extensionUrl);
    const pluginUrl = new URL(hostUrl);
    pluginUrl.search = resolved.search;
    const plugin = await import(pluginUrl.href);
    assert.equal(plugin.getWorldInfoSettings, host.getWorldInfoSettings);
    host.setDepth(7);
    assert.equal(plugin.getWorldInfoSettings().world_info_depth, 7);
    assert.equal(resolved.pathname, new URL('world-info.js', hostUrl).pathname);
  } finally {
    delete globalThis[flag];
    await rm(directory, { recursive: true, force: true });
  }
});
