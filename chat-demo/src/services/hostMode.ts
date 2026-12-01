/**
 * DeepSeek Harness chat-mode bridge (added by dsh-plugin-chat-mode).
 *
 * When this app runs inside the Harness chat-mode frame:
 * - the sidebar shows a Chat / Code switch beside New chat; Code asks the
 *   Harness page to leave chat mode;
 * - the Harness page sends its layout, theme and hero, and draws the sidebar
 *   header (its brand and sidebar toggle) over this page, so both modes match;
 * - the Harness page can send commands (toggle the sidebar, start a new chat).
 *
 * Standalone (not framed), nothing changes.
 */
import { create } from 'zustand'

/** Message source tag shared with the plugin's browser half. */
export const HOST_MESSAGE_SOURCE = 'dsh-chat-mode'

/** True when the parent page is a same-origin Harness page that embeds this app. */
export const embeddedInHarness: boolean = (() => {
  try {
    return window.parent !== window && window.parent.location.origin === window.location.origin
  } catch {
    // Cross-origin parent: never talk to it.
    return false
  }
})()

const post = (message: Record<string, unknown>) =>
  window.parent.postMessage({ source: HOST_MESSAGE_SOURCE, ...message }, window.location.origin)

/** The Harness home headline: whale mark, title and badge, in the user's Harness language. */
export type HostHero = {
  title: string
  badge: string | null
  fishPath: string
  fishViewBox: string
}

type HostChrome = {
  /** Harness theme; null means use this app's own theme setting. */
  theme: 'light' | 'dark' | null
  /** The Harness page draws the sidebar header over this page. */
  header: boolean
  hero: HostHero | null
  /** The Harness sidebar state, which the sidebar here follows; null until the Harness page reports it. */
  sidebarCollapsed: boolean | null
}

/** Harness chrome while embedded. */
export const useHostChrome = create<HostChrome>(() => ({
  theme: null,
  header: false,
  hero: null,
  sidebarCollapsed: null,
}))

/** The Harness theme store, for theme.ts. */
export const useHostTheme = useHostChrome

type HostLayout = {
  sidebarWidth?: unknown
  topInset?: unknown
  translucent?: unknown
  theme?: unknown
  sidebarBackgroundColor?: unknown
  sidebarBackgroundImage?: unknown
  glassFill?: unknown
  glassHover?: unknown
  contentTop?: unknown
  contentLeft?: unknown
  contentRight?: unknown
  leadingLeft?: unknown
  leadingTop?: unknown
  composerWidth?: unknown
  hero?: unknown
  sidebarCollapsed?: unknown
}

/** Host values written as CSS variables on <html>; absent ones fall back to this app's styles. */
const HOST_VARIABLES = {
  sidebarBackgroundColor: '--dsh-sider-bg-color',
  sidebarBackgroundImage: '--dsh-sider-bg-image',
  glassFill: '--dsh-glass-fill',
  glassHover: '--dsh-glass-hover',
  composerWidth: '--dsh-composer-width',
} as const

/** Host lengths in px written as CSS variables on <html>. */
const HOST_LENGTHS = {
  sidebarWidth: '--dsh-sider-width',
  topInset: '--dsh-top-inset',
  contentTop: '--dsh-content-top',
  contentLeft: '--dsh-content-left',
  contentRight: '--dsh-content-right',
  leadingLeft: '--dsh-leading-left',
  leadingTop: '--dsh-leading-top',
} as const

const parseHero = (value: unknown): HostHero | null => {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const hero = value as Record<string, unknown>
  if (
    typeof hero.title !== 'string' ||
    typeof hero.fishPath !== 'string' ||
    typeof hero.fishViewBox !== 'string'
  ) {
    return null
  }
  return {
    title: hero.title,
    badge: typeof hero.badge === 'string' && hero.badge ? hero.badge : null,
    fishPath: hero.fishPath,
    fishViewBox: hero.fishViewBox,
  }
}

const applyHostLayout = (data: HostLayout) => {
  const html = document.documentElement
  for (const [key, property] of Object.entries(HOST_LENGTHS)) {
    const value = data[key as keyof typeof HOST_LENGTHS]
    if (typeof value === 'number' && Number.isFinite(value)) {
      html.style.setProperty(property, `${value}px`)
    } else {
      html.style.removeProperty(property)
    }
  }
  for (const [key, property] of Object.entries(HOST_VARIABLES)) {
    const value = data[key as keyof typeof HOST_VARIABLES]
    if (typeof value === 'string' && value) {
      html.style.setProperty(property, value)
    } else {
      html.style.removeProperty(property)
    }
  }
  // macOS desktop: the sidebar shows the window's translucent material, like the Harness sidebar.
  html.toggleAttribute('data-dsh-translucent', data.translucent === true)
  const header = typeof data.contentTop === 'number'
  html.toggleAttribute('data-dsh-host-header', header)
  html.toggleAttribute('data-dsh-leading', typeof data.leadingLeft === 'number')
  const theme = data.theme === 'dark' || data.theme === 'light' ? data.theme : null
  const hero = parseHero(data.hero)
  const sidebarCollapsed = typeof data.sidebarCollapsed === 'boolean' ? data.sidebarCollapsed : null
  const current = useHostChrome.getState()
  if (
    current.theme !== theme ||
    current.header !== header ||
    current.sidebarCollapsed !== sidebarCollapsed ||
    JSON.stringify(current.hero) !== JSON.stringify(hero)
  ) {
    useHostChrome.setState({ theme, header, hero, sidebarCollapsed })
  }
}

/** Commands the Harness page sends to this app. */
export type HostCommand = 'toggle-sider' | 'new-chat'

const commandListeners = new Set<(command: HostCommand) => void>()

/** Run `listener` for each command from the Harness page; returns the unsubscriber. */
export const onHostCommand = (listener: (command: HostCommand) => void) => {
  commandListeners.add(listener)
  return () => {
    commandListeners.delete(listener)
  }
}

/** Ask the Harness page to collapse or expand its sidebar, which both modes share. */
export const reportSidebarCollapsed = (collapsed: boolean) => {
  if (embeddedInHarness) {
    post({ type: 'sidebar', collapsed })
  }
}

/** Tell the Harness page whether this app's expanded sidebar is showing (it draws the header then). */
export const reportSiderShown = (shown: boolean) => {
  if (embeddedInHarness) {
    post({ type: 'sider', shown })
  }
}

if (embeddedInHarness) {
  document.documentElement.dataset.dshEmbedded = ''
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) {
      return
    }
    const data: unknown = event.data
    if (typeof data !== 'object' || data === null) {
      return
    }
    const message = data as { source?: unknown; type?: unknown; command?: unknown }
    if (message.source !== HOST_MESSAGE_SOURCE) {
      return
    }
    if (message.type === 'host-layout') {
      applyHostLayout(message as HostLayout)
    } else if (
      message.type === 'command' &&
      (message.command === 'toggle-sider' || message.command === 'new-chat')
    ) {
      for (const listener of [...commandListeners]) {
        listener(message.command)
      }
    }
  })
  post({ type: 'ready' })
}

/** Ask the embedding Harness page to switch back to code mode. */
export const switchToCodeMode = (): void => {
  if (embeddedInHarness) {
    post({ type: 'set-mode', mode: 'code' })
  }
}
