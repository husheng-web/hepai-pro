import { View, Text } from '@tarojs/components'
import { assets } from '../../../constants/assets'
import { DEMO_TOAST } from '../../../constants/demoCopy'
import { navigateBack, navigateTo } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import { FigmaIcon } from '../../ui/FigmaIcon'
import { StatusBarSpacer } from '../StatusBarSpacer'
import styles from './AppHeader.module.scss'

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
  showBell = false,
  showBack = false,
  showNotificationDot = true,
  onBack,
  onScan,
  onBell,
  rightSlot,
  leftSlot,
}: AppHeaderProps) {
  const isDark = variant === 'dark'
  const isBack = variant === 'back' || showBack
  const statusBg = isDark ? '#1b154d' : 'rgba(249, 249, 249, 0.98)'

  const handleBack = () => {
    if (onBack) onBack()
    else navigateBack()
  }

  const handleScan = () => {
    if (onScan) onScan()
    else navigateTo('/pages/scan/index')
  }

  const handleBell = () => {
    if (onBell) onBell()
    else showToast(DEMO_TOAST.notOpen)
  }

  return (
    <View
      className={[styles.headerWrap, isDark ? styles.headerWrapDark : ''].filter(Boolean).join(' ')}
    >
      <StatusBarSpacer background={statusBg} />
      <View className={[styles.header, isDark ? styles.headerDark : ''].filter(Boolean).join(' ')}>
        <View className={styles.side}>
          {leftSlot}
          {!leftSlot && isBack && (
            <View className={styles.iconBtn} onClick={handleBack}>
              <FigmaIcon src={assets.icons.back} width={12} height={20} />
            </View>
          )}
          {!leftSlot && !isBack && showScan && (
            <View className={styles.iconBtn} onClick={handleScan}>
              <FigmaIcon src={assets.icons.scan} size={20} />
            </View>
          )}
        </View>

        <Text className={styles.title}>{title}</Text>

        <View className={styles.side}>
          {rightSlot}
          {!rightSlot && showBell && (
            <View className={styles.iconBtn} onClick={handleBell}>
              <View className={styles.bellWrap}>
                <FigmaIcon src={assets.icons.bell} width={16} height={20} />
                {showNotificationDot && !isDark && <View className={styles.dot} />}
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  )
}
