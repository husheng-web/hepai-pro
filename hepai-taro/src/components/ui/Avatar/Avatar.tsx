import { View, Text, Image } from '@tarojs/components'
import { cn, getInitials } from '../../../utils/helpers'
import styles from './Avatar.module.scss'

export interface AvatarProps {
  src?: string
  alt?: string
  size?: 'sm' | 'md' | 'lg'
  shape?: 'circle' | 'rounded'
  className?: string
}

const SIZE_MAP = { sm: 40, md: 56, lg: 72 }

export function Avatar({
  src,
  alt = '',
  size = 'md',
  shape = 'circle',
  className,
}: AvatarProps) {
  const px = SIZE_MAP[size]

  if (src) {
    return (
      <Image
        src={src}
        mode="aspectFill"
        className={cn(styles.avatar, styles[shape], styles[size], className)}
        style={{ width: `${px}px`, height: `${px}px` }}
      />
    )
  }

  return (
    <View
      className={cn(styles.avatar, styles.placeholder, styles[shape], styles[size], className)}
      style={{ width: `${px}px`, height: `${px}px` }}
    >
      <Text className={styles.initials}>{getInitials(alt)}</Text>
    </View>
  )
}
