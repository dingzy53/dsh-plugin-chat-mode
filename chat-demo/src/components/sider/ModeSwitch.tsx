import { useTranslate } from '../../i18n/index.js'
import { embeddedInHarness, switchToCodeMode } from '../../services/hostMode.js'
import { IconButton } from '../base/IconButton.js'
import { Tooltip } from '../base/Tooltip.js'
import styles from './Sider.module.css'

/** 对话气泡图标（聊天模式） */
export const IconChatModeOutline16 = () => (
  <svg width={16} height={16} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M8 1.75C4.55 1.75 1.75 4.2 1.75 7.25c0 1.5.68 2.86 1.78 3.85l-.5 2.4a.5.5 0 0 0 .7.55l2.66-1.23c.5.11 1.04.18 1.61.18 3.45 0 6.25-2.46 6.25-5.75S11.45 1.75 8 1.75Z"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinejoin="round"
    />
  </svg>
)

/** 代码括号图标（代码模式） */
export const IconCodeModeOutline16 = () => (
  <svg width={16} height={16} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M5.25 4.25 1.75 8l3.5 3.75M10.75 4.25 14.25 8l-3.5 3.75M9.1 2.75 6.9 13.25"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/** 展开侧边栏顶部的聊天 / 代码模式切换；仅在 DeepSeek Harness 内嵌时显示 */
export const ModeSwitch = () => {
  const t = useTranslate()
  if (!embeddedInHarness) {
    return null
  }
  return (
    <div className={styles.modeSwitch} role="group" aria-label={t('modeSwitchLabel')}>
      <Tooltip content={t('chatMode')} placement="bottom">
        <button
          type="button"
          className={styles.modeOption}
          aria-label={t('chatMode')}
          aria-pressed
          data-active
        >
          <IconChatModeOutline16 />
        </button>
      </Tooltip>
      <Tooltip content={t('codeMode')} placement="bottom">
        <button
          type="button"
          className={styles.modeOption}
          aria-label={t('codeMode')}
          aria-pressed={false}
          onClick={switchToCodeMode}
        >
          <IconCodeModeOutline16 />
        </button>
      </Tooltip>
    </div>
  )
}

/** 收起侧边栏时的代码模式按钮；仅在 DeepSeek Harness 内嵌时显示 */
export const CollapsedModeButton = () => {
  const t = useTranslate()
  if (!embeddedInHarness) {
    return null
  }
  return (
    <IconButton
      size="m"
      tone="primary"
      icon={<IconCodeModeOutline16 />}
      tooltip={t('switchToCodeMode')}
      onClick={switchToCodeMode}
    />
  )
}
