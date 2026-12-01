/**
 * Browser half of dsh-plugin-chat-mode.
 *
 * - Code mode (default) is the untouched Harness UI. A Chat / Code switch is
 *   added beside New session in the sidebar (`sidebar.session.action`).
 * - Chat mode covers the window (`shell.overlay`, rendered into a body portal)
 *   with the DeepSeek chat-demo UI served by the Host half under `/chat-mode/`.
 *   Its own sidebar carries the switch back to Code mode.
 * - The two pages talk over same-origin `postMessage` (see AGENTS.md). This
 *   side sends the Harness layout, theme and home headline, and draws a copy of
 *   the Harness sidebar header over the chat page (host-layout.ts).
 *
 * The chat frame stays mounted after its first opening, so switching back and
 * forth keeps an in-flight chat reply and the chat-demo state.
 */
import type { Context } from '@deepseek-ai/cordis'
import { CHAT_MODE_ROUTE, HOST_MESSAGE_SOURCE, type AppMode } from '../shared.ts'
import {
  ChatFrame, LeadingChatButton, ModeSwitch,
  type ChatFrameInjected, type LeadingChatButtonInjected, type LeadingPlace, type ModeSwitchInjected,
} from './components.tsx'
import { NS, de, en, es, fr, ja, pt, ru, zh } from './locales.ts'
import { HostChrome, harnessSidebarCollapsed } from './host-layout.ts'
import { STYLES } from './styles.ts'

export const name = 'chat-mode'
export const inject = ['slots', 'locale', 'layout']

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

/** A minimal observable value. */
interface ValueSource<T> {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
  set(value: T): void
}

function createValueSource<T>(initial: T): ValueSource<T> {
  let value = initial
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    set(next) {
      value = next
      for (const listener of [...listeners]) listener()
    },
  }
}

/** A message from our own same-origin chat frame. */
type FrameMessage =
  | { type: 'set-mode'; mode: AppMode }
  | { type: 'ready' }
  | { type: 'sider'; shown: boolean }
  | { type: 'sidebar'; collapsed: boolean }

/** Parse `event` when it comes from our own same-origin chat frame. */
function frameMessage(event: MessageEvent): FrameMessage | undefined {
  if (event.origin !== window.location.origin) return undefined
  const data: unknown = event.data
  if (typeof data !== 'object' || data === null) return undefined
  const message = data as { source?: unknown; type?: unknown; mode?: unknown; shown?: unknown; collapsed?: unknown }
  if (message.source !== HOST_MESSAGE_SOURCE) return undefined
  const sender = event.source
  if (sender === null || sender === window || !('location' in sender)) return undefined
  try {
    if (!(sender as Window).location.pathname.startsWith(`${CHAT_MODE_ROUTE}/`)) return undefined
  } catch {
    return undefined
  }
  if (message.type === 'ready') return { type: 'ready' }
  if (message.type === 'sider' && typeof message.shown === 'boolean') return { type: 'sider', shown: message.shown }
  if (message.type === 'sidebar' && typeof message.collapsed === 'boolean') return { type: 'sidebar', collapsed: message.collapsed }
  if (message.type === 'set-mode' && (message.mode === 'code' || message.mode === 'chat')) {
    return { type: 'set-mode', mode: message.mode }
  }
  return undefined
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

  const harness = ctx.locale.bind('conversation')
  const own = ctx.locale.bind(NS)
  const localized = (translate: (key: string) => string, key: string): string | null => {
    const text = translate(key)
    return text && text !== key ? text : null
  }
  // Code mode, macOS, sidebar collapsed: where Harness puts its controls beside the traffic lights.
  const leading = createValueSource<LeadingPlace | null>(null)
  const measureLeading = (): void => {
    const seat = document.querySelector('#root [data-shell-leading]')
    const frame = document.querySelector('#root [data-shell-overlay]')?.parentElement
    const rect = seat?.getBoundingClientRect()
    const base = frame?.getBoundingClientRect()
    const next = rect && base && rect.width > 0
      ? { left: Math.round(rect.right - base.left), top: Math.round(rect.top - base.top), height: Math.round(rect.height) }
      : null
    const current = leading.getSnapshot()
    if (next?.left !== current?.left || next?.top !== current?.top || next?.height !== current?.height) leading.set(next)
  }

  const chrome = new HostChrome(() => ({
    headline: localized(harness, 'hero.headline'),
    badge: localized(harness, 'hero.preview'),
    tag: own('chat'),
  }))

  ctx.effect(() => {
    let siderShown = false
    const frames = (): HTMLIFrameElement[] => [...document.querySelectorAll<HTMLIFrameElement>('iframe.dsh-chat-mode-frame')]
    const post = (message: Record<string, unknown>): void => {
      for (const frame of frames()) frame.contentWindow?.postMessage({ source: HOST_MESSAGE_SOURCE, ...message }, window.location.origin)
    }
    const newChat = (): void => { post({ type: 'command', command: 'new-chat' }) }
    // Mirror the Harness sidebar header over the chat page while its sidebar shows.
    const drawHeader = (): boolean => {
      const container = document.querySelector<HTMLElement>('.dsh-chat-mode-header')
      if (!container) return false
      container.parentElement?.toggleAttribute('data-sider-shown', siderShown)
      // The mirrored toggle collapses the Harness sidebar itself; the chat sidebar follows.
      const drawn = mode.getSnapshot().mode === 'chat' && siderShown
        && chrome.mirrorHeader(container, () => { ctx.layout.toggleSidebar() }, newChat)
      if (!drawn) container.replaceChildren()
      return drawn
    }
    // The collapsed-sidebar seat mounts and unmounts as a frame child; follow it.
    let observedFrame: Element | undefined
    const frameObserver = new MutationObserver(() => { sendLayout() })
    const watchFrame = (): void => {
      const frame = document.querySelector('#root [data-shell-overlay]')?.parentElement
      if (!frame || frame === observedFrame) return
      frameObserver.disconnect()
      observedFrame = frame
      frameObserver.observe(frame, { childList: true, attributes: true, attributeFilter: ['data-sidebar-collapsed', 'data-sidebar-drawer'] })
    }
    const sendLayout = (): void => {
      watchFrame()
      measureLeading()
      drawHeader()
      post({ type: 'host-layout', ...chrome.layout() })
    }
    const onMessage = (event: MessageEvent): void => {
      const message = frameMessage(event)
      if (message?.type === 'set-mode') setMode(message.mode)
      if (message?.type === 'ready') sendLayout()
      // The chat page's own sidebar buttons: apply them to the Harness sidebar, the shared state.
      if (message?.type === 'sidebar' && message.collapsed !== harnessSidebarCollapsed()) ctx.layout.toggleSidebar()
      if (message?.type === 'sider') {
        siderShown = message.shown
        drawHeader()
      }
    }
    // Follow sidebar resizes, window resizes, theme, language and full-screen changes.
    let observed: HTMLElement | undefined
    const resize = new ResizeObserver(sendLayout)
    const watch = (): void => {
      const column = chrome.sidebarColumn()
      if (column === observed) return
      if (observed) resize.unobserve(observed)
      observed = column
      if (column) resize.observe(column)
    }
    const attributes = new MutationObserver(sendLayout)
    attributes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-fullscreen', 'data-platform'] })
    attributes.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style', 'class'] })
    const unsubscribeMode = mode.subscribe(() => { watch(); sendLayout() })
    const unsubscribeLocale = ctx.locale.subscribe(sendLayout)
    watch()
    // The Harness frame renders after plugins load; attach once it exists.
    const initial = setInterval(() => {
      sendLayout()
      if (observedFrame) clearInterval(initial)
    }, 300)
    window.addEventListener('message', onMessage)
    window.addEventListener('resize', sendLayout)
    return () => {
      clearInterval(initial)
      window.removeEventListener('message', onMessage)
      window.removeEventListener('resize', sendLayout)
      unsubscribeMode()
      unsubscribeLocale()
      attributes.disconnect()
      frameObserver.disconnect()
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

  const leadingInjected: LeadingChatButtonInjected = {
    setMode,
    hooks: { mode: modeHook, leading: { getSnapshot: leading.getSnapshot, subscribe: leading.subscribe } },
  }
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'chat-mode.leading',
    locale: NS,
    inject: () => leadingInjected,
  }, LeadingChatButton))

  const frameInjected: ChatFrameInjected = { src, hooks: { mode: modeHook } }
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'chat-mode.frame',
    order: 1_000_000,
    locale: NS,
    inject: () => frameInjected,
  }, ChatFrame))
}
