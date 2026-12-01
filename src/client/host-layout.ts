/**
 * What the chat page needs from the Harness page so Chat and Code mode look
 * the same: measurements and design tokens read from the live Harness DOM,
 * and a mirror of the Harness sidebar header (brand + sidebar toggle) drawn
 * over the chat page.
 *
 * Everything here reads the user's own running Harness, so the chat page
 * follows whichever Harness build, theme, language and sidebar width is in
 * use, without copying any of its assets into this plugin.
 */
import { FISH_LOGO_PATH, FISH_LOGO_VIEWBOX } from '@deepseek-ai/dsh-client-ui-primitives'

/** macOS desktop title-bar band the chat page keeps clear (matches the Harness top strip). */
const DARWIN_TOP_INSET = 28
/** Narrower than this, the Harness sidebar is a rail or hidden. */
const MIN_SIDEBAR_WIDTH = 200
/**
 * macOS: where Harness puts its sidebar controls beside the traffic lights
 * while the sidebar is collapsed (ui-layout AppFrame `.leadingSeat`).
 */
const LEADING_SEAT = { top: 11, left: 88, fullscreenLeft: 12 }

/** Harness sidebar pieces this plugin lines up with. */
interface SidebarParts {
  /** The frame column holding the sidebar (paints the macOS tint). */
  column: HTMLElement
  /** The sidebar root inside the column. */
  root: HTMLElement
  /** The sidebar rows above New session: top strip and brand row. */
  header: HTMLElement[]
  /** The New session row (our switch sits at its end). */
  row: HTMLElement
}

/** The frame and the column holding the Harness sidebar, expanded or not. */
function sidebarColumn(): { frame: HTMLElement; column: HTMLElement } | undefined {
  const app = document.getElementById('root')
  const toggle = app?.querySelector<HTMLElement>('[data-sidebar-toggle]')
  const frame = app?.querySelector('[data-shell-overlay]')?.parentElement
  let column: HTMLElement | null = toggle ?? null
  while (column && frame && column.parentElement !== frame) column = column.parentElement
  return column && frame ? { frame, column } : undefined
}

/** Whether the Harness sidebar is collapsed. */
export function harnessSidebarCollapsed(): boolean {
  return sidebarColumn()?.frame.hasAttribute('data-sidebar-collapsed') ?? false
}

/** Find the expanded Harness sidebar; undefined while it is a rail or hidden. */
function sidebarParts(): SidebarParts | undefined {
  const app = document.getElementById('root')
  const toggle = app?.querySelector<HTMLElement>('[data-sidebar-toggle]')
  const marker = app?.querySelector<HTMLElement>('.dsh-chat-mode-switch')
  const frame = app?.querySelector('[data-shell-overlay]')?.parentElement
  if (!toggle || !marker || !frame) return undefined
  let row: HTMLElement | null = marker
  while (row && !row.parentElement?.contains(toggle)) row = row.parentElement
  const root = row?.parentElement
  let column: HTMLElement | null = root ?? null
  while (column && column.parentElement !== frame) column = column.parentElement
  if (!row || !root || !column) return undefined
  const children = [...root.children] as HTMLElement[]
  return { column, root, header: children.slice(0, children.indexOf(row)), row }
}

/** The Harness composer card width in px, measured on the live composer (the hidden Harness UI keeps its layout). */
function composerWidth(): string | null {
  const editors = document.getElementById('root')?.querySelectorAll('[role="textbox"], [contenteditable="true"], textarea') ?? []
  for (const editor of editors) {
    let node = editor.parentElement
    while (node && node !== document.body) {
      // The card: the first ancestor capped by the composer width token (a resolved px cap, not 100%).
      if (getComputedStyle(node).maxWidth.endsWith('px')) {
        const width = node.getBoundingClientRect().width
        if (width >= 320) return `${Math.round(width)}px`
        break
      }
      node = node.parentElement
    }
  }
  return null
}

/**
 * Give the copy's ids (SVG clip paths in the Harness wordmark) their own
 * names: `url(#id)` resolves to the first element with that id, which is the
 * original inside the hidden Harness UI, and a clip path in a hidden subtree
 * clips everything away.
 */
function uniquifyIds(root: HTMLElement): void {
  const renamed = new Map<string, string>()
  for (const node of root.querySelectorAll('[id]')) {
    const next = `${node.id}-dsh-chat-mode`
    renamed.set(node.id, next)
    node.id = next
  }
  if (renamed.size === 0) return
  for (const node of [root, ...root.querySelectorAll('*')]) {
    for (const attribute of [...node.attributes]) {
      if (!attribute.value.includes('#')) continue
      const value = attribute.value.replace(/#([\w:.-]+)/g, (match, id: string) => {
        const next = renamed.get(id)
        return next === undefined ? match : `#${next}`
      })
      if (value !== attribute.value) node.setAttribute(attribute.name, value)
    }
  }
}

/** Last values seen while the Harness sidebar was expanded, reused while it is collapsed. */
interface Remembered {
  sidebarWidth: number | null
  contentTop: number | null
  contentLeft: number | null
  contentRight: number | null
  composerWidth: string | null
}

/** Layout message for the chat page. */
export interface HostLayout {
  /** The Harness sidebar is collapsed; the chat sidebar follows it, so both modes share one state. */
  sidebarCollapsed: boolean
  sidebarWidth: number | null
  topInset: number
  translucent: boolean
  theme: 'dark' | 'light'
  sidebarBackgroundColor: string | null
  sidebarBackgroundImage: string | null
  glassFill: string | null
  glassHover: string | null
  contentTop: number | null
  contentLeft: number | null
  contentRight: number | null
  leadingLeft: number | null
  leadingTop: number | null
  composerWidth: string | null
  hero: { title: string; badge: string | null; fishPath: string; fishViewBox: string } | null
}

/** Reads the Harness page and mirrors its sidebar header. */
export class HostChrome {
  private remembered: Remembered = {
    sidebarWidth: null, contentTop: null, contentLeft: null, contentRight: null, composerWidth: null,
  }

  /**
   * @param texts - localized texts: the Harness home headline and badge, and this plugin's "Chat" tag.
   */
  constructor(private readonly texts: () => { headline: string | null; badge: string | null; tag: string }) {}

  /** The column to watch for size changes. */
  sidebarColumn(): HTMLElement | undefined {
    return sidebarColumn()?.column
  }

  /** Measure the Harness page now. */
  layout(): HostLayout {
    const html = document.documentElement
    const body = getComputedStyle(document.body)
    const darwin = html.dataset.platform === 'darwin'
    const fullscreen = 'fullscreen' in html.dataset
    // The macOS desktop window has a translucent sidebar material behind a transparent page.
    const translucent = darwin && body.backgroundColor === 'rgba(0, 0, 0, 0)'
    const parts = sidebarParts()
    if (parts) {
      const column = parts.column.getBoundingClientRect()
      const row = parts.row.getBoundingClientRect()
      if (column.width >= MIN_SIDEBAR_WIDTH) {
        this.remembered = {
          ...this.remembered,
          sidebarWidth: Math.round(column.width),
          contentTop: Math.round(row.top - column.top),
          contentLeft: Math.round(row.left - column.left),
          contentRight: Math.round(column.right - row.right),
        }
      }
    }
    this.remembered.composerWidth = composerWidth() ?? this.remembered.composerWidth
    const column = sidebarColumn()?.column
    const columnStyle = column ? getComputedStyle(column) : undefined
    const token = (name: string): string | null => body.getPropertyValue(name).trim() || null
    const { headline, badge } = this.texts()
    return {
      ...this.remembered,
      sidebarCollapsed: harnessSidebarCollapsed(),
      topInset: darwin && !fullscreen ? DARWIN_TOP_INSET : 0,
      translucent,
      theme: document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light',
      // The Harness sidebar's own tint and washes, resolved, so the chat sidebar paints the same glass.
      sidebarBackgroundColor: translucent && columnStyle ? columnStyle.backgroundColor : null,
      sidebarBackgroundImage: translucent && columnStyle ? columnStyle.backgroundImage : null,
      glassFill: translucent ? token('--dsw-specific-sidebar-glass-fill') : null,
      glassHover: translucent ? token('--dsw-specific-sidebar-glass-hover') : null,
      leadingLeft: darwin ? (fullscreen ? LEADING_SEAT.fullscreenLeft : LEADING_SEAT.left) : null,
      leadingTop: darwin ? LEADING_SEAT.top : null,
      hero: headline === null ? null : {
        title: headline,
        badge,
        fishPath: FISH_LOGO_PATH,
        fishViewBox: `0 0 ${FISH_LOGO_VIEWBOX.width} ${FISH_LOGO_VIEWBOX.height}`,
      },
    }
  }

  /** The last header copy taken while the Harness sidebar was expanded, and where it sat. */
  private header: { template: HTMLElement; left: number; top: number } | undefined

  /**
   * Draw a copy of the Harness sidebar header (top strip and brand row) into
   * `container`, at the place it has in Code mode, with a "Chat" tag after the
   * brand. The copy keeps the Harness classes, so the Harness styles (and the
   * macOS window-drag marks) apply to it unchanged. While the Harness sidebar
   * is collapsed, the last copy is reused.
   * @returns false when no copy is available, so the chat page keeps its own header.
   */
  mirrorHeader(container: HTMLElement, onToggle: () => void, onNewChat: () => void): boolean {
    this.captureHeader()
    if (!this.header) return false
    const host = container.offsetParent?.getBoundingClientRect() ?? new DOMRect()
    const shell = this.header.template.cloneNode(true) as HTMLElement
    const toggle = shell.querySelector<HTMLElement>('[data-dsh-chat-mode-toggle]')
    toggle?.addEventListener('click', (event) => { event.preventDefault(); onToggle() })
    for (const button of shell.querySelectorAll<HTMLButtonElement>('button')) {
      if (button === toggle) continue
      // The brand button starts a New Session in Code mode; here it starts a new chat.
      button.addEventListener('click', (event) => { event.preventDefault(); onNewChat() })
    }
    container.style.left = `${this.header.left - host.left}px`
    container.style.top = `${this.header.top - host.top}px`
    container.replaceChildren(shell)
    return true
  }

  /** Copy the live Harness sidebar header when the sidebar is expanded. */
  private captureHeader(): void {
    const parts = sidebarParts()
    if (!parts) return
    const column = parts.column.getBoundingClientRect()
    const row = parts.row.getBoundingClientRect()
    if (column.width < MIN_SIDEBAR_WIDTH) return

    const shell = parts.root.cloneNode(false) as HTMLElement
    for (const name of ['style', 'role', 'aria-modal', 'aria-label', 'tabindex', 'data-shortcut-modal']) {
      shell.removeAttribute(name)
    }
    for (const node of parts.header) shell.appendChild(node.cloneNode(true))
    uniquifyIds(shell)
    shell.style.width = `${column.width}px`
    shell.style.height = `${row.top - column.top}px`
    shell.style.background = 'transparent'

    const toggle = shell.querySelector<HTMLElement>('[data-sidebar-toggle]')
    if (toggle) {
      toggle.removeAttribute('data-sidebar-toggle')
      toggle.setAttribute('data-dsh-chat-mode-toggle', '')
    }
    const identity = shell.querySelector<HTMLElement>('span[aria-hidden="true"]')
    if (identity) {
      const tag = document.createElement('span')
      tag.className = 'dsh-chat-mode-brand-tag'
      tag.textContent = this.texts().tag
      identity.appendChild(tag)
    }
    this.header = { template: shell, left: column.left, top: column.top }
  }
}
