import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MeetupManageSheet } from '../../components/business/MeetupManageSheet'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getMeetupById } from '../../store/selectors'
import { formatMatchScore } from '../../utils/helpers'
import styles from './MeetupDetail.module.css'

function parseTimeDisplay(time: string) {
  const match = time.match(/(\d{1,2}:\d{2})/)
  return match?.[1] ?? '14:30'
}

export default function MeetupDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { rescheduleMeetup, cancelMeetup, getIcebreakers, setOpeningTopic } = useAppActions()
  const [manageOpen, setManageOpen] = useState(false)
  const [topics, setTopics] = useState<string[]>([])
  const meetup = getMeetupById(state, id)

  useEffect(() => {
    if (!meetup?.peerId) return
    void getIcebreakers(meetup.peerId).then((res) => {
      if (res.success && res.data.topics.length) {
        setTopics(res.data.topics.slice(0, 2))
      }
    })
  }, [meetup?.peerId, getIcebreakers])

  const handleReschedule = async (payload: { delay: '15' | '30'; reason: string }) => {
    const delayMin = payload.delay === '15' ? 15 : 30
    const newTime = meetup?.time
      ? `${meetup.time.split('-')[0].trim()} +${delayMin}min`
      : `顺延 ${delayMin} 分钟`
    const res = await rescheduleMeetup(id, { time: newTime, reason: payload.reason })
    if (!res.success) {
      toast.show(res.error ?? '改期失败')
      return
    }
    toast.show('约见时间已调整')
    setManageOpen(false)
  }

  const handleCancel = async (reason: string) => {
    const res = await cancelMeetup(id, reason)
    if (!res.success) {
      toast.show(res.error ?? '取消失败')
      return
    }
    toast.show('约见已取消')
    setManageOpen(false)
    navigate(`/meetup/${id}/fail`)
  }

  const handleSetOpeningTopic = async (topic: string) => {
    const res = await setOpeningTopic(id, topic)
    if (!res.success) {
      toast.show(res.error ?? '设置失败')
      return
    }
    toast.show('已设为开场话题')
  }

  if (!meetup) {
    return (
      <PageShell
        theme="dark"
        headerProps={{ title: '约见详情', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <RouteFallback title="约见不存在" backTo="/inbox" backLabel="返回收件箱" />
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
      <div className={styles.page}>
        <section className={styles.statusHero}>
          <div className={styles.statusIconWrap}>
            <div className={styles.statusIconGlow} aria-hidden />
            <FigmaIcon src={assets.meetupDetail.iconCheck} width={32} height={32} className={styles.statusIcon} />
          </div>
          <h1 className={styles.statusTitle}>约见已确认</h1>
          <p className={styles.statusSub}>对方已接受您的邀请</p>
        </section>

        <section className={styles.profileCard}>
          <div className={styles.profileGlow} aria-hidden />
          <div className={styles.profileRow}>
            <div className={styles.avatarWrap}>
              <img
                src={peer?.avatar ?? assets.avatars.aliceChen}
                alt={meetup.targetName}
                className={styles.avatar}
              />
              <span className={styles.avatarOnline} aria-hidden />
            </div>
            <div className={styles.profileInfo}>
              <div className={styles.profileTop}>
                <h2 className={styles.profileName}>{meetup.targetName}</h2>
                {peer && (
                  <span className={styles.matchBadge}>{formatMatchScore(peer.matchScore)} Match</span>
                )}
              </div>
              {peer && (
                <p className={styles.profileRole}>
                  {peer.title} @ {peer.company}
                </p>
              )}
            </div>
          </div>
          {peer?.outfitDesc && (
            <div className={styles.outfitRow}>
              <FigmaIcon src={assets.meetupDetail.iconHanger} width={16} height={16} className={styles.outfitIcon} />
              <p className={styles.outfitText}>今日穿着：{peer.outfitDesc}</p>
            </div>
          )}
        </section>

        <section className={styles.infoCard}>
          <div className={styles.timeRow}>
            <div className={styles.infoLeft}>
              <div className={styles.infoIconCircle}>
                <FigmaIcon src={assets.meetupDetail.iconClock} width={18} height={18} />
              </div>
              <div>
                <p className={styles.infoLabel}>TIME</p>
                <p className={styles.infoValue}>{timeMain} PM</p>
              </div>
            </div>
            <div className={styles.countdownBlock}>
              <p className={styles.infoLabel}>IN</p>
              <p className={styles.countdownValue}>15:00</p>
            </div>
          </div>

          <div className={styles.locationRow}>
            <div className={styles.infoIconCircle}>
              <FigmaIcon src={assets.meetupDetail.iconPin} width={14} height={18} className={styles.pinIcon} />
            </div>
            <div>
              <p className={styles.infoLabel}>LOCATION</p>
              <p className={styles.locationValue}>{meetup.point}</p>
              <div className={styles.walkRow}>
                <FigmaIcon src={assets.meetupDetail.iconWalk} width={12} height={14} className={styles.walkIcon} />
                <span>预计步行 3 分钟</span>
              </div>
            </div>
          </div>
        </section>

        <div className={styles.statusGrid}>
          <div className={`${styles.statusCard} ${styles.statusCardActive}`}>
            <div className={styles.statusCardIconAccent}>
              <FigmaIcon src={assets.meetupDetail.iconPerson} width={20} height={20} />
            </div>
            <p className={styles.statusCardWho}>我</p>
            <p className={styles.statusCardState}>已到达</p>
          </div>
          <div className={styles.statusCard}>
            <div className={styles.statusCardIconMuted}>
              <FigmaIcon src={assets.meetupDetail.iconWalkGray} width={20} height={20} />
            </div>
            <p className={styles.statusCardWhoMuted}>{meetup.targetName.split(' ')[0]}</p>
            <p className={styles.statusCardState}>出发中...</p>
          </div>
        </div>

        <section className={styles.iceSection}>
          <div className={styles.iceHead}>
            <FigmaIcon src={assets.meetupDetail.iconAi} width={20} height={20} className={styles.iceIcon} />
            <h3 className={styles.iceTitle}>AI 破冰话题</h3>
          </div>
          {openingTopic && (
            <div className={styles.openingTopicBanner}>
              <FigmaIcon src={assets.meetupDetail.iconBubble} width={14} height={14} />
              <span>开场话题：{openingTopic}</span>
            </div>
          )}
          <div className={styles.iceList}>
            {topics.map((topic) => {
              const selected = openingTopic === topic
              return (
              <div key={topic} className={`${styles.iceCard} ${selected ? styles.iceCardSelected : ''}`}>
                <p className={styles.iceQuote}>&ldquo;{topic}&rdquo;</p>
                <button
                  type="button"
                  className={`${styles.iceAction} ${selected ? styles.iceActionSelected : ''}`}
                  onClick={() => void handleSetOpeningTopic(topic)}
                >
                  <FigmaIcon src={assets.meetupDetail.iconBubble} width={14} height={14} />
                  {selected ? '已设为开场话题' : '设为开场话题'}
                </button>
              </div>
            )})}
          </div>
        </section>
      </div>

      <div className={styles.bottomBar}>
        <button type="button" className={styles.quickMsg} onClick={() => setManageOpen(true)}>
          <FigmaIcon src={assets.meetupDetail.iconMessage} width={20} height={20} />
          管理约见
        </button>
        <button
          type="button"
          className={styles.findBtn}
          onClick={() => navigate(`/meetup/${id}/find`)}
        >
          <FigmaIcon src={assets.meetupDetail.iconRadar} width={20} height={20} />
          进入找人模式
        </button>
      </div>

      <MeetupManageSheet
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        peerName={meetup.targetName}
        peerCompany={peer ? `${peer.company} | ${peer.title}` : undefined}
        peerAvatar={peer?.avatar}
        onConfirmReschedule={handleReschedule}
        onCancel={handleCancel}
      />
    </PageShell>
  )
}
