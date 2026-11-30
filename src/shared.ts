/** Values shared by the Host route, the browser half, and the framed chat-demo page. */

/** Host route serving the chat-demo build; also the iframe's document-relative path. */
export const CHAT_MODE_ROUTE = '/chat-mode'

/** `source` tag on messages the framed chat-demo page posts to the Harness page. */
export const HOST_MESSAGE_SOURCE = 'dsh-chat-mode'

/** The two app modes. Code is the original Harness UI and the default. */
export type AppMode = 'code' | 'chat'
