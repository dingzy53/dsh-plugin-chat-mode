# AGENTS.md

Guide for working on dsh-plugin-chat-mode. User-facing docs are in [README.md](README.md).

## What this is

A DeepSeek Harness (DSH) bundle with two halves plus a vendored app:

| Part | Files | Role |
|---|---|---|
| Host half | [src/index.ts](src/index.ts) | Cordis plugin; serves `lib/chat-demo/` at `/chat-mode/` via `ctx.webServer.register` (prefix resource route). |
| Browser half | [src/client/](src/client/) | Client plugin: the mode switch (`sidebar.session.action`), the full-window chat page and the collapsed-sidebar Chat button (`shell.overlay`), and the layout sync. |
| chat-demo | [chat-demo/](chat-demo/) | [deepseek-ai/chat-demo](https://github.com/deepseek-ai/chat-demo) at the tag in `chat-demo/UPSTREAM`, plus our changes: mode switch, host-layout sync, incognito mode. |

Targets Harness 0.2.2-rc.5 (`engines.dsh: >=0.2.2-rc.5 <0.3.0`). Its `@deepseek-ai/dsh-*` packages are not on npm, so [types/](types/) holds minimal declarations of the APIs used. Check them against the Harness source when you upgrade.

## How Chat mode works

- The chat page is an iframe in a body portal (`.dsh-chat-mode-root`), above every Harness layer. While it shows, `#root` is hidden (not unmounted), so Harness sessions keep running.
- [src/client/host-layout.ts](src/client/host-layout.ts) reads the live Harness DOM so Chat matches Code: sidebar width and geometry, composer width, macOS sidebar tint and glass tokens, theme, and the home headline (`FISH_LOGO_PATH` from `@deepseek-ai/dsh-client-ui-primitives` + the `conversation` locale). It also draws a copy of the Harness sidebar header (top strip and brand row) over the chat page, with SVG ids renamed.
- Both modes share one sidebar collapse state, driven through `ctx.layout.toggleSidebar()`.
- macOS (Electron) window dragging is geometry-based, not stacking-based. The chat root declares `no-drag` while active, and a transparent `data-window-drag` strip covers the top 28px, leaving the chat page's title-row controls out.

### Messages (same-origin `postMessage`, `source: 'dsh-chat-mode'`)

| Direction | `type` | Meaning |
|---|---|---|
| chat → Harness | `ready` | Harness replies with `host-layout`. |
| Harness → chat | `host-layout` | Layout, theme, sidebar state and headline; re-sent on every change. |
| chat → Harness | `sider` | Whether the chat sidebar shows (Harness draws its header copy only then). |
| chat → Harness | `sidebar` | The chat page's own collapse/expand buttons; Harness applies them to its sidebar. |
| chat → Harness | `set-mode` | Switch to Code. |
| Harness → chat | `command: new-chat` | The brand button in the header copy. |

Both sides check origin and source window. Chat-side handling is in [chat-demo/src/services/hostMode.ts](chat-demo/src/services/hostMode.ts); Harness-side in [src/client/index.tsx](src/client/index.tsx).

## Rules

- **Client bundle contract.** `lib/client.js` is a CommonJS factory wrapped in `window.__ModuleLoader__.load({ id, factory })` ([scripts/build.mjs](scripts/build.mjs)). It may only `require` Harness platform modules (`react`, `react-dom`, `@deepseek-ai/dsh-client-ui-primitives`, …); everything else is inlined. [tests/bundle.test.ts](tests/bundle.test.ts) enforces this.
- **Slot hooks.** Injected `hooks` sources become `use<Name>(selector)` props; always pass a selector.
- **No Harness brand assets in this repo.** Logo, whale and headline text come from the running Harness at runtime ([brand guidelines](https://github.com/deepseek-ai/deepseek-harness/blob/master/BRAND_GUIDELINES.md)).
- **chat-demo changes stay minimal and gated.** Anything Harness-specific is behind `html[data-dsh-embedded]` (or the other `data-dsh-*` flags), so chat-demo works unchanged when opened directly. Mark changed spots with a `dsh-plugin-chat-mode` comment.
- **Keep the patch current.** After any change under `chat-demo/`, run `npm run patch:write` and commit `patches/chat-demo.patch`. CI fails when it is stale.
- **Formatting in chat-demo.** Use its own `oxfmt` on the files you touch, never on the whole tree, so the patch stays small.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Dev dependencies; `prepare` builds `lib/` if missing. |
| `npm run build` | Builds the plugin and chat-demo (needs pnpm). |
| `npm run build:plugin` | Builds the plugin only, reusing `chat-demo/dist`. |
| `npm run typecheck` | Type-checks the plugin. |
| `npm run typecheck:chat-demo` | Type-checks and lints chat-demo. |
| `npm test` | Route and bundle tests (run a build first). |
| `npm run check` | Typecheck, build and test. |
| `npm run patch` / `npm run patch:write` | Check / regenerate `patches/chat-demo.patch`. |

## Testing in Harness

Unit tests do not cover the UI. Check UI changes in a real Harness:

- **Desktop app:** install this folder's absolute path via **Plugins → Install a third-party plugin** (it links the folder). After `npm run build`, reload the window (Cmd+R).
- **Web:** `dsh plugin --profile web add "$PWD"`, then `dsh web`.

Compare Chat and Code mode side by side: sidebar (expanded and collapsed), home screen, a chat session, light and dark themes. On macOS, confirm that every chat control is clickable and that the window drags by its top edge.

## Release

1. Bump `version` in `package.json`, move the `CHANGELOG.md` entries under that version.
2. Commit, push, then push a matching tag (`v<version>`).
3. The Release workflow tests, builds and attaches `dsh-plugin-chat-mode-<version>.tgz` and `dsh-plugin-chat-mode.tgz` (the stable "latest" link in the README) to a GitHub release.
