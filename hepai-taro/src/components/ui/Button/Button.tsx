import { View, Text } from '@tarojs/components'
import type { ITouchEvent } from '@tarojs/components'
import { cn } from '../../../utils/helpers'
import styles from './Button.module.scss'

export type ButtonVariant = 'primary' | 'outline' | 'outlineDark' | 'ghost' | 'secondary'
export type ButtonSize = 'md' | 'sm'

export interface ButtonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  disabled?: boolean
  className?: string
  onClick?: (e: ITouchEvent) => void
  children?: React.ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
  disabled,
  onClick,
  children,
}: ButtonProps) {
  return (
    <View
      className={cn(
        styles.btn,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        className,
      )}
      onClick={disabled ? undefined : onClick}
    >
      <Text className={styles.label}>{children}</Text>
    </View>
  )
}
