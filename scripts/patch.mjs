#!/usr/bin/env node
/**
 * Keep patches/chat-demo.patch equal to the diff between upstream chat-demo
 * (the tag in chat-demo/UPSTREAM) and the vendored ./chat-demo.
 *
 *   node scripts/patch.mjs           check; exit 1 if the patch is stale
 *   node scripts/patch.mjs --write   regenerate the patch
 *
 * Needs git and network access to github.com.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const patchFile = join(root, 'patches', 'chat-demo.patch')
const [repo, tag] = readFileSync(join(root, 'chat-demo', 'UPSTREAM'), 'utf8').trim().split(/\s+/)
const write = process.argv.includes('--write')

const work = mkdtempSync(join(tmpdir(), 'chat-demo-patch-'))
try {
  execFileSync('git', ['clone', '--quiet', '--depth=1', '--branch', tag, `https://github.com/${repo}.git`, join(work, 'a')], {
    stdio: 'inherit',
  })
  rmSync(join(work, 'a', '.git'), { recursive: true, force: true })

  // The vendored tree as git sees it: tracked and not-ignored files, without our UPSTREAM marker.
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', 'chat-demo'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\n')
    .filter((file) => file && file !== 'chat-demo/UPSTREAM')
  for (const file of files) {
    const target = join(work, 'b', file.slice('chat-demo/'.length))
    mkdirSync(dirname(target), { recursive: true })
    cpSync(join(root, file), target)
  }

  const diff = spawnSync('git', ['diff', '--no-index', '--no-color', '--no-prefix', '--', 'a', 'b'], {
    cwd: work,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  if (diff.status !== 0 && diff.status !== 1) throw new Error(diff.stderr)
  const patch = diff.stdout

  if (write) {
    writeFileSync(patchFile, patch)
    console.log(`wrote ${patchFile}`)
  } else if (readFileSync(patchFile, 'utf8') !== patch) {
    console.error('patches/chat-demo.patch is stale: run `npm run patch:write` and commit the result.')
    process.exitCode = 1
  } else {
    console.log('patches/chat-demo.patch is up to date.')
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
