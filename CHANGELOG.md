# Changelog

## 0.1.0

First release, for DeepSeek Harness 0.2.2-rc.5 and later 0.2.x.

- Chat / Code switch next to **New Session**. Code mode is the original Harness and the default.
- Chat mode shows the official [deepseek-ai/chat-demo](https://github.com/deepseek-ai/chat-demo) v0.1.4 UI, with the same switch beside **New chat** to go back.
- Both modes share the same layout: the switch is in the same place, the sidebar has the same width, and on the macOS desktop app the chat sidebar uses the same translucent material as the Harness sidebar. Chat mode follows the Harness light/dark theme.
- Incognito mode in chat: chats kept in memory only, never saved or listed.
- The chat page stays loaded while you switch, so a streaming reply keeps going.
- macOS desktop: clicks in Chat mode are no longer taken as window drags, and the window can still be moved by its top edge.
