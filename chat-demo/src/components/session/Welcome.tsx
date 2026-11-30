import { useIsMobile } from '../../app/viewport.js'
import { useTranslate } from '../../i18n/index.js'
import { setIncognito, useChatStore } from '../../services/chat/store.js'
import { ChatInput } from '../chatInput/ChatInput.js'
import { IconIncognitoOutline20 } from '../base/icons.js'
import { Tooltip } from '../base/Tooltip.js'
import { MobileHeader } from './MobileHeader.js'
import styles from './Welcome.module.css'

/** 新对话：问候语 + 输入框。桌面端居中；移动端输入框吸底。右上角可切换无痕模式 */
export const Welcome = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const incognito = useChatStore((state) => state.incognito)
  const label = incognito ? t('incognitoTurnOff') : t('incognitoTurnOn')
  return (
    <div className={styles.container}>
      {isMobile ? <MobileHeader /> : null}
      <Tooltip content={label} placement="bottom">
        <button
          type="button"
          className={styles.incognitoToggle}
          aria-label={label}
          aria-pressed={incognito}
          data-active={incognito || undefined}
          onClick={() => setIncognito(!incognito)}
        >
          <IconIncognitoOutline20 />
        </button>
      </Tooltip>
      <div className={styles.welcome}>
        {incognito ? (
          <div className={styles.incognitoIntro}>
            <div className={styles.greeting}>{t('incognitoTitle')}</div>
            <div className={styles.incognitoDescription}>{t('incognitoDescription')}</div>
          </div>
        ) : (
          <div className={styles.greeting}>{t('welcomeMessageChat250808')}</div>
        )}
        <ChatInput sessionId={null} />
        {isMobile ? <div className={styles.caveat}>{t('contentCaveat')}</div> : null}
      </div>
    </div>
  )
}
