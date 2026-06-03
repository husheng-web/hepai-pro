import { View, Text } from '@tarojs/components'
import { cn } from '../../../utils/helpers'
import styles from './Tag.module.scss'

export type TagVariant = 'demand' | 'supply' | 'need' | 'supplyOutline' | 'neutral'

export interface TagProps {
  variant?: TagVariant
  children?: React.ReactNode
  className?: string
}

export function Tag({ variant = 'supply', children, className }: TagProps) {
  const v = variant === 'neutral' ? 'supply' : variant
  return (
    <View className={cn(styles.tag, styles[v], className)}>
      <Text>{children}</Text>
    </View>
  )
}
