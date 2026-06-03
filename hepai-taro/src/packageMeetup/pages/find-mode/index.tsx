import { View, Text } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { Button } from '../../../components/ui/Button'
import { useAppStore } from '../../../store/appStore'
import { getMeetupById } from '../../../store/selectors'
import { useAppActions } from '../../../hooks/useAppActions'
import { navigateTo } from '../../../utils/navigation'
import styles from './index.module.scss'

export default function FindModePage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const meetup = getMeetupById(state, id)
  const { confirmMet } = useAppActions()

  if (!meetup) return null

  const handleMet = async () => {
    await confirmMet(meetup.id)
    navigateTo(`/packageMeetup/pages/memo/index?id=${meetup.id}`)
  }

  return (
    <PageShell
      theme="dark"
      headerProps={{ title: '找人模式', variant: 'dark', showScan: false, showBell: false }}
    >
      <View className={styles.page}>
        <View className={styles.radar}>
          <View className={styles.pulse} />
          <Text className={styles.target}>{meetup.targetName}</Text>
        </View>
        <Text className={styles.code}>碰面码 {meetup.code}</Text>
        <Text className={styles.hint}>{meetup.point} · {meetup.time}</Text>
        <Button variant="outlineDark" fullWidth onClick={handleMet}>
          已碰面，写备忘
        </Button>
      </View>
    </PageShell>
  )
}
