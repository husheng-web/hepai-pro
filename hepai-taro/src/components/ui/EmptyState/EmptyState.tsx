import { View, Text, Image } from '@tarojs/components'
import { cn } from '../../../utils/helpers'
import styles from './EmptyState.module.scss'

export interface EmptyStateProps {
  iconSrc?: string
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  iconSrc,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <View className={cn(styles.root, className)}>
      {iconSrc ? <Image src={iconSrc} className={styles.icon} mode="aspectFit" /> : null}
      <Text className={styles.title}>{title}</Text>
      {description ? <Text className={styles.desc}>{description}</Text> : null}
      {action ? <View className={styles.action}>{action}</View> : null}
    </View>
  )
}
