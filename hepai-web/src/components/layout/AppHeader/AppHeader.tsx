import { useNavigate } from 'react-router-dom'
import { assets } from '../../../constants/assets'
import { FigmaIcon } from '../../ui/FigmaIcon'
import styles from './AppHeader.module.css'

export type AppHeaderVariant = 'default' | 'back' | 'dark'

export interface AppHeaderProps {
  title?: string
  variant?: AppHeaderVariant
  showScan?: boolean
  showBell?: boolean
  showBack?: boolean
  showNotificationDot?: boolean
  onBack?: () => void
  onScan?: () => void
  onBell?: () => void
  rightSlot?: React.ReactNode
  leftSlot?: React.ReactNode
}

export function AppHeader({
  title = '和拍 Pro',
  variant = 'default',
  showScan = true,
  showBell = true,
  showBack = false,
  showNotificationDot = true,
  onBack,
  onScan,
  onBell,
  rightSlot,
  leftSlot,
}: AppHeaderProps) {
  const navigate = useNavigate()
  const isDark = variant === 'dark'
  const isBack = variant === 'back' || showBack

  const handleBack = () => {
    if (onBack) onBack()
    else navigate(-1)
  }

  return (
    <header
      className={[styles.header, isDark ? styles.headerDark : ''].filter(Boolean).join(' ')}
    >
      <div className={styles.side}>
        {leftSlot}
        {!leftSlot && isBack && (
          <button type="button" className={styles.iconBtn} onClick={handleBack} aria-label="返回">
            <FigmaIcon src={assets.icons.back} width={12} height={20} />
          </button>
        )}
        {!leftSlot && !isBack && showScan && (
          <button type="button" className={styles.iconBtn} onClick={onScan} aria-label="扫码">
            <FigmaIcon src={assets.icons.scan} size={20} />
          </button>
        )}
      </div>

      <h1 className={styles.title}>{title}</h1>

      <div className={styles.side}>
        {rightSlot}
        {!rightSlot && showBell && (
          <button type="button" className={styles.iconBtn} onClick={onBell} aria-label="通知">
            <span className={styles.bellWrap}>
              <FigmaIcon src={assets.icons.bell} width={16} height={20} />
              {showNotificationDot && !isDark && <span className={styles.dot} />}
            </span>
          </button>
        )}
      </div>
    </header>
  )
}
