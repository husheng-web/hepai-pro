import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FixedBottomBar } from '../../components/layout/FixedBottomBar'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import type { AppState, ProfileDraft } from '../../store/appTypes'
import styles from './ProfileConfirm.module.css'

type ConfirmForm = ProfileDraft

function mapCurrentUserToDraft(user: AppState['currentUser']): ConfirmForm {
  return {
    name: user.name,
    title: user.title ?? '',
    company: user.company ?? '',
    industry: user.industry ?? '',
    supply: [...(user.supply ?? [])],
    demand: [...(user.demand ?? [])],
    summary: user.summary ?? '',
    confidence: 0.86,
    needManualReview: false,
    isFallback: false,
  }
}

function EditableTags({
  tags,
  variant,
  onChange,
}: {
  tags: string[]
  variant: 'supply' | 'demand'
  onChange: (tags: string[]) => void
}) {
  const [input, setInput] = useState('')
  const chipClass = variant === 'supply' ? styles.supplyChip : styles.demandChip
  const closeIcon =
    variant === 'supply' ? assets.onboarding.chipCloseSupply : assets.onboarding.chipCloseDemand

  const addTag = () => {
    const tag = input.trim()
    if (!tag || tags.includes(tag)) return
    onChange([...tags, tag])
    setInput('')
  }

  const removeTag = (tag: string) => {
    onChange(tags.filter((t) => t !== tag))
  }

  return (
    <div className={styles.tagGrid}>
      {tags.map((tag) => (
        <span key={tag} className={chipClass}>
          {tag}
          <button type="button" className={styles.chipRemoveBtn} onClick={() => removeTag(tag)}>
            <img src={closeIcon} alt="" className={styles.chipClose} />
          </button>
        </span>
      ))}
      <div className={styles.tagInputWrap}>
        <input
          type="text"
          className={styles.tagInput}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addTag()
            }
          }}
          placeholder="添加标签"
        />
        <button type="button" className={styles.addChip} onClick={addTag} aria-label="添加">
          <img src={assets.onboarding.chipAdd} alt="" />
        </button>
      </div>
    </div>
  )
}

export default function ProfileConfirmPage() {
  const navigate = useNavigate()
  const state = useAppStore()
  const { confirmProfile, hydrateApp } = useAppActions()

  const draft = state.profileDraft
  const base = draft ?? mapCurrentUserToDraft(state.currentUser)
  const [form, setForm] = useState<ConfirmForm>(base)

  const confidencePct = Math.round(form.confidence * 100)
  const showReviewHint = form.confidence < 0.6 || form.needManualReview
  const showFallbackHint = form.isFallback

  const patch = (partial: Partial<ConfirmForm>) => {
    setForm((prev) => ({ ...prev, ...partial }))
  }

  const handleConfirm = async () => {
    const res = await confirmProfile({
      name: form.name || state.currentUser.name,
      title: form.title,
      company: form.company,
      industry: form.industry,
      summary: form.summary,
      supply: form.supply,
      demand: form.demand,
    })
    if (!res.success) return
    try {
      await hydrateApp()
    } catch {
      /* boot hydrate may retry on home */
    }
    navigate('/home')
  }

  return (
    <PageShell bare showHeader={false} showTabBar={false} className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.headerTitle}>AI 已为你生成商务画像</h1>
        <p className={styles.headerSub}>请确认以下信息，匹配结果将基于这些内容生成</p>
      </header>

      <main className={styles.main}>
        <div className={styles.confidenceBanner}>
          <img src={assets.onboarding.aiSparkle} alt="" className={styles.sparkleIcon} />
          <div className={styles.confidenceText}>
            <p className={styles.confidenceLine}>
              <span className={styles.confidenceLabel}>AI 置信度 </span>
              <span className={styles.confidenceValue}>{confidencePct}%</span>
            </p>
            <p className={styles.confidenceHint}>建议确认后开始匹配</p>
          </div>
        </div>

        {(showReviewHint || showFallbackHint) && (
          <div className={styles.hintBanner}>
            {showReviewHint && (
              <p className={styles.hintText}>AI 判断可能不完整，请确认后再继续。</p>
            )}
            {showFallbackHint && (
              <p className={styles.hintText}>当前为基础画像，请根据实际情况补充。</p>
            )}
          </div>
        )}

        <section className={styles.listCard}>
          <div className={styles.listHeader}>
            <h2 className={styles.listTitle}>基本信息</h2>
          </div>
          <div className={styles.listBody}>
            <div className={styles.fieldRow}>
              <label className={styles.rowLabel} htmlFor="profile-name">
                姓名
              </label>
              <input
                id="profile-name"
                className={styles.fieldInput}
                value={form.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </div>
            <div className={styles.fieldRow}>
              <label className={styles.rowLabel} htmlFor="profile-company">
                公司
              </label>
              <input
                id="profile-company"
                className={styles.fieldInput}
                value={form.company}
                onChange={(e) => patch({ company: e.target.value })}
              />
            </div>
            <div className={styles.fieldRow}>
              <label className={styles.rowLabel} htmlFor="profile-title">
                职位
              </label>
              <input
                id="profile-title"
                className={styles.fieldInput}
                value={form.title}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </div>
            <div className={styles.fieldRow}>
              <label className={styles.rowLabel} htmlFor="profile-industry">
                行业
              </label>
              <input
                id="profile-industry"
                className={styles.fieldInput}
                value={form.industry}
                onChange={(e) => patch({ industry: e.target.value })}
              />
            </div>
            <div className={styles.purposeBlock}>
              <label className={styles.rowLabel} htmlFor="profile-summary">
                参会目的 / 简介
              </label>
              <textarea
                id="profile-summary"
                className={styles.summaryTextarea}
                value={form.summary}
                onChange={(e) => patch({ summary: e.target.value })}
                rows={3}
              />
            </div>
          </div>
        </section>

        <section className={styles.tagCard}>
          <div className={styles.tagCardHeader}>
            <img src={assets.onboarding.supplyArrow} alt="" className={styles.tagCardIcon} />
            <h2 className={styles.tagCardTitle}>我能提供 Supply</h2>
          </div>
          <EditableTags
            tags={form.supply}
            variant="supply"
            onChange={(supply) => patch({ supply })}
          />
        </section>

        <section className={styles.tagCard}>
          <div className={styles.tagCardHeader}>
            <img src={assets.onboarding.radarIcon} alt="" className={styles.tagCardIconDemand} />
            <h2 className={styles.tagCardTitle}>我正在寻找 Demand</h2>
          </div>
          <EditableTags
            tags={form.demand}
            variant="demand"
            onChange={(demand) => patch({ demand })}
          />
        </section>
      </main>

      <FixedBottomBar variant="gradient">
        <button type="button" className={styles.confirmBtn} onClick={handleConfirm}>
          <span>确认并开始匹配</span>
          <img src={assets.icons.arrowRight} alt="" className={styles.confirmArrow} />
        </button>
      </FixedBottomBar>
    </PageShell>
  )
}
