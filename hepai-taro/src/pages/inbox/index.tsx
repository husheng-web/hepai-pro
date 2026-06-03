import { View, Text } from '@tarojs/components'
import { PageShell } from '../../components/layout/PageShell'
import { StatusTag } from '../../components/ui/StatusTag'
import { Avatar } from '../../components/ui/Avatar'
import { useAppStore } from '../../store/appStore'
import { getMeetupsInbox } from '../../store/selectors'
import { MEETUP_STATUS } from '../../constants/status'
import type { StatusTagVariant } from '../../components/ui/StatusTag'
import { navigateTo } from '../../utils/navigation'
import styles from './index.module.scss'

const STATUS_MAP: Record<string, StatusTagVariant> = {
  [MEETUP_STATUS.PENDING]: 'pending',
  [MEETUP_STATUS.ACCEPTED]: 'accepted',
  [MEETUP_STATUS.FINDING]: 'finding',
  [MEETUP_STATUS.MET]: 'met',
  [MEETUP_STATUS.CANCELLED]: 'cancelled',
}

export default function InboxPage() {
  const state = useAppStore()
  const meetups = getMeetupsInbox(state)

  return (
    <PageShell showTabBar tabKey="meetup" headerProps={{ title: '约见收件箱' }}>
      <View className={styles.page}>
        {meetups.length === 0 ? (
          <Text className={styles.empty}>暂无约见</Text>
        ) : (
          meetups.map((m) => (
            <View
              key={m.id}
              className={styles.item}
              onClick={() => navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${m.id}`)}
            >
              <Avatar src={m.peer?.avatar} alt={m.targetName} size="sm" />
              <View className={styles.body}>
                <View className={styles.row}>
                  <Text className={styles.name}>{m.targetName}</Text>
                  <StatusTag variant={STATUS_MAP[m.status] ?? 'pending'} />
                </View>
                <Text className={styles.meta}>{m.time} · {m.point}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </PageShell>
  )
}
