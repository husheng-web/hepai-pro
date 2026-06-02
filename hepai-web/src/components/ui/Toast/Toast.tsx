import { cn } from '../../../utils/helpers'
import styles from './Toast.module.css'

export type ToastTone = 'default' | 'success' | 'error'

export interface ToastItem {
  id: string
  message: string
  tone?: ToastTone
}

export interface ToastProps {
  items: ToastItem[]
  onDismiss: (id: string) => void
}

export function Toast({ items, onDismiss }: ToastProps) {
  if (!items.length) return null

  return (
    <div className={styles.viewport} aria-live="polite" aria-atomic="true">
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(styles.toast, item.tone && styles[item.tone])}
          role="status"
        >
          <span className={styles.message}>{item.message}</span>
          <button
            type="button"
            className={styles.close}
            aria-label="关闭提示"
            onClick={() => onDismiss(item.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
