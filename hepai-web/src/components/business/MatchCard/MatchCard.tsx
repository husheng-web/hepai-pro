import { assets } from '../../../constants/assets'
import { Avatar } from '../../ui/Avatar'
import { Button } from '../../ui/Button'
import { Tag } from '../../ui/Tag'
import { cn } from '../../../utils/helpers'
import styles from './MatchCard.module.css'

export interface MatchCardUser {
  id: string
  name: string
  company: string
  title: string
  matchScore: number
  avatar: string
  supply?: string[]
  demand?: string[]
  reason?: string
}

export interface MatchCardProps {
  user: MatchCardUser
  compact?: boolean
  onSendCard?: (userId: string) => void
  onViewCard?: (userId: string) => void
  onClick?: (userId: string) => void
  className?: string
}

export function MatchCard({
  user,
  compact = false,
  onSendCard,
  onViewCard,
  onClick,
  className,
}: MatchCardProps) {
  const tags = [...(user.demand ?? []).slice(0, 2), ...(user.supply ?? []).slice(0, 1)]

  return (
    <article
      className={cn(styles.card, compact && styles.compact, className)}
      onClick={() => onClick?.(user.id)}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick(user.id)
              }
            }
          : undefined
      }
    >
      <div className={styles.row}>
        <Avatar src={user.avatar} alt={user.name} size={compact ? 'sm' : 'md'} shape="rounded" />
        <div className={styles.body}>
          <div className={styles.nameRow}>
            <h3 className={styles.name}>{user.name}</h3>
            <span className={styles.score}>
              <img src={assets.icons.starMatch} alt="" className={styles.scoreIcon} />
              {user.matchScore}%
            </span>
          </div>
          <p className={styles.meta}>
            {user.title} · {user.company}
          </p>
        </div>
      </div>

      {!compact && tags.length > 0 && (
        <div className={styles.tags}>
          {user.demand?.slice(0, 2).map((tag) => (
            <Tag key={`d-${tag}`} variant="need">
              {tag}
            </Tag>
          ))}
          {user.supply?.slice(0, 2).map((tag) => (
            <Tag key={`s-${tag}`} variant="supply">
              {tag}
            </Tag>
          ))}
        </div>
      )}

      {!compact && user.reason && <p className={styles.reason}>{user.reason}</p>}

      {(onSendCard || onViewCard) && (
        <div className={styles.actions}>
          {onViewCard && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onViewCard(user.id)
              }}
            >
              查看名片
            </Button>
          )}
          {onSendCard && (
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onSendCard(user.id)
              }}
            >
              发约见卡
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
