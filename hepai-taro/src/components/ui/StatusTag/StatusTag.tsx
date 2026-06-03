import { Text, View } from '@tarojs/components'
import { MEETUP_LABELS } from '../../../constants/status'
import { cn } from '../../../utils/helpers'
import styles from './StatusTag.module.scss'

export type StatusTagVariant =
  | 'pending'
  | 'finding'
  | 'met'
  | 'accepted'
  | 'cancelled'

export interface StatusTagProps {
  variant: StatusTagVariant
  label?: string
  className?: string
}

export function StatusTag({ variant, label, className }: StatusTagProps) {
  const text = label ?? MEETUP_LABELS[variant] ?? variant

  return (
    <View className={cn(styles.tag, styles[variant], className)}>
      <Text className={styles.text}>{text}</Text>
    </View>
  )
}
