import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../../utils/helpers'
import styles from './Tag.module.css'

export type TagVariant = 'demand' | 'supply' | 'need' | 'supplyOutline'

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: TagVariant
  children: ReactNode
}

export function Tag({ variant = 'supply', className, children, ...rest }: TagProps) {
  return (
    <span className={cn(styles.tag, styles[variant], className)} {...rest}>
      {children}
    </span>
  )
}
