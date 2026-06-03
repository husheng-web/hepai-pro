import { Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { cn } from '../../../utils/helpers'
import styles from './FigmaIcon.module.scss'

export interface FigmaIconProps {
  src: string
  size?: number
  width?: number
  height?: number
  className?: string
}

/** 设计稿 px → 小程序 rpx，与 postcss pxtransform 一致 */
function iconSize(px: number): string {
  return Taro.pxTransform(px)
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
      style={{ width: iconSize(w), height: iconSize(h) }}
    />
  )
}
