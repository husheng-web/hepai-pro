import { View, Text } from '@tarojs/components'
import { cn } from '../../../utils/helpers'
import styles from './SimpleSheet.module.scss'

export interface SimpleSheetProps {
  open: boolean
  title: string
  onClose: () => void
  children?: React.ReactNode
}

export function SimpleSheet({ open, title, onClose, children }: SimpleSheetProps) {
  if (!open) return null

  return (
    <View className={styles.overlay} onClick={onClose}>
      <View className={styles.sheet} onClick={(e) => e.stopPropagation()}>
        <View className={styles.handle} />
        <Text className={styles.title}>{title}</Text>
        <View className={styles.body}>{children}</View>
      </View>
    </View>
  )
}
