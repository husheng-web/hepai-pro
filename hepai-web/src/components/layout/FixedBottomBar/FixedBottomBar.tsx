import type { ReactNode } from 'react'
import styles from './FixedBottomBar.module.css'

export interface FixedBottomBarProps {
  children: ReactNode
  /** Figma variant: default blur white, confirm with shadow, gradient fade */
  variant?: 'default' | 'confirm' | 'gradient'
  className?: string
}

export function FixedBottomBar({
  children,
  variant = 'default',
  className,
}: FixedBottomBarProps) {
  return (
    <div
      className={[
        styles.bar,
        variant === 'confirm' ? styles.barConfirm : '',
        variant === 'gradient' ? styles.barGradient : '',
        variant === 'default' ? styles.barDefault : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  )
}
