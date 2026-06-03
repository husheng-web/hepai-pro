import { View, Text } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { StatusTag } from '../../../components/ui/StatusTag'
import { Button } from '../../../components/ui/Button'
import { Avatar } from '../../../components/ui/Avatar'
import { useAppStore } from '../../../store/appStore'
import { getMeetupById } from '../../../store/selectors'
import { MEETUP_STATUS } from '../../../constants/status'
import type { StatusTagVariant } from '../../../components/ui/StatusTag'
import { useAppActions } from '../../../hooks/useAppActions'
import { navigateTo } from '../../../utils/navigation'
import styles from './index.module.scss'

const STATUS_MAP: Record<string, StatusTagVariant> = {
  [MEETUP_STATUS.PENDING]: 'pending',
  [MEETUP_STATUS.ACCEPTED]: 'accepted',
  [MEETUP_STATUS.FINDING]: 'finding',
  [MEETUP_STATUS.MET]: 'met',
  [MEETUP_STATUS.CANCELLED]: 'cancelled',
}

export default function MeetupDetailPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const meetup = getMeetupById(state, id)
  const { acceptMeetup, startFinding } = useAppActions()

  if (!meetup) return null

  const handleAccept = async () => {
    await acceptMeetup(meetup.id)
  }

  const handleFind = async () => {
    await startFinding(meetup.id)
    navigateTo(`/packageMeetup/pages/find-mode/index?id=${meetup.id}`)
  }

  return (
    <PageShell headerProps={{ title: '约见详情', variant: 'back', showScan: false }}>
      <View className={styles.page}>
        <View className={styles.hero}>
          <Avatar src={meetup.peer?.avatar} alt={meetup.targetName} size="lg" />
          <Text className={styles.name}>{meetup.targetName}</Text>
          <StatusTag variant={STATUS_MAP[meetup.status] ?? 'pending'} />
        </View>

        <View className={styles.info}>
          <Text className={styles.row}>时间：{meetup.time}</Text>
          <Text className={styles.row}>地点：{meetup.point}</Text>
          <Text className={styles.row}>碰面码：{meetup.code}</Text>
        </View>

        <View className={styles.actions}>
          {meetup.status === MEETUP_STATUS.PENDING && meetup.direction === 'received' && (
            <Button fullWidth onClick={handleAccept}>同意约见</Button>
          )}
          {(meetup.status === MEETUP_STATUS.ACCEPTED || meetup.status === MEETUP_STATUS.FINDING) && (
            <Button fullWidth onClick={handleFind}>进入找人模式</Button>
          )}
          {meetup.status === MEETUP_STATUS.MET && (
            <Button
              fullWidth
              onClick={() => navigateTo(`/packageMeetup/pages/memo/index?id=${meetup.id}`)}
            >
              写商业备忘
            </Button>
          )}
        </View>
      </View>
    </PageShell>
  )
}
