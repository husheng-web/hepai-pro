import { useState, type ImgHTMLAttributes } from 'react'
import { assets } from '../../../constants/assets'
import { cn } from '../../../utils/helpers'
import styles from './Avatar.module.css'

export type AvatarSize = 'sm' | 'md' | 'lg'
export type AvatarShape = 'rounded' | 'circle'

export interface AvatarProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src?: string
  alt: string
  size?: AvatarSize
  shape?: AvatarShape
  bordered?: boolean
  fallbackInitial?: string
}

function getInitial(alt: string, fallback?: string): string {
  const source = fallback ?? alt
  return source ? source.trim().charAt(0).toUpperCase() : '?'
}

export function Avatar({
  src,
  alt,
  size = 'md',
  shape = 'rounded',
  bordered = false,
  fallbackInitial,
  className,
  ...rest
}: AvatarProps) {
  const [failed, setFailed] = useState(false)
  const imageSrc = src ?? assets.avatars.aliceChen

  return (
    <span
      className={cn(
        styles.wrap,
        styles[size],
        styles[shape],
        bordered && styles.bordered,
        className,
      )}
    >
      {failed ? (
        <span className={styles.fallback}>{getInitial(alt, fallbackInitial)}</span>
      ) : (
        <img
          src={imageSrc}
          alt={alt}
          className={styles.img}
          onError={() => setFailed(true)}
          {...rest}
        />
      )}
    </span>
  )
}
