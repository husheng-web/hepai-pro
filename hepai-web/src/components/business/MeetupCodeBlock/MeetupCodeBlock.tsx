import { cn } from '../../../utils/helpers'
import styles from './MeetupCodeBlock.module.css'

export type MeetupCodeBlockVariant = 'light' | 'dark'

export interface MeetupCodeBlockProps {
  code: string
  label?: string
  variant?: MeetupCodeBlockVariant
  className?: string
}

export function MeetupCodeBlock({
  code,
  label = '相认码',
  variant = 'light',
  className,
}: MeetupCodeBlockProps) {
  return (
    <div className={cn(styles.block, styles[variant], className)}>
      <span className={styles.label}>{label}</span>
      <span className={styles.code}>{code}</span>
    </div>
  )
}
