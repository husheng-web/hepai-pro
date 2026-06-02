import { useNavigate } from 'react-router-dom'
import { FixedBottomBar } from '../../components/layout/FixedBottomBar/FixedBottomBar'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getCurrentActivity } from '../../store/selectors'
import styles from './ActivitySwitch.module.css'

export default function ActivitySwitchPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { switchActivity } = useAppActions()
  const current = getCurrentActivity(state)
  const otherEvents = state.activities.filter((a) => a.id !== state.currentActivityId)

  const handleSwitch = async (activityId: string) => {
    const res = await switchActivity(activityId)
    if (!res.success) return
    toast.show('已切换活动空间')
    navigate('/home')
  }

  return (
    <PageShell
      showTabBar
      headerProps={{
        title: '切换活动空间',
        showScan: true,
        showBell: true,
        onScan: () => navigate('/scan?type=activity'),
        onBell: () => navigate('/followups'),
        leftSlot: (
          <button
            type="button"
            className={styles.headerIcon}
            aria-label="扫码"
            onClick={() => navigate('/scan?type=activity')}
          >
            <FigmaIcon src={assets.activity.headerScan} width={20} height={20} />
          </button>
        ),
      }}
      contentClassName={styles.shellContent}
    >
      <div className={styles.page}>
        <header className={styles.intro}>
          <h1>你要进入哪场活动？</h1>
          <p>选择当前空间将更新您的匹配偏好与推荐列表。</p>
        </header>

        <section className={styles.heroCard}>
          <div className={styles.heroGlow} aria-hidden />
          <span className={styles.liveBadge}>
            <span className={styles.liveDot} />
            进行中 CURRENT
          </span>
          <h2>
            {current?.name ?? 'IXDC 2026 国际设计体验大会'}
          </h2>
          <p className={styles.metaRow}>
            <FigmaIcon src={assets.activity.calendar} width={14} height={14} />
            {current?.meta?.split('·')[0]?.trim() ?? '2026.07.12 - 07.15'}
          </p>
          <p className={styles.metaRow}>
            <FigmaIcon src={assets.activity.location} width={12} height={14} />
            北京 · 国家会议中心
          </p>
          <div className={styles.stats}>
            <div>
              <strong>2.4k</strong>
              <span>参会者</span>
            </div>
            <div>
              <strong>98%</strong>
              <span>匹配率</span>
            </div>
            <div>
              <strong>156</strong>
              <span>需求发布</span>
            </div>
          </div>
        </section>

        <section className={styles.otherSection}>
          <h3>
            <FigmaIcon src={assets.activity.history} width={16} height={16} />
            其他活动
          </h3>
          {otherEvents.map((ev, i) => {
            const icons = [assets.activity.eventRocket, assets.activity.eventAlumni, assets.activity.eventDesign]
            const dimmed = i > 0
            return (
            <button
              key={ev.id}
              type="button"
              className={[styles.eventCard, dimmed ? styles.eventDimmed : ''].filter(Boolean).join(' ')}
              onClick={() => handleSwitch(ev.id)}
            >
              <div className={styles.eventLeft}>
                <span className={styles.eventIcon}>
                  <img src={icons[i] ?? icons[0]} alt="" />
                </span>
                <div>
                  <strong>{ev.name}</strong>
                  <span>{ev.meta ?? ''}</span>
                </div>
              </div>
              <div className={styles.eventRight}>
                <span className={i === 0 ? styles.badgeUpcoming : styles.badgeEnded}>
                  {i === 0 ? '即将开始' : '已结束'}
                </span>
                <FigmaIcon src={assets.icons.chevronRight} width={8} height={14} />
              </div>
            </button>
          )})}
        </section>
      </div>

      <FixedBottomBar variant="gradient" className={styles.bottomBar}>
        <button type="button" className={styles.enterBtn} onClick={() => handleSwitch(state.currentActivityId)}>
          进入当前活动
        </button>
        <button type="button" className={styles.scanBtn} onClick={() => navigate('/scan?type=activity')}>
          <FigmaIcon src={assets.activity.scanCode} width={18} height={18} />
          扫描活动码
        </button>
      </FixedBottomBar>
    </PageShell>
  )
}
