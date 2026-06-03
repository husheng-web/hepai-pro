import { Image } from '@tarojs/components'
import { cn } from '../../../utils/helpers'
import styles from './FigmaIcon.module.scss'

export interface FigmaIconProps {
  src: string
  size?: number
  width?: number
  height?: number
  className?: string
}

export function FigmaIcon({
  src,
  size = 20,
  width,
  height,
  className,
}: FigmaIconProps) {
  const w = width ?? size
  const h = height ?? size

  return (
    <Image
      src={src}
      mode="aspectFit"
      className={cn(styles.icon, className)}
      style={{ width: `${w}px`, height: `${h}px` }}
    />
  )
}
