#!/usr/bin/env node
/**
 * Build dsh-plugin-chat-mode:
 *   lib/index.js   Host half (Node ESM) - serves lib/chat-demo under /chat-mode/
 *   lib/client.js  Browser half in the Harness client-module format
 *   lib/chat-demo  Built chat-demo (vendored in ./chat-demo, with the mode switch)
 *
 * Flags:
 *   --skip-chat-demo  reuse an existing chat-demo/dist
 *   --if-missing      (prepare hook) build only when lib/ is incomplete
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const lib = join(root, 'lib')
const chatDemo = join(root, 'chat-demo')
const args = new Set(process.argv.slice(2))
const { name } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

if (args.has('--if-missing')
  && ['index.js', 'client.js', 'chat-demo/index.html'].every(file => existsSync(join(lib, file)))) {
  process.exit(0)
}

/**
 * Module-table rows every Harness 0.2.x client bundle may require
 * (packages/client/web/src/platform.ts PLATFORM_MODULES). Everything else is inlined.
 */
const PLATFORM_MODULES = [
  'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/cordis',
  'zod', '@tanstack/react-virtual',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
]

function run(command, commandArgs, cwd) {
  execFileSync(command, commandArgs, { cwd, stdio: 'inherit', shell: process.platform === 'win32' })
}

function pnpm(commandArgs, cwd) {
  try {
    run('pnpm', commandArgs, cwd)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    run('npx', ['-y', 'pnpm@10', ...commandArgs], cwd)
  }
}

rmSync(join(lib, 'index.js'), { force: true })
rmSync(join(lib, 'client.js'), { force: true })

// Host half: plain Node ESM; every bare import stays a runtime import.
await build({
  entryPoints: [join(root, 'src/index.ts')],
  outfile: join(lib, 'index.js'),
  bundle: true,
  packages: 'external',
  platform: 'node',
  format: 'esm',
  target: 'node24',
  logLevel: 'warning',
})

// Browser half: a CommonJS factory handed to the Harness module loader, which
// resolves the platform modules through the injected `require` (same wrapper
// as packages/client/tsdown.client.ts).
await build({
  entryPoints: [join(root, 'src/client/index.tsx')],
  outfile: join(lib, 'client.js'),
  bundle: true,
  external: PLATFORM_MODULES,
  platform: 'browser',
  format: 'cjs',
  target: ['chrome110', 'safari16', 'firefox115'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  banner: {
    js: `window.__ModuleLoader__.load({ id: ${JSON.stringify(name)}, factory: (require) => {\n`
      + 'var module = { exports: {} }; var exports = module.exports;',
  },
  footer: { js: 'return module.exports; } });' },
  logLevel: 'warning',
})

// chat-demo: install + build the vendored app, then ship its dist.
if (!args.has('--skip-chat-demo') || !existsSync(join(chatDemo, 'dist', 'index.html'))) {
  pnpm(['install', '--frozen-lockfile'], chatDemo)
  pnpm(['run', 'build'], chatDemo)
}
rmSync(join(lib, 'chat-demo'), { recursive: true, force: true })
cpSync(join(chatDemo, 'dist'), join(lib, 'chat-demo'), { recursive: true })

console.log(`built ${name}: lib/index.js, lib/client.js, lib/chat-demo/`)
