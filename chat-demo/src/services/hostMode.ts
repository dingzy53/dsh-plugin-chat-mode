/**
 * DeepSeek Harness chat-mode bridge (added by dsh-plugin-chat-mode).
 *
 * When this app runs inside the Harness chat-mode frame, the sidebar shows a
 * Chat / Code switch. Choosing Code asks the parent Harness page to leave chat
 * mode. The parent also sends its layout (sidebar width, title-bar inset) so
 * both modes line up. Standalone (not framed), nothing changes.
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

/** Harness theme while embedded; null means use this app's own theme setting. */
export const useHostTheme = create<{ theme: 'light' | 'dark' | null }>(() => ({ theme: null }))

type HostLayout = {
  sidebarWidth?: unknown
  topInset?: unknown
  translucent?: unknown
  theme?: unknown
  sidebarBackgroundColor?: unknown
  sidebarBackgroundImage?: unknown
  glassFill?: unknown
  glassHover?: unknown
}

/** Host-provided paint values; absent ones fall back to this app's own styles. */
const HOST_PAINT = {
  sidebarBackgroundColor: '--dsh-sider-bg-color',
  sidebarBackgroundImage: '--dsh-sider-bg-image',
  glassFill: '--dsh-glass-fill',
  glassHover: '--dsh-glass-hover',
} as const

/** Layout facts the Harness page sends: CSS variables and flags on <html>, plus its theme. */
const applyHostLayout = (data: HostLayout) => {
  const html = document.documentElement
  if (typeof data.sidebarWidth === 'number' && data.sidebarWidth > 0) {
    html.style.setProperty('--dsh-sider-width', `${data.sidebarWidth}px`)
  } else {
    html.style.removeProperty('--dsh-sider-width')
  }
  html.style.setProperty(
    '--dsh-top-inset',
    `${typeof data.topInset === 'number' ? data.topInset : 0}px`
  )
  // macOS desktop: the sidebar shows the window's translucent material, like the Harness sidebar.
  html.toggleAttribute('data-dsh-translucent', data.translucent === true)
  for (const [key, property] of Object.entries(HOST_PAINT)) {
    const value = data[key as keyof typeof HOST_PAINT]
    if (typeof value === 'string' && value) {
      html.style.setProperty(property, value)
    } else {
      html.style.removeProperty(property)
    }
  }
  const theme = data.theme === 'dark' || data.theme === 'light' ? data.theme : null
  if (useHostTheme.getState().theme !== theme) {
    useHostTheme.setState({ theme })
  }
}

if (embeddedInHarness) {
  // Lets styles adapt: the switch sits beside New chat, and the layout follows the host.
  document.documentElement.dataset.dshEmbedded = ''
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) {
      return
    }
    const data: unknown = event.data
    if (typeof data !== 'object' || data === null) {
      return
    }
    const message = data as { source?: unknown; type?: unknown }
    if (message.source === HOST_MESSAGE_SOURCE && message.type === 'host-layout') {
      applyHostLayout(message as HostLayout)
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
