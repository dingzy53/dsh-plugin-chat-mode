# Changelog

## Unreleased

- Chat mode shows the Harness sidebar header (logo and sidebar toggle) with a **Chat** tag, in place of chat-demo's "API usage demo" title.
- Chat mode's home screen shows the Harness headline (whale mark, "Into the Unknown", Preview badge), and its chat box has the Harness composer's width, height, corner radius and font size.
- The sidebar collapse state is shared between both modes.
- macOS: with the sidebar collapsed, both modes show the same controls beside the traffic lights; Code mode gains a Chat button there.
- macOS: the chat session title and the incognito toggle sit in the title-bar row, like their Harness counterparts.
- Chat messages use the same column width as Harness conversations, and the chat list's date headers no longer paint an opaque stripe on the translucent sidebar.
- Fix: the chat page's collapsed-sidebar controls were not clickable on macOS (they sat under the window-drag strip).

## 0.0.1

First release, for DeepSeek Harness 0.2.2-rc.5 and later 0.2.x.

- Chat / Code switch next to **New Session**. Code mode is the original Harness and the default.
- Chat mode shows the official [deepseek-ai/chat-demo](https://github.com/deepseek-ai/chat-demo) v0.1.4 UI, with the same switch beside **New chat** to go back.
- Both modes share the same layout: the switch is in the same place, the sidebar has the same width, and on the macOS desktop app the chat sidebar uses the same translucent material as the Harness sidebar. Chat mode follows the Harness light/dark theme.
- Incognito mode in chat: chats kept in memory only, never saved or listed.
- The chat page stays loaded while you switch, so a streaming reply keeps going.
- macOS desktop: clicks in Chat mode are no longer taken as window drags, and the window can still be moved by its top edge.
