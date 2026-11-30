/** `chatMode` namespace dictionaries. */

/** Dictionary namespace owned by this plugin. */
export const NS = 'chatMode'

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  label: '模式',
  chat: '聊天',
  code: '代码',
  switchToChat: '切换到聊天模式',
  frameTitle: 'DeepSeek 聊天',
} satisfies Record<string, string>

export type ChatModeKey = keyof typeof zh
type Dictionary = Record<ChatModeKey, string>

export const en: Dictionary = {
  label: 'Mode',
  chat: 'Chat',
  code: 'Code',
  switchToChat: 'Switch to Chat mode',
  frameTitle: 'DeepSeek chat',
}

export const ja: Dictionary = {
  label: 'モード',
  chat: 'チャット',
  code: 'コード',
  switchToChat: 'チャットモードに切り替え',
  frameTitle: 'DeepSeek チャット',
}

export const es: Dictionary = {
  label: 'Modo',
  chat: 'Chat',
  code: 'Código',
  switchToChat: 'Cambiar al modo Chat',
  frameTitle: 'Chat de DeepSeek',
}

export const fr: Dictionary = {
  label: 'Mode',
  chat: 'Chat',
  code: 'Code',
  switchToChat: 'Passer en mode Chat',
  frameTitle: 'Chat DeepSeek',
}

export const de: Dictionary = {
  label: 'Modus',
  chat: 'Chat',
  code: 'Code',
  switchToChat: 'Zum Chat-Modus wechseln',
  frameTitle: 'DeepSeek-Chat',
}

export const ru: Dictionary = {
  label: 'Режим',
  chat: 'Чат',
  code: 'Код',
  switchToChat: 'Перейти в режим чата',
  frameTitle: 'Чат DeepSeek',
}

export const pt: Dictionary = {
  label: 'Modo',
  chat: 'Chat',
  code: 'Código',
  switchToChat: 'Mudar para o modo Chat',
  frameTitle: 'Chat do DeepSeek',
}
