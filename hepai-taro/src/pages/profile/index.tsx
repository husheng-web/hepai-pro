import { View, Text, Image } from '@tarojs/components'
import { useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { EmptyState } from '../../components/ui/EmptyState'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { SimpleSheet } from '../../components/ui/SimpleSheet/SimpleSheet'
import { assets } from '../../constants/assets'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getHomeStats } from '../../store/selectors'
import { goHome, goInbox, goCrm, navigateTo, reLaunch } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import styles from './index.module.scss'

const PROFILE_ACTIVITY = [{ label: '参会足迹', path: '/pages/home/index' }]

const STATS_ICONS = [
  { icon: assets.profile.statClock, key: 'pendingMeetups' as const, label: '待确认约见', accent: false, tab: 'inbox' as const },
  { icon: assets.profile.statTrend, key: 'followPending' as const, label: '今日待跟进', accent: true, tab: null },
  { icon: assets.profile.statHandshake, key: 'activeTasks' as const, label: '推进中合作', accent: false, tab: 'crm' as const },
  { icon: assets.profile.statMessage, key: 'quotaUsed' as const, label: '未读消息', accent: false, tab: null },
]

const SETTINGS_ITEMS = [
  { label: '账号与隐私', hint: '演示版暂未开放' },
  { label: '消息提醒', hint: '演示版暂未开放' },
  { label: '活动偏好', hint: '演示版暂未开放' },
  { label: '关于和拍 Pro', hint: '演示版暂未开放' },
] as const

export default function ProfilePage() {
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
        showToast(res.error ?? '重置失败，请稍后重试')
        return
      }
      showToast(DEMO_TOAST.resetDemo)
      reLaunch('/pages/login/index')
    } finally {
      setResetting(false)
    }
  }

  const handleStatClick = (tab: 'inbox' | 'crm' | null) => {
    if (tab === 'inbox') void goInbox()
    else if (tab === 'crm') void goCrm()
    else showToast('演示版暂未开放')
  }

  if (!user) {
    return (
      <PageShell showTabBar tabKey="profile">
        <View className={styles.page}>
          <EmptyState title="请先登录" description="登录后可查看个人中心" />
          <View className={styles.btnPrimary} onClick={() => void goHome()}>
            <Text>返回首页</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  return (
    <PageShell
      showTabBar
      tabKey="profile"
      headerProps={{
        title: '个人中心',
        showScan: false,
        showBell: false,
        rightSlot: <View className={styles.headerRightPlaceholder} />,
        leftSlot: (
          <View className={styles.headerIconBtn} onClick={() => setSettingsOpen(true)}>
            <FigmaIcon src={assets.profile.settings} width={20} height={20} />
          </View>
        ),
      }}
    >
      <View className={styles.page}>
        <View className={styles.identityCard}>
          <View className={styles.identityRow}>
            <Image className={styles.avatar} src={user.avatar ?? assets.avatars.profileLiMing} mode="aspectFill" />
            <View className={styles.identityMeta}>
              <View className={styles.nameRow}>
                <Text>{user.name}</Text>
                <Text className={styles.guestTag}>嘉宾</Text>
              </View>
              <Text className={styles.titleLine}>{user.title} @ {user.company}</Text>
              <View className={styles.metrics}>
                <View>
                  <Text className={styles.metricLabel}>信用分</Text>
                  <Text>{user.creditScore ?? 98}</Text>
                </View>
                <View className={styles.metricDivider} />
                <View>
                  <Text className={styles.metricLabel}>今日发卡</Text>
                  <Text>{stats.quotaUsed}/{stats.quotaTotal}</Text>
                </View>
              </View>
            </View>
          </View>
          <View className={styles.identityActions}>
            <View className={styles.btnGhost} onClick={() => showToast('编辑名片演示版暂未开放')}>
              <Text>编辑名片</Text>
            </View>
            <View
              className={styles.btnPrimary}
              onClick={() => navigateTo(`/packageCrm/pages/card-detail/index?id=${user.id}`)}
            >
              <Text>预览名片</Text>
            </View>
          </View>
        </View>

        <View className={styles.statGrid}>
          {STATS_ICONS.map((s) => (
            <View
              key={s.label}
              className={styles.statCard}
              onClick={() => handleStatClick(s.tab)}
            >
              <View className={[styles.statIconWrap, s.label === '未读消息' ? styles.statIconBadge : ''].filter(Boolean).join(' ')}>
                <FigmaIcon
                  src={s.icon}
                  size={s.label === '未读消息' ? 24 : 20}
                />
              </View>
              <Text className={[styles.statValue, s.accent ? styles.statValueAccent : ''].filter(Boolean).join(' ')}>
                {String(stats[s.key])}
              </Text>
              <Text className={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        <View className={styles.menuCard}>
          <View className={styles.menuHeader}>
            <FigmaIcon src={assets.profile.sectionActivity} width={11} height={12} />
            <Text className={styles.menuHeaderTitle}>我的活动</Text>
          </View>
          {PROFILE_ACTIVITY.map((item, i) => (
            <View key={item.label}>
              <View className={styles.menuItem} onClick={() => showToast('活动切换演示版暂未开放')}>
                <Text className={styles.menuItemLabel}>{item.label}</Text>
                <FigmaIcon src={assets.icons.chevronRight} width={8} height={12} className={styles.menuChevron} />
              </View>
              {i < PROFILE_ACTIVITY.length - 1 ? <View style={{ height: '1px', background: '#e2e2e2', margin: '0 16px' }} /> : null}
            </View>
          ))}
        </View>

        <View className={styles.enterpriseCard}>
          <View className={styles.enterpriseGlow} />
          <View className={styles.enterpriseHead}>
            <FigmaIcon src={assets.profile.enterpriseBuilding} width={20} height={18} />
            <Text className={styles.enterpriseTitle}>企业入口</Text>
          </View>
          <Text className={styles.enterpriseDesc}>企业数据看板 (Team Leads, ROI)</Text>
          <View className={styles.enterpriseBtn} onClick={() => showToast('企业工作台演示版暂未开放')}>
            <Text>进入工作台</Text>
          </View>
        </View>

        <View className={styles.menuCard}>
          <View className={styles.menuItem} onClick={() => showToast(DEMO_TOAST.help)}>
            <Text className={styles.menuItemLabel}>使用帮助</Text>
            <FigmaIcon src={assets.icons.chevronRight} width={8} height={12} className={styles.menuChevron} />
          </View>
          <View style={{ height: '1px', background: '#e2e2e2', margin: '0 16px' }} />
          <View className={styles.menuItem} onClick={() => void handleResetDemo()}>
            <Text className={styles.menuItemLabel}>{resetting ? '重置中…' : '重置演示数据'}</Text>
            <FigmaIcon src={assets.icons.chevronRight} width={8} height={12} className={styles.menuChevron} />
          </View>
          <View style={{ height: '1px', background: '#e2e2e2', margin: '0 16px' }} />
          <View className={[styles.menuItem, styles.logoutItem].join(' ')} onClick={() => showToast(DEMO_TOAST.logout)}>
            <Text className={styles.menuItemLabel}>退出登录</Text>
          </View>
        </View>
      </View>

      <SimpleSheet open={settingsOpen} title="设置" onClose={() => setSettingsOpen(false)}>
        {SETTINGS_ITEMS.map((item) => (
          <View
            key={item.label}
            className={styles.menuItem}
            onClick={() => showToast(item.hint)}
          >
            <Text className={styles.menuItemLabel}>{item.label}</Text>
            <FigmaIcon src={assets.icons.chevronRight} width={8} height={12} className={styles.menuChevron} />
          </View>
        ))}
      </SimpleSheet>
    </PageShell>
  )
}
