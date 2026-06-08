import { View, Text, Image } from '@tarojs/components'
import type {
  CrmClosedCardData,
  CrmMeetupCardData,
  CrmNoneContactData,
  CrmProgressCardData,
} from '../../../data/crmFigmaMock'
import { assets } from '../../../constants/assets'
import { FigmaIcon } from '../../ui/FigmaIcon'
import { cn } from '../../../utils/helpers'
import styles from './CrmTaskCard.module.scss'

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
  if (props.variant === 'meetup') return <MeetupCard {...props} />
  if (props.variant === 'progress') return <ProgressCard {...props} />
  if (props.variant === 'closed') return <ClosedCard {...props} />
  if (props.variant === 'none') return <NoneContactCard {...props} />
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
    <View
      className={cn(styles.meetupCard, dimmed && styles.meetupDimmed, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      {urgency ? (
        <View className={styles.urgency}>
          <View className={cn(styles.urgencyDot, urgencyTone === 'muted' && styles.urgencyDotMuted)} />
          <Text className={cn(styles.urgencyText, urgencyTone === 'muted' && styles.urgencyTextMuted)}>
            {urgency}
          </Text>
        </View>
      ) : null}

      <View className={styles.meetupProfile}>
        <Image src={avatar} className={styles.meetupAvatar} mode="aspectFill" />
        <View className={styles.meetupIdentity}>
          <Text className={styles.identityText}>
            <Text className={styles.meetupName}>{name}</Text>
            {'\n'}
            <Text className={styles.meetupRole}>
              {title}
              {company ? ` @ ${company}` : ''}
            </Text>
          </Text>
          <View className={styles.meetupTags}>
            {tags.map((tag) => (
              <Text key={tag.label} className={cn(styles.meetupTag, tag.accent && styles.meetupTagAccent)}>
                {tag.label}
              </Text>
            ))}
          </View>
        </View>
      </View>

      <View className={styles.meetupDetails}>
        <View className={styles.detailRow}>
          <View className={styles.detailIconWrap}>
            <FigmaIcon src={assets.inbox.iconClock} width={15} height={15} />
          </View>
          <View>
            <Text className={styles.detailLabel}>时间</Text>
            <Text className={styles.detailValue}>{timeRange}</Text>
          </View>
        </View>
        <View className={styles.detailRow}>
          <View className={styles.detailIconWrap}>
            <FigmaIcon src={assets.inbox.iconLocation} width={12} height={15} />
          </View>
          <View>
            <Text className={styles.detailLabel}>地点</Text>
            <Text className={styles.detailValue}>{location}</Text>
          </View>
        </View>
      </View>

      {secondaryCta ? (
        <View className={styles.meetupActions}>
          <View className={styles.btnGhost}><Text>{secondaryCta}</Text></View>
          <View className={styles.btnPrimary}>
            <Text>{primaryCta}</Text>
            <FigmaIcon src={assets.icons.meetupPrepare} width={13} height={13} />
          </View>
        </View>
      ) : (
        <View className={styles.btnPrimaryFull}>
          <FigmaIcon src={assets.icons.meetupEnter} width={18} height={18} />
          <Text>{primaryCta}</Text>
        </View>
      )}
    </View>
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
    <View
      className={cn(styles.progressCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      <View className={styles.progressGlow} />
      <View className={styles.progressHead}>
        <View className={styles.progressProfile}>
          <Image src={avatar} className={styles.progressAvatar} mode="aspectFill" />
          <View className={styles.progressIdentity}>
            <View className={styles.progressName}>
              <Text className={styles.progressNameText}>{name}</Text>
              {showPulse ? <View className={styles.pulseDot} /> : null}
            </View>
            <Text className={styles.progressRole}>{title} @ {company}</Text>
          </View>
        </View>
        <Text className={cn(styles.intentBadge, intentTone === 'high' ? styles.intentHigh : styles.intentMid)}>
          {intentLabel}
        </Text>
      </View>

      <View className={styles.progressBody}>
        <Text className={styles.lastComm}>
          <Text className={styles.lastCommLabel}>上次沟通：</Text>
          {lastComm}
        </Text>
        <View className={styles.progressDivider} />
        <View className={styles.progressFooter}>
          <View>
            <Text className={styles.footerLabel}>下一步动作</Text>
            <View className={styles.footerAction}>
              <FigmaIcon src={assets.icons.taskNext} width={13} height={11} />
              <Text>{nextAction}</Text>
            </View>
          </View>
          <View className={styles.followBlock}>
            <Text className={styles.footerLabel}>跟进时间</Text>
            <Text className={cn(styles.followTime, followUpHighlight && styles.followTimeHot)}>
              {followUpAt}
            </Text>
          </View>
        </View>
      </View>

      <View className={styles.progressActions}>
        <View className={styles.btnOutline}><Text>更新状态</Text></View>
        <View className={styles.btnPrimarySm}><Text>发送消息</Text></View>
      </View>
    </View>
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
    <View
      className={cn(styles.closedCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      <View className={styles.closedTopGlow} />
      <View className={styles.closedHead}>
        <Image src={avatar} className={styles.closedAvatar} mode="aspectFill" />
        <View className={styles.closedIdentity}>
          <View className={styles.closedNameRow}>
            <Text className={styles.closedName}>{name}</Text>
            <View className={styles.closedStatusTag}>
              <View className={styles.closedStatusDot} />
              <Text>已成交</Text>
            </View>
          </View>
          <Text className={styles.closedSubtitle}>{subtitle}</Text>
        </View>
        <View className={styles.closedDateBlock}>
          <FigmaIcon src={assets.icons.calendarEvent} width={14} height={14} />
          <Text>{closedDate}</Text>
        </View>
      </View>

      <View className={styles.closedBody}>
        <View className={styles.closedSection}>
          <View className={styles.closedSectionHead}>
            <View className={styles.closedSectionIcon}>
              <FigmaIcon src={assets.meetupDetail.iconCheck} width={14} height={14} />
            </View>
            <Text>成交结果</Text>
          </View>
          <Text>{dealResult}</Text>
        </View>
        {collaborationRecord ? (
          <View className={styles.closedSection}>
            <View className={styles.closedSectionHead}>
              <View className={styles.closedSectionIcon}>
                <FigmaIcon src={assets.inbox.iconClock} width={14} height={14} />
              </View>
              <Text>合作记录</Text>
            </View>
            <Text>
              {collaborationRecord}
              {collaborationHighlight ? (
                <Text className={styles.closedHighlight}>{collaborationHighlight}</Text>
              ) : null}
            </Text>
          </View>
        ) : null}
      </View>

      <View className={styles.closedActions}>
        <View className={styles.btnOutline}>
          <FigmaIcon src={assets.meetupFail.iconFolder} width={14} height={14} />
          <Text>查看详情</Text>
        </View>
        <View className={styles.btnPrimarySm}>
          <FigmaIcon src={assets.icons.taskHandshake} width={14} height={14} />
          <Text>再次合作</Text>
        </View>
      </View>
    </View>
  )
}

function NoneContactCard({ data, onClick, onRemind, onReactivate, className }: CrmTaskCardNoneProps) {
  const { id, name, title, company, avatar, initials, summary, intentRating, lastContact } = data

  return (
    <View
      className={cn(styles.noneCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      <View className={styles.noneHead}>
        {avatar ? (
          <Image src={avatar} className={styles.noneAvatar} mode="aspectFill" />
        ) : (
          <View className={styles.noneAvatarInitials}>
            <Text>{initials}</Text>
          </View>
        )}
        <View className={styles.noneIdentity}>
          <Text className={styles.identityText}>
            <Text className={styles.noneName}>{name}</Text>
            {'\n'}
            <Text className={styles.noneRole}>{title} @ {company}</Text>
          </Text>
        </View>
        <Text className={styles.noneTag}>暂无需求</Text>
      </View>

      <View className={styles.noneDetails}>
        <View className={styles.noneDetailRow}>
          <FigmaIcon src={assets.inbox.iconQuote} width={14} height={14} />
          <Text>{summary}</Text>
        </View>
        {intentRating ? (
          <View className={styles.noneDetailRow}>
            <FigmaIcon src={assets.icons.bentoTarget} width={14} height={14} />
            <Text>意向评级: {intentRating}</Text>
          </View>
        ) : null}
        <View className={styles.noneDetailRow}>
          <FigmaIcon src={assets.inbox.iconClock} width={14} height={14} />
          <Text>{lastContact}</Text>
        </View>
      </View>

      <View className={styles.noneActions}>
        <View
          className={styles.btnOutline}
          onClick={(e) => {
            e.stopPropagation()
            onRemind?.(id)
          }}
        >
          <Text>设置稍后提醒</Text>
        </View>
        <View
          className={styles.btnOutlineAccent}
          onClick={(e) => {
            e.stopPropagation()
            onReactivate?.(id)
          }}
        >
          <Text>重新激活</Text>
        </View>
      </View>
    </View>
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
    <View
      className={cn(styles.simpleCard, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      <View className={styles.simpleRow}>
        {avatar ? <Image src={avatar} className={styles.simpleAvatar} mode="aspectFill" /> : null}
        <View className={styles.simpleBody}>
          <Text className={styles.identityText}>
            <Text className={styles.simpleName}>{name}</Text>
            {meta ? (
              <>
                {'\n'}
                <Text className={styles.simpleMeta}>{meta}</Text>
              </>
            ) : null}
          </Text>
          {statusLabel ? <Text className={styles.simpleStatus}>{statusLabel}</Text> : null}
        </View>
      </View>
      {(nextAction || dueAt) ? (
        <View className={styles.simpleNext}>
          {nextAction ? <Text>下一步：{nextAction}</Text> : null}
          {dueAt ? <Text className={styles.simpleDue}>{dueAt}</Text> : null}
        </View>
      ) : null}
    </View>
  )
}
