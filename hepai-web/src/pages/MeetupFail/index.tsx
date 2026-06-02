import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getMeetupById } from '../../store/selectors'
import styles from './MeetupFail.module.css'

const REASONS = ['时间冲突', '找不到地点', '对方未出现', '其他'] as const

export default function MeetupFailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { markMissed } = useAppActions()
  const meetup = getMeetupById(state, id)
  const [reason, setReason] = useState<string>('')

  const peer = meetup?.peer

  const handleReschedule = () => {
    navigate(`/meetup/send/${meetup?.peerId ?? id}`)
  }

  const handleSkip = async () => {
    if (meetup) {
      await markMissed(id)
    }
    toast.show('已跳过本次约见')
    navigate('/inbox')
  }

  if (!meetup) {
    return (
      <PageShell headerProps={{ title: '碰面取消', showScan: false, showBell: false, showBack: true }}>
        <RouteFallback title="约见不存在" backTo="/inbox" backLabel="返回收件箱" />
      </PageShell>
    )
  }

  return (
    <PageShell
      headerProps={{
        title: '碰面取消',
        showScan: false,
        showBell: false,
        showBack: false,
        leftSlot: (
          <button type="button" className={styles.closeBtn} onClick={() => navigate(-1)} aria-label="关闭">
            <FigmaIcon src={assets.meetupFail.iconClose} width={20} height={20} />
          </button>
        ),
        rightSlot: <span className={styles.headerSpacer} aria-hidden />,
      }}
      contentClassName={styles.shellContent}
    >
      <div className={styles.page}>
        <section className={styles.statusSection}>
          <div className={styles.statusIcon}>
            <FigmaIcon src={assets.meetupFail.iconCalendarCancel} width={48} height={48} />
          </div>
          <h2 className={styles.statusTitle}>很遗憾，碰面未能达成</h2>
          <p className={styles.statusSub}>
            没关系，IXDC 大会还有很多交流机会。
            <br />
            您可以选择其他方式与对方保持联系。
          </p>
        </section>

        {peer && (
          <section className={styles.profileCard}>
            <div className={styles.profileGlow} aria-hidden />
            <img src={peer.avatar ?? assets.avatars.chenJingjing} alt={peer.name} className={styles.avatar} />
            <div className={styles.profileText}>
              <h3 className={styles.profileName}>{peer.name}</h3>
              <p className={styles.profileRole}>
                {peer.title} @ {peer.company}
              </p>
            </div>
            <span className={styles.profileDot} aria-hidden />
          </section>
        )}

        <section className={styles.actionGrid}>
          <button type="button" className={styles.actionCard} onClick={() => toast.show(DEMO_TOAST.onlineMessage)}>
            <div className={`${styles.actionIcon} ${styles.actionIconPink}`}>
              <FigmaIcon src={assets.meetupFail.iconMessage} width={24} height={24} />
            </div>
            <div>
              <p className={styles.actionTitle}>线上留言</p>
              <p className={styles.actionDesc}>
                发送消息解释原因或
                <br />
                稍后联系
              </p>
            </div>
          </button>

          <button type="button" className={styles.actionCard} onClick={() => toast.show(DEMO_TOAST.sendMaterial)}>
            <div className={`${styles.actionIcon} ${styles.actionIconPurple}`}>
              <FigmaIcon src={assets.meetupFail.iconFolder} width={24} height={24} />
            </div>
            <div>
              <p className={styles.actionTitle}>发送资料</p>
              <p className={styles.actionDesc}>
                直接分享您的数字名
                <br />
                片或作品集
              </p>
            </div>
          </button>

          <button
            type="button"
            className={styles.rescheduleCard}
            onClick={handleReschedule}
          >
            <div className={styles.rescheduleLeft}>
              <div className={styles.rescheduleIcon}>
                <FigmaIcon src={assets.meetupFail.iconReschedule} width={24} height={24} />
              </div>
              <div>
                <p className={styles.rescheduleTitle}>重新预约时间</p>
                <p className={styles.rescheduleSub}>查看对方的空闲时段再次发起邀约</p>
              </div>
            </div>
            <FigmaIcon src={assets.meetupFail.iconChevron} width={12} height={20} className={styles.chevron} />
          </button>
        </section>

        <section className={styles.reasonSection}>
          <p className={styles.reasonLabel}>告诉我们原因（选填）</p>
          <div className={styles.reasonGrid}>
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                className={`${styles.reasonBtn} ${reason === r ? styles.reasonBtnActive : ''}`}
                onClick={() => setReason(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className={styles.bottomBar}>
        <button type="button" className={styles.homeBtn} onClick={handleSkip}>
          返回首页
        </button>
      </div>
    </PageShell>
  )
}
