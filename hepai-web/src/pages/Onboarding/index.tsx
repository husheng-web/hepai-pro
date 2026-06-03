import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FixedBottomBar } from '../../components/layout/FixedBottomBar'
import { useToast } from '../../components/ui/Toast'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { assets } from '../../constants/assets'
import { LOCAL_PROFILE_FALLBACK } from '../../services/aiService'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getCurrentActivity } from '../../store/selectors'
import styles from './Onboarding.module.css'

const LEVELS = ['初级/执行', '中级/骨干', '高级/管理', '高管/创始人'] as const
const INDUSTRY_OPTIONS = [
  { value: 'ai', label: '人工智能 / SaaS' },
  { value: 'design', label: '设计 / 创意' },
  { value: 'finance', label: '金融 / 投资' },
] as const
const SUPPLY_TAGS = ['设计咨询', 'AI 技术落地'] as const
const DEMAND_TAGS = ['合伙人', '投资机会'] as const

export default function OnboardingPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { completeOnboarding, parseProfile, setProfileDraft } = useAppActions()
  const [industry, setIndustry] = useState<string>(INDUSTRY_OPTIONS[0].value)
  const [level, setLevel] = useState<string>('中级/骨干')
  const [supply, setSupply] = useState<string[]>([...SUPPLY_TAGS])
  const [demand, setDemand] = useState<string[]>([...DEMAND_TAGS])
  const [introText, setIntroText] = useState('')
  const [parsing, setParsing] = useState(false)

  const showCustomTagToast = () => toast.show(DEMO_TOAST.customTag)
  const showUploadToast = () => toast.show(DEMO_TOAST.uploadResume)

  const handleComplete = async () => {
    const industryLabel =
      INDUSTRY_OPTIONS.find((o) => o.value === industry)?.label ?? INDUSTRY_OPTIONS[0].label
    const res = await completeOnboarding({ supply, demand, title: level, industry: industryLabel })
    if (!res.success) return
    navigate('/onboarding/confirm')
  }

  const handleAiParse = async () => {
    const text = introText.trim()
    if (!text) {
      toast.show('请先输入介绍')
      return
    }
    if (parsing) return

    setParsing(true)
    try {
      const activity = getCurrentActivity(state)
      const res = await parseProfile({
        text,
        activityContext: {
          name: activity?.name ?? '商务活动',
          scene: '线下会议社交',
        },
      })

      const data = res.data
      if (!data) {
        toast.show('解析失败，请稍后重试')
        return
      }

      setProfileDraft({
        name: data.name || state.currentUser.name,
        title: data.title,
        company: data.company || state.currentUser.company,
        industry: data.industry,
        supply: data.supplyTags,
        demand: data.demandTags,
        summary: data.summary,
        confidence: data.confidence,
        needManualReview: data.needManualReview,
        isFallback: data.isFallback,
      })

      if (data.isFallback) {
        toast.show('AI 暂时不可用，已为你生成基础画像，可手动修改。')
      } else {
        toast.show('画像解析完成，请确认信息')
      }
      navigate('/onboarding/confirm')
    } catch {
      const fb = LOCAL_PROFILE_FALLBACK
      setProfileDraft({
        name: fb.name || state.currentUser.name,
        title: fb.title,
        company: fb.company || state.currentUser.company,
        industry: fb.industry,
        supply: fb.supplyTags,
        demand: fb.demandTags,
        summary: fb.summary,
        confidence: fb.confidence,
        needManualReview: fb.needManualReview,
        isFallback: true,
      })
      toast.show('AI 暂时不可用，已为你生成基础画像，可手动修改。')
      navigate('/onboarding/confirm')
    } finally {
      setParsing(false)
    }
  }

  const toggleTag = (list: string[], tag: string, setter: (v: string[]) => void) => {
    setter(list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag])
  }

  return (
    <PageShell
      bare
      showHeader
      showTabBar={false}
      headerProps={{
        title: '10 秒建立商务画像',
        showBack: true,
        showScan: false,
        showBell: false,
      }}
      className={styles.page}
    >
      <div className={styles.main}>
        <header className={styles.hero}>
          <h1 className={styles.title}>欢迎来到和拍 Pro</h1>
          <p className={styles.subtitle}>完善您的职业档案，开启精准 AI 匹配体验。</p>
        </header>

        <div className={styles.formSection}>
          {/* 基本信息 Card — Figma 48:10 */}
          <section className={styles.basicCard}>
            <div className={styles.cardHeading}>
              <img src={assets.onboarding.userIcon} alt="" className={styles.cardIcon16} />
              <h2 className={styles.cardTitle}>基本信息</h2>
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>行业领域</label>
              <div className={styles.selectWrap}>
                <select
                  className={styles.select}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                >
                  {INDUSTRY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <img src={assets.onboarding.chevronDown} alt="" className={styles.chevron} />
              </div>
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>当前职级</label>
              <div className={styles.levelGrid}>
                {LEVELS.map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    className={[styles.levelPill, level === lv ? styles.levelPillActive : ''].join(' ')}
                    onClick={() => setLevel(lv)}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 供需雷达 Card — Figma 48:44 */}
          <section className={styles.radarCard}>
            <div className={styles.radarGlow} aria-hidden />
            <div className={styles.cardHeading}>
              <img src={assets.onboarding.radarIcon} alt="" className={styles.cardIcon20} />
              <h2 className={styles.cardTitle}>供需雷达</h2>
            </div>
            <div className={styles.tagSection}>
              <label className={styles.fieldLabel}>我能提供 (Supply)</label>
              <div className={styles.tagRow}>
                {SUPPLY_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={[styles.supplyTag, supply.includes(tag) ? styles.supplyTagActive : ''].join(' ')}
                    onClick={() => toggleTag(supply, tag, setSupply)}
                  >
                    {tag}
                    {supply.includes(tag) && (
                      <img src={assets.onboarding.tagCloseSupply} alt="" className={styles.tagClose} />
                    )}
                  </button>
                ))}
                <button type="button" className={styles.customTag} onClick={showCustomTagToast}>
                  <img src={assets.onboarding.plusIcon} alt="" className={styles.plusIcon} />
                  自定义
                </button>
              </div>
            </div>
            <div className={styles.tagSection}>
              <label className={styles.fieldLabel}>我正在寻找 (Demand)</label>
              <div className={styles.tagRow}>
                {DEMAND_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={[styles.demandTag, demand.includes(tag) ? styles.demandTagActive : ''].join(' ')}
                    onClick={() => toggleTag(demand, tag, setDemand)}
                  >
                    {tag}
                    {demand.includes(tag) && (
                      <img src={assets.onboarding.tagCloseDemand} alt="" className={styles.tagClose} />
                    )}
                  </button>
                ))}
                <button type="button" className={styles.customTag} onClick={showCustomTagToast}>
                  <img src={assets.onboarding.plusIcon} alt="" className={styles.plusIcon} />
                  自定义
                </button>
              </div>
            </div>
          </section>

          {/* AI 画像解析 */}
          <section className={styles.aiParseCard}>
            <div className={styles.cardHeading}>
              <img src={assets.onboarding.aiSparkle} alt="" className={styles.cardIcon20} />
              <h2 className={styles.cardTitle}>AI 画像解析</h2>
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="intro-text">
                个人简介 / 公司 / 项目 / BP / 希望认识谁
              </label>
              <textarea
                id="intro-text"
                className={styles.introTextarea}
                value={introText}
                onChange={(e) => setIntroText(e.target.value)}
                placeholder="例如：我是某 SaaS 公司创始人，专注 AI 产品落地，希望认识投资人和渠道合作伙伴…"
                rows={5}
              />
            </div>
            <button
              type="button"
              className={styles.aiParseBtn}
              onClick={handleAiParse}
              disabled={parsing}
            >
              {parsing ? '解析中…' : 'AI 解析画像'}
            </button>
          </section>

          {/* 上传 — Figma 48:87 */}
          <button
            type="button"
            className={styles.uploadCard}
            onClick={showUploadToast}
            aria-label="上传简历或 BP"
          >
            <div className={styles.uploadIconWrap}>
              <img src={assets.onboarding.uploadIcon} alt="" className={styles.uploadIcon} />
            </div>
            <h3 className={styles.uploadTitle}>上传简历或 BP (可选)</h3>
            <p className={styles.uploadDesc}>
              支持 PDF, DOCX 格式，最高 10MB。系统将自动提取关键信息优化匹配。
            </p>
          </button>
        </div>
      </div>

      <FixedBottomBar variant="gradient">
        <button type="button" className={styles.ctaBtn} onClick={handleComplete}>
          <span>生成商务画像</span>
          <img src={assets.icons.arrowRight} alt="" className={styles.ctaArrow} />
        </button>
      </FixedBottomBar>
    </PageShell>
  )
}
