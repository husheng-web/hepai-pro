import { View, Text, Image } from '@tarojs/components'
import { useMemo, useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { EmptyState } from '../../components/ui/EmptyState'
import { SimpleSheet } from '../../components/ui/SimpleSheet/SimpleSheet'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import {
  getAiMatchReason,
  getDisplayMatchReason,
  getDisplayMatchScore,
  getRecommendations,
} from '../../store/selectors'
import {
  filterMatchUsers,
  MATCH_FILTER_OPTIONS,
  type MatchFilterKey,
} from '../../utils/matchFilters'
import { safeText } from '../../utils/safeDisplay'
import { showToast } from '../../utils/toast'
import { navigateTo } from '../../utils/navigation'
import styles from './index.module.scss'

export default function MatchPage() {
  const { enhanceMatchReason } = useAppActions()
  const state = useAppStore()
  const rawList = getRecommendations(state)
  console.log('[match page] recommendations count', rawList.length)
  const [matchFilter, setMatchFilter] = useState<MatchFilterKey>('none')
  const [filterOpen, setFilterOpen] = useState(false)
  const list = useMemo(
    () => filterMatchUsers(state, rawList, matchFilter),
    [state, rawList, matchFilter],
  )
  const [index, setIndex] = useState(0)
  const [reasonLoading, setReasonLoading] = useState(false)
  const safeIndex = list.length > 0 ? Math.min(index, list.length - 1) : 0
  const user = list[safeIndex]

  const aiReason = user ? getAiMatchReason(state, user.id) : undefined
  const displayReason = user ? getDisplayMatchReason(state, user) : ''
  const displayScore = user ? getDisplayMatchScore(state, user) : 0

  const filterBtn = (
    <View className={styles.filterBtn} onClick={() => setFilterOpen(true)}>
      <FigmaIcon src={assets.icons.filter} width={20} height={20} />
      {matchFilter !== 'none' && <View className={styles.filterDot} />}
    </View>
  )

  const handleEnhanceReason = async () => {
    if (!user?.id || reasonLoading) return
    setReasonLoading(true)
    try {
      const res = await enhanceMatchReason(user.id)
      if (res.data?.fallback) showToast('AI 暂时不可用，已使用基础推荐理由。')
      else if (!res.data) showToast(res.error ?? '生成失败，请稍后重试')
    } catch {
      showToast('AI 暂时不可用，已使用基础推荐理由。')
    } finally {
      setReasonLoading(false)
    }
  }

  const handleFilterSelect = (key: MatchFilterKey) => {
    setMatchFilter(key)
    setIndex(0)
    setFilterOpen(false)
    if (key === 'none') showToast('已恢复默认推荐')
    else {
      const label = MATCH_FILTER_OPTIONS.find((o) => o.key === key)?.label ?? ''
      showToast(`筛选能力演示版已开启：${label}`)
    }
  }

  const filterSheet = (
    <SimpleSheet open={filterOpen} title="匹配筛选" onClose={() => setFilterOpen(false)}>
      <Text className={styles.filterIntro}>筛选仅影响当前推荐列表，与 AI 优化理由无关。</Text>
      <View className={styles.filterOptions}>
        {MATCH_FILTER_OPTIONS.map((opt) => (
          <View
            key={opt.key}
            className={`${styles.filterOption} ${matchFilter === opt.key ? styles.filterOptionActive : ''}`}
            onClick={() => handleFilterSelect(opt.key)}
          >
            <View className={styles.filterOptionText}>
              <Text className={styles.filterOptionLabel}>{opt.label}</Text>
              {opt.hint ? <Text className={styles.filterOptionHint}>{opt.hint}</Text> : null}
            </View>
          </View>
        ))}
      </View>
      {matchFilter !== 'none' && (
        <View className={styles.clearFilterBtn} onClick={() => handleFilterSelect('none')}>
          <Text>清除筛选</Text>
        </View>
      )}
    </SimpleSheet>
  )

  if (!user) {
    return (
      <PageShell
        showTabBar
        tabKey="match"
        headerProps={{
          title: 'AI 匹配',
          showScan: false,
          showBack: false,
          showBell: false,
          leftSlot: filterBtn,
        }}
      >
        <View className={styles.main}>
          <EmptyState
            title={matchFilter !== 'none' ? '当前筛选下暂无推荐' : '暂无推荐'}
            description="可清除筛选，或稍后再来查看新的人脉"
          />
        </View>
        {filterSheet}
      </PageShell>
    )
  }

  return (
    <PageShell
      showTabBar
      tabKey="match"
      headerProps={{
        title: 'AI 匹配',
        showScan: false,
        showBack: false,
        showBell: false,
        leftSlot: filterBtn,
      }}
    >
      <View className={styles.main}>
        <View className={styles.radar}>
          <View className={styles.ring1} />
          <View className={styles.ring2} />
          <View className={styles.ring3} />
          <View className={styles.node1} />
          <View className={styles.node2} />
          <View className={styles.node3} />
          <View className={styles.center}>
            <Text className={styles.score}>{displayScore}%</Text>
            <Text className={styles.scoreLabel}>高度匹配</Text>
          </View>
        </View>

        <View
          className={styles.matchCard}
          onClick={() => navigateTo(`/packageCrm/pages/card-detail/index?id=${user.id}`)}
        >
          <View className={styles.topAccent} />
          <View className={styles.cardHead}>
            <View className={styles.avatarRing}>
              <Image src={user.avatar || assets.avatars.aliceChen} mode="aspectFill" />
            </View>
            <View className={styles.cardInfo}>
              <Text className={styles.cardName}>
                {safeText(user.name, '参会嘉宾')}
                {user.nameEn ? ` (${user.nameEn})` : ''}
              </Text>
              <Text className={styles.cardMeta}>
                {safeText(user.title, '职位待完善')} @ {safeText(user.company, '公司待完善')}
              </Text>
            </View>
          </View>

          <View className={styles.reason} onClick={(e) => e.stopPropagation()}>
            <View className={styles.reasonHead}>
              <View className={styles.reasonHeadLeft}>
                <FigmaIcon src={assets.icons.starMatch} width={14} height={14} />
                <Text>AI 推荐理由</Text>
              </View>
              <View
                className={styles.reasonEnhanceBtn}
                onClick={(e) => {
                  e.stopPropagation()
                  void handleEnhanceReason()
                }}
              >
                <Text>{reasonLoading ? '生成中…' : 'AI 优化理由'}</Text>
              </View>
            </View>
            <Text className={styles.reasonText}>{safeText(displayReason, '基于活动场景与供需标签的匹配推荐')}</Text>
            {aiReason && aiReason.commonTopics.length > 0 && (
              <View className={styles.reasonTopics}>
                {aiReason.commonTopics.map((t) => (
                  <Text key={t} className={styles.reasonTopic}>{t}</Text>
                ))}
              </View>
            )}
            {aiReason?.suggestedAction ? (
              <Text className={styles.reasonAction}>{aiReason.suggestedAction}</Text>
            ) : null}
          </View>

          <View className={styles.tagsSection}>
            <View className={styles.tagRow}>
              <Text className={styles.tagLabel}>TA 提供</Text>
              <View className={styles.tagList}>
                {(user.supply.length > 0 ? user.supply.slice(0, 2) : ['待补充']).map((t) => (
                  <Text key={t} className={styles.supplyTag}>{t}</Text>
                ))}
              </View>
            </View>
            <View className={styles.tagRow}>
              <Text className={styles.tagLabel}>TA 需要</Text>
              <View className={styles.tagList}>
                {(user.demand.length > 0 ? user.demand.slice(0, 2) : ['待补充']).map((t) => (
                  <Text key={t} className={styles.needTag}>{t}</Text>
                ))}
              </View>
            </View>
          </View>

          <View className={styles.actions} onClick={(e) => e.stopPropagation()}>
            <View
              className={styles.sendBtn}
              onClick={() => navigateTo(`/packageMeetup/pages/meetup-send/index?id=${user.id}`)}
            >
              <FigmaIcon src={assets.meetupSend.sendIcon} width={19} height={16} />
              <Text>发送约见卡</Text>
            </View>
            <View
              className={styles.skipBtn}
              onClick={() => {
                if (list.length <= 1) {
                  showToast('暂无更多推荐')
                  return
                }
                setIndex((i) => (i + 1) % list.length)
              }}
            >
              <View className={styles.skipIcon}>
                <FigmaIcon src={assets.icons.matchIgnoreClose} width={16} height={16} />
              </View>
              <Text>忽略</Text>
            </View>
          </View>
        </View>
      </View>
      {filterSheet}
    </PageShell>
  )
}
