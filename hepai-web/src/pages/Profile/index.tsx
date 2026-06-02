import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { BottomSheet } from '../../components/ui/BottomSheet/BottomSheet'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { useToast } from '../../components/ui/Toast'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getHomeStats } from '../../store/selectors'
import styles from './Profile.module.css'

const PROFILE_ACTIVITY = [{ label: '参会足迹', path: '/activity/switch' }]

const STATS_ICONS = [
  { icon: assets.profile.statClock, key: 'pendingMeetups' as const, label: '待确认约见', accent: false, path: '/inbox' },
  { icon: assets.profile.statTrend, key: 'followPending' as const, label: '今日待跟进', accent: true, path: '/followups' },
  { icon: assets.profile.statHandshake, key: 'activeTasks' as const, label: '推进中合作', accent: false, path: '/crm' },
  { icon: assets.profile.statMessage, key: 'quotaUsed' as const, label: '未读消息', accent: false, path: '/followups' },
]

const SETTINGS_ITEMS = [
  { label: '账号与隐私', hint: '演示版暂未开放' },
  { label: '消息提醒', hint: '演示版暂未开放' },
  { label: '活动偏好', hint: '演示版暂未开放' },
  { label: '关于和拍 Pro', hint: '演示版暂未开放' },
] as const

export default function ProfilePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { resetMockSession } = useAppActions()
  const state = useAppStore()
  const stats = getHomeStats(state)
  const user = state.currentUser
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [resetting, setResetting] = useState(false)

  const handleResetDemo = async () => {
    if (resetting) return
    setResetting(true)
    try {
      const res = await resetMockSession()
      if (!res.success) {
        toast.show(res.error ?? '重置失败，请稍后重试')
        return
      }
      toast.show(DEMO_TOAST.resetDemo)
      navigate('/login', { replace: true })
    } finally {
      setResetting(false)
    }
  }

  return (
    <PageShell
      showTabBar
      headerProps={{
        title: '个人中心',
        showScan: false,
        showBell: true,
        onBell: () => navigate('/followups'),
        leftSlot: (
          <button
            type="button"
            className={styles.headerIconBtn}
            aria-label="设置"
            onClick={() => setSettingsOpen(true)}
          >
            <img src={assets.profile.settings} alt="" />
          </button>
        ),
      }}
    >
      <div className={styles.page}>
        <section className={styles.identityCard}>
          <div className={styles.identityRow}>
            <img className={styles.avatar} src={user.avatar ?? assets.avatars.profileLiMing} alt={user.name} />
            <div className={styles.identityMeta}>
              <div className={styles.nameRow}>
                <h1>{user.name}</h1>
                <span className={styles.guestTag}>嘉宾</span>
              </div>
              <p className={styles.titleLine}>{user.title} @ {user.company}</p>
              <div className={styles.metrics}>
                <div>
                  <span className={styles.metricLabel}>信用分</span>
                  <strong>{user.creditScore ?? 98}</strong>
                </div>
                <span className={styles.metricDivider} />
                <div>
                  <span className={styles.metricLabel}>今日发卡</span>
                  <strong>{stats.quotaUsed}/{stats.quotaTotal}</strong>
                </div>
              </div>
            </div>
          </div>
          <div className={styles.identityActions}>
            <button type="button" className={styles.btnGhost} onClick={() => navigate('/profile/edit')}>
              编辑名片
            </button>
            <button type="button" className={styles.btnPrimary} onClick={() => navigate(`/card/${user.id}`)}>
              预览名片
            </button>
          </div>
        </section>

        <div className={styles.statGrid}>
          {STATS_ICONS.map((s) => (
            <button
              key={s.label}
              type="button"
              className={styles.statCard}
              onClick={() => navigate(s.path)}
            >
              <div className={[styles.statIconWrap, s.label === '未读消息' ? styles.statIconBadge : ''].filter(Boolean).join(' ')}>
                <FigmaIcon src={s.icon} size={s.label === '未读消息' ? 24 : 20} />
              </div>
              <p className={[styles.statValue, s.accent ? styles.statValueAccent : ''].filter(Boolean).join(' ')}>
                {String(stats[s.key])}
              </p>
              <p className={styles.statLabel}>{s.label}</p>
            </button>
          ))}
        </div>

        <section className={styles.menuCard}>
          <header className={styles.menuHeader}>
            <img src={assets.profile.sectionActivity} alt="" />
            <h2>我的活动</h2>
          </header>
          <ul>
            {PROFILE_ACTIVITY.map((item, i) => (
              <li key={item.label}>
                <button type="button" className={styles.menuItem} onClick={() => navigate(item.path)}>
                  <span>{item.label}</span>
                  <img src={assets.icons.chevronRight} alt="" />
                </button>
                {i < PROFILE_ACTIVITY.length - 1 && <hr />}
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.enterpriseCard}>
          <div className={styles.enterpriseGlow} aria-hidden />
          <div className={styles.enterpriseHead}>
            <img src={assets.profile.enterpriseBuilding} alt="" />
            <h2>企业入口</h2>
          </div>
          <p>企业数据看板 (Team Leads, ROI)</p>
          <button type="button" className={styles.enterpriseBtn} onClick={() => navigate('/enterprise')}>
            进入工作台
          </button>
        </section>

        <section className={styles.menuCard}>
          <ul>
            <li>
              <button type="button" className={styles.menuItem} onClick={() => toast.show(DEMO_TOAST.help)}>
                <span>使用帮助</span>
                <img src={assets.icons.chevronRight} alt="" />
              </button>
            </li>
            <li>
              <hr />
              <button
                type="button"
                className={styles.menuItem}
                disabled={resetting}
                onClick={() => void handleResetDemo()}
              >
                <span>{resetting ? '重置中…' : '重置演示数据'}</span>
                <img src={assets.icons.chevronRight} alt="" />
              </button>
            </li>
            <li>
              <hr />
              <button
                type="button"
                className={[styles.menuItem, styles.logoutItem].join(' ')}
                onClick={() => toast.show(DEMO_TOAST.logout)}
              >
                退出登录
              </button>
            </li>
          </ul>
        </section>
      </div>

      <BottomSheet open={settingsOpen} title="设置" onClose={() => setSettingsOpen(false)}>
        <ul className={styles.settingsList}>
          {SETTINGS_ITEMS.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                className={styles.settingsItem}
                onClick={() => toast.show(item.hint)}
              >
                <span>{item.label}</span>
                <img src={assets.icons.chevronRight} alt="" />
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </PageShell>
  )
}
