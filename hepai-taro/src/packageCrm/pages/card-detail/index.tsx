import { View, Text, Image } from '@tarojs/components'
import { useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { EmptyState } from '../../../components/ui/EmptyState'
import { assets } from '../../../constants/assets'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import {
  getAiMatchReason,
  getDisplayMatchReason,
  getDisplayMatchScore,
  getUserById,
} from '../../../store/selectors'
import { copyTextToClipboard } from '../../../utils/helpers'
import { DEMO_TOAST } from '../../../constants/demoCopy'
import { goMeetupSend, navigateBack, navigateTo } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import styles from './index.module.scss'

const DEMAND_TAGS = ['优质AI设计服务商', '海外增长黑客团队', 'B端产品交互专家'] as const
const SUPPLY_TAGS = ['头部大厂业务资源', '千万级产品操盘经验', '出海合规指导'] as const

export default function CardDetailPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const { favoriteUser, unfavoriteUser, getIcebreakers, enhanceMatchReason } = useAppActions()
  const user = getUserById(state, id)
  const [reasonLoading, setReasonLoading] = useState(false)
  const [iceLoading, setIceLoading] = useState(false)
  const [icebreakers, setIcebreakers] = useState<string[]>([])
  const [iceFallback, setIceFallback] = useState(false)
  const [iceGenerated, setIceGenerated] = useState(false)

  if (!user) {
    return (
      <PageShell showHeader headerProps={{ title: '名片详情', showBack: true }}>
        <View className={styles.page}>
          <EmptyState title="用户不存在" description="返回匹配页继续浏览" />
          <View className={styles.exchangeBtn} onClick={() => navigateBack()}>
            <Text>返回匹配</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  const isFavorited = state.favorites.includes(user.id)
  const displayName = user.name === 'Alice Chen' ? '张伟' : user.name
  const titleLine = [user.title, user.company].filter(Boolean).join(' · ') || user.title || '—'
  const headerTitle = user.title ? `${displayName} - ${user.title}` : displayName
  const heroTags = [
    ...(user.industry ? [user.industry] : []),
    ...user.supply.slice(0, 2),
    ...user.demand.slice(0, 1),
  ]
    .filter((t, i, arr) => arr.indexOf(t) === i)
    .slice(0, 3)

  const aiReason = getAiMatchReason(state, user.id)
  const displayReason = getDisplayMatchReason(state, user)
  const displayScore = getDisplayMatchScore(state, user)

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

  const handleGenerateIcebreakers = async () => {
    if (!user?.id || iceLoading) return
    setIceLoading(true)
    try {
      const res = await getIcebreakers(user.id, { preferAiBackend: true })
      const topics = res.data?.icebreakers ?? res.data?.topics ?? []
      console.log('[card-detail] ai result source:', res.data?.isFallback ? 'fallback' : 'ai', 'count:', topics.length)
      if (topics.length > 0) {
        setIcebreakers(topics.slice(0, 3))
        setIceFallback(Boolean(res.data?.isFallback))
        setIceGenerated(true)
        if (res.data?.isFallback) showToast('AI 暂不可用，已为你生成基础破冰建议')
      } else {
        setIcebreakers([
          '可以从对方的行业经验切入，询问他最近关注的机会。',
          '可以围绕双方供需标签，聊一个具体合作场景。',
          '可以先从本次活动话题切入，再自然过渡到业务需求。',
        ])
        setIceFallback(true)
        setIceGenerated(true)
        showToast('AI 暂不可用，已为你生成基础破冰建议')
      }
    } catch {
      setIcebreakers([
        '可以从对方的行业经验切入，询问他最近关注的机会。',
        '可以围绕双方供需标签，聊一个具体合作场景。',
        '可以先从本次活动话题切入，再自然过渡到业务需求。',
      ])
      setIceFallback(true)
      setIceGenerated(true)
      showToast('AI 暂不可用，已为你生成基础破冰建议')
    } finally {
      setIceLoading(false)
    }
  }

  const handleCopyTopic = async (text: string) => {
    const ok = await copyTextToClipboard(text)
    showToast(ok ? '已复制话题' : '复制失败，请手动复制')
  }

  return (
    <PageShell
      bare
      showHeader
      showTabBar={false}
      headerProps={{
        title: headerTitle,
        showBack: true,
        showScan: false,
        showBell: false,
        rightSlot: (
          <View className={styles.moreBtn} onClick={() => showToast(DEMO_TOAST.notOpen)}>
            <Image src={assets.cardDetail.moreIcon} mode="aspectFit" />
          </View>
        ),
      }}
      className={styles.page}
    >
      <View className={styles.main}>
        <View className={styles.heroSection}>
          <View className={styles.heroCard}>
            <View className={styles.heroImageWrap}>
              <Image
                src={user.avatar || assets.cardDetail.heroPhoto}
                className={styles.heroImage}
                mode="aspectFill"
              />
            </View>
            <View className={styles.heroOverlay}>
              <View className={styles.activeRow}>
                <View className={styles.activeDot} />
                <Text className={styles.activeText}>会议现场活跃</Text>
              </View>
              <Text className={styles.heroName}>{displayName}</Text>
              <Text className={styles.heroTitle}>{titleLine}</Text>
              <View className={styles.heroTags}>
                {(heroTags.length > 0 ? heroTags : ['商务社交']).map((tag) => (
                  <Text key={tag} className={styles.glassTag}>{tag}</Text>
                ))}
              </View>
            </View>
          </View>

          <View className={styles.verifyRow}>
            <View className={styles.verifyCard}>
              <View className={styles.verifyIconWrap} data-variant="shield">
                <Image src={assets.cardDetail.shieldIcon} mode="aspectFit" />
              </View>
              <View>
                <Text className={styles.verifyLabel}>企业认证</Text>
                <Text className={styles.verifyValue}>已核实身份</Text>
              </View>
            </View>
            <View className={styles.verifyCard}>
              <View className={styles.verifyIconWrap} data-variant="thumb">
                <Image src={assets.cardDetail.thumbIcon} mode="aspectFit" />
              </View>
              <View>
                <Text className={styles.verifyLabel}>同行评价</Text>
                <Text className={styles.verifyValue}>极高信誉</Text>
              </View>
            </View>
          </View>
        </View>

        <View className={styles.aiCard}>
          <View className={styles.aiGlow} />
          <View className={styles.aiHeader}>
            <View className={styles.aiTitleRow}>
              <Image src={assets.onboarding.aiSparkle} className={styles.aiIcon} mode="aspectFit" />
              <Text className={styles.aiTitle}>AI 推荐合作切入点</Text>
            </View>
            <View className={styles.aiHeaderRight}>
              <View
                className={styles.reasonEnhanceBtn}
                onClick={() => void handleEnhanceReason()}
              >
                <Text>{reasonLoading ? '生成中…' : 'AI 优化推荐理由'}</Text>
              </View>
              <View className={styles.matchCol}>
                <Text className={styles.matchLabel}>匹配度</Text>
                <Text className={styles.matchValue}>{displayScore}%</Text>
              </View>
            </View>
          </View>
          <Text className={styles.aiBody}>{displayReason}</Text>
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

        <View className={styles.iceSection}>
          <View className={styles.iceHeader}>
            <View className={styles.aiTitleRow}>
              <Image src={assets.onboarding.aiSparkle} className={styles.aiIcon} mode="aspectFit" />
              <Text className={styles.iceTitle}>AI 破冰话题</Text>
            </View>
            <View
              className={styles.iceLinkBtn}
              onClick={() => navigateTo(`/pages/icebreaker/index?userId=${user.id}`)}
            >
              <Text>打开完整破冰助手</Text>
            </View>
          </View>
          <Text className={styles.iceHint}>适合线下第一次见面，自然开场不尬聊。</Text>
          <View
            className={styles.iceGenerateBtn}
            onClick={() => void handleGenerateIcebreakers()}
          >
            <Text>{iceLoading ? '生成中…' : '快速生成 3 条破冰话题'}</Text>
          </View>
          {iceGenerated && icebreakers.length > 0 && (
            <View className={styles.iceList}>
              {iceFallback && (
                <Text className={styles.iceFallbackNote}>
                  AI 暂时不可用，已为你生成基础破冰建议。
                </Text>
              )}
              {icebreakers.map((topic, idx) => (
                <View key={`${idx}-${topic.slice(0, 8)}`} className={styles.iceItem}>
                  <Text className={styles.iceQuote}>&ldquo;{topic}&rdquo;</Text>
                  <View className={styles.iceCopyBtn} onClick={() => void handleCopyTopic(topic)}>
                    <Text>复制</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        <View className={styles.bentoGrid}>
          <View className={styles.bentoCard}>
            <View className={styles.bentoHeader}>
              <Image src={assets.cardDetail.demandIcon} mode="aspectFit" />
              <Text>TA的需求</Text>
            </View>
            <View className={styles.demandTags}>
              {DEMAND_TAGS.map((tag) => (
                <Text key={tag} className={styles.demandPill}>{tag}</Text>
              ))}
            </View>
          </View>
          <View className={styles.bentoCard}>
            <View className={styles.bentoHeader}>
              <Image src={assets.cardDetail.supplyIcon} className={styles.supplyIconImg} mode="aspectFit" />
              <Text>TA能提供</Text>
            </View>
            <View className={styles.supplyTags}>
              {SUPPLY_TAGS.map((tag) => (
                <Text key={tag} className={styles.supplyPill}>{tag}</Text>
              ))}
            </View>
          </View>
        </View>

        <View className={styles.bioCard}>
          <View className={styles.bioTitleRow}>
            <Text className={styles.bioTitle}>个人简介</Text>
          </View>
          <Text className={styles.bioText}>
            拥有超过10年的互联网产品经验，专注于企业服务与人工智能商业化落地。曾主导多款千万
            DAU级别产品的从0到1。目前致力于探索人机共生时代的下一代工作范式，寻找有潜力的技术型创业团队进行深度合作或投资。
          </Text>
        </View>
      </View>

      <View className={styles.bottomBar}>
        <View
          className={styles.exchangeBtn}
          onClick={async () => {
            if (isFavorited) {
              const res = await unfavoriteUser(user.id)
              if (res.success) showToast('已取消收藏')
              else showToast(res.error ?? '操作失败')
            } else {
              const res = await favoriteUser(user.id)
              if (res.success) showToast('已收藏')
              else showToast(res.error ?? '操作失败')
            }
          }}
        >
          <Image src={assets.cardDetail.exchangeIcon} mode="aspectFit" />
          <Text>交换名片</Text>
        </View>
        <View
          className={styles.meetupBtn}
          onClick={() => void goMeetupSend(user.id)}
        >
          <Image src={assets.cardDetail.sendIcon} mode="aspectFit" />
          <Text>发送约见卡</Text>
        </View>
      </View>
    </PageShell>
  )
}
