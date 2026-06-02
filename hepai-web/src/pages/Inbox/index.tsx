import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MeetupManageSheet } from '../../components/business/MeetupManageSheet'
import { PageShell } from '../../components/layout/PageShell'
import { EmptyState } from '../../components/ui/EmptyState'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { MEETUP_STATUS } from '../../constants/status'
import { useAppActions } from '../../hooks/useAppActions'
import { useHorizontalScroll } from '../../hooks/useHorizontalScroll'
import { useAppStore } from '../../store/appStore'
import { getMeetupsInbox } from '../../store/selectors'
import { formatMatchScore } from '../../utils/helpers'
import styles from './Inbox.module.css'

type DirectionTab = 'received' | 'sent'
type StatusFilter = 'pending' | 'accepted' | 'rejected' | 'expired' | 'cancelled'

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'pending', label: '待确认' },
  { key: 'accepted', label: '已同意' },
  { key: 'rejected', label: '已拒绝' },
  { key: 'expired', label: '已过期' },
  { key: 'cancelled', label: '已取消' },
]

const INBOX_UI_KEY = 'hepai-inbox-ui'

function loadInboxUi(): { direction: DirectionTab; statusFilter: StatusFilter } {
  try {
    const raw = sessionStorage.getItem(INBOX_UI_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as { direction?: DirectionTab; statusFilter?: StatusFilter }
      return {
        direction: parsed.direction === 'sent' ? 'sent' : 'received',
        statusFilter:
          STATUS_FILTERS.some((f) => f.key === parsed.statusFilter) && parsed.statusFilter
            ? parsed.statusFilter
            : 'pending',
      }
    }
  } catch {
    // ignore
  }
  return { direction: 'received', statusFilter: 'pending' }
}

function stopCardNav(e: React.MouseEvent) {
  e.stopPropagation()
}

export default function InboxPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { acceptMeetup, rejectMeetup, rescheduleMeetup, cancelMeetup } = useAppActions()
  const [direction, setDirection] = useState<DirectionTab>(() => loadInboxUi().direction)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => loadInboxUi().statusFilter)
  const [manageOpen, setManageOpen] = useState(false)
  const [manageMeetupId, setManageMeetupId] = useState<string | null>(null)
  const { ref: filtersRef, scrollProps: filtersScrollProps } = useHorizontalScroll<HTMLDivElement>()

  const allMeetups = getMeetupsInbox(state).filter((m) => m.direction === direction)

  const pendingCount = useMemo(
    () =>
      getMeetupsInbox(state).filter(
        (m) => m.direction === 'received' && m.status === MEETUP_STATUS.PENDING,
      ).length,
    [state.meetups],
  )

  useEffect(() => {
    sessionStorage.setItem(INBOX_UI_KEY, JSON.stringify({ direction, statusFilter }))
  }, [direction, statusFilter])

  const meetups = useMemo(() => {
    if (statusFilter === 'pending') {
      return allMeetups.filter(
        (m) => m.status === MEETUP_STATUS.PENDING || m.status === MEETUP_STATUS.RESCHEDULED,
      )
    }
    if (statusFilter === 'accepted') {
      return allMeetups.filter(
        (m) =>
          m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING,
      )
    }
    return allMeetups.filter((m) => m.status === statusFilter)
  }, [allMeetups, statusFilter])

  const emptyCopy = useMemo(() => {
    if (statusFilter === 'pending') {
      return { title: '还没有新的约见请求', description: '待确认的约见会显示在这里' }
    }
    if (statusFilter === 'accepted') {
      return { title: '暂无已同意的约见', description: '同意见面后会出现在这里' }
    }
    return { title: '暂无相关约见', description: '切换其他状态查看' }
  }, [statusFilter])

  const manageMeetup = useMemo(
    () => (manageMeetupId ? getMeetupsInbox(state).find((m) => m.id === manageMeetupId) : null),
    [manageMeetupId, state.meetups],
  )

  const openDetail = (meetupId: string) => navigate(`/meetup/${meetupId}`)

  const openFindMode = (meetupId: string) => navigate(`/meetup/${meetupId}/find`)

  const handleAccept = async (meetupId: string) => {
    const res = await acceptMeetup(meetupId)
    if (!res.success) {
      toast.show(res.error ?? '操作失败')
      return
    }
    toast.show('已同意见面')
    setStatusFilter('accepted')
    navigate(`/meetup/${meetupId}`)
  }

  const handleWithdraw = async (meetupId: string) => {
    const res = await cancelMeetup(meetupId, '用户撤回')
    if (!res.success) {
      toast.show(res.error ?? '撤回失败')
      return
    }
    toast.show('已撤回约见')
  }

  const handleReject = async (meetupId: string) => {
    const res = await rejectMeetup(meetupId)
    if (!res.success) {
      toast.show(res.error ?? '操作失败')
      return
    }
    toast.show('已拒绝约见')
    navigate(`/meetup/${meetupId}/fail`)
  }

  const handleReschedule = async (payload: { delay: '15' | '30'; reason: string }) => {
    if (!manageMeetupId) return
    const meetup = getMeetupsInbox(state).find((m) => m.id === manageMeetupId)
    const delayMin = payload.delay === '15' ? 15 : 30
    const newTime = meetup?.time
      ? `${meetup.time.split('-')[0].trim()} +${delayMin}min`
      : `顺延 ${delayMin} 分钟`
    const res = await rescheduleMeetup(manageMeetupId, {
      time: newTime,
      reason: payload.reason,
    })
    if (!res.success) {
      toast.show(res.error ?? '改期失败')
      return
    }
    toast.show('约见时间已调整')
    setManageOpen(false)
  }

  const handleCancel = async (reason: string) => {
    if (!manageMeetupId) return
    const res = await cancelMeetup(manageMeetupId, reason)
    if (!res.success) {
      toast.show(res.error ?? '取消失败')
      return
    }
    toast.show('约见已取消')
    setManageOpen(false)
  }

  return (
    <PageShell
      showTabBar
      headerProps={{
        title: '和拍 Pro',
        onScan: () => navigate('/scan?type=card'),
        onBell: () => navigate('/followups'),
      }}
    >
      <div className={styles.page}>
        <div className={styles.titleBlock}>
          <h2 className={styles.pageTitle}>约见请求</h2>
          <div className={styles.segmented} role="tablist">
            <div
              className={styles.segmentedIndicator}
              style={{ transform: direction === 'received' ? 'translateX(0)' : 'translateX(100%)' }}
              aria-hidden
            />
            <button
              type="button"
              role="tab"
              aria-selected={direction === 'received'}
              className={`${styles.segmentedTab} ${direction === 'received' ? styles.segmentedTabActive : ''}`}
              onClick={() => setDirection('received')}
            >
              我收到的
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={direction === 'sent'}
              className={`${styles.segmentedTab} ${direction === 'sent' ? styles.segmentedTabActive : ''}`}
              onClick={() => setDirection('sent')}
            >
              我发出的
            </button>
          </div>
        </div>

        <div className={styles.filtersScroll}>
          <div
            ref={filtersRef}
            className={styles.filters}
            role="tablist"
            aria-label="约见状态筛选"
            {...filtersScrollProps}
          >
            {STATUS_FILTERS.map((f) => {
              const countLabel =
                f.key === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === f.key}
                  className={`${styles.filterPill} ${statusFilter === f.key ? styles.filterPillActive : ''}`}
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                  {countLabel}
                </button>
              )
            })}
          </div>
        </div>

        <div className={styles.list}>
          {meetups.length === 0 && (
            <div className={styles.emptyWrap}>
              <EmptyState title={emptyCopy.title} description={emptyCopy.description} />
            </div>
          )}
          {meetups.map((m) => {
            const peer = m.peer
            const isPending = m.status === MEETUP_STATUS.PENDING
            const isRescheduled = m.status === MEETUP_STATUS.RESCHEDULED
            const quote =
              peer?.reason ??
              '希望探讨关于下一代设计系统的组件库构建经验。'

            return (
              <article
                key={m.id}
                className={styles.card}
                onClick={() => openDetail(m.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') openDetail(m.id)
                }}
                role="button"
                tabIndex={0}
              >
                <div className={styles.statusBadge}>
                  <span className={styles.statusDot} aria-hidden />
                  {m.statusLabel}
                </div>

                <div className={styles.cardHead}>
                  <div className={styles.avatarWrap}>
                    <img
                      src={peer?.avatar ?? assets.avatars.aliceChen}
                      alt={m.targetName}
                      className={styles.avatar}
                    />
                  </div>
                  <div className={styles.cardIdentity}>
                    <h3 className={styles.cardName}>{m.targetName}</h3>
                    {peer && (
                      <p className={styles.cardRole}>
                        {peer.title} @ {peer.company}
                      </p>
                    )}
                    {peer?.demand?.[0] && (
                      <div className={styles.tagRow}>
                        <span className={styles.tagDemand}>需求: {peer.demand[0]}</span>
                      </div>
                    )}
                  </div>
                </div>

                {peer && (
                  <div className={styles.matchBox}>
                    <FigmaIcon src={assets.inbox.iconStarMatch} width={14} height={14} className={styles.matchIcon} />
                    <span className={styles.matchLabel}>AI 匹配建议</span>
                    <span className={styles.matchScore}>{formatMatchScore(peer.matchScore)}</span>
                  </div>
                )}

                <div className={styles.details}>
                  <div className={styles.detailRow}>
                    <FigmaIcon src={assets.inbox.iconQuote} width={16} height={16} className={styles.detailIconQuote} />
                    <p className={styles.detailQuote}>&ldquo;{quote}&rdquo;</p>
                  </div>
                  {m.time && (
                    <div className={styles.detailRow}>
                      <FigmaIcon src={assets.inbox.iconClock} width={15} height={15} className={styles.detailIcon} />
                      <p className={styles.detailText}>{m.time}</p>
                    </div>
                  )}
                  {m.point && (
                    <div className={styles.detailRow}>
                      <FigmaIcon src={assets.inbox.iconLocation} width={12} height={15} className={styles.detailIconPin} />
                      <p className={styles.detailText}>{m.point}</p>
                    </div>
                  )}
                </div>

                {(isPending || isRescheduled) && direction === 'received' && (
                  <div className={styles.actions}>
                    <p className={styles.countdown}>倒计时: 02:14:59</p>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={(e) => {
                        stopCardNav(e)
                        handleAccept(m.id)
                      }}
                    >
                      同意见面
                    </button>
                    <div className={styles.btnRow}>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          setManageMeetupId(m.id)
                          setManageOpen(true)
                        }}
                      >
                        换个时间
                      </button>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          handleReject(m.id)
                        }}
                      >
                        暂时拒绝
                      </button>
                    </div>
                  </div>
                )}

                {(isPending || isRescheduled) && direction === 'sent' && (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={(e) => {
                        stopCardNav(e)
                        openDetail(m.id)
                      }}
                    >
                      查看状态
                    </button>
                    <div className={styles.btnRow}>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          setManageMeetupId(m.id)
                          setManageOpen(true)
                        }}
                      >
                        修改时间
                      </button>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          handleWithdraw(m.id)
                        }}
                      >
                        撤回
                      </button>
                    </div>
                  </div>
                )}

                {(m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING) && (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      onClick={(e) => {
                        stopCardNav(e)
                        openDetail(m.id)
                      }}
                    >
                      查看详情
                    </button>
                    <button
                      type="button"
                      className={styles.btnSecondaryFull}
                      onClick={(e) => {
                        stopCardNav(e)
                        openFindMode(m.id)
                      }}
                    >
                      进入找人模式
                    </button>
                  </div>
                )}

                {(m.status === MEETUP_STATUS.REJECTED ||
                  m.status === MEETUP_STATUS.CANCELLED ||
                  m.status === MEETUP_STATUS.EXPIRED) && (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.btnSecondaryFull}
                      onClick={(e) => {
                        stopCardNav(e)
                        openDetail(m.id)
                      }}
                    >
                      查看详情
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>

      <MeetupManageSheet
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        peerName={manageMeetup?.targetName}
        peerCompany={
          manageMeetup?.peer
            ? `${manageMeetup.peer.company} | ${manageMeetup.peer.title}`
            : undefined
        }
        peerAvatar={manageMeetup?.peer?.avatar}
        onConfirmReschedule={handleReschedule}
        onCancel={handleCancel}
      />
    </PageShell>
  )
}
