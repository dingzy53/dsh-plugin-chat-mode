/** Ambient module declarations for Harness client packages not published on npm (see dsh.d.ts). */
declare module '@deepseek-ai/dsh-client-ui-primitives' {
  export const FISH_LOGO_PATH: string
  export const FISH_LOGO_VIEWBOX: { width: number; height: number }
  export type TooltipSide = 'top' | 'right' | 'bottom' | 'left'
  export function Tooltip(props: {
    label: string
    shortcutKeys?: readonly string[] | undefined
    side?: TooltipSide
    delayMs?: number
    disabled?: boolean
    portal?: boolean
    children: import('react').ReactElement
  }): import('react').ReactElement
}
