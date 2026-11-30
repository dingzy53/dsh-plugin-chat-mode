import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { chatDemoResource } from '../src/index.ts'

const root = mkdtempSync(join(tmpdir(), 'chat-mode-'))
mkdirSync(join(root, 'static/js'), { recursive: true })
writeFileSync(join(root, 'index.html'), '<!doctype html><title>chat</title>')
writeFileSync(join(root, 'static/js/main.abc.js'), 'console.log(1)')
writeFileSync(join(root, '..', 'secret.txt'), 'nope')
const serve = chatDemoResource(root)
const get = (path: string, method = 'GET') => serve(new Request(`http://127.0.0.1${path}`, { method }))

test('directory root serves index.html without caching', async () => {
  const response = await get('/chat-mode/')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /^text\/html/)
  assert.equal(response.headers.get('cache-control'), 'no-cache')
  assert.match(await response.text(), /<title>chat<\/title>/)
})

test('bare route redirects to the directory', async () => {
  const response = await get('/chat-mode?x=1')
  assert.equal(response.status, 308)
  assert.equal(response.headers.get('location'), '/chat-mode/?x=1')
})

test('hashed assets are immutable with their media type', async () => {
  const response = await get('/chat-mode/static/js/main.abc.js')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /^text\/javascript/)
  assert.match(response.headers.get('cache-control') ?? '', /immutable/)
})

test('HEAD has headers and no body', async () => {
  const response = await get('/chat-mode/', 'HEAD')
  assert.equal(response.status, 200)
  assert.equal(await response.text(), '')
})

test('missing files are 404, other methods 405', async () => {
  assert.equal((await get('/chat-mode/nope.js')).status, 404)
  assert.equal((await get('/chat-mode/static')).status, 404)
  assert.equal((await get('/chat-mode/', 'POST')).status, 405)
})

test('traversal outside the dist root is refused', async () => {
  assert.equal((await get('/chat-mode/%2e%2e/secret.txt')).status, 404)
  assert.equal((await get('/chat-mode/..%2fsecret.txt')).status, 403)
  assert.equal((await get('/chat-mode/%E0%A4%A')).status, 400)
})
