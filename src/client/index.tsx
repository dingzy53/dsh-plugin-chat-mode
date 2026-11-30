/**
 * Browser half of dsh-plugin-chat-mode.
 *
 * - Code mode (default) is the untouched Harness UI. A Chat / Code switch is
 *   added beside New session in the sidebar (`sidebar.session.action`).
 * - Chat mode covers the whole frame (`shell.overlay`) with the official
 *   DeepSeek chat-demo UI served by the Host half under `/chat-mode/`. Its own
 *   sidebar carries the switch back to code mode, which posts a message here.
 *
 * The chat frame stays mounted after its first opening, so switching back and
 * forth keeps an in-flight chat reply and the chat-demo state.
 */
import type { Context } from '@deepseek-ai/cordis'
import { CHAT_MODE_ROUTE, HOST_MESSAGE_SOURCE, type AppMode } from '../shared.ts'
import { ChatFrame, ModeSwitch, type ChatFrameInjected, type ModeSwitchInjected } from './components.tsx'
import { NS, de, en, es, fr, ja, pt, ru, zh } from './locales.ts'
import { STYLES } from './styles.ts'

export const name = 'chat-mode'
export const inject = ['slots', 'locale']

/** Snapshot of the mode source; a new object only when something changes. */
export interface ModeState {
  readonly mode: AppMode
  /** Latched true the first time chat mode opens, so the chat page stays mounted. */
  readonly chatOpened: boolean
}

/** A minimal observable holding the current mode. */
interface ModeSource {
  getSnapshot(): ModeState
  subscribe(listener: () => void): () => void
  set(mode: AppMode): void
}

function createModeSource(initial: AppMode): ModeSource {
  let state: ModeState = { mode: initial, chatOpened: initial === 'chat' }
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(mode) {
      if (mode === state.mode) return
      state = { mode, chatOpened: state.chatOpened || mode === 'chat' }
      for (const listener of [...listeners]) listener()
    },
  }
}

/** A message from our own same-origin chat frame. */
type FrameMessage = { type: 'set-mode'; mode: AppMode } | { type: 'ready' }

/** Parse `event` when it comes from our own same-origin chat frame. */
function frameMessage(event: MessageEvent): FrameMessage | undefined {
  if (event.origin !== window.location.origin) return undefined
  const data: unknown = event.data
  if (typeof data !== 'object' || data === null) return undefined
  const message = data as { source?: unknown; type?: unknown; mode?: unknown }
  if (message.source !== HOST_MESSAGE_SOURCE) return undefined
  const sender = event.source
  if (sender === null || sender === window || !('location' in sender)) return undefined
  try {
    if (!(sender as Window).location.pathname.startsWith(`${CHAT_MODE_ROUTE}/`)) return undefined
  } catch {
    return undefined
  }
  if (message.type === 'ready') return { type: 'ready' }
  if (message.type === 'set-mode' && (message.mode === 'code' || message.mode === 'chat')) {
    return { type: 'set-mode', mode: message.mode }
  }
  return undefined
}

/** macOS desktop title-bar band the chat page keeps clear (matches the Harness top strip). */
const DARWIN_TOP_INSET = 28
/** Narrower than this, the Harness sidebar is a rail or hidden; the chat page keeps its own width. */
const MIN_SIDEBAR_WIDTH = 200

/** The Harness sidebar column: the frame child holding the sidebar toggle. */
function harnessSidebar(): HTMLElement | undefined {
  const frame = document.querySelector('[data-shell-overlay]')?.parentElement
  let node = document.querySelector('[data-sidebar-toggle]')?.parentElement
  while (node && frame && node.parentElement !== frame) node = node.parentElement
  return node ?? undefined
}

/** Layout and theme the chat page follows so both modes look alike. */
function hostLayout(): {
  sidebarWidth: number | null
  topInset: number
  translucent: boolean
  theme: 'dark' | 'light'
  sidebarBackgroundColor: string | null
  sidebarBackgroundImage: string | null
  glassFill: string | null
  glassHover: string | null
} {
  const html = document.documentElement
  const darwin = html.dataset.platform === 'darwin'
  const sidebar = harnessSidebar()
  const width = sidebar?.getBoundingClientRect().width ?? 0
  // The macOS desktop window has a translucent sidebar material behind a transparent page.
  const translucent = darwin && getComputedStyle(document.body).backgroundColor === 'rgba(0, 0, 0, 0)'
  const column = sidebar ? getComputedStyle(sidebar) : undefined
  const token = (name: string): string | null => getComputedStyle(document.body).getPropertyValue(name).trim() || null
  return {
    sidebarWidth: width >= MIN_SIDEBAR_WIDTH ? Math.round(width) : null,
    topInset: darwin && !('fullscreen' in html.dataset) ? DARWIN_TOP_INSET : 0,
    translucent,
    theme: document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light',
    // The Harness sidebar's own tint and washes, resolved, so the chat sidebar paints the same glass.
    sidebarBackgroundColor: translucent && column ? column.backgroundColor : null,
    sidebarBackgroundImage: translucent && column ? column.backgroundImage : null,
    glassFill: translucent ? token('--dsw-specific-sidebar-glass-fill') : null,
    glassHover: translucent ? token('--dsw-specific-sidebar-glass-hover') : null,
  }
}

export function apply(ctx: Context): void {
  const mode = createModeSource('code')
  const setMode = (next: AppMode): void => { mode.set(next) }
  // Document-relative, like plugin bundles: resolves under whatever mount served the page
  // (http://host/ for Web, dsh-app://app/ for Desktop).
  const src = new URL(`.${CHAT_MODE_ROUTE}/`, document.baseURI).href

  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.plugin = 'dsh-plugin-chat-mode'
    style.textContent = STYLES
    document.head.appendChild(style)
    return () => { style.remove() }
  }, 'chat-mode: styles')

  ctx.effect(() => {
    const sendLayout = (): void => {
      const message = { source: HOST_MESSAGE_SOURCE, type: 'host-layout', ...hostLayout() }
      for (const frame of document.querySelectorAll<HTMLIFrameElement>('iframe.dsh-chat-mode-frame')) {
        frame.contentWindow?.postMessage(message, window.location.origin)
      }
    }
    const onMessage = (event: MessageEvent): void => {
      const message = frameMessage(event)
      if (message?.type === 'set-mode') setMode(message.mode)
      if (message?.type === 'ready') sendLayout()
    }
    // Follow sidebar resizes, window resizes and full-screen changes.
    let observed: HTMLElement | undefined
    const resize = new ResizeObserver(sendLayout)
    const watch = (): void => {
      const sidebar = harnessSidebar()
      if (sidebar === observed) return
      if (observed) resize.unobserve(observed)
      observed = sidebar
      if (sidebar) resize.observe(sidebar)
    }
    const attributes = new MutationObserver(sendLayout)
    attributes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-fullscreen', 'data-platform'] })
    attributes.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style', 'class'] })
    const unsubscribe = mode.subscribe(() => { watch(); sendLayout() })
    watch()
    window.addEventListener('message', onMessage)
    window.addEventListener('resize', sendLayout)
    return () => {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('resize', sendLayout)
      unsubscribe()
      attributes.disconnect()
      resize.disconnect()
    }
  }, 'chat-mode: frame messages and layout')

  // While chat mode shows, the Harness UI underneath is hidden (its state stays alive).
  ctx.effect(() => {
    const html = document.documentElement
    const sync = (): void => { html.toggleAttribute('data-dsh-chat-mode', mode.getSnapshot().mode === 'chat') }
    sync()
    const unsubscribe = mode.subscribe(sync)
    return () => {
      unsubscribe()
      html.removeAttribute('data-dsh-chat-mode')
    }
  }, 'chat-mode: html flag')

  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), 'chat-mode: dictionaries')

  // The renderer binds `hooks.mode` to a `useMode(selector)` prop; keep one stable source object.
  const modeHook = { getSnapshot: mode.getSnapshot, subscribe: mode.subscribe }
  const switchInjected: ModeSwitchInjected = { setMode, hooks: { mode: modeHook } }
  ctx.slots.inject('sidebar.session.action', () => ctx.slots.register({
    name: 'sidebar.session.action',
    id: 'chat-mode.switch',
    // Outermost layer (lowest order), so the switch ends up last in the row.
    order: -1000,
    locale: NS,
    inject: () => switchInjected,
  }, ModeSwitch))

  const frameInjected: ChatFrameInjected = { src, hooks: { mode: modeHook } }
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'chat-mode.frame',
    order: 1_000_000,
    locale: NS,
    inject: () => frameInjected,
  }, ChatFrame))
}
