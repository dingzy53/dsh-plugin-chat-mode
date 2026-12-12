# dsh-plugin-chat-mode

> [!IMPORTANT]
> **This plugin is no longer maintained, and the repository is archived.** DeepSeek Harness 0.3.0 has a built-in Chat mode, first released in [0.3.0-alpha.1](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-alpha.1). It uses your signed-in DeepSeek account and can import your existing DeepSeek chats: see the [Import DeepSeek chats guide](https://deepseek-harness.github.io/deepseek-harness/en/guide/deepseek-chat-import). Use that instead.
>
> This plugin supports only Harness 0.2.x and won't be updated for 0.3. The instructions below are kept for anyone still on 0.2.x.

A Chat / Code switch for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), like the one in the Claude app.

- **Code** (default) is the original Harness.
- **Chat** shows the official [DeepSeek chat-demo](https://github.com/deepseek-ai/chat-demo), styled to match Harness: same sidebar, logo, layout and theme.

Switch with the 💬 / `</>` buttons next to **New Session** / **New chat**. Chat keeps running while you are in Code mode.

Chat mode also has an **incognito mode** (top-right toggle on a new chat): those chats are never saved and are discarded when you leave them.

Requires DeepSeek Harness 0.2.2-rc.5 or later 0.2.x.

## Install

**Desktop app:** **Plugins → Add plugin (+) → Install a third-party plugin**, paste this URL, then **Install** and **Enable now**:

```
https://github.com/dingzy53/dsh-plugin-chat-mode/releases/latest/download/dsh-plugin-chat-mode.tgz
```

**CLI / Web** (`dsh web` uses the `web` profile):

```bash
dsh plugin --profile web add https://github.com/dingzy53/dsh-plugin-chat-mode/releases/latest/download/dsh-plugin-chat-mode.tgz
```

The first time you open Chat, enter your DeepSeek API key. It and your chats stay in the app's local storage; messages go straight to `api.deepseek.com`.

## Limitations

- The app always opens in Code mode.
- Harness notifications are hidden while Chat is open.
- Tested on macOS (desktop app) and in a browser; not yet on Windows.

## Development

See [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE). Includes chat-demo (MIT); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
