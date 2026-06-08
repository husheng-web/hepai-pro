import { View, Text, Image } from '@tarojs/components'
import { useEffect, useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { EmptyState } from '../../../components/ui/EmptyState'
import { FigmaIcon } from '../../../components/ui/FigmaIcon'
import { SimpleSheet } from '../../../components/ui/SimpleSheet/SimpleSheet'
import { assets } from '../../../constants/assets'
import { canEnterFinding } from '../../../constants/status'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import { getMeetupById } from '../../../store/selectors'
import { formatMatchScore } from '../../../utils/helpers'
import { safeText } from '../../../utils/safeDisplay'
import { navigateBack, navigateTo } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import { showMeetupActionToast } from '../../../utils/meetupToast'
import styles from './index.module.scss'

const RESCHEDULE_REASONS = ['会议拖延', '会场太远', '其他原因'] as const
const CANCEL_REASONS = ['临时有事', '已离场'] as const

function parseTimeDisplay(time: string) {
  const match = time.match(/(\d{1,2}:\d{2})/)
  return match?.[1] ?? '14:30'
}

export default function MeetupDetailPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const { rescheduleMeetup, cancelMeetup, getIcebreakers, setOpeningTopic, startFinding } =
    useAppActions()
  const [manageOpen, setManageOpen] = useState(false)
  const [topics, setTopics] = useState<string[]>([])
  const [delay, setDelay] = useState<'15' | '30'>('15')
  const [rescheduleReason, setRescheduleReason] = useState<string>(RESCHEDULE_REASONS[0])
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0])
  const meetup = getMeetupById(state, id)

  useEffect(() => {
    if (!meetup?.peerId) return
    void getIcebreakers(meetup.peerId).then((res) => {
      if (res.success && res.data.topics.length) {
        setTopics(res.data.topics.slice(0, 2))
      }
    })
  }, [meetup?.peerId, getIcebreakers])

  const handleReschedule = async () => {
    const delayMin = delay === '15' ? 15 : 30
    const newTime = meetup?.time
      ? `${meetup.time.split('-')[0].trim()} +${delayMin}min`
      : `顺延 ${delayMin} 分钟`
    const res = await rescheduleMeetup(id, { time: newTime, reason: rescheduleReason })
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    showMeetupActionToast(res, '约见时间已调整')
    setManageOpen(false)
  }

  const handleCancel = async () => {
    const res = await cancelMeetup(id, cancelReason)
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    showToast('约见已取消')
    setManageOpen(false)
  }

  const handleEnterFindMode = async () => {
    if (!meetup) return
    if (!canEnterFinding(meetup.status)) {
      showToast('当前约见状态无法进入找人模式')
      return
    }
    const res = await startFinding(id)
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    navigateTo(`/packageMeetup/pages/find-mode/index?id=${id}`)
  }

  const handleSetOpeningTopic = async (topic: string) => {
    const res = await setOpeningTopic(id, topic)
    if (!res.success) {
      showToast(res.error ?? '状态更新失败，请稍后重试')
      return
    }
    showToast('已设为开场话题')
  }

  if (!meetup) {
    return (
      <PageShell
        theme="dark"
        headerProps={{ title: '约见详情', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <EmptyState title="约见不存在" description="返回收件箱查看其他约见" />
          <View className={styles.quickMsg} onClick={() => navigateBack()}>
            <Text>返回收件箱</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  const peer = meetup.peer
  const timeMain = parseTimeDisplay(meetup.time)
  const openingTopic = meetup.openingTopic

  return (
    <PageShell
      theme="dark"
      contentClassName={styles.shellContent}
      headerProps={{ title: '约见详情', variant: 'dark', showBack: true, showScan: false, showBell: false }}
    >
      <View className={styles.page}>
        <View className={styles.statusHero}>
          <View className={styles.statusIconWrap}>
            <View className={styles.statusIconGlow} />
            <FigmaIcon src={assets.meetupDetail.iconCheck} width={32} height={32} className={styles.statusIcon} />
          </View>
          <Text className={styles.statusTitle}>约见已确认</Text>
          <Text className={styles.statusSub}>对方已接受您的邀请</Text>
        </View>

        <View className={styles.profileCard}>
          <View className={styles.profileGlow} />
          <View className={styles.profileRow}>
            <View className={styles.avatarWrap}>
              <Image
                src={peer?.avatar ?? assets.avatars.aliceChen}
                className={styles.avatar}
                mode="aspectFill"
              />
              <View className={styles.avatarOnline} />
            </View>
            <View className={styles.profileInfo}>
              <View className={styles.profileTop}>
                <Text className={styles.profileName}>{safeText(meetup.targetName, '对方')}</Text>
                {peer ? (
                  <Text className={styles.matchBadge}>匹配度 {formatMatchScore(peer.matchScore)}</Text>
                ) : null}
              </View>
              {peer ? (
                <Text className={styles.profileRole}>{peer.title} @ {peer.company}</Text>
              ) : null}
            </View>
          </View>
          {peer?.outfitDesc ? (
            <View className={styles.outfitRow}>
              <FigmaIcon src={assets.meetupDetail.iconHanger} width={16} height={16} className={styles.outfitIcon} />
              <Text className={styles.outfitText}>今日穿着：{peer.outfitDesc}</Text>
            </View>
          ) : null}
        </View>

        <View className={styles.infoCard}>
          <View className={styles.timeRow}>
            <View className={styles.infoLeft}>
              <View className={styles.infoIconCircle}>
                <FigmaIcon src={assets.meetupDetail.iconClock} width={18} height={18} />
              </View>
              <View>
                <Text className={styles.infoLabel}>时间</Text>
                <Text className={styles.infoValue}>{meetup.time || timeMain}</Text>
              </View>
            </View>
            <View className={styles.countdownBlock}>
              <Text className={styles.infoLabel}>倒计时</Text>
              <Text className={styles.countdownValue}>15:00</Text>
            </View>
          </View>

          <View className={styles.locationRow}>
            <View className={styles.infoIconCircle}>
              <FigmaIcon src={assets.meetupDetail.iconPin} width={14} height={18} className={styles.pinIcon} />
            </View>
            <View>
              <Text className={styles.infoLabel}>地点</Text>
              <Text className={styles.locationValue}>{safeText(meetup.point, '会合点待确认')}</Text>
              <View className={styles.walkRow}>
                <FigmaIcon src={assets.meetupDetail.iconWalk} width={12} height={14} className={styles.walkIcon} />
                <Text>预计步行 3 分钟</Text>
              </View>
            </View>
          </View>
        </View>

        <View className={styles.statusGrid}>
          <View className={`${styles.statusCard} ${styles.statusCardActive}`}>
            <View className={styles.statusCardIconAccent}>
              <FigmaIcon src={assets.meetupDetail.iconPerson} width={20} height={20} />
            </View>
            <Text className={styles.statusCardWho}>我</Text>
            <Text className={styles.statusCardState}>已到达</Text>
          </View>
          <View className={styles.statusCard}>
            <View className={styles.statusCardIconMuted}>
              <FigmaIcon src={assets.meetupDetail.iconWalkGray} width={20} height={20} />
            </View>
            <Text className={styles.statusCardWhoMuted}>{safeText(meetup.targetName, '对方')}</Text>
            <Text className={styles.statusCardState}>出发中...</Text>
          </View>
        </View>

        <View className={styles.iceSection}>
          <View className={styles.iceHead}>
            <FigmaIcon src={assets.meetupDetail.iconAi} width={20} height={20} className={styles.iceIcon} />
            <Text className={styles.iceTitle}>AI 破冰话题</Text>
          </View>
          {openingTopic ? (
            <View className={styles.openingTopicBanner}>
              <FigmaIcon src={assets.meetupDetail.iconBubble} width={14} height={14} />
              <Text>开场话题：{openingTopic}</Text>
            </View>
          ) : null}
          <View className={styles.iceList}>
            {topics.map((topic) => {
              const selected = openingTopic === topic
              return (
                <View key={topic} className={`${styles.iceCard} ${selected ? styles.iceCardSelected : ''}`}>
                  <Text className={styles.iceQuote}>&ldquo;{topic}&rdquo;</Text>
                  <View
                    className={`${styles.iceAction} ${selected ? styles.iceActionSelected : ''}`}
                    onClick={() => void handleSetOpeningTopic(topic)}
                  >
                    <FigmaIcon src={assets.meetupDetail.iconBubble} width={14} height={14} />
                    <Text>{selected ? '已设为开场话题' : '设为开场话题'}</Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>
      </View>

      <View className={styles.bottomBar}>
        <View className={styles.quickMsg} onClick={() => setManageOpen(true)}>
          <FigmaIcon src={assets.meetupDetail.iconMessage} width={20} height={20} />
          <Text>管理约见</Text>
        </View>
        <View className={styles.findBtn} onClick={handleEnterFindMode}>
          <FigmaIcon src={assets.meetupDetail.iconRadar} width={20} height={20} />
          <Text>进入找人模式</Text>
        </View>
      </View>

      <SimpleSheet open={manageOpen} title="管理您的约见" onClose={() => setManageOpen(false)}>
        <Text className={styles.statusSub}>{meetup.targetName}</Text>
        <View style={{ marginTop: '12px' }}>
          <Text className={styles.infoLabel}>快捷顺延</Text>
          <View className={styles.statusGrid}>
            <View
              className={`${styles.statusCard} ${delay === '15' ? styles.statusCardActive : ''}`}
              onClick={() => setDelay('15')}
            >
              <Text>15分钟</Text>
            </View>
            <View
              className={`${styles.statusCard} ${delay === '30' ? styles.statusCardActive : ''}`}
              onClick={() => setDelay('30')}
            >
              <Text>30分钟</Text>
            </View>
          </View>
        </View>
        <View style={{ marginTop: '12px' }}>
          {RESCHEDULE_REASONS.map((r) => (
            <View
              key={r}
              className={styles.iceAction}
              onClick={() => setRescheduleReason(r)}
            >
              <Text>{r}{rescheduleReason === r ? ' ✓' : ''}</Text>
            </View>
          ))}
        </View>
        <View className={styles.findBtn} style={{ marginTop: '12px' }} onClick={() => void handleReschedule()}>
          <Text>确认调整</Text>
        </View>
        <View style={{ marginTop: '16px' }}>
          {CANCEL_REASONS.map((r) => (
            <View key={r} className={styles.iceAction} onClick={() => setCancelReason(r)}>
              <Text>{r}{cancelReason === r ? ' ✓' : ''}</Text>
            </View>
          ))}
        </View>
        <View className={styles.quickMsg} style={{ marginTop: '12px' }} onClick={() => void handleCancel()}>
          <Text>坚持取消</Text>
        </View>
      </SimpleSheet>
    </PageShell>
  )
}
