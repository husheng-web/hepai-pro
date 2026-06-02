import type {
  CrmClosedCardData,
  CrmMeetupCardData,
  CrmNoneContactData,
  CrmProgressCardData,
} from '../../../data/crmFigmaMock'
import { assets } from '../../../constants/assets'
import { FigmaIcon } from '../../ui/FigmaIcon'
import { cn } from '../../../utils/helpers'
import styles from './CrmTaskCard.module.css'

export type CrmTaskCardVariant = 'meetup' | 'progress' | 'closed' | 'none' | 'simple'

export interface CrmTaskCardSimpleProps {
  variant?: 'simple'
  id: string
  name: string
  avatar?: string
  company?: string
  title?: string
  nextAction?: string
  dueAt?: string
  statusLabel?: string
  onClick?: (id: string) => void
  className?: string
}

export interface CrmTaskCardMeetupProps {
  variant: 'meetup'
  data: CrmMeetupCardData
  onClick?: (id: string) => void
  className?: string
}

export interface CrmTaskCardProgressProps {
  variant: 'progress'
  data: CrmProgressCardData
  onClick?: (id: string) => void
  className?: string
}

export interface CrmTaskCardClosedProps {
  variant: 'closed'
  data: CrmClosedCardData
  onClick?: (id: string) => void
  className?: string
}

export interface CrmTaskCardNoneProps {
  variant: 'none'
  data: CrmNoneContactData
  onClick?: (id: string) => void
  onRemind?: (id: string) => void
  onReactivate?: (id: string) => void
  className?: string
}

export type CrmTaskCardProps =
  | CrmTaskCardSimpleProps
  | CrmTaskCardMeetupProps
  | CrmTaskCardProgressProps
  | CrmTaskCardClosedProps
  | CrmTaskCardNoneProps

export function CrmTaskCard(props: CrmTaskCardProps) {
  if (props.variant === 'meetup') {
    return <MeetupCard {...props} />
  }
  if (props.variant === 'progress') {
    return <ProgressCard {...props} />
  }
  if (props.variant === 'closed') {
    return <ClosedCard {...props} />
  }
  if (props.variant === 'none') {
    return <NoneContactCard {...props} />
  }
  return <SimpleCard {...props} />
}

function MeetupCard({ data, onClick, className }: CrmTaskCardMeetupProps) {
  const {
    id,
    name,
    title,
    company,
    avatar,
    tags,
    timeRange,
    location,
    urgency,
    urgencyTone = 'accent',
    primaryCta,
    secondaryCta,
    dimmed,
  } = data

  return (
    <article
      className={cn(styles.meetupCard, dimmed && styles.meetupDimmed, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      {urgency && (
        <div className={styles.urgency}>
          <span
            className={cn(styles.urgencyDot, urgencyTone === 'muted' && styles.urgencyDotMuted)}
            aria-hidden
          />
          <span className={cn(styles.urgencyText, urgencyTone === 'muted' && styles.urgencyTextMuted)}>
            {urgency}
          </span>
        </div>
      )}

      <div className={styles.meetupProfile}>
        <img src={avatar} alt="" className={styles.meetupAvatar} />
        <div>
          <h3 className={styles.meetupName}>{name}</h3>
          <p className={styles.meetupRole}>
            {title}
            {company ? ` @ ${company}` : ''}
          </p>
          <div className={styles.meetupTags}>
            {tags.map((tag) => (
              <span key={tag.label} className={cn(styles.meetupTag, tag.accent && styles.meetupTagAccent)}>
                {tag.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.meetupDetails}>
        <div className={styles.detailRow}>
          <span className={styles.detailIconWrap}>
            <img src={assets.inbox.iconClock} alt="" width={15} height={15} />
          </span>
          <div>
            <p className={styles.detailLabel}>时间</p>
            <p className={styles.detailValue}>{timeRange}</p>
          </div>
        </div>
        <div className={styles.detailRow}>
          <span className={styles.detailIconWrap}>
            <img src={assets.inbox.iconLocation} alt="" width={12} height={15} />
          </span>
          <div>
            <p className={styles.detailLabel}>地点</p>
            <p className={styles.detailValue}>{location}</p>
          </div>
        </div>
      </div>

      {secondaryCta ? (
        <div className={styles.meetupActions}>
          <button type="button" className={styles.btnGhost}>
            {secondaryCta}
          </button>
          <button type="button" className={styles.btnPrimary}>
            {primaryCta}
            <img src={assets.icons.meetupPrepare} alt="" width={13} height={13} />
          </button>
        </div>
      ) : (
        <button type="button" className={styles.btnPrimaryFull}>
          <img src={assets.icons.meetupEnter} alt="" width={18} height={18} />
          {primaryCta}
        </button>
      )}
    </article>
  )
}

function ProgressCard({ data, onClick, className }: CrmTaskCardProgressProps) {
  const {
    id,
    name,
    title,
    company,
    avatar,
    intentLabel,
    intentTone,
    lastComm,
    nextAction,
    followUpAt,
    followUpHighlight,
    showPulse,
  } = data

  return (
    <article
      className={cn(styles.progressCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      <div className={styles.progressGlow} aria-hidden />
      <div className={styles.progressHead}>
        <div className={styles.progressProfile}>
          <img src={avatar} alt="" className={styles.progressAvatar} />
          <div>
            <h3 className={styles.progressName}>
              {name}
              {showPulse && <span className={styles.pulseDot} aria-hidden />}
            </h3>
            <p className={styles.progressRole}>
              {title} @ {company}
            </p>
          </div>
        </div>
        <span
          className={cn(
            styles.intentBadge,
            intentTone === 'high' ? styles.intentHigh : styles.intentMid,
          )}
        >
          {intentLabel}
        </span>
      </div>

      <div className={styles.progressBody}>
        <p className={styles.lastComm}>
          <span className={styles.lastCommLabel}>上次沟通：</span>
          {lastComm}
        </p>
        <hr className={styles.progressDivider} />
        <div className={styles.progressFooter}>
          <div>
            <p className={styles.footerLabel}>下一步动作</p>
            <p className={styles.footerAction}>
              <FigmaIcon src={assets.icons.taskNext} width={13} height={11} />
              {nextAction}
            </p>
          </div>
          <div className={styles.followBlock}>
            <p className={styles.footerLabel}>跟进时间</p>
            <p className={cn(styles.followTime, followUpHighlight && styles.followTimeHot)}>
              {followUpAt}
            </p>
          </div>
        </div>
      </div>

      <div className={styles.progressActions}>
        <button type="button" className={styles.btnOutline}>
          更新状态
        </button>
        <button type="button" className={styles.btnPrimarySm}>
          发送消息
        </button>
      </div>
    </article>
  )
}

function ClosedCard({ data, onClick, className }: CrmTaskCardClosedProps) {
  const {
    id,
    name,
    subtitle,
    avatar,
    closedDate,
    dealResult,
    collaborationRecord,
    collaborationHighlight,
  } = data

  return (
    <article
      className={cn(styles.closedCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      <div className={styles.closedTopGlow} aria-hidden />
      <div className={styles.closedHead}>
        <img src={avatar} alt="" className={styles.closedAvatar} />
        <div className={styles.closedIdentity}>
          <div className={styles.closedNameRow}>
            <h3 className={styles.closedName}>{name}</h3>
            <span className={styles.closedStatusTag}>
              <span className={styles.closedStatusDot} aria-hidden />
              已成交
            </span>
          </div>
          <p className={styles.closedSubtitle}>{subtitle}</p>
        </div>
        <div className={styles.closedDateBlock}>
          <FigmaIcon src={assets.icons.calendarEvent} width={14} height={14} />
          <span>{closedDate}</span>
        </div>
      </div>

      <div className={styles.closedBody}>
        <div className={styles.closedSection}>
          <div className={styles.closedSectionHead}>
            <span className={styles.closedSectionIcon}>
              <FigmaIcon src={assets.meetupDetail.iconCheck} width={14} height={14} />
            </span>
            <span>成交结果</span>
          </div>
          <p>{dealResult}</p>
        </div>
        {collaborationRecord && (
          <div className={styles.closedSection}>
            <div className={styles.closedSectionHead}>
              <span className={styles.closedSectionIcon}>
                <FigmaIcon src={assets.inbox.iconClock} width={14} height={14} />
              </span>
              <span>合作记录</span>
            </div>
            <p>
              {collaborationRecord}
              {collaborationHighlight && (
                <strong className={styles.closedHighlight}>{collaborationHighlight}</strong>
              )}
            </p>
          </div>
        )}
      </div>

      <div className={styles.closedActions}>
        <button type="button" className={styles.btnOutline}>
          <FigmaIcon src={assets.meetupFail.iconFolder} width={14} height={14} />
          查看详情
        </button>
        <button type="button" className={styles.btnPrimarySm}>
          <FigmaIcon src={assets.icons.taskHandshake} width={14} height={14} />
          再次合作
        </button>
      </div>
    </article>
  )
}

function NoneContactCard({ data, onClick, onRemind, onReactivate, className }: CrmTaskCardNoneProps) {
  const { id, name, title, company, avatar, initials, summary, intentRating, lastContact } = data

  return (
    <article
      className={cn(styles.noneCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      <div className={styles.noneHead}>
        {avatar ? (
          <img src={avatar} alt="" className={styles.noneAvatar} />
        ) : (
          <span className={styles.noneAvatarInitials}>{initials}</span>
        )}
        <div>
          <h3 className={styles.noneName}>{name}</h3>
          <p className={styles.noneRole}>
            {title} @ {company}
          </p>
        </div>
        <span className={styles.noneTag}>暂无需求</span>
      </div>

      <div className={styles.noneDetails}>
        <p className={styles.noneDetailRow}>
          <FigmaIcon src={assets.inbox.iconQuote} width={14} height={14} />
          {summary}
        </p>
        {intentRating && (
          <p className={styles.noneDetailRow}>
            <FigmaIcon src={assets.icons.bentoTarget} width={14} height={14} />
            意向评级: {intentRating}
          </p>
        )}
        <p className={styles.noneDetailRow}>
          <FigmaIcon src={assets.inbox.iconClock} width={14} height={14} />
          {lastContact}
        </p>
      </div>

      <div className={styles.noneActions}>
        <button
          type="button"
          className={styles.btnOutline}
          onClick={(e) => {
            e.stopPropagation()
            onRemind?.(id)
          }}
        >
          设置稍后提醒
        </button>
        <button
          type="button"
          className={styles.btnOutlineAccent}
          onClick={(e) => {
            e.stopPropagation()
            onReactivate?.(id)
          }}
        >
          重新激活
        </button>
      </div>
    </article>
  )
}

function SimpleCard({
  id,
  name,
  avatar,
  company,
  title,
  nextAction,
  dueAt,
  statusLabel,
  onClick,
  className,
}: CrmTaskCardSimpleProps) {
  const meta = [company, title].filter(Boolean).join(' · ')

  return (
    <article
      className={cn(styles.simpleCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className={styles.simpleRow}>
        {avatar && <img src={avatar} alt="" className={styles.simpleAvatar} />}
        <div className={styles.simpleBody}>
          <h3 className={styles.simpleName}>{name}</h3>
          {meta && <p className={styles.simpleMeta}>{meta}</p>}
          {statusLabel && <span className={styles.simpleStatus}>{statusLabel}</span>}
        </div>
      </div>
      {(nextAction || dueAt) && (
        <p className={styles.simpleNext}>
          {nextAction && <span>下一步：{nextAction}</span>}
          {dueAt && <span className={styles.simpleDue}>{dueAt}</span>}
        </p>
      )}
    </article>
  )
}
