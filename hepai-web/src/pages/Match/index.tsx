import { useMemo, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { BottomSheet } from '../../components/ui/BottomSheet/BottomSheet'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useToast } from '../../components/ui/Toast'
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
import styles from './Match.module.css'

export default function MatchPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { enhanceMatchReason } = useAppActions()
  const state = useAppStore()
  const rawList = getRecommendations(state)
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

  const goToCard = () => {
    if (user) navigate(`/card/${user.id}`)
  }

  const handleCardKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      goToCard()
    }
  }

  const aiReason = user ? getAiMatchReason(state, user.id) : undefined
  const displayReason = user ? getDisplayMatchReason(state, user) : ''
  const displayScore = user ? getDisplayMatchScore(state, user) : 0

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

  const handleFilterSelect = (key: MatchFilterKey) => {
    setMatchFilter(key)
    setIndex(0)
    setFilterOpen(false)
    const label = MATCH_FILTER_OPTIONS.find((o) => o.key === key)?.label ?? ''
    if (key === 'none') {
      toast.show('已恢复默认推荐')
    } else {
      toast.show(`筛选能力演示版已开启：${label}`)
    }
  }

  if (!user) {
    return (
      <PageShell
        showTabBar
        headerProps={{
          title: 'AI 匹配',
          showScan: false,
          variant: 'back',
          showBack: true,
          rightSlot: (
            <button
              type="button"
              className={styles.filterBtn}
              aria-label="筛选"
              onClick={() => setFilterOpen(true)}
            >
              <FigmaIcon src={assets.icons.filter} width={20} height={20} />
              {matchFilter !== 'none' && <span className={styles.filterDot} aria-hidden />}
            </button>
          ),
        }}
      >
        <div className={styles.main}>
          {matchFilter !== 'none' ? '当前筛选下暂无推荐' : '暂无推荐'}
          {matchFilter !== 'none' && (
            <button type="button" className={styles.clearFilterBtn} onClick={() => handleFilterSelect('none')}>
              清除筛选
            </button>
          )}
        </div>
        <BottomSheet open={filterOpen} title="匹配筛选" onClose={() => setFilterOpen(false)}>
          <p className={styles.filterIntro}>筛选仅影响当前推荐列表，与 AI 优化理由无关。</p>
          <div className={styles.filterOptions}>
            {MATCH_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`${styles.filterOption} ${matchFilter === opt.key ? styles.filterOptionActive : ''}`}
                onClick={() => handleFilterSelect(opt.key)}
              >
                <span className={styles.filterOptionText}>
                  <span className={styles.filterOptionLabel}>{opt.label}</span>
                  {opt.hint && <span className={styles.filterOptionHint}>{opt.hint}</span>}
                </span>
              </button>
            ))}
          </div>
          {matchFilter !== 'none' && (
            <button type="button" className={styles.clearFilterBtn} onClick={() => handleFilterSelect('none')}>
              清除筛选
            </button>
          )}
        </BottomSheet>
      </PageShell>
    )
  }

  return (
    <PageShell
      showTabBar
      headerProps={{
        title: 'AI 匹配',
        variant: 'back',
        showBack: true,
        showScan: false,
        showBell: false,
        rightSlot: (
          <button
            type="button"
            className={styles.filterBtn}
            aria-label="筛选"
            onClick={() => setFilterOpen(true)}
          >
            <FigmaIcon src={assets.icons.filter} width={20} height={20} />
            {matchFilter !== 'none' && <span className={styles.filterDot} aria-hidden />}
          </button>
        ),
      }}
    >
      <div className={styles.main}>
        <div className={styles.radar}>
          <span className={styles.ring1} aria-hidden />
          <span className={styles.ring2} aria-hidden />
          <span className={styles.ring3} aria-hidden />
          <span className={styles.node1} aria-hidden />
          <span className={styles.node2} aria-hidden />
          <span className={styles.node3} aria-hidden />
          <div className={styles.center}>
            <p className={styles.score}>{displayScore}%</p>
            <p className={styles.scoreLabel}>高度匹配</p>
          </div>
        </div>

        <article
          className={styles.matchCard}
          onClick={goToCard}
          onKeyDown={handleCardKeyDown}
          role="button"
          tabIndex={0}
          aria-label={`查看 ${user.name} 的名片`}
        >
          <div className={styles.topAccent} aria-hidden />
          <div className={styles.cardHead}>
            <div className={styles.avatarRing}>
              <img src={user.avatar} alt={user.name} draggable={false} />
            </div>
            <div className={styles.cardInfo}>
              <h2>
                {user.name}
                {user.nameEn ? ` (${user.nameEn})` : ''}
              </h2>
              <p>
                {user.title} @ {user.company}
              </p>
            </div>
          </div>

          <div className={styles.reason} onClick={(e) => e.stopPropagation()}>
            <div className={styles.reasonHead}>
              <div className={styles.reasonHeadLeft}>
                <FigmaIcon src={assets.icons.starMatch} width={14} height={14} />
                <span>AI 推荐理由</span>
              </div>
              <button
                type="button"
                className={styles.reasonEnhanceBtn}
                disabled={reasonLoading}
                onClick={(e) => {
                  e.stopPropagation()
                  void handleEnhanceReason()
                }}
              >
                {reasonLoading ? '生成中…' : 'AI 优化理由'}
              </button>
            </div>
            <p>{displayReason}</p>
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
          </div>

          <div className={styles.tagsSection}>
            <div className={styles.tagRow}>
              <span className={styles.tagLabel}>TA 提供</span>
              <div className={styles.tagList}>
                {user.supply.slice(0, 2).map((t) => (
                  <span key={t} className={styles.supplyTag}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className={styles.tagRow}>
              <span className={styles.tagLabel}>TA 需要</span>
              <div className={styles.tagList}>
                {user.demand.slice(0, 2).map((t) => (
                  <span key={t} className={styles.needTag}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.actions} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.sendBtn}
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/meetup/send/${user.id}`)
              }}
            >
              <FigmaIcon src={assets.meetupSend.sendIcon} width={19} height={16} />
              发送约见卡
            </button>
            <button
              type="button"
              className={styles.skipBtn}
              onClick={(e) => {
                e.stopPropagation()
                setIndex((i) => (list.length <= 1 ? 0 : (i + 1) % list.length))
              }}
            >
              <span className={styles.skipIcon}>
                <FigmaIcon src={assets.icons.matchIgnoreClose} width={16} height={16} />
              </span>
              忽略
            </button>
          </div>
        </article>
      </div>

      <BottomSheet open={filterOpen} title="匹配筛选" onClose={() => setFilterOpen(false)}>
        <p className={styles.filterIntro}>筛选仅影响当前推荐列表，与 AI 优化理由无关。</p>
        <div className={styles.filterOptions}>
          {MATCH_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`${styles.filterOption} ${matchFilter === opt.key ? styles.filterOptionActive : ''}`}
              onClick={() => handleFilterSelect(opt.key)}
            >
              <span className={styles.filterOptionText}>
                <span className={styles.filterOptionLabel}>{opt.label}</span>
                {opt.hint && <span className={styles.filterOptionHint}>{opt.hint}</span>}
              </span>
            </button>
          ))}
        </div>
        {matchFilter !== 'none' && (
          <button type="button" className={styles.clearFilterBtn} onClick={() => handleFilterSelect('none')}>
            清除筛选
          </button>
        )}
      </BottomSheet>
    </PageShell>
  )
}
