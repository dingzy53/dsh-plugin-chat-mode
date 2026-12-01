import { useIsMobile } from '../../app/viewport.js'
import { useTranslate } from '../../i18n/index.js'
import { setIncognito, useChatStore } from '../../services/chat/store.js'
import { useHostChrome, type HostHero } from '../../services/hostMode.js'
import { ChatInput } from '../chatInput/ChatInput.js'
import { IconIncognitoOutline20 } from '../base/icons.js'
import { Tooltip } from '../base/Tooltip.js'
import { MobileHeader } from './MobileHeader.js'
import styles from './Welcome.module.css'

/** DeepSeek Harness 内嵌时的首页标题：与 Harness 新会话首页相同的鲸鱼标识、标题和徽标 */
const HostHeadline = ({ hero, title, badge }: { hero: HostHero; title: string; badge: string | null }) => {
  const [, , width, height] = hero.fishViewBox.split(' ').map(Number)
  return (
    <div className={styles.hostHeadline}>
      <svg
        className={styles.hostFish}
        width={34}
        height={width && height ? (34 * height) / width : 25}
        viewBox={hero.fishViewBox}
        fill="none"
        aria-hidden="true"
      >
        <path d={hero.fishPath} fill="currentColor" />
      </svg>
      <span className={styles.hostTitleGroup}>
        <span>{title}</span>
        {badge ? <span className={styles.hostBadge}>{badge}</span> : null}
      </span>
    </div>
  )
}

/** 新对话：问候语 + 输入框。桌面端居中；移动端输入框吸底。右上角可切换无痕模式 */
export const Welcome = () => {
  const t = useTranslate()
  const isMobile = useIsMobile()
  const incognito = useChatStore((state) => state.incognito)
  const hero = useHostChrome((state) => state.hero)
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
        {hero ? (
          <div className={styles.hostIntro}>
            <HostHeadline
              hero={hero}
              title={incognito ? t('incognitoTitle') : hero.title}
              badge={incognito ? null : hero.badge}
            />
            {incognito ? (
              <div className={styles.incognitoDescription}>{t('incognitoDescription')}</div>
            ) : null}
          </div>
        ) : incognito ? (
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
