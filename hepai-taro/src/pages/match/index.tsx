import { View, Text } from '@tarojs/components'
import { useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { MatchCard } from '../../components/business/MatchCard'
import { Button } from '../../components/ui/Button'
import { useAppStore } from '../../store/appStore'
import {
  getRecommendations,
  getDisplayMatchReason,
  getDisplayMatchScore,
} from '../../store/selectors'
import { navigateTo } from '../../utils/navigation'
import styles from './index.module.scss'

export default function MatchPage() {
  const state = useAppStore()
  const list = getRecommendations(state)
  const [index, setIndex] = useState(0)
  const user = list[Math.min(index, Math.max(list.length - 1, 0))]

  if (!user) {
    return (
      <PageShell showTabBar tabKey="match" headerProps={{ title: '智能匹配' }}>
        <View className={styles.empty}>
          <Text>暂无推荐，请稍后再试</Text>
        </View>
      </PageShell>
    )
  }

  return (
    <PageShell showTabBar tabKey="match" headerProps={{ title: '智能匹配' }}>
      <View className={styles.page}>
        <MatchCard
          user={{
            ...user,
            matchScore: getDisplayMatchScore(state, user),
            reason: getDisplayMatchReason(state, user),
          }}
          onViewCard={(id) => navigateTo(`/packageCrm/pages/card-detail/index?id=${id}`)}
          onSendCard={(id) => navigateTo(`/packageMeetup/pages/meetup-send/index?id=${id}`)}
        />
        <View className={styles.actions}>
          <Button
            variant="outline"
            onClick={() => setIndex((i) => Math.min(i + 1, list.length - 1))}
          >
            下一位
          </Button>
          <Button
            variant="primary"
            onClick={() => navigateTo(`/packageMeetup/pages/meetup-send/index?id=${user.id}`)}
          >
            发约见卡
          </Button>
        </View>
        <Text className={styles.counter}>{index + 1} / {list.length}</Text>
      </View>
    </PageShell>
  )
}
