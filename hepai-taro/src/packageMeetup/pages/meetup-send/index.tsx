import { View, Text, Image, ScrollView } from '@tarojs/components'
import { useEffect, useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { EmptyState } from '../../../components/ui/EmptyState'
import { assets } from '../../../constants/assets'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import { getUserById } from '../../../store/selectors'
import { goInbox, navigateBack } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import { showMeetupActionToast } from '../../../utils/meetupToast'
import styles from './index.module.scss'

const BASE_TIME_SLOTS = [
  { id: '1', label: '14:00-14:15', disabled: false },
  { id: '2', label: '14:30-14:45', disabled: false },
  { id: '3', label: '15:00-15:15', disabled: false },
  { id: '4', label: '15:30-15:45', disabled: false },
  { id: '5', label: '16:00 已满', disabled: true },
] as const

const MORE_TIME_SLOTS = [
  { id: '6', label: '16:30-16:45', disabled: false },
  { id: '7', label: '17:00-17:15', disabled: false },
  { id: '8', label: '17:30-17:45', disabled: false },
  { id: '9', label: '18:00 已满', disabled: true },
  { id: '10', label: '18:30-18:45', disabled: false },
] as const

export default function MeetupSendPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const { createMeetupCard, canCreateMeetup } = useAppActions()
  const user = getUserById(state, id)
  const meetingPoints = state.meetingPoints
  const [selectedPoint, setSelectedPoint] = useState(meetingPoints[0]?.id ?? '')
  const [selectedTime, setSelectedTime] = useState('3')
  const [showMoreTimes, setShowMoreTimes] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (id) console.log('[meetup-send] targetUserId:', id)
  }, [id])

  useEffect(() => {
    if (!meetingPoints.length) return
    if (!meetingPoints.some((p) => p.id === selectedPoint)) {
      setSelectedPoint(meetingPoints[0].id)
    }
  }, [meetingPoints, selectedPoint])

  const visibleTimeSlots = showMoreTimes
    ? [...BASE_TIME_SLOTS, ...MORE_TIME_SLOTS]
    : BASE_TIME_SLOTS

  const handleSend = async () => {
    if (!user || sending) return
    if (!canCreateMeetup()) {
      showToast('今日约见卡额度已用完')
      return
    }
    const point = meetingPoints.find((p) => p.id === selectedPoint)
    const timeSlot = visibleTimeSlots.find((s) => s.id === selectedTime)
    if (!timeSlot || timeSlot.disabled) {
      showToast('请选择可用时段')
      return
    }
    if (!selectedPoint) {
      showToast('会合点加载中，请稍候')
      return
    }
    setSending(true)
    console.log('[meetup-send] targetUserId:', user.id)
    try {
      const res = await createMeetupCard(user.id, {
        time: timeSlot.label,
        pointId: selectedPoint,
        point: point?.name ?? 'A区 咖啡吧',
      })
      if (!res.success) {
        if (res.code === 'TARGET_USER_NOT_FOUND') {
          console.error('[meetup-send] targetUserId:', user.id, res)
          showToast('对方用户不存在')
        } else {
          showToast(res.error ?? '发送约见失败，请稍后重试')
        }
        return
      }
      const navigated = await goInbox()
      if (!navigated) {
        showToast('约见卡已发送，请从底部进入收件箱')
      }
    } catch {
      showToast('发送约见失败，请稍后重试')
    } finally {
      setSending(false)
    }
  }

  if (!user) {
    return (
      <PageShell showHeader headerProps={{ title: '发送约见卡', showBack: true }}>
        <View className={styles.page}>
          <EmptyState title="用户不存在" description="返回匹配页继续浏览" />
          <View className={styles.sendBtn} onClick={() => navigateBack()}>
            <Text>返回匹配</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  const matchScore = user.matchScore ?? 94
  const primaryDemand = user.demand?.[0] ?? '交互设计专家'
  const primarySupply = user.supply?.[0] ?? 'AGI 产品化经验'

  return (
    <PageShell
      bare
      showHeader
      showTabBar={false}
      headerProps={{
        title: '发送约见卡',
        showBack: true,
        showScan: false,
        showBell: false,
      }}
      className={styles.page}
    >
      <View className={styles.main}>
        <View className={styles.profileCard}>
          <View className={styles.profileRow}>
            <View className={styles.avatarWrap}>
              <Image src={user.avatar || assets.avatars.aliceChen} className={styles.avatar} mode="aspectFill" />
              <View className={styles.verifiedBadge}>
                <Image src={assets.meetupSend.verifiedBadge} mode="aspectFit" />
              </View>
            </View>
            <View className={styles.profileInfo}>
              <View className={styles.nameRow}>
                <View className={styles.identityBlock}>
                  <View className={styles.nameLine}>
                    <Text className={styles.name}>{user.name}</Text>
                  </View>
                  <Text className={styles.role}>
                    {user.title} @ {user.company}
                  </Text>
                </View>
                <View className={styles.matchBadge}>
                  <Text className={styles.matchPct}>{matchScore}%</Text>
                  <Text className={styles.matchLabel}>AI{'\n'}匹配</Text>
                </View>
              </View>
              <View className={styles.needTags}>
                <Text className={styles.needTag}>需求：{primaryDemand}</Text>
                <Text className={styles.supplyTag}>供给：{primarySupply}</Text>
              </View>
            </View>
          </View>
        </View>

        <View className={styles.section}>
          <View className={styles.sectionHead}>
            <Image src={assets.meetupSend.locationIcon} className={styles.sectionIcon} mode="aspectFit" />
            <Text className={styles.sectionTitle}>选择官方会合点</Text>
          </View>
          <ScrollView scrollX className={styles.pointScroll} enableFlex>
            {meetingPoints.map((point, i) => {
              const selected = selectedPoint === point.id
              const icons = [
                assets.meetupSend.pointCoffee,
                assets.meetupSend.pointSalon,
                assets.meetupSend.pointDesk,
              ]
              return (
                <View
                  key={point.id}
                  className={[styles.pointCard, selected ? styles.pointCardSelected : ''].join(' ')}
                  onClick={() => setSelectedPoint(point.id)}
                >
                  {selected && (
                    <View className={styles.pointCheck}>
                      <Image src={assets.meetupSend.checkIcon} mode="aspectFit" />
                    </View>
                  )}
                  <View className={[styles.pointIconWrap, selected ? '' : styles.pointIconMuted].join(' ')}>
                    <Image src={icons[i] ?? icons[0]} mode="aspectFit" />
                  </View>
                  <Text className={styles.pointName}>{point.name}</Text>
                  <View className={styles.pointDist}>
                    <Image src={assets.meetupSend.walkIcon} mode="aspectFit" />
                    <Text>距您约 {point.walkMinutes} 分钟</Text>
                  </View>
                </View>
              )
            })}
          </ScrollView>
          <View className={styles.mapPreview}>
            <View className={styles.mapPill}>
              <Image src={assets.meetupSend.compassIcon} mode="aspectFit" />
              <Text>当前位置至 A区咖啡吧</Text>
            </View>
          </View>
        </View>

        <View className={styles.section}>
          <View className={styles.timeHead}>
            <View className={styles.sectionHead}>
              <Image src={assets.meetupSend.clockIcon} className={styles.sectionIcon20} mode="aspectFit" />
              <Text className={styles.sectionTitle}>期望时间</Text>
            </View>
            <Text className={styles.dateChip}>今天, 10月24日</Text>
          </View>
          <View className={styles.timeGrid}>
            {visibleTimeSlots.map((slot) => (
              <View
                key={slot.id}
                className={[
                  styles.timeSlot,
                  slot.disabled ? styles.timeSlotDisabled : '',
                  selectedTime === slot.id ? styles.timeSlotSelected : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => !slot.disabled && setSelectedTime(slot.id)}
              >
                <Text>{slot.label}</Text>
              </View>
            ))}
            {!showMoreTimes && (
              <View className={styles.timeSlot} onClick={() => setShowMoreTimes(true)}>
                <Image src={assets.meetupSend.moreIcon} className={styles.moreDots} mode="aspectFit" />
                <Text>更多</Text>
              </View>
            )}
          </View>
          <View className={styles.infoCard}>
            <Image src={assets.meetupSend.infoIcon} className={styles.infoIcon} mode="aspectFit" />
            <Text className={styles.infoText}>
              建议会面时间控制在15分钟内。确认后，系统将为您生成专属的 IXDC 约见验证码。
            </Text>
          </View>
        </View>
      </View>

      <View style={{ position: 'fixed', bottom: 0, left: 0, right: 0, padding: '20px', zIndex: 90 }}>
        <View className={styles.sendBtn} onClick={() => void handleSend()}>
          <Image src={assets.meetupSend.sendIcon} mode="aspectFit" />
          <Text>{sending ? '发送中…' : '发送约见卡'}</Text>
        </View>
      </View>
    </PageShell>
  )
}
