import type { CrmListBadge } from '../../../data/crmFigmaMock'
import { assets } from '../../../constants/assets'
import { cn } from '../../../utils/helpers'
import styles from './CrmContactRow.module.css'

export interface CrmContactRowProps {
  id: string
  name: string
  company?: string
  title?: string
  avatar?: string
  initials?: string
  statusLabel: string
  badge: CrmListBadge
  activityName?: string
  activityIcon?: 'calendar' | 'tag'
  tags?: string[]
  onClick?: (id: string) => void
  className?: string
}

export function CrmContactRow({
  id,
  name,
  company,
  title,
  avatar,
  initials,
  statusLabel,
  badge,
  activityName,
  activityIcon = 'calendar',
  tags,
  onClick,
  className,
}: CrmContactRowProps) {
  const roleLine = [title, company ? `@ ${company}` : ''].filter(Boolean).join(' ')
  const activityIconSrc =
    activityIcon === 'tag' ? assets.icons.tagSmall : assets.icons.calendarSmall

  return (
    <article
      className={cn(styles.card, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick(id)
              }
            }
          : undefined
      }
    >
      {avatar ? (
        <div className={styles.avatarWrap}>
          <img src={avatar} alt="" className={styles.avatarImg} />
        </div>
      ) : (
        <div className={styles.initials}>{initials ?? name.slice(0, 2).toUpperCase()}</div>
      )}

      <div className={styles.body}>
        <div className={styles.topRow}>
          <h3 className={styles.name}>{name}</h3>
          <span
            className={cn(
              styles.badge,
              badge === 'exchanged' && styles.badgeExchanged,
              badge === 'followup' && styles.badgeFollowup,
              badge === 'closed' && styles.badgeClosed,
            )}
          >
            {badge === 'followup' && <span className={styles.badgeDot} aria-hidden />}
            {statusLabel}
          </span>
        </div>

        {roleLine && <p className={styles.meta}>{roleLine}</p>}

        {activityName && (
          <p className={styles.activity}>
            <img src={activityIconSrc} alt="" width={10} height={10} />
            {activityName}
          </p>
        )}

        {tags && tags.length > 0 && (
          <div className={styles.tags}>
            {tags.map((tag) => (
              <span key={tag} className={styles.tag}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}
