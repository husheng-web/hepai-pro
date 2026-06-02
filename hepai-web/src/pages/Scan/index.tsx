import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import styles from './Scan.module.css'

type ScanType = 'card' | 'activity' | 'meetup' | 'invalid' | 'expired'

export default function ScanPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const {
    handleCardScan,
    handleActivityScan,
    handleMeetupScan,
    handleInvalidScan,
    handleExpiredScan,
  } = useAppActions()
  const [params] = useSearchParams()
  const type = (params.get('type') as ScanType) || 'card'

  const handleNavigate = async (scanType: string) => {
    if (scanType === 'invalid') {
      toast.show('无效二维码')
      await handleInvalidScan()
      navigate('/scan?type=invalid')
      return
    }
    if (scanType === 'expired') {
      toast.show('二维码已过期')
      await handleExpiredScan()
      navigate('/scan?type=expired')
      return
    }
    let res
    if (scanType === 'card') {
      res = await handleCardScan()
    } else if (scanType === 'activity') {
      res = await handleActivityScan()
    } else if (scanType === 'meetup') {
      res = await handleMeetupScan()
    } else {
      res = await handleCardScan()
    }
    if (res?.success && res.data.route) {
      navigate(res.data.route)
    }
  }

  return (
    <PageShell
      showHeader={false}
      contentClassName={styles.shell}
    >
      <header className={styles.header}>
        <button type="button" className={styles.headerBtn} onClick={() => navigate(-1)} aria-label="返回">
          <FigmaIcon src={assets.scan.headerBack} width={20} height={20} />
        </button>
        <h1>扫码结果</h1>
        <button type="button" className={styles.headerBtn} onClick={() => navigate('/followups')} aria-label="通知">
          <FigmaIcon src={assets.scan.headerBell} width={20} height={20} />
        </button>
      </header>

      <main className={styles.main}>
        {type === 'card' && <StateCard onNavigate={() => handleNavigate('card')} />}
        {type === 'activity' && <StateActivity onNavigate={() => handleNavigate('activity')} />}
        {type === 'meetup' && <StateMeetup onNavigate={() => handleNavigate('meetup')} />}
        {type === 'invalid' && <StateInvalid />}
        {type === 'expired' && <StateExpired />}
      </main>
    </PageShell>
  )
}

function StateCard({ onNavigate }: { onNavigate: () => void }) {
  return (
    <article className={styles.resultCard}>
      <div className={styles.aiMatched}>
        <span className={styles.aiDot} />
        AI MATCHED
      </div>
      <div className={styles.cardBody}>
        <div className={styles.avatarRing}>
          <img src={assets.scan.stateA.avatar} alt="陈菁菁" />
        </div>
        <h2>陈菁菁</h2>
        <p className={styles.subtitle}>数字化转型专家 @ 智行科技</p>
        <div className={styles.tags}>
          <span className={styles.tagDemand}># 需求: 算力资源</span>
          <span className={styles.tagSupply}># 供给: AIGC方案</span>
        </div>
        <div className={styles.matchRow}>
          <div>
            <span className={styles.matchLabel}>AI 匹配度</span>
            <strong className={styles.matchScore}>98%</strong>
          </div>
          <div className={styles.radar}>
            <img src={assets.scan.stateA.matchRing} alt="" className={styles.radarRing} />
            <FigmaIcon src={assets.scan.stateA.radarIcon} width={24} height={24} className={styles.radarIcon} />
          </div>
        </div>
        <button type="button" className={styles.ctaPrimary} onClick={onNavigate}>
          查看详细资料
        </button>
      </div>
    </article>
  )
}

function StateActivity({ onNavigate }: { onNavigate: () => void }) {
  return (
    <article className={[styles.resultCard, styles.resultCenter].join(' ')}>
      <FigmaIcon src={assets.scan.stateB.icon} width={64} height={64} className={styles.stateIcon} />
      <h2>活动码</h2>
      <p className={styles.desc}>已成功加入 IXDC 2026 活动</p>
      <button type="button" className={styles.ctaPrimary} onClick={onNavigate}>
        进入活动
      </button>
    </article>
  )
}

function StateMeetup({ onNavigate }: { onNavigate: () => void }) {
  return (
    <article className={[styles.resultCard, styles.resultCenter].join(' ')}>
      <div className={styles.meetupAvatars}>
        <img src={assets.scan.stateC.avatar} alt="" className={styles.meetupAvatar} />
        <FigmaIcon src={assets.scan.stateC.icon} width={32} height={32} className={styles.meetupIcon} />
      </div>
      <h2>相认码</h2>
      <p className={styles.desc}>匹配到约见对象，可进入找人模式</p>
      <button type="button" className={styles.ctaPrimary} onClick={onNavigate}>
        进入找人模式
      </button>
    </article>
  )
}

function StateInvalid() {
  const navigate = useNavigate()
  const toast = useToast()
  const { handleInvalidScan } = useAppActions()

  const handleRescan = async () => {
    toast.show('无效二维码')
    await handleInvalidScan()
  }

  return (
    <article className={styles.stateAlt}>
      <div className={styles.heroInvalid}>
        <span className={styles.heroDotPink} aria-hidden />
        <span className={styles.heroDotPurple} aria-hidden />
        <div className={styles.heroCircle}>
          <FigmaIcon src={assets.scan.stateD.invalid} width={72} height={72} />
        </div>
      </div>
      <h2 className={styles.stateAltTitle}>这个二维码无法识别</h2>
      <p className={styles.stateAltDesc}>请确认二维码来自和拍 Pro、当前活动或有效约见。</p>
      <div className={styles.stateAltActions}>
        <button type="button" className={styles.ctaPrimary} onClick={handleRescan}>
          <FigmaIcon src={assets.scan.stateD.rescan} width={18} height={18} />
          重新扫码
        </button>
        <button type="button" className={styles.ctaSecondary} onClick={() => navigate('/home')}>
          返回首页
        </button>
      </div>
    </article>
  )
}

function StateExpired() {
  const navigate = useNavigate()
  const toast = useToast()
  const { handleExpiredScan } = useAppActions()

  const handleReturnCurrent = async () => {
    toast.show('已返回当前活动')
    await handleExpiredScan()
  }

  return (
    <article className={styles.stateAlt}>
      <div className={styles.heroExpired}>
        <div className={styles.heroExpiredGlow} aria-hidden />
        <div className={styles.heroExpiredCard}>
          <FigmaIcon src={assets.scan.stateE.icon} width={72} height={72} />
          <FigmaIcon src={assets.scan.stateE.badge} width={24} height={24} className={styles.expiredBadgeAlt} />
        </div>
      </div>
      <h2 className={styles.stateAltTitle}>这个二维码已过期</h2>
      <p className={styles.stateAltDesc}>你可以切换到对应活动后继续查看</p>
      <div className={styles.stateAltActions}>
        <button type="button" className={styles.ctaPrimary} onClick={() => navigate('/activity/switch')}>
          切换活动
        </button>
        <button type="button" className={styles.ctaSecondary} onClick={handleReturnCurrent}>
          返回当前活动
        </button>
      </div>
    </article>
  )
}
