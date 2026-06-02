import { cn } from '../../../utils/helpers'
import styles from './FigmaIcon.module.css'

export interface FigmaIconProps {
  src: string
  /** Square size in px (default 20) */
  size?: number
  width?: number
  height?: number
  className?: string
  alt?: string
}

/** Fixed-size Figma asset icon — prevents layout shift and inconsistent scaling. */
export function FigmaIcon({
  src,
  size = 20,
  width,
  height,
  className,
  alt = '',
}: FigmaIconProps) {
  const w = width ?? size
  const h = height ?? size

  return (
    <img
      src={src}
      alt={alt}
      width={w}
      height={h}
      className={cn(styles.icon, className)}
      draggable={false}
    />
  )
}
