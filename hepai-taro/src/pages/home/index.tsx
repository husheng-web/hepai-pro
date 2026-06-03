import { View, Text, ScrollView } from '@tarojs/components'
import { PageShell } from '../../components/layout/PageShell'
import { MatchCard } from '../../components/business/MatchCard'
import { useAppStore } from '../../store/appStore'
import {
  getHomeStats,
  getRecommendations,
  getFollowUps,
  getMeetupsInbox,
  getDisplayMatchReason,
  getDisplayMatchScore,
} from '../../store/selectors'
import { MEETUP_STATUS } from '../../constants/status'
import { navigateTo } from '../../utils/navigation'
import styles from './index.module.scss'

export default function HomePage() {
  const state = useAppStore()
  const stats = getHomeStats(state)
  const recommendations = getRecommendations(state)
  const followUps = getFollowUps(state).filter(
    (f) => f.status === 'todo' || f.status === 'progressing',
  )
  const nextMeetup = getMeetupsInbox(state).find(
    (m) =>
      m.direction === 'received' &&
      (m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING),
  )

  return (
    <PageShell showTabBar tabKey="home">
      <View className={styles.page}>
        <Text className={styles.greeting}>你好，{state.currentUser?.name ?? '参会者'}</Text>

        <View className={styles.stats}>
          <View className={styles.stat}>
            <Text className={styles.statNum}>{stats.pendingMeetups}</Text>
            <Text className={styles.statLabel}>待确认约见</Text>
          </View>
          <View className={styles.stat}>
            <Text className={styles.statNum}>{stats.followPending}</Text>
            <Text className={styles.statLabel}>今日待跟进</Text>
          </View>
          <View className={styles.stat}>
            <Text className={styles.statNum}>{stats.activeTasks}</Text>
            <Text className={styles.statLabel}>推进中合作</Text>
          </View>
        </View>

        {nextMeetup && (
          <View
            className={styles.banner}
            onClick={() => navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${nextMeetup.id}`)}
          >
            <Text className={styles.bannerTitle}>下一场约见</Text>
            <Text className={styles.bannerMeta}>{nextMeetup.targetName} · {nextMeetup.time}</Text>
          </View>
        )}

        <Text className={styles.sectionTitle}>为你推荐</Text>
        <ScrollView scrollX className={styles.scroll}>
          <View className={styles.scrollInner}>
            {recommendations.map((user) => (
              <View key={user.id} className={styles.cardWrap}>
                <MatchCard
                  user={{
                    ...user,
                    matchScore: getDisplayMatchScore(state, user),
                    reason: getDisplayMatchReason(state, user),
                  }}
                  compact
                  onClick={(id) => navigateTo(`/packageCrm/pages/card-detail/index?id=${id}`)}
                />
              </View>
            ))}
          </View>
        </ScrollView>

        {followUps.length > 0 && (
          <>
            <Text className={styles.sectionTitle}>待跟进</Text>
            {followUps.slice(0, 3).map((f) => (
              <View key={f.id} className={styles.followItem}>
                <Text className={styles.followTitle}>{f.contactName}</Text>
                <Text className={styles.followMeta}>{f.summary}</Text>
              </View>
            ))}
          </>
        )}
      </View>
    </PageShell>
  )
}
