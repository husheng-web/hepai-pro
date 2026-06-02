import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import {
  getAiMatchReason,
  getDisplayMatchReason,
  getDisplayMatchScore,
  getUserById,
} from '../../store/selectors'
import { copyTextToClipboard } from '../../utils/helpers'
import styles from './CardDetail.module.css'

const DEMAND_TAGS = ['优质AI设计服务商', '海外增长黑客团队', 'B端产品交互专家'] as const
const SUPPLY_TAGS = ['头部大厂业务资源', '千万级产品操盘经验', '出海合规指导'] as const

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { favoriteUser, unfavoriteUser, getIcebreakers, enhanceMatchReason } = useAppActions()
  const user = getUserById(state, id ?? 'u1')
  const [reasonLoading, setReasonLoading] = useState(false)
  const [iceLoading, setIceLoading] = useState(false)
  const [icebreakers, setIcebreakers] = useState<string[]>([])
  const [iceFallback, setIceFallback] = useState(false)
  const [iceGenerated, setIceGenerated] = useState(false)

  if (!user) {
    return (
      <PageShell showHeader headerProps={{ title: '名片详情', showBack: true }}>
        <RouteFallback title="用户不存在" backTo="/match" backLabel="返回匹配" />
      </PageShell>
    )
  }

  const isFavorited = state.favorites.includes(user.id)

  const displayName = user.name === 'Alice Chen' ? '张伟' : user.name
  const titleLine =
    [user.title, user.company].filter(Boolean).join(' · ') || user.title || '—'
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
      if (res.data) {
        if (res.data.fallback) {
          toast.show('AI 暂时不可用，已使用基础推荐理由。')
        }
      } else {
        toast.show(res.error ?? '生成失败，请稍后重试')
      }
    } catch {
      toast.show('AI 暂时不可用，已使用基础推荐理由。')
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
      if (topics.length > 0) {
        setIcebreakers(topics.slice(0, 3))
        setIceFallback(Boolean(res.data?.isFallback))
        setIceGenerated(true)
        if (res.data?.isFallback) {
          toast.show('AI 暂时不可用，已为你生成基础破冰建议。')
        }
      } else {
        toast.show('生成失败，请稍后重试')
      }
    } catch {
      toast.show('AI 暂时不可用，已为你生成基础破冰建议。')
    } finally {
      setIceLoading(false)
    }
  }

  const handleCopyTopic = async (text: string) => {
    const ok = await copyTextToClipboard(text)
    toast.show(ok ? '已复制话题' : '复制失败，请手动复制')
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
          <button type="button" className={styles.moreBtn} aria-label="更多">
            <img src={assets.cardDetail.moreIcon} alt="" />
          </button>
        ),
      }}
      className={styles.page}
    >
      <main className={styles.main}>
        {/* Hero — 48:389 */}
        <section className={styles.heroSection}>
          <div className={styles.heroCard}>
            <div className={styles.heroImageWrap}>
              <img
                src={user.avatar || assets.cardDetail.heroPhoto}
                alt={displayName}
                className={styles.heroImage}
              />
            </div>
            <div className={styles.heroOverlay}>
              <div className={styles.activeRow}>
                <span className={styles.activeDot} />
                <span className={styles.activeText}>会议现场活跃</span>
              </div>
              <h1 className={styles.heroName}>{displayName}</h1>
              <p className={styles.heroTitle}>{titleLine}</p>
              <div className={styles.heroTags}>
                {(heroTags.length > 0 ? heroTags : ['商务社交']).map((tag) => (
                  <span key={tag} className={styles.glassTag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Verification row — 48:410 */}
          <div className={styles.verifyRow}>
            <div className={styles.verifyCard}>
              <div className={styles.verifyIconWrap} data-variant="shield">
                <img src={assets.cardDetail.shieldIcon} alt="" />
              </div>
              <div>
                <p className={styles.verifyLabel}>企业认证</p>
                <p className={styles.verifyValue}>已核实身份</p>
              </div>
            </div>
            <div className={styles.verifyCard}>
              <div className={styles.verifyIconWrap} data-variant="thumb">
                <img src={assets.cardDetail.thumbIcon} alt="" />
              </div>
              <div>
                <p className={styles.verifyLabel}>同行评价</p>
                <p className={styles.verifyValue}>极高信誉</p>
              </div>
            </div>
          </div>
        </section>

        {/* AI Insight — 48:431 */}
        <section className={styles.aiCard}>
          <div className={styles.aiGlow} aria-hidden />
          <div className={styles.aiHeader}>
            <div className={styles.aiTitleRow}>
              <img src={assets.onboarding.aiSparkle} alt="" className={styles.aiIcon} />
              <h2 className={styles.aiTitle}>AI 推荐合作切入点</h2>
            </div>
            <div className={styles.aiHeaderRight}>
              <button
                type="button"
                className={styles.reasonEnhanceBtn}
                disabled={reasonLoading}
                onClick={() => void handleEnhanceReason()}
              >
                {reasonLoading ? '生成中…' : 'AI 优化推荐理由'}
              </button>
              <div className={styles.matchCol}>
                <span className={styles.matchLabel}>匹配度</span>
                <span className={styles.matchValue}>{displayScore}%</span>
              </div>
            </div>
          </div>
          <p className={styles.aiBody}>{displayReason}</p>
          {aiReason && aiReason.commonTopics.length > 0 && (
            <div className={styles.reasonTopics}>
              {aiReason.commonTopics.map((t) => (
                <span key={t} className={styles.reasonTopic}>
                  {t}
                </span>
              ))}
            </div>
          )}
          {aiReason?.suggestedAction && (
            <p className={styles.reasonAction}>{aiReason.suggestedAction}</p>
          )}
        </section>

        {/* Icebreakers — Phase 8A */}
        <section className={styles.iceSection}>
          <div className={styles.iceHeader}>
            <div className={styles.aiTitleRow}>
              <img src={assets.onboarding.aiSparkle} alt="" className={styles.aiIcon} />
              <h2 className={styles.iceTitle}>AI 破冰话题</h2>
            </div>
            <button
              type="button"
              className={styles.iceLinkBtn}
              onClick={() => navigate(`/icebreaker/${user.id}`)}
            >
              打开完整破冰助手
            </button>
          </div>
          <p className={styles.iceHint}>适合线下第一次见面，自然开场不尬聊。</p>
          <button
            type="button"
            className={styles.iceGenerateBtn}
            disabled={iceLoading}
            onClick={() => void handleGenerateIcebreakers()}
          >
            {iceLoading ? '生成中…' : '快速生成 3 条破冰话题'}
          </button>
          {iceGenerated && icebreakers.length > 0 && (
            <div className={styles.iceList}>
              {iceFallback && (
                <p className={styles.iceFallbackNote}>
                  AI 暂时不可用，已为你生成基础破冰建议。
                </p>
              )}
              {icebreakers.map((topic, idx) => (
                <div key={`${idx}-${topic.slice(0, 8)}`} className={styles.iceItem}>
                  <p className={styles.iceQuote}>&ldquo;{topic}&rdquo;</p>
                  <button
                    type="button"
                    className={styles.iceCopyBtn}
                    onClick={() => void handleCopyTopic(topic)}
                  >
                    复制
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Supply/Demand Bento — 48:446 */}
        <section className={styles.bentoGrid}>
          <div className={styles.bentoCard}>
            <div className={styles.bentoHeader}>
              <img src={assets.cardDetail.demandIcon} alt="" />
              <h3>TA的需求</h3>
            </div>
            <div className={styles.demandTags}>
              {DEMAND_TAGS.map((tag) => (
                <span key={tag} className={styles.demandPill}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className={styles.bentoCard}>
            <div className={styles.bentoHeader}>
              <img src={assets.cardDetail.supplyIcon} alt="" className={styles.supplyIconImg} />
              <h3>TA能提供</h3>
            </div>
            <div className={styles.supplyTags}>
              {SUPPLY_TAGS.map((tag) => (
                <span key={tag} className={styles.supplyPill}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Bio — 48:477 */}
        <section className={styles.bioCard}>
          <h2 className={styles.bioTitle}>个人简介</h2>
          <p className={styles.bioText}>
            拥有超过10年的互联网产品经验，专注于企业服务与人工智能商业化落地。曾主导多款千万
            DAU级别产品的从0到1。目前致力于探索人机共生时代的下一代工作范式，寻找有潜力的技术型创业团队进行深度合作或投资。
          </p>
        </section>
      </main>

      {/* Fixed bottom — 48:492 */}
      <div className={styles.bottomBar}>
        <button
          type="button"
          className={styles.exchangeBtn}
          onClick={async () => {
            if (isFavorited) {
              const res = await unfavoriteUser(user.id)
              if (res.success) toast.show('已取消收藏')
              else toast.show(res.error ?? '操作失败')
            } else {
              const res = await favoriteUser(user.id)
              if (res.success) toast.show('已收藏')
              else toast.show(res.error ?? '操作失败')
            }
          }}
        >
          <img src={assets.cardDetail.exchangeIcon} alt="" />
          交换名片
        </button>
        <button
          type="button"
          className={styles.meetupBtn}
          onClick={() => navigate(`/meetup/send/${user.id}`)}
        >
          <img src={assets.cardDetail.sendIcon} alt="" />
          发送约见卡
        </button>
      </div>
    </PageShell>
  )
}
