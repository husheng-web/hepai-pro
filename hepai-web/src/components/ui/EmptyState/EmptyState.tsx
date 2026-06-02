import type { ReactNode } from 'react'
import { cn } from '../../../utils/helpers'
import styles from './EmptyState.module.css'

export interface EmptyStateProps {
  iconSrc?: string
  iconAlt?: string
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({
  iconSrc,
  iconAlt = '',
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn(styles.root, className)}>
      {iconSrc && (
        <img src={iconSrc} alt={iconAlt} className={styles.icon} />
      )}
      <h3 className={styles.title}>{title}</h3>
      {description && <p className={styles.desc}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}
