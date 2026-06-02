import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../../utils/helpers'
import styles from './BottomSheet.module.css'

export interface BottomSheetProps {
  open: boolean
  title?: string
  children: ReactNode
  footer?: ReactNode
  onClose?: () => void
  closeOnOverlay?: boolean
  className?: string
}

export function BottomSheet({
  open,
  title,
  children,
  footer,
  onClose,
  closeOnOverlay = true,
  className,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className={styles.overlay} role="presentation">
      <button
        type="button"
        className={styles.backdrop}
        aria-label="关闭"
        onClick={() => {
          if (closeOnOverlay) onClose?.()
        }}
      />
      <div
        className={cn(styles.sheet, className)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <span className={styles.handle} aria-hidden />
        {title && <h2 className={styles.title}>{title}</h2>}
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
