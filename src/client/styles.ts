/**
 * Plugin stylesheet, injected once while the plugin is loaded. Uses the
 * Harness design tokens so the switch matches the New-session button.
 */
export const STYLES = `
.dsh-chat-mode-switch {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 38px;
  padding: 3px;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-button-elevated-fill);
}

.dsh-chat-mode-option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  box-sizing: border-box;
  border: none;
  border-radius: calc(var(--dsw-radius-md) - 3px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  cursor: pointer;
}

.dsh-chat-mode-option[data-active] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-label-primary);
  cursor: default;
}

/* macOS: sit in the sidebar glass like the New session button beside it. */
html[data-platform='darwin'] .dsh-chat-mode-switch {
  background: var(--dsw-specific-sidebar-glass-fill, var(--dsw-alias-button-elevated-fill));
}

.dsh-chat-mode-rail {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  box-sizing: border-box;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

@media (hover: hover) {
  .dsh-chat-mode-option:not([data-active]):hover {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover);
  }
  .dsh-chat-mode-rail:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-chat-mode-option:focus-visible,
.dsh-chat-mode-rail:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* Chat mode: the chat-demo page covers the whole window from a body portal,
   above every Harness layer (other plugins' floating controls belong to Code
   mode). The Harness UI underneath is hidden while it shows, so a transparent
   chat page shows the window's own material, like the Harness sidebar does. */
.dsh-chat-mode-root {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  display: none;
  background: var(--dsw-alias-bg-base);
}

html[data-platform='darwin'] .dsh-chat-mode-root {
  background: transparent;
}

html[data-dsh-chat-mode] #root {
  visibility: hidden;
  opacity: 0;
}

.dsh-chat-mode-root[data-active] {
  display: block;
}

/* macOS desktop: Electron builds window-drag regions from geometry, not
   stacking, so the Harness sidebar's drag rows underneath would swallow clicks
   on the chat page. The covering page subtracts its own box; it comes after
   those rows in document order, so it wins. Declared only while active so the
   toggle changes the computed value, which makes Electron recollect its drag
   rects (electron#32341). */
html[data-platform='darwin'] .dsh-chat-mode-root[data-active] {
  -webkit-app-region: no-drag;
}

/* Windows desktop: keep the native caption row (window controls) visible. */
[data-windows-titlebar] .dsh-chat-mode-root {
  top: var(--dsh-windows-titlebar-height, 0px);
}

/* macOS desktop: a transparent drag band over the chat page's top inset, which
   the page leaves empty, so the window still moves by its top edge. */
.dsh-chat-mode-drag {
  display: none;
}

html[data-platform='darwin']:not([data-fullscreen]) .dsh-chat-mode-drag {
  display: block;
  position: absolute;
  top: 0;
  left: 0;
  /* Stop short of the chat page's incognito toggle at the top right. */
  right: 48px;
  height: 28px;
}

/* Collapsed chat sidebar: its controls sit beside the traffic lights, where
   Harness puts its own; start the band after them so they stay clickable. */
html[data-platform='darwin']:not([data-fullscreen]) .dsh-chat-mode-root:not([data-sider-shown]) .dsh-chat-mode-drag {
  left: 196px;
}

/* Code mode, macOS, collapsed sidebar: the Chat button after the Harness
   controls beside the traffic lights, styled like them. */
.dsh-chat-mode-leading {
  position: absolute;
  display: flex;
  align-items: center;
}

.dsh-chat-mode-leading-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

html[data-platform='darwin'] .dsh-chat-mode-leading {
  -webkit-app-region: no-drag;
}

@media (hover: hover) {
  .dsh-chat-mode-leading-button:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-chat-mode-leading-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* The mirrored Harness sidebar header sits where it sits in Code mode. */
.dsh-chat-mode-header {
  position: absolute;
  pointer-events: auto;
}

.dsh-chat-mode-header:empty {
  display: none;
}

/* "Chat" after the Harness brand in the mirrored header. */
.dsh-chat-mode-brand-tag {
  flex: none;
  margin-left: 2px;
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-primary);
}

.dsh-chat-mode-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}
`
