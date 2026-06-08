import { View, Text, Image, ScrollView } from '@tarojs/components'
import { useDidShow } from '@tarojs/taro'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { EmptyState } from '../../components/ui/EmptyState'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { SimpleSheet } from '../../components/ui/SimpleSheet/SimpleSheet'
import { assets } from '../../constants/assets'
import { canEnterFinding, MEETUP_STATUS } from '../../constants/status'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { INBOX_UI_SESSION_KEY } from '../../store/persistence'
import { getMeetupsInbox } from '../../store/selectors'
import { formatMatchScore } from '../../utils/helpers'
import { navigateTo } from '../../utils/navigation'
import { getStorageJson, setStorageJson } from '../../utils/storage'
import { showToast } from '../../utils/toast'
import { showMeetupActionToast } from '../../utils/meetupToast'
import styles from './index.module.scss'

type DirectionTab = 'received' | 'sent'
type StatusFilter = 'pending' | 'accepted' | 'rejected' | 'expired' | 'cancelled'

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'pending', label: '待确认' },
  { key: 'accepted', label: '已同意' },
  { key: 'rejected', label: '已拒绝' },
  { key: 'expired', label: '已过期' },
  { key: 'cancelled', label: '已取消' },
]

const RESCHEDULE_REASONS = ['会议拖延', '会场太远', '其他原因'] as const
const CANCEL_REASONS = ['临时有事', '已离场'] as const

function loadInboxUi(): { direction: DirectionTab; statusFilter: StatusFilter } {
  try {
    const parsed = getStorageJson<{ direction?: DirectionTab; statusFilter?: StatusFilter }>(
      INBOX_UI_SESSION_KEY,
    )
    if (parsed) {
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

export default function InboxPage() {
  const state = useAppStore()
  const { acceptMeetup, rejectMeetup, rescheduleMeetup, cancelMeetup, getMeetupInbox } = useAppActions()
  const [direction, setDirection] = useState<DirectionTab>(() => loadInboxUi().direction)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => loadInboxUi().statusFilter)
  const [manageOpen, setManageOpen] = useState(false)
  const [manageMeetupId, setManageMeetupId] = useState<string | null>(null)
  const [delay, setDelay] = useState<'15' | '30'>('15')
  const [rescheduleReason, setRescheduleReason] = useState<string>(RESCHEDULE_REASONS[0])
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0])
  const refreshRef = useRef(false)

  useDidShow(() => {
    if (refreshRef.current) return
    refreshRef.current = true
    console.log('[inbox] refresh on show')
    getMeetupInbox({ syncToStore: true, replaceMeetups: true }).catch((e) => {
      console.warn('[inbox] refresh failed', e?.message)
    })
  })

  const allMeetups = getMeetupsInbox(state).filter((m) => m.direction === direction)

  const pendingCount = useMemo(
    () =>
      getMeetupsInbox(state).filter(
        (m) => m.direction === 'received' && m.status === MEETUP_STATUS.PENDING,
      ).length,
    [state.meetups],
  )

  useEffect(() => {
    setStorageJson(INBOX_UI_SESSION_KEY, { direction, statusFilter })
  }, [direction, statusFilter])

  const meetups = useMemo(() => {
    if (statusFilter === 'pending') {
      return allMeetups.filter(
        (m) => m.status === MEETUP_STATUS.PENDING || m.status === MEETUP_STATUS.RESCHEDULED,
      )
    }
    if (statusFilter === 'accepted') {
      return allMeetups.filter(
        (m) => m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING,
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

  const openDetail = (meetupId: string) => {
    navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${meetupId}`)
  }

  const openFindMode = (meetupId: string) => {
    const m = getMeetupsInbox(state).find((x) => x.id === meetupId)
    if (!m || !canEnterFinding(m.status)) {
      showToast('当前约见状态无法进入找人模式')
      return
    }
    navigateTo(`/packageMeetup/pages/find-mode/index?id=${meetupId}`)
  }

  const handleAccept = async (meetupId: string) => {
    console.log('[inbox] accept meetupId', meetupId)
    const m = getMeetupsInbox(state).find((x) => x.id === meetupId)
    console.log('[inbox] meetup status before accept', m?.status)
    const res = await acceptMeetup(meetupId)
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    console.log('[inbox] accept result status', res.data?.status)
    showMeetupActionToast(res, '已同意见面')
    setStatusFilter('accepted')
    navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${meetupId}`)
    console.log('[inbox] refresh inbox after accept')
    getMeetupInbox({ syncToStore: true, replaceMeetups: true }).catch(() => {})
  }

  const handleWithdraw = async (meetupId: string) => {
    const res = await cancelMeetup(meetupId, '用户撤回')
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    showToast('已撤回约见')
  }

  const handleReject = async (meetupId: string) => {
    const res = await rejectMeetup(meetupId)
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    showMeetupActionToast(res, '已拒绝约见')
    openDetail(meetupId)
  }

  const handleReschedule = async () => {
    if (!manageMeetupId) return
    const meetup = getMeetupsInbox(state).find((m) => m.id === manageMeetupId)
    const delayMin = delay === '15' ? 15 : 30
    const newTime = meetup?.time
      ? `${meetup.time.split('-')[0].trim()} +${delayMin}min`
      : `顺延 ${delayMin} 分钟`
    const res = await rescheduleMeetup(manageMeetupId, {
      time: newTime,
      reason: rescheduleReason,
    })
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    showToast('约见时间已调整')
    setManageOpen(false)
  }

  const handleCancel = async () => {
    if (!manageMeetupId) return
    const res = await cancelMeetup(manageMeetupId, cancelReason)
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    showToast('约见已取消')
    setManageOpen(false)
  }

  const stopCardNav = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
  }

  return (
    <PageShell
      showTabBar
      tabKey="meetup"
      headerProps={{
        title: '和拍 Pro',
        showBell: false,
        onScan: () => navigateTo('/pages/scan/index'),
      }}
    >
      <View className={styles.page}>
        <View className={styles.titleBlock}>
          <Text className={styles.pageTitle}>约见请求</Text>
          <View className={styles.segmented}>
            <View
              className={styles.segmentedIndicator}
              style={{ transform: direction === 'received' ? 'translateX(0)' : 'translateX(100%)' }}
            />
            <View
              className={`${styles.segmentedTab} ${direction === 'received' ? styles.segmentedTabActive : ''}`}
              onClick={() => setDirection('received')}
            >
              <Text>我收到的</Text>
            </View>
            <View
              className={`${styles.segmentedTab} ${direction === 'sent' ? styles.segmentedTabActive : ''}`}
              onClick={() => setDirection('sent')}
            >
              <Text>我发出的</Text>
            </View>
          </View>
        </View>

        <ScrollView scrollX className={styles.filtersScroll} enableFlex showScrollbar={false}>
          <View className={styles.filters}>
            {STATUS_FILTERS.map((f) => {
              const countLabel = f.key === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''
              return (
                <View
                  key={f.key}
                  className={`${styles.filterPill} ${statusFilter === f.key ? styles.filterPillActive : ''}`}
                  onClick={() => setStatusFilter(f.key)}
                >
                  <Text>{f.label}{countLabel}</Text>
                </View>
              )
            })}
          </View>
        </ScrollView>

        <View className={styles.list}>
          {meetups.length === 0 && (
            <View className={styles.emptyWrap}>
              <EmptyState title={emptyCopy.title} description={emptyCopy.description} />
            </View>
          )}
          {meetups.map((m) => {
            const peer = m.peer
            const isPending = m.status === MEETUP_STATUS.PENDING
            const isRescheduled = m.status === MEETUP_STATUS.RESCHEDULED
            const quote = peer?.reason ?? '希望探讨关于下一代设计系统的组件库构建经验。'

            return (
              <View key={m.id} className={styles.card} onClick={() => openDetail(m.id)}>
                <View className={styles.statusBadge}>
                  <View className={styles.statusDot} />
                  <Text>{m.statusLabel}</Text>
                </View>

                <View className={styles.cardHead}>
                  <View className={styles.avatarWrap}>
                    <Image
                      src={peer?.avatar ?? assets.avatars.aliceChen}
                      className={styles.avatar}
                      mode="aspectFill"
                    />
                  </View>
                  <View className={styles.cardIdentity}>
                    <View className={styles.cardNameLine}>
                      <Text className={styles.cardName}>{m.targetName}</Text>
                    </View>
                    {peer ? (
                      <View className={styles.cardRoleLine}>
                        <Text className={styles.cardRole}>
                          {peer.title} @ {peer.company}
                        </Text>
                      </View>
                    ) : null}
                    {peer?.demand?.[0] ? (
                      <View className={styles.tagRow}>
                        <Text className={styles.tagDemand}>需求: {peer.demand[0]}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {peer ? (
                  <View className={styles.matchBox}>
                    <FigmaIcon src={assets.inbox.iconStarMatch} width={14} height={14} className={styles.matchIcon} />
                    <Text className={styles.matchLabel}>AI 匹配建议</Text>
                    <Text className={styles.matchScore}>{formatMatchScore(peer.matchScore)}</Text>
                  </View>
                ) : null}

                <View className={styles.details}>
                  <View className={styles.detailRow}>
                    <FigmaIcon src={assets.inbox.iconQuote} width={16} height={16} className={styles.detailIconQuote} />
                    <Text className={styles.detailQuote}>&ldquo;{quote}&rdquo;</Text>
                  </View>
                  {m.time ? (
                    <View className={styles.detailRow}>
                      <FigmaIcon src={assets.inbox.iconClock} width={15} height={15} className={styles.detailIcon} />
                      <Text className={styles.detailText}>{m.time}</Text>
                    </View>
                  ) : null}
                  {m.point ? (
                    <View className={styles.detailRow}>
                      <FigmaIcon src={assets.inbox.iconLocation} width={12} height={15} className={styles.detailIconPin} />
                      <Text className={styles.detailText}>{m.point}</Text>
                    </View>
                  ) : null}
                </View>

                {(isPending || isRescheduled) && direction === 'received' && (
                  <View className={styles.actions}>
                    <Text className={styles.countdown}>倒计时: 02:14:59</Text>
                    <View
                      className={styles.btnPrimary}
                      onClick={(e) => {
                        stopCardNav(e)
                        void handleAccept(m.id)
                      }}
                    >
                      <Text>同意见面</Text>
                    </View>
                    <View className={styles.btnRow}>
                      <View
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          setManageMeetupId(m.id)
                          setManageOpen(true)
                        }}
                      >
                        <Text>换个时间</Text>
                      </View>
                      <View
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          void handleReject(m.id)
                        }}
                      >
                        <Text>暂时拒绝</Text>
                      </View>
                    </View>
                  </View>
                )}

                {(isPending || isRescheduled) && direction === 'sent' && (
                  <View className={styles.actions}>
                    <View
                      className={styles.btnPrimary}
                      onClick={(e) => {
                        stopCardNav(e)
                        openDetail(m.id)
                      }}
                    >
                      <Text>查看状态</Text>
                    </View>
                    <View className={styles.btnRow}>
                      <View
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          setManageMeetupId(m.id)
                          setManageOpen(true)
                        }}
                      >
                        <Text>修改时间</Text>
                      </View>
                      <View
                        className={styles.btnSecondary}
                        onClick={(e) => {
                          stopCardNav(e)
                          void handleWithdraw(m.id)
                        }}
                      >
                        <Text>撤回</Text>
                      </View>
                    </View>
                  </View>
                )}

                {(m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING) && (
                  <View className={styles.actions}>
                    <View
                      className={styles.btnPrimary}
                      onClick={(e) => {
                        stopCardNav(e)
                        openDetail(m.id)
                      }}
                    >
                      <Text>查看详情</Text>
                    </View>
                    <View
                      className={styles.btnSecondaryFull}
                      onClick={(e) => {
                        stopCardNav(e)
                        openFindMode(m.id)
                      }}
                    >
                      <Text>进入找人模式</Text>
                    </View>
                  </View>
                )}

                {(m.status === MEETUP_STATUS.REJECTED ||
                  m.status === MEETUP_STATUS.CANCELLED ||
                  m.status === MEETUP_STATUS.EXPIRED) && (
                  <View className={styles.actions}>
                    <View
                      className={styles.btnSecondaryFull}
                      onClick={(e) => {
                        stopCardNav(e)
                        openDetail(m.id)
                      }}
                    >
                      <Text>查看详情</Text>
                    </View>
                  </View>
                )}
              </View>
            )
          })}
        </View>
      </View>

      <SimpleSheet open={manageOpen} title="管理您的约见" onClose={() => setManageOpen(false)}>
        <Text className={styles.detailText}>在快节奏的峰会中，随时灵活调整您的商务日程。</Text>
        {manageMeetup ? (
          <View style={{ marginTop: '12px' }}>
            <View className={styles.cardNameLine}>
              <Text className={styles.cardName}>{manageMeetup.targetName}</Text>
            </View>
            {manageMeetup.peer ? (
              <View className={styles.cardRoleLine}>
                <Text className={styles.cardRole}>
                  {manageMeetup.peer.title} @ {manageMeetup.peer.company}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={{ marginTop: '16px' }}>
          <Text className={styles.matchLabel}>快捷顺延选项</Text>
          <View className={styles.btnRow}>
            <View
              className={`${styles.filterPill} ${delay === '15' ? styles.filterPillActive : ''}`}
              onClick={() => setDelay('15')}
            >
              <Text>15分钟后</Text>
            </View>
            <View
              className={`${styles.filterPill} ${delay === '30' ? styles.filterPillActive : ''}`}
              onClick={() => setDelay('30')}
            >
              <Text>30分钟后</Text>
            </View>
          </View>
        </View>

        <View style={{ marginTop: '12px' }}>
          <Text className={styles.matchLabel}>改期原因</Text>
          <View className={styles.filtersScroll}>
            <ScrollView scrollX className={styles.filters} enableFlex>
              {RESCHEDULE_REASONS.map((r) => (
                <View
                  key={r}
                  className={`${styles.filterPill} ${rescheduleReason === r ? styles.filterPillActive : ''}`}
                  onClick={() => setRescheduleReason(r)}
                >
                  <Text>{r}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>

        <View className={styles.btnPrimary} style={{ marginTop: '16px' }} onClick={() => void handleReschedule()}>
          <Text>确认调整</Text>
        </View>

        <View style={{ marginTop: '20px' }}>
          <Text className={styles.matchLabel}>礼貌取消理由</Text>
          <View className={styles.btnRow}>
            {CANCEL_REASONS.map((r) => (
              <View
                key={r}
                className={`${styles.filterPill} ${cancelReason === r ? styles.filterPillActive : ''}`}
                onClick={() => setCancelReason(r)}
              >
                <Text>{r}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className={styles.btnRow} style={{ marginTop: '12px' }}>
          <View className={styles.btnSecondary} onClick={() => void handleCancel()}>
            <Text>坚持取消</Text>
          </View>
          <View className={styles.btnSecondary} onClick={() => setManageOpen(false)}>
            <Text>转为线上留言</Text>
          </View>
        </View>
      </SimpleSheet>
    </PageShell>
  )
}
