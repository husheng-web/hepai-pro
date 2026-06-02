import { getMeetupLabel } from '../../../constants/status'
import { Avatar } from '../../ui/Avatar'
import { Button } from '../../ui/Button'
import { StatusTag, type StatusTagVariant } from '../../ui/StatusTag'
import { cn } from '../../../utils/helpers'
import styles from './MeetupInboxItem.module.css'

export type MeetupInboxTab = 'received' | 'sent'

export type MeetupInboxStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'finding'
  | 'met'
  | 'cancelled'
  | 'expired'
  | 'missed'

export interface MeetupInboxItemProps {
  id: string
  targetName: string
  targetAvatar?: string
  status: MeetupInboxStatus
  time?: string
  location?: string
  tab?: MeetupInboxTab
  onAccept?: (id: string) => void
  onReject?: (id: string) => void
  onReschedule?: (id: string) => void
  onViewDetail?: (id: string) => void
  onEnterFind?: (id: string) => void
  className?: string
}

function mapMeetupStatus(status: MeetupInboxStatus): StatusTagVariant | null {
  switch (status) {
    case 'pending':
      return 'pending'
    case 'accepted':
      return 'accepted'
    case 'finding':
      return 'finding'
    case 'met':
      return 'met'
    case 'cancelled':
    case 'rejected':
    case 'expired':
    case 'missed':
      return 'cancelled'
    default:
      return null
  }
}

export function MeetupInboxItem({
  id,
  targetName,
  targetAvatar,
  status,
  time,
  location,
  tab = 'received',
  onAccept,
  onReject,
  onReschedule,
  onViewDetail,
  onEnterFind,
  className,
}: MeetupInboxItemProps) {
  const tagVariant = mapMeetupStatus(status)
  const label = getMeetupLabel(status)

  const showPendingActions = status === 'pending' && tab === 'received'
  const showActiveActions = status === 'accepted' || status === 'finding'
  const showEndedActions =
    status === 'rejected' ||
    status === 'cancelled' ||
    status === 'expired' ||
    status === 'missed'

  return (
    <article className={cn(styles.card, className)}>
      <div className={styles.head}>
        <Avatar src={targetAvatar} alt={targetName} size="md" shape="rounded" />
        <button
          type="button"
          className={styles.body}
          onClick={() => onViewDetail?.(id)}
          disabled={!onViewDetail}
        >
          <h3 className={styles.name}>{targetName}</h3>
          {tagVariant && <StatusTag variant={tagVariant} label={label} />}
          {time && <p className={styles.meta}>{time}</p>}
          {location && <p className={styles.meta}>{location}</p>}
        </button>
      </div>

      {showPendingActions && (
        <div className={styles.actions}>
          <Button size="sm" variant="primary" onClick={() => onAccept?.(id)}>
            同意
          </Button>
          <Button size="sm" variant="outline" onClick={() => onReject?.(id)}>
            拒绝
          </Button>
          <Button size="sm" variant="outline" onClick={() => onReschedule?.(id)}>
            改约
          </Button>
        </div>
      )}

      {showActiveActions && (
        <div className={styles.actions}>
          <Button size="sm" variant="outline" onClick={() => onViewDetail?.(id)}>
            查看详情
          </Button>
          <Button size="sm" variant="primary" onClick={() => onEnterFind?.(id)}>
            进入找人模式
          </Button>
        </div>
      )}

      {showEndedActions && (
        <div className={styles.actions}>
          <Button size="sm" variant="outline" fullWidth onClick={() => onViewDetail?.(id)}>
            查看详情
          </Button>
        </div>
      )}
    </article>
  )
}
