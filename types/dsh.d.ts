/**
 * Minimal declarations for the DeepSeek Harness 0.2.2-rc.5 surfaces this plugin
 * uses. The matching @deepseek-ai/dsh-* packages are not published on npm at
 * that version, so these mirror the in-repo sources:
 * - packages/host/webserver/src/index.ts           (ctx.webServer)
 * - packages/client/ui-slots/src/index.ts           (ctx.slots)
 * - packages/client/locale/src/client/index.ts      (ctx.locale)
 * - packages/client/ui-primitives/src/Tooltip.tsx   (Tooltip)
 */
import type { ComponentType } from 'react'

declare module '@deepseek-ai/cordis' {
  interface Context {
    webServer: DshWebServer
    slots: DshSlots
    locale: DshLocale
    layout: DshLayout
  }
}

declare global {
  interface DshWebResourceRoute {
    kind: 'exact' | 'prefix'
    /** Absolute pathname, no trailing slash. */
    path: string
    resource: (request: Request) => Promise<Response>
  }

  interface DshWebServer {
    /** @returns the disposer removing the route. */
    register(route: DshWebResourceRoute): () => void
  }

  interface DshSlotRegistration {
    name: string
    id?: string
    order?: number
    priority?: number
    locale?: string
    inject?: () => object
  }

  interface DshSlots {
    /** @returns the disposer removing the registration. */
    register(options: DshSlotRegistration, component: ComponentType<any>): () => void
    /** Run `callback` for each declaration lifetime of `key`. */
    inject(key: string, callback: () => (() => void) | void): void
  }

  interface DshLayout {
    /** Collapse or expand the Harness sidebar. */
    toggleSidebar(): void
  }

  interface DshLocale {
    /** @returns the disposer removing the dictionaries. */
    register(ns: string, dicts: Record<string, Record<string, string>>): () => void
    /** @returns a translator for one namespace in the active language. */
    bind(ns: string): (key: string, params?: Record<string, unknown>) => string
    /** @returns the unsubscriber; fires when the active language or a dictionary changes. */
    subscribe(listener: () => void): () => void
  }
}
