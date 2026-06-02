import type { HTMLAttributes } from 'react'
import { MEETUP_LABELS } from '../../../constants/status'
import { cn } from '../../../utils/helpers'
import styles from './StatusTag.module.css'

export type StatusTagVariant =
  | 'pending'
  | 'finding'
  | 'met'
  | 'accepted'
  | 'cancelled'

export interface StatusTagProps extends HTMLAttributes<HTMLSpanElement> {
  variant: StatusTagVariant
  label?: string
}

export function StatusTag({ variant, label, className, ...rest }: StatusTagProps) {
  const text = label ?? MEETUP_LABELS[variant] ?? variant

  return (
    <span className={cn(styles.tag, styles[variant], className)} {...rest}>
      {text}
    </span>
  )
}
