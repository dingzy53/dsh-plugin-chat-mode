/**
 * Host half of dsh-plugin-chat-mode.
 *
 * Serves the bundled DeepSeek chat-demo build (lib/chat-demo) under
 * `/chat-mode/`. The browser half frames that page while chat mode is active.
 * In the desktop app the same path reaches this route through the desktop
 * shell's Host forwarding, so one route serves both Web and Desktop.
 *
 * The files are the public static chat-demo site; they carry no Harness data,
 * so the route is public like the Web frontend's own static assets.
 */
import { stat, readFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Context } from '@deepseek-ai/cordis'
import { CHAT_MODE_ROUTE } from './shared.ts'

export const name = 'chat-mode'
export const inject = ['webServer']

const MEDIA_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
}

/**
 * Build the Fetch resource answering `/chat-mode` and everything below it.
 * @param root - absolute chat-demo dist directory.
 * @returns the route resource.
 */
export function chatDemoResource(root: string): (request: Request) => Promise<Response> {
  const base = resolve(root)
  return async (request) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } })
    }
    const url = new URL(request.url)
    // The page resolves its assets relative to the directory, so `/chat-mode` needs its slash.
    if (url.pathname === CHAT_MODE_ROUTE) {
      return new Response(null, { status: 308, headers: { location: `${CHAT_MODE_ROUTE}/${url.search}` } })
    }
    // URL parsing already folded dot segments; anything now outside the route is not ours.
    if (!url.pathname.startsWith(`${CHAT_MODE_ROUTE}/`)) return new Response(null, { status: 404 })
    let relative: string
    try {
      relative = decodeURIComponent(url.pathname.slice(CHAT_MODE_ROUTE.length + 1))
    } catch {
      return new Response(null, { status: 400 })
    }
    if (relative === '' || relative.endsWith('/')) relative += 'index.html'
    const file = resolve(base, relative)
    if (file !== base && !file.startsWith(base + sep)) return new Response(null, { status: 403 })
    const info = await stat(file).catch(() => undefined)
    if (info === undefined || !info.isFile()) return new Response(null, { status: 404 })

    const isIndex = file === join(base, 'index.html')
    const headers = new Headers({
      'content-type': MEDIA_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': String(info.size),
      'x-content-type-options': 'nosniff',
      // Hashed asset names under static/ are immutable; the entry page is not.
      'cache-control': isIndex ? 'no-cache' : 'public, max-age=31536000, immutable',
    })
    if (request.method === 'HEAD') return new Response(null, { status: 200, headers })
    return new Response(new Uint8Array(await readFile(file)), { status: 200, headers })
  }
}

/** Register the static route for the lifetime of this plugin. */
export function apply(ctx: Context): void {
  const root = fileURLToPath(new URL('./chat-demo/', import.meta.url))
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: CHAT_MODE_ROUTE,
    resource: chatDemoResource(root),
  }), `chat-mode: GET ${CHAT_MODE_ROUTE}/*`)
}
