/**
 * Checks on the built artifacts (run `npm run build` first). These guard the
 * contract with the Harness client-module loader, which is easy to break
 * without noticing until the plugin fails to load in the app.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const lib = new URL('../lib/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  name: string
  exports: Record<string, string>
  files: string[]
}

/** packages/client/web/src/platform.ts PLATFORM_MODULES in Harness 0.2.x. */
const PLATFORM_MODULES = new Set([
  'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/cordis',
  'zod', '@tanstack/react-virtual',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
])

test('built artifacts exist', () => {
  for (const file of ['index.js', 'client.js', 'chat-demo/index.html']) {
    assert.ok(existsSync(new URL(file, lib)), `lib/${file} is missing; run npm run build`)
  }
})

test('client bundle uses the module-loader wrapper with this package id', () => {
  const client = readFileSync(new URL('client.js', lib), 'utf8')
  assert.ok(
    client.startsWith(`window.__ModuleLoader__.load({ id: ${JSON.stringify(manifest.name)}, factory: (require) => {`),
    'client.js must start with the __ModuleLoader__ banner',
  )
  assert.ok(client.trimEnd().endsWith('return module.exports; } });'), 'client.js must end with the loader footer')
})

test('client bundle only requires platform modules', () => {
  const client = readFileSync(new URL('client.js', lib), 'utf8')
  const requested = [...client.matchAll(/\brequire\("([^"]+)"\)/g)].map((match) => match[1])
  for (const specifier of requested) {
    assert.ok(PLATFORM_MODULES.has(specifier), `client.js requires "${specifier}", which the Harness loader cannot answer`)
  }
})

test('host bundle exports a Cordis plugin that injects webServer', async () => {
  const plugin = (await import(new URL('index.js', lib).href)) as { apply?: unknown; inject?: unknown; name?: unknown }
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual(plugin.inject, ['webServer'])
})

test('chat-demo build is embedded with relative asset paths', () => {
  const html = readFileSync(new URL('chat-demo/index.html', lib), 'utf8')
  for (const [, src] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
    assert.ok(!src.startsWith('/'), `chat-demo asset "${src}" must be relative so it resolves under /chat-mode/`)
  }
})

test('package exports and files cover the published entry points', () => {
  assert.equal(manifest.exports['.'], './lib/index.js')
  assert.equal(manifest.exports['./client'], './lib/client.js')
  for (const entry of ['lib', 'cordis.patch.yml', 'LICENSE', 'THIRD_PARTY_NOTICES.md']) {
    assert.ok(manifest.files.includes(entry), `files must include ${entry}`)
  }
})
