# Third-party notices

`chat-demo/` vendors [deepseek-ai/chat-demo](https://github.com/deepseek-ai/chat-demo) v0.1.4
(the tag is recorded in `chat-demo/UPSTREAM`), MIT licensed. Its built copy ships as
`lib/chat-demo/`, together with its license at `lib/chat-demo/LICENSE`.

This plugin changes chat-demo in three ways: it adds the Chat / Code mode switch, makes the layout
follow DeepSeek Harness while embedded, and adds an incognito mode. The full diff is in
`patches/chat-demo.patch`.

chat-demo's own dependencies are bundled into `lib/chat-demo/` and keep their own licenses.
