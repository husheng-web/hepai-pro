import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../../utils/helpers'
import { FigmaIcon } from '../FigmaIcon'
import styles from './StatCard.module.css'

export type StatCardLayout = 'default' | 'bento'

export interface StatCardProps extends HTMLAttributes<HTMLButtonElement | HTMLDivElement> {
  icon?: ReactNode
  iconSrc?: string
  label: string
  value: ReactNode
  sub?: string
  layout?: StatCardLayout
  onClick?: () => void
}

export function StatCard({
  icon,
  iconSrc,
  label,
  value,
  sub,
  layout = 'default',
  onClick,
  className,
  ...rest
}: StatCardProps) {
  const interactive = Boolean(onClick)
  const Tag = interactive ? 'button' : 'div'
  const isBento = layout === 'bento'

  return (
    <Tag
      type={interactive ? 'button' : undefined}
      className={cn(
        styles.card,
        isBento && styles.bento,
        interactive && styles.interactive,
        className,
      )}
      onClick={onClick}
      {...(rest as HTMLAttributes<HTMLButtonElement & HTMLDivElement>)}
    >
      {isBento ? (
        <>
          <div className={styles.bentoHead}>
            {(icon || iconSrc) && (
              <span className={styles.bentoIconWrap}>
                {icon}
                {iconSrc && <FigmaIcon src={iconSrc} size={15} className={styles.bentoIcon} />}
              </span>
            )}
            <span className={styles.bentoLabel}>{label}</span>
          </div>
          <div className={styles.bentoFoot}>
            <span className={styles.bentoValue}>{value}</span>
            {sub && <span className={styles.bentoSub}>{sub}</span>}
          </div>
        </>
      ) : (
        <>
          {(icon || iconSrc) && (
            <span className={styles.iconWrap}>
              {icon}
              {iconSrc && <FigmaIcon src={iconSrc} size={24} className={styles.iconImg} />}
            </span>
          )}
          <span className={styles.value}>{value}</span>
          <span className={styles.label}>{label}</span>
          {sub && <span className={styles.sub}>{sub}</span>}
        </>
      )}
    </Tag>
  )
}
