import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FixedBottomBar } from '../../components/layout/FixedBottomBar'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getUserById } from '../../store/selectors'
import styles from './MeetupSend.module.css'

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
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { createMeetupCard, canCreateMeetup } = useAppActions()
  const user = getUserById(state, id ?? 'u1')
  const meetingPoints = state.meetingPoints
  const [selectedPoint, setSelectedPoint] = useState(meetingPoints[0]?.id ?? 'mp1')
  const [selectedTime, setSelectedTime] = useState('3')
  const [showMoreTimes, setShowMoreTimes] = useState(false)

  const visibleTimeSlots = showMoreTimes
    ? [...BASE_TIME_SLOTS, ...MORE_TIME_SLOTS]
    : BASE_TIME_SLOTS

  const handleSend = async () => {
    if (!user) return
    if (!canCreateMeetup()) {
      navigate(`/quota-limit?userId=${user.id}`)
      return
    }
    const point = meetingPoints.find((p) => p.id === selectedPoint)
    const timeSlot = visibleTimeSlots.find((s) => s.id === selectedTime)
    const res = await createMeetupCard(user.id, {
      time: timeSlot?.label ?? '15:00 - 15:15',
      pointId: selectedPoint,
      point: point?.name ?? 'A区 咖啡吧',
    })
    if (!res.success) {
      toast.show(res.error ?? '发送失败')
      return
    }
    toast.show('约见卡已发送')
    navigate('/inbox')
  }

  if (!user) {
    return (
      <PageShell showHeader headerProps={{ title: '发送约见卡', showBack: true }}>
        <RouteFallback title="用户不存在" backTo="/match" backLabel="返回匹配" />
      </PageShell>
    )
  }

  const displayName = user.name === 'Alice Chen' ? 'Sarah Chen' : user.name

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
      <main className={styles.main}>
        {/* Profile card — 48:503 */}
        <section className={styles.profileCard}>
          <div className={styles.profileRow}>
            <div className={styles.avatarWrap}>
              <img src={user.avatar || assets.avatars.aliceChen} alt={displayName} className={styles.avatar} />
              <span className={styles.verifiedBadge}>
                <img src={assets.meetupSend.verifiedBadge} alt="" />
              </span>
            </div>
            <div className={styles.profileInfo}>
              <div className={styles.nameRow}>
                <div>
                  <h2 className={styles.name}>{displayName}</h2>
                  <p className={styles.role}>
                    Design Director @
                    <br />
                    TechVision
                  </p>
                </div>
                <div className={styles.matchBadge}>
                  <span className={styles.matchPct}>94%</span>
                  <span className={styles.matchLabel}>
                    AI
                    <br />
                    MATCH
                  </span>
                </div>
              </div>
              <div className={styles.needTags}>
                <span className={styles.needTag}>需求: 交互设计专家</span>
                <span className={styles.supplyTag}>供给: AGI 产品化经验</span>
              </div>
            </div>
          </div>
        </section>

        {/* Location — 48:529 */}
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <img src={assets.meetupSend.locationIcon} alt="" className={styles.sectionIcon} />
            <h3 className={styles.sectionTitle}>选择官方会合点</h3>
          </div>
          <div className={styles.pointScroll}>
            {meetingPoints.map((point, i) => {
              const selected = selectedPoint === point.id
              const icons = [
                assets.meetupSend.pointCoffee,
                assets.meetupSend.pointSalon,
                assets.meetupSend.pointDesk,
              ]
              return (
                <button
                  key={point.id}
                  type="button"
                  className={[styles.pointCard, selected ? styles.pointCardSelected : ''].join(' ')}
                  onClick={() => setSelectedPoint(point.id)}
                >
                  {selected && (
                    <span className={styles.pointCheck}>
                      <img src={assets.meetupSend.checkIcon} alt="" />
                    </span>
                  )}
                  <div className={[styles.pointIconWrap, selected ? '' : styles.pointIconMuted].join(' ')}>
                    <img src={icons[i] ?? icons[0]} alt="" />
                  </div>
                  <span className={styles.pointName}>{point.name}</span>
                  <span className={styles.pointDist}>
                    <img src={assets.meetupSend.walkIcon} alt="" />
                    距您约 {point.walkMinutes} 分钟
                  </span>
                </button>
              )
            })}
          </div>
          <div className={styles.mapPreview}>
            <div className={styles.mapPill}>
              <img src={assets.meetupSend.compassIcon} alt="" />
              当前位置至 A区咖啡吧
            </div>
          </div>
        </section>

        {/* Time — 48:579 */}
        <section className={styles.section}>
          <div className={styles.timeHead}>
            <div className={styles.sectionHead}>
              <img src={assets.meetupSend.clockIcon} alt="" className={styles.sectionIcon20} />
              <h3 className={styles.sectionTitle}>期望时间</h3>
            </div>
            <span className={styles.dateChip}>今天, 10月24日</span>
          </div>
          <div className={styles.timeGrid}>
            {visibleTimeSlots.map((slot) => (
              <button
                key={slot.id}
                type="button"
                disabled={slot.disabled}
                className={[
                  styles.timeSlot,
                  slot.disabled ? styles.timeSlotDisabled : '',
                  selectedTime === slot.id ? styles.timeSlotSelected : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => !slot.disabled && setSelectedTime(slot.id)}
              >
                {slot.label}
              </button>
            ))}
            {!showMoreTimes && (
              <button
                type="button"
                className={styles.timeSlot}
                onClick={() => setShowMoreTimes(true)}
              >
                <img src={assets.meetupSend.moreIcon} alt="" className={styles.moreDots} />
                更多
              </button>
            )}
          </div>
          <div className={styles.infoCard}>
            <img src={assets.meetupSend.infoIcon} alt="" className={styles.infoIcon} />
            <p className={styles.infoText}>
              建议会面时间控制在15分钟内。确认后，系统将为您生成专属的{' '}
              <strong>IXDC 约见验证码</strong>。
            </p>
          </div>
        </section>
      </main>

      <FixedBottomBar variant="gradient">
        <button type="button" className={styles.sendBtn} onClick={handleSend}>
          <img src={assets.meetupSend.sendIcon} alt="" />
          发送约见卡
        </button>
      </FixedBottomBar>
    </PageShell>
  )
}
