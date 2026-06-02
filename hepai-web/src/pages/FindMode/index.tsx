import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { MEETUP_STATUS } from '../../constants/status'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getMeetupById } from '../../store/selectors'
import styles from './FindMode.module.css'

function parseMeetupCode(code: string): [string, string] {
  const parts = code.split(/[-\s]+/)
  if (parts.length >= 2) return [parts[0], parts[1]]
  return [code.slice(0, 1) || 'A', code.slice(1) || '27']
}

function formatTimer(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function FindModePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { startFinding, confirmMet } = useAppActions()
  const meetup = getMeetupById(state, id)
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 54)

  useEffect(() => {
    if (!meetup) return
    if (
      meetup.status === MEETUP_STATUS.ACCEPTED ||
      meetup.status === MEETUP_STATUS.RESCHEDULED
    ) {
      void startFinding(id)
    }
  }, [id, meetup?.id, meetup?.status, startFinding, meetup])

  useEffect(() => {
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(t)
  }, [])

  const handleConfirmMet = async () => {
    if (!meetup) return
    if (
      meetup.status === MEETUP_STATUS.ACCEPTED ||
      meetup.status === MEETUP_STATUS.RESCHEDULED
    ) {
      await startFinding(id)
    }
    const res = await confirmMet(id)
    if (!res.success) {
      toast.show(res.error ?? '确认失败')
      return
    }
    toast.show('已确认碰面')
    navigate(`/meetup/${id}/memo`)
  }

  if (!meetup) {
    return (
      <PageShell
        theme="dark"
        headerProps={{ title: '找人模式', variant: 'dark', showBack: true, showScan: false, showBell: false }}
      >
        <RouteFallback title="约见不存在" backTo="/inbox" backLabel="返回收件箱" />
      </PageShell>
    )
  }

  const peer = meetup.peer
  const [codeA, codeB] = parseMeetupCode(meetup.code)

  return (
    <PageShell
      theme="dark"
      contentClassName={styles.shellContent}
      headerProps={{
        title: '找人模式',
        variant: 'dark',
        showBack: true,
        showScan: false,
        showBell: false,
        leftSlot: (
          <button type="button" className={styles.headerBtn} onClick={() => navigate(-1)} aria-label="返回">
            <img src={assets.findMode.iconBack} alt="" />
          </button>
        ),
        rightSlot: (
          <button type="button" className={styles.headerBtn} aria-label="定位" onClick={() => toast.show(DEMO_TOAST.mapNav)}>
            <img src={assets.findMode.iconTarget} alt="" />
          </button>
        ),
      }}
    >
      <div className={styles.page}>
        <section className={styles.timerSection}>
          <div className={styles.statusPill}>
            <span className={styles.statusDot} aria-hidden />
            <span>正在靠近目标...</span>
          </div>
          <p className={styles.timer}>{formatTimer(secondsLeft)}</p>
          <p className={styles.timerHint}>请在倒计时结束前完成碰面</p>
        </section>

        <section className={styles.profileCard}>
          <div className={styles.profileGlowAccent} aria-hidden />
          <div className={styles.profileGlowMuted} aria-hidden />
          <div className={styles.avatarBlock}>
            <div className={styles.avatarRing} aria-hidden />
            <img
              src={peer?.avatar ?? assets.avatars.aliceChen}
              alt={meetup.targetName}
              className={styles.avatar}
            />
          </div>
          <h2 className={styles.name}>{meetup.targetName}</h2>
          {peer && (
            <p className={styles.role}>
              {peer.title} @ {peer.company}
            </p>
          )}

          <div className={styles.detailsBox}>
            {peer?.outfitDesc && (
              <>
                <div className={styles.detailItem}>
                  <img src={assets.findMode.iconShirt} alt="" className={styles.detailIconShirt} />
                  <div>
                    <p className={styles.detailLabel}>今日穿着</p>
                    <p className={styles.detailValue}>{peer.outfitDesc}</p>
                  </div>
                </div>
                <div className={styles.detailDivider} aria-hidden />
              </>
            )}
            <div className={styles.detailItem}>
              <img src={assets.findMode.iconPin} alt="" className={styles.detailIconPin} />
              <div>
                <p className={styles.detailLabel}>官方会合点</p>
                <p className={styles.detailValue}>{meetup.point}</p>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.codeCard}>
          <div className={styles.codePattern} aria-hidden />
          <p className={styles.codeLabel}>请向对方出示此相认码</p>
          <div className={styles.codeDigits}>
            <span className={styles.codePart}>{codeA}</span>
            <span className={styles.codeDot} aria-hidden />
            <span className={styles.codePart}>{codeB}</span>
          </div>
        </section>
      </div>

      <div className={styles.bottomBar}>
        <button
          type="button"
          className={styles.confirmBtn}
          onClick={handleConfirmMet}
        >
          <img src={assets.findMode.iconConfirm} alt="" />
          确认已碰面
        </button>
      </div>
    </PageShell>
  )
}
