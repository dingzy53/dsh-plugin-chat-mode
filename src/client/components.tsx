/** Presentation components: the sidebar Chat / Code switch and the full-frame chat page. */
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { AppMode } from '../shared.ts'
import type { ModeState } from './index.tsx'
import type { ChatModeKey } from './locales.ts'

type Translate = (key: ChatModeKey) => string
/** Selector hook the renderer binds from an injected `hooks.mode` source. */
type UseMode = <T>(selector: (state: ModeState) => T) => T

const selectMode = (state: ModeState): AppMode => state.mode
const selectState = (state: ModeState): ModeState => state

interface ModeHookSource {
  getSnapshot(): ModeState
  subscribe(listener: () => void): () => void
}

/** Injected share of the sidebar switch. */
export interface ModeSwitchInjected {
  /** Change the app mode. */
  setMode: (mode: AppMode) => void
  hooks: { mode: ModeHookSource }
}

/** Injected share of the chat frame. */
export interface ChatFrameInjected {
  /** Absolute URL of the chat-demo page. */
  src: string
  hooks: { mode: ModeHookSource }
}

/** Where the Harness collapsed-sidebar controls end, relative to the frame. */
export interface LeadingPlace {
  left: number
  top: number
  height: number
}

/** Injected share of the collapsed-sidebar chat button. */
export interface LeadingChatButtonInjected {
  setMode: (mode: AppMode) => void
  hooks: {
    mode: ModeHookSource
    leading: { getSnapshot(): LeadingPlace | null; subscribe(listener: () => void): () => void }
  }
}

/** Props of the collapsed-sidebar chat button (`shell.overlay` entry). */
export interface LeadingChatButtonProps {
  t: Translate
  setMode: (mode: AppMode) => void
  useMode: UseMode
  useLeading: <T>(selector: (place: LeadingPlace | null) => T) => T
}

const selectPlace = (place: LeadingPlace | null): LeadingPlace | null => place

/**
 * Code mode with the macOS sidebar collapsed: Harness shows its sidebar
 * toggle and New session beside the traffic lights; a Chat button follows
 * them, as in Chat mode.
 */
export function LeadingChatButton({ t, setMode, useMode, useLeading }: LeadingChatButtonProps) {
  const mode = useMode(selectMode)
  const place = useLeading(selectPlace)
  if (mode !== 'code' || place === null) return null
  return (
    <div className="dsh-chat-mode-leading" style={{ left: place.left + 8, top: place.top, height: place.height }}>
      <Tooltip label={t('switchToChat')} delayMs={500} side="bottom">
        <button
          type="button"
          className="dsh-chat-mode-leading-button"
          aria-label={t('switchToChat')}
          onClick={() => { setMode('chat') }}
        >
          <ChatIcon size={18} />
        </button>
      </Tooltip>
    </div>
  )
}

/** Props of the `sidebar.session.action` layer (HOC around the New-session row). */
export interface ModeSwitchProps {
  wide: boolean
  children?: ReactNode
  t: Translate
  setMode: (mode: AppMode) => void
  useMode: UseMode
}

/** Props of the `shell.overlay` entry. */
export interface ChatFrameProps {
  t: Translate
  src: string
  useMode: UseMode
}

function ChatIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 1.75C4.55 1.75 1.75 4.2 1.75 7.25c0 1.5.68 2.86 1.78 3.85l-.5 2.4a.5.5 0 0 0 .7.55l2.66-1.23c.5.11 1.04.18 1.61.18 3.45 0 6.25-2.46 6.25-5.75S11.45 1.75 8 1.75Z"
        stroke="currentColor"
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CodeIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M5.25 4.25 1.75 8l3.5 3.75M10.75 4.25 14.25 8l-3.5 3.75M9.1 2.75 6.9 13.25"
        stroke="currentColor"
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * New-session row plus the mode switch: a Chat | Code segmented control in the
 * wide sidebar, a single "Chat mode" icon button in the collapsed rail.
 */
export function ModeSwitch({ wide, children, t, setMode, useMode }: ModeSwitchProps) {
  const mode = useMode(selectMode)
  const side = wide ? 'bottom' : 'right'
  if (!wide) {
    return (
      <>
        {children}
        <Tooltip label={t('switchToChat')} delayMs={500} side={side}>
          <button
            type="button"
            className="dsh-chat-mode-rail"
            aria-label={t('switchToChat')}
            onClick={() => { setMode('chat') }}
          >
            <ChatIcon size={18} />
          </button>
        </Tooltip>
      </>
    )
  }
  return (
    <>
      {children}
      <div className="dsh-chat-mode-switch" role="group" aria-label={t('label')}>
        <Tooltip label={t('chat')} delayMs={500} side={side}>
          <button
            type="button"
            className="dsh-chat-mode-option"
            aria-label={t('chat')}
            aria-pressed={mode === 'chat'}
            data-active={mode === 'chat' || undefined}
            onClick={() => { setMode('chat') }}
          >
            <ChatIcon size={16} />
          </button>
        </Tooltip>
        <Tooltip label={t('code')} delayMs={500} side={side}>
          <button
            type="button"
            className="dsh-chat-mode-option"
            aria-label={t('code')}
            aria-pressed={mode === 'code'}
            data-active={mode === 'code' || undefined}
            onClick={() => { setMode('code') }}
          >
            <CodeIcon size={16} />
          </button>
        </Tooltip>
      </div>
    </>
  )
}

/**
 * Full-frame chat-demo page. Mounted on the first switch to chat mode and kept
 * mounted (hidden) afterwards, so returning to chat resumes where it was.
 */
export function ChatFrame({ t, src, useMode }: ChatFrameProps) {
  const { mode, chatOpened } = useMode(selectState)
  if (!chatOpened) return null
  const active = mode === 'chat'
  // A body portal sits above every Harness layer, including other plugins' floating controls.
  return createPortal(
    <div className="dsh-chat-mode-root" data-active={active || undefined} aria-hidden={!active}>
      <iframe
        className="dsh-chat-mode-frame"
        title={t('frameTitle')}
        src={src}
        allow="microphone; clipboard-read; clipboard-write; autoplay"
      />
      {/* macOS window drag band over the chat page's own top inset (comes after the page in document order). */}
      <div className="dsh-chat-mode-drag" data-window-drag />
      {/* The Harness sidebar header, mirrored here by the plugin while the chat sidebar shows. */}
      <div className="dsh-chat-mode-header" />
    </div>,
    document.body,
  )
}
