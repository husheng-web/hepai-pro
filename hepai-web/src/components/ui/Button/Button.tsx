import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../../utils/helpers'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'outline' | 'outlineDark' | 'ghost' | 'secondary'
export type ButtonSize = 'md' | 'sm'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  children?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        styles.btn,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
