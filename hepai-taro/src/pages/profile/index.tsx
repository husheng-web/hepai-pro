import { View, Text } from '@tarojs/components'
import { PageShell } from '../../components/layout/PageShell'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getHomeStats } from '../../store/selectors'
import { reLaunch } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import styles from './index.module.scss'

export default function ProfilePage() {
  const { resetMockSession } = useAppActions()
  const state = useAppStore()
  const stats = getHomeStats(state)
  const user = state.currentUser

  const handleReset = async () => {
    const res = await resetMockSession()
    if (res.success) {
      showToast(DEMO_TOAST.resetDemo)
      reLaunch('/pages/login/index')
    }
  }

  if (!user) return null

  return (
    <PageShell showTabBar tabKey="profile" headerProps={{ title: '个人中心', showScan: false }}>
      <View className={styles.page}>
        <View className={styles.hero}>
          <Avatar src={user.avatar} alt={user.name} size="lg" />
          <Text className={styles.name}>{user.name}</Text>
          <Text className={styles.meta}>{user.title} · {user.company}</Text>
        </View>

        <View className={styles.stats}>
          <View className={styles.stat}>
            <Text className={styles.statNum}>{stats.pendingMeetups}</Text>
            <Text className={styles.statLabel}>待确认约见</Text>
          </View>
          <View className={styles.stat}>
            <Text className={styles.statNum}>{stats.followPending}</Text>
            <Text className={styles.statLabel}>今日待跟进</Text>
          </View>
        </View>

        <Button variant="outline" fullWidth onClick={handleReset}>
          重置演示数据
        </Button>
      </View>
    </PageShell>
  )
}
