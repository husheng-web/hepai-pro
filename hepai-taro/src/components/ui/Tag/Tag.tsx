import { View, Text } from '@tarojs/components'
import { cn } from '../../../utils/helpers'
import styles from './Tag.module.scss'

export type TagVariant = 'need' | 'supply' | 'neutral'

export interface TagProps {
  variant?: TagVariant
  children?: React.ReactNode
  className?: string
}

export function Tag({ variant = 'neutral', children, className }: TagProps) {
  return (
    <View className={cn(styles.tag, styles[variant], className)}>
      <Text className={styles.text}>{children}</Text>
    </View>
  )
}
