# dsh-plugin-chat-mode

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin that adds a **Chat / Code** switch, like the one in the Claude app.

- **Code** (default): the original Harness. A `💬 | </>` switch sits next to **New Session**. When the sidebar is collapsed to a rail, it is a single 💬 button.
- **Chat**: the window shows the official [deepseek-ai/chat-demo](https://github.com/deepseek-ai/chat-demo) UI (v0.1.4). Its sidebar has the same switch next to **New chat** to go back to Code; when that sidebar is collapsed, it is a `</>` button.

Both modes keep the same layout. The switch stays in the same place, and the sidebar has the same width, even after you resize it. On the macOS desktop app, the chat sidebar uses the same translucent material as the Harness sidebar. Chat mode also follows the Harness light/dark theme.

The chat page stays loaded after you first open it. Switching back and forth keeps your chats, and a reply that is still streaming keeps going.

Chat mode also adds an **incognito mode**: a toggle at the top right of the new-chat screen. Incognito chats stay in memory only. They never appear in the chat list, are never written to IndexedDB, and get no auto-generated title. They are deleted when you start a new chat, open another chat, turn incognito off, or reload. Switching to Code mode and back keeps them. Attachments you upload still go to the DeepSeek API, as with normal chats.

Requires DeepSeek Harness **0.2.2-rc.5** or a later 0.2.x (`engines.dsh: >=0.2.2-rc.5 <0.3.0`).

## Install

### From a release (no build needed)

Each [release](https://github.com/dingzy53/dsh-plugin-chat-mode/releases) has a `dsh-plugin-chat-mode-<version>.tgz`.

- **Desktop app:** open **Plugins → Add plugin (+) → Install a third-party plugin**, paste the tarball URL, choose **Install**, then **Enable now**.
- **CLI / Web:** install into the profile you run. `dsh web` runs the `web` profile.

```bash
dsh plugin --profile web add https://github.com/dingzy53/dsh-plugin-chat-mode/releases/download/v0.1.0/dsh-plugin-chat-mode-0.1.0.tgz
```

### From source

Needs Node ≥ 24.9 and pnpm.

```bash
git clone https://github.com/dingzy53/dsh-plugin-chat-mode.git
```

```bash
cd dsh-plugin-chat-mode && npm install && npm run build
```

Then add the folder's absolute path in the desktop app (**Install a third-party plugin**), or run `dsh plugin --profile web add "$PWD"`. A folder install links to it, so after a rebuild you only need to reload the app.

To remove the plugin, uninstall it on the Plugins page, or run `dsh plugin --profile web remove dsh-plugin-chat-mode`.

### First use

The first time you open Chat mode, chat-demo asks for a DeepSeek API key, the same as the standalone app. It stores the key in localStorage and chat history in IndexedDB, both inside the Harness app's storage. Chat requests go straight to `https://api.deepseek.com`. While embedded, chat-demo's own theme setting has no effect, because it follows the Harness theme.

## How it works

| Piece | Harness extension point | File |
|---|---|---|
| Serves the chat-demo build at `/chat-mode/` | Host plugin, `ctx.webServer.register` (prefix resource route) | [src/index.ts](src/index.ts) |
| Chat / Code switch next to New Session | `sidebar.session.action` HOC slot | [src/client/components.tsx](src/client/components.tsx) |
| Full-window chat page (iframe in a body portal) | `shell.overlay` list slot | [src/client/components.tsx](src/client/components.tsx) |
| Messages between Harness and chat-demo | `postMessage`, same origin only | [src/client/index.tsx](src/client/index.tsx), [chat-demo/src/services/hostMode.ts](chat-demo/src/services/hostMode.ts) |

The two pages exchange three messages:

- chat-demo → Harness `ready`: Harness replies with `host-layout`, which holds the sidebar width, the macOS title-bar inset, translucency, the theme and the sidebar paint. Harness sends `host-layout` again whenever any of these change.
- chat-demo → Harness `set-mode`: switches back to Code.

While Chat mode shows, the Harness UI underneath is hidden, not unmounted, so its sessions keep running. On macOS the chat page also removes itself from the window-drag area, and a transparent 28px strip at the top keeps the window draggable.

`package.json` declares both halves of the plugin:

- `dsh.bundle.patch` points to [cordis.patch.yml](cordis.patch.yml), which adds the `chat-mode` plugin row.
- `dsh.client` and `exports["./client"]` declare the browser half. [scripts/build.mjs](scripts/build.mjs) bundles it in the Harness client-module format (`window.__ModuleLoader__.load({ id, factory })`) and keeps the platform modules external.

The `@deepseek-ai/dsh-*` 0.2.2-rc.5 packages are not on npm, so [types/](types/) holds minimal declarations for the APIs this plugin uses.

## Layout

```
src/index.ts             Host half: static route for lib/chat-demo
src/client/              Browser half: switch, chat page, layout sync, styles, locales (8 languages)
chat-demo/               deepseek-ai/chat-demo v0.1.4 with the switch, layout sync and incognito mode
patches/chat-demo.patch  Full diff of chat-demo against upstream (checked in CI)
scripts/build.mjs        Builds lib/index.js, lib/client.js, lib/chat-demo/
scripts/patch.mjs        Checks or regenerates patches/chat-demo.patch
tests/                   Route tests and built-bundle contract tests (node --test)
```

## Develop

| Command | What it does |
|---|---|
| `npm run build` | Builds everything (installs and builds chat-demo with pnpm) |
| `npm run build:plugin` | Builds the plugin only, reusing `chat-demo/dist` |
| `npm run typecheck` | Type-checks the plugin |
| `npm run typecheck:chat-demo` | Type-checks and lints chat-demo |
| `npm test` | Runs the tests (build first) |
| `npm run check` | Runs typecheck, build and test |
| `npm run patch` / `npm run patch:write` | Checks / regenerates the chat-demo diff |

Every change to `chat-demo/` must come with a regenerated `patches/chat-demo.patch`. CI fails when the patch is stale.

### Release

1. Bump `version` in `package.json` and add a `CHANGELOG.md` entry.
2. Commit, then push a tag that matches the version, e.g. `v0.1.1`.
3. The Release workflow builds and tests the plugin, then attaches the tarball to a GitHub release.

## Known limitations

- The mode always starts as Code on page load; it is not remembered between reloads.
- The switch sits in the New Session row, not the very top row: the Harness sidebar has no extension slot in its brand row.
- Harness notifications (toasts) are hidden while Chat mode shows.
- Tested on macOS (desktop app) and in a browser with `dsh web`. The Windows title-bar offset is untested.

## License

[MIT](LICENSE). Includes chat-demo (MIT); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
