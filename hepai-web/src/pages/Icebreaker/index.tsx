import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { useIcebreakers } from '../../hooks/useIcebreakers'
import { useAppStore } from '../../store/appStore'
import { getUserById } from '../../store/selectors'
import styles from './Icebreaker.module.css'

const CATEGORY_META = [
  {
    category: '共同关注领域',
    categoryIcon: assets.icebreaker.sparkle,
    categoryColor: 'var(--color-accent)',
    badge: '高频话题' as string | undefined,
    primary: true,
  },
  {
    category: '经历交集',
    categoryIcon: assets.icebreaker.briefcase,
    categoryColor: '#5c5892',
    badge: undefined,
    primary: false,
  },
  {
    category: '大会相关',
    categoryIcon: assets.icebreaker.calendar,
    categoryColor: '#903e77',
    badge: undefined,
    primary: false,
  },
]

export default function IcebreakerPage() {
  const { id = 'u1' } = useParams()
  const state = useAppStore()
  const peer = getUserById(state, id)
  const matchScore = peer?.matchScore ?? 92
  const { loading, topics, isFallback, generated, refresh, copyTopic } = useIcebreakers(peer?.id)

  useEffect(() => {
    if (peer?.id) {
      void refresh()
    }
  }, [peer?.id, refresh])

  if (!peer) {
    return (
      <PageShell
        headerProps={{
          title: '完整破冰助手',
          variant: 'back',
          showBack: true,
          showScan: false,
          showBell: false,
        }}
      >
        <RouteFallback title="用户不存在" backTo="/match" backLabel="返回匹配" />
      </PageShell>
    )
  }

  const displayTopics =
    topics.length > 0
      ? topics.map((text, i) => ({
          ...CATEGORY_META[i] ?? CATEGORY_META[CATEGORY_META.length - 1],
          text: text.startsWith('「') ? text : `「${text}」`,
        }))
      : loading
        ? []
        : CATEGORY_META.map((m) => ({ ...m, text: '' }))

  return (
    <PageShell
      headerProps={{
        title: '完整破冰助手',
        variant: 'back',
        showBack: true,
        showScan: false,
        showBell: false,
      }}
    >
      <div className={styles.page}>
        <header className={styles.hero}>
          <div className={styles.robotWrap}>
            <FigmaIcon src={assets.icebreaker.robot} width={56} height={56} />
          </div>
          <h1>完整破冰助手 · 匹配度 {matchScore}%</h1>
          <p>
            {loading ? (
              '正在生成高优互动话题…'
            ) : generated ? (
              <>
                已生成 3 条破冰话术，可换一批、复制话术，
                <br />
                用于现场开场。
              </>
            ) : (
              '完整破冰助手：可换一批、复制话术，用于现场开场。'
            )}
          </p>
        </header>

        {isFallback && generated && topics.length > 0 && (
          <p className={styles.fallbackNote}>AI 暂时不可用，已为你生成基础破冰建议。</p>
        )}

        <div className={styles.cards}>
          {loading && displayTopics.length === 0 && (
            <p className={styles.loadingHint}>生成中…</p>
          )}
          {displayTopics.map((topic, index) => (
            <article
              key={`${topic.category}-${index}`}
              className={styles.card}
              style={{ ['--accent' as string]: topic.categoryColor }}
            >
              <span className={styles.accentBar} />
              <div className={styles.cardTop}>
                <div className={styles.category}>
                  <FigmaIcon src={topic.categoryIcon} width={16} height={16} />
                  <span>{topic.category}</span>
                </div>
                {topic.badge && <span className={styles.freqBadge}>{topic.badge}</span>}
              </div>
              {topic.text ? (
                <p className={styles.quote}>{topic.text}</p>
              ) : (
                <p className={styles.quote}>…</p>
              )}
              <div className={styles.cardActions}>
                {topic.primary ? (
                  <button
                    type="button"
                    className={styles.btnSend}
                    disabled={loading || !topic.text}
                    onClick={() => void copyTopic(topic.text.replace(/^「|」$/g, ''), '已复制发送话术')}
                  >
                    <FigmaIcon src={assets.icebreaker.send} width={16} height={16} />
                    一键发送
                  </button>
                ) : (
                  <button
                    type="button"
                    className={styles.btnCopy}
                    disabled={loading || !topic.text}
                    onClick={() => void copyTopic(topic.text.replace(/^「|」$/g, ''))}
                  >
                    <FigmaIcon src={assets.icebreaker.copy} width={16} height={16} />
                    复制话题
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>

        <button
          type="button"
          className={styles.refresh}
          disabled={loading}
          onClick={() => void refresh()}
        >
          <FigmaIcon src={assets.icebreaker.refresh} width={16} height={16} />
          {loading ? '生成中…' : '换一批话题'}
        </button>
      </div>
    </PageShell>
  )
}
