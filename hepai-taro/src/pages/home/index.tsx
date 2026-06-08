import { View, Text, Image, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useCallback, useEffect, useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { EmptyState } from '../../components/ui/EmptyState'
import { StatCard } from '../../components/ui/StatCard'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { getHomeStats, getFollowUps, getMeetupsInbox, getRecommendations } from '../../store/selectors'
import { useAppStore } from '../../store/appStore'
import { formatMatchScore } from '../../utils/helpers'
import { MEETUP_STATUS } from '../../constants/status'
import { goMatch, goProfile, navigateTo } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import { safeCount, safeText } from '../../utils/safeDisplay'
import styles from './index.module.scss'

type ScrollBarState = { canScroll: boolean; thumbWidth: number; thumbLeft: number }

export default function HomePage() {
  const state = useAppStore()
  const [scrollBar, setScrollBar] = useState<ScrollBarState>({
    canScroll: false,
    thumbWidth: 100,
    thumbLeft: 0,
  })
  const [scrollClientWidth, setScrollClientWidth] = useState(0)

  const stats = getHomeStats(state)
  const recommendations = getRecommendations(state)
  console.log('[home] recommendations count', recommendations.length)
  const quotaRemaining = safeCount(stats.quotaRemaining)
  const quotaTotal = safeCount(stats.quotaTotal, 3)
  const pendingMeetups = safeCount(stats.pendingMeetups)
  const activeTasks = safeCount(stats.activeTasks)

  const updateScrollBar = useCallback(
    (scrollLeft: number, scrollWidth: number) => {
      const clientWidth = scrollClientWidth
      if (!clientWidth || scrollWidth <= clientWidth + 2) {
        setScrollBar({ canScroll: false, thumbWidth: 100, thumbLeft: 0 })
        return
      }
      const thumbWidth = Math.max(18, (clientWidth / scrollWidth) * 100)
      const maxScroll = scrollWidth - clientWidth
      const thumbLeft = maxScroll > 0 ? (scrollLeft / maxScroll) * (100 - thumbWidth) : 0
      setScrollBar({ canScroll: true, thumbWidth, thumbLeft })
    },
    [scrollClientWidth],
  )

  useEffect(() => {
    if (recommendations.length === 0) return
    Taro.nextTick(() => {
      Taro.createSelectorQuery()
        .select('#home-rec-scroll')
        .boundingClientRect((rect) => {
          if (rect && !Array.isArray(rect) && rect.width) {
            setScrollClientWidth(rect.width)
          }
        })
        .exec()
    })
  }, [recommendations.length])
  const followUps = getFollowUps(state).filter(
    (f) => f.status === 'todo' || f.status === 'progressing',
  )
  const nextMeetup = getMeetupsInbox(state).find(
    (m) =>
      m.direction === 'received' &&
      (m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING),
  )

  return (
    <PageShell
      showTabBar
      tabKey="home"
      headerProps={{
        title: '和拍 Pro',
        showBell: false,
        onScan: () => navigateTo('/pages/scan/index'),
      }}
    >
      <View className={styles.main}>
        <View className={styles.bento}>
          <View className={styles.hero}>
            <View className={styles.heroGlow} />
            <View className={styles.heroTop}>
              <View className={styles.heroText}>
                <Text className={styles.heroLabel}>今日剩余约见卡</Text>
                <View className={styles.heroQuota}>
                  <Text className={styles.heroQuotaMain}>{quotaRemaining}</Text>
                  <Text className={styles.heroQuotaSub}>/{quotaTotal}</Text>
                </View>
              </View>
              <View className={styles.heroIcon}>
                <FigmaIcon src={assets.icons.heroCalendar} width={23} height={25} />
              </View>
            </View>
            <View className={styles.ctaBtn} onClick={() => void goMatch()}>
              <Text>立即发送约见邀请</Text>
              <FigmaIcon src={assets.icons.ctaArrowSmall} width={14} height={14} />
            </View>
          </View>

          <StatCard
            layout="bento"
            iconSrc={assets.icons.bentoClock}
            label="待确认约见"
            value={String(pendingMeetups)}
            sub="需尽快回复"
          />
          <StatCard
            layout="bento"
            iconSrc={assets.icons.bentoTarget}
            label="进行中任务"
            value={String(activeTasks)}
            sub="找人 & 合作"
          />
        </View>

        <View className={`${styles.section} ${styles.sectionCards}`}>
          <View className={styles.sectionHead}>
            <Text className={styles.sectionTitle}>今日高价值人脉</Text>
            <Text className={styles.link} onClick={() => void goMatch()}>
              查看全部
            </Text>
          </View>
          {recommendations.length === 0 ? (
            <EmptyState
              title="暂无推荐人脉"
              description="完善资料或稍后再来，系统会为您匹配高价值人脉"
            />
          ) : (
            <View className={styles.scrollWrap}>
              <ScrollView
                id="home-rec-scroll"
                scrollX
                className={styles.scroll}
                enableFlex
                onScroll={(e) => {
                  const { scrollLeft = 0, scrollWidth = 0 } = e.detail
                  updateScrollBar(scrollLeft, scrollWidth)
                }}
              >
                {recommendations.map((user) => (
                  <View key={user.id} className={styles.homeCard}>
                    <View className={styles.homeCardAccent} />
                    <View className={styles.cardRow}>
                      <View
                        className={styles.cardProfile}
                        onClick={() => navigateTo(`/packageCrm/pages/card-detail/index?id=${user.id}`)}
                      >
                        <Image
                          src={user.avatar || assets.avatars.aliceChen}
                          className={styles.cardAvatar}
                          mode="aspectFill"
                        />
                        <View className={styles.cardBody}>
                          <View className={styles.cardNameRow}>
                            <Text className={styles.cardName}>{safeText(user.name, '参会嘉宾')}</Text>
                            <View className={styles.scoreBadge}>
                              <FigmaIcon src={assets.icons.starMatch} width={12} height={12} />
                              <Text>{formatMatchScore(user.matchScore)}</Text>
                            </View>
                          </View>
                          <Text className={styles.cardMeta}>
                            {safeText(user.title, '职位待完善')} @ {safeText(user.company, '公司待完善')}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View className={styles.cardTags}>
                      <Text className={styles.cardTagDemand}>需求: {user.demand[0] ?? '待补充'}</Text>
                      <Text className={styles.cardTagSupply}>提供: {user.supply[0] ?? '待补充'}</Text>
                    </View>
                    <View
                      className={`${styles.cardBtn} ${styles.cardBtnPrimary}`}
                      onClick={() => navigateTo(`/packageMeetup/pages/meetup-send/index?id=${user.id}`)}
                    >
                      <Text>发送名片</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
              {scrollBar.canScroll && (
                <View className={styles.scrollBar}>
                  <View
                    className={styles.scrollThumb}
                    style={{
                      width: `${scrollBar.thumbWidth}%`,
                      left: `${scrollBar.thumbLeft}%`,
                    }}
                  />
                </View>
              )}
            </View>
          )}
        </View>

        <View className={styles.section}>
          <Text className={styles.sectionTitle}>待跟进任务</Text>
          <View className={styles.tasks}>
            {nextMeetup && (
              <View
                className={`${styles.task} ${styles.taskActive}`}
                onClick={() => navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${nextMeetup.id}`)}
              >
                <View className={styles.taskLeft}>
                  <View className={`${styles.taskIcon} ${styles.taskIconAccent}`}>
                    <FigmaIcon src={assets.icons.taskHandshake} width={22} height={20} />
                  </View>
                  <View>
                    <Text className={styles.taskTitle}>
                      与 {safeText(nextMeetup.targetName, '对方')} 的商务洽谈
                    </Text>
                    <Text className={styles.taskSub}>
                      {safeText(nextMeetup.time, '时间待定')}
                      {nextMeetup.point ? ` · ${nextMeetup.point}` : ''}
                    </Text>
                  </View>
                </View>
                <View className={styles.taskDot} />
              </View>
            )}
            {followUps.slice(0, nextMeetup ? 1 : 2).map((fu) => (
              <View
                key={fu.id}
                className={`${styles.task} ${styles.taskMuted}`}
                onClick={() => navigateTo(`/packageCrm/pages/contact-detail/index?id=${fu.contactId}`)}
              >
                <View className={styles.taskLeft}>
                  <View className={`${styles.taskIcon} ${styles.taskIconGray}`}>
                    <FigmaIcon src={assets.icons.taskDocument} width={16} height={20} />
                  </View>
                  <View>
                    <Text className={styles.taskTitle}>{safeText(fu.action, '待跟进')}</Text>
                    <Text className={styles.taskSub}>
                      {safeText(fu.targetName, '联系人')} · 截止 {safeText(fu.dueAt, '待定')}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
            {!nextMeetup && followUps.length === 0 && (
              <View className={`${styles.task} ${styles.taskMuted}`}>
                <View className={styles.taskLeft}>
                  <View className={`${styles.taskIcon} ${styles.taskIconGray}`}>
                    <FigmaIcon src={assets.icons.taskDocument} width={16} height={20} />
                  </View>
                  <View>
                    <Text className={styles.taskTitle}>完善个人供给侧信息</Text>
                    <Text className={styles.taskSub}>提升匹配精准度</Text>
                  </View>
                </View>
                <View className={styles.taskAction} onClick={() => void goProfile()}>
                  <Text>去完善</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </PageShell>
  )
}
