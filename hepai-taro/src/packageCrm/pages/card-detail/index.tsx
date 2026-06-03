import { View, Text } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { Avatar } from '../../../components/ui/Avatar'
import { Tag } from '../../../components/ui/Tag'
import { Button } from '../../../components/ui/Button'
import { useAppStore } from '../../../store/appStore'
import { getUserById, getDisplayMatchReason, getDisplayMatchScore } from '../../../store/selectors'
import { navigateTo } from '../../../utils/navigation'
import styles from './index.module.scss'

export default function CardDetailPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const user = getUserById(state, id)

  if (!user) return null

  return (
    <PageShell headerProps={{ title: '名片详情', variant: 'back' }}>
      <View className={styles.page}>
        <View className={styles.hero}>
          <Avatar src={user.avatar} alt={user.name} size="lg" />
          <Text className={styles.name}>{user.name}</Text>
          <Text className={styles.meta}>{user.title} · {user.company}</Text>
          <Text className={styles.score}>匹配度 {getDisplayMatchScore(state, user)}%</Text>
        </View>

        <View className={styles.tags}>
          {user.demand.map((t) => (
            <Tag key={t} variant="need">{t}</Tag>
          ))}
          {user.supply.map((t) => (
            <Tag key={t} variant="supply">{t}</Tag>
          ))}
        </View>

        <Text className={styles.reason}>{getDisplayMatchReason(state, user)}</Text>

        <Button
          fullWidth
          onClick={() => navigateTo(`/packageMeetup/pages/meetup-send/index?id=${user.id}`)}
        >
          发送约见卡
        </Button>
      </View>
    </PageShell>
  )
}
