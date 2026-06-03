import { View, Text } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { Avatar } from '../../../components/ui/Avatar'
import { Button } from '../../../components/ui/Button'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import { getUserById } from '../../../store/selectors'
import { navigateTo } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import styles from './index.module.scss'

export default function MeetupSendPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const user = getUserById(state, id)
  const { createMeetupCard } = useAppActions()

  const handleSend = async () => {
    if (!user) return
    const point = state.meetingPoints[0]
    const res = await createMeetupCard(user.id, {
      time: '15:00 - 15:15',
      pointId: point?.id ?? 'mp1',
      point: point?.name ?? 'A区 咖啡吧',
    })
    if (res.success && res.data) {
      showToast('约见卡已发送')
      navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${res.data.id}`)
    } else {
      showToast(res.error ?? '发送失败')
    }
  }

  if (!user) return null

  return (
    <PageShell headerProps={{ title: '发送约见卡', variant: 'back', showScan: false, showBell: false }}>
      <View className={styles.page}>
        <View className={styles.card}>
          <Avatar src={user.avatar} alt={user.name} size="lg" />
          <Text className={styles.name}>{user.name}</Text>
          <Text className={styles.meta}>{user.title} · {user.company}</Text>
        </View>
        <Text className={styles.hint}>将向对方发送约见邀请，对方确认后可进入找人模式。</Text>
        <Button fullWidth onClick={handleSend}>确认发送约见卡</Button>
      </View>
    </PageShell>
  )
}
