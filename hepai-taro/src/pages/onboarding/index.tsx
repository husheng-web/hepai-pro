import { View, Text, Textarea, Picker } from '@tarojs/components'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { assets } from '../../constants/assets'
import { LOCAL_PROFILE_FALLBACK } from '../../services/aiService'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getCurrentActivity } from '../../store/selectors'
import { navigateTo } from '../../utils/navigation'
import { useRequireCloudLoginOnShow } from '../../utils/cloudAuthGuard'
import { showToast } from '../../utils/toast'
import styles from './index.module.scss'

const LEVELS = ['初级/执行', '中级/骨干', '高级/管理', '高管/创始人'] as const
const INDUSTRY_OPTIONS = [
  { value: 'ai', label: '人工智能 / SaaS' },
  { value: 'design', label: '设计 / 创意' },
  { value: 'finance', label: '金融 / 投资' },
] as const
const SUPPLY_TAGS = ['设计咨询', 'AI 技术落地'] as const
const DEMAND_TAGS = ['合伙人', '投资机会'] as const

export default function OnboardingPage() {
  useRequireCloudLoginOnShow()
  const state = useAppStore()
  const { completeOnboarding, parseProfile, setProfileDraft } = useAppActions()
  const [industryIdx, setIndustryIdx] = useState(0)
  const [level, setLevel] = useState<string>('中级/骨干')
  const [supply, setSupply] = useState<string[]>([...SUPPLY_TAGS])
  const [demand, setDemand] = useState<string[]>([...DEMAND_TAGS])
  const [introText, setIntroText] = useState('')
  const [parsing, setParsing] = useState(false)

  const industry = INDUSTRY_OPTIONS[industryIdx]?.value ?? INDUSTRY_OPTIONS[0].value

  const showCustomTagToast = () => showToast(DEMO_TOAST.customTag)
  const showUploadToast = () => showToast(DEMO_TOAST.uploadResume)

  const handleComplete = async () => {
    const industryLabel =
      INDUSTRY_OPTIONS.find((o) => o.value === industry)?.label ?? INDUSTRY_OPTIONS[0].label
    const res = await completeOnboarding({ supply, demand, title: level, industry: industryLabel })
    if (!res.success) {
      showToast(res.error ?? '保存失败，请稍后重试')
      return
    }
    navigateTo('/pages/profile-confirm/index')
  }

  const handleAiParse = async () => {
    const text = introText.trim()
    if (!text) {
      showToast('请先输入介绍')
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
        showToast('解析失败，请稍后重试')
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

      if (data.isFallback) showToast('AI 暂时不可用，已为你生成基础画像，可手动修改。')
      else showToast('画像解析完成，请确认信息')
      navigateTo('/pages/profile-confirm/index')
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
      showToast('AI 暂时不可用，已为你生成基础画像，可手动修改。')
      navigateTo('/pages/profile-confirm/index')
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
      <View className={styles.main}>
        <View className={styles.hero}>
          <Text className={styles.title}>欢迎来到和拍 Pro</Text>
          <Text className={styles.subtitle}>完善您的职业档案，开启精准 AI 匹配体验。</Text>
        </View>

        <View className={styles.formSection}>
          <View className={styles.basicCard}>
            <View className={styles.cardHeading}>
              <FigmaIcon src={assets.onboarding.userIcon} width={16} height={16} />
              <Text className={styles.cardTitle}>基本信息</Text>
            </View>
            <View className={styles.fieldGroup}>
              <Text className={styles.fieldLabel}>行业领域</Text>
              <Picker
                mode="selector"
                range={INDUSTRY_OPTIONS.map((o) => o.label)}
                value={industryIdx}
                onChange={(e) => setIndustryIdx(Number(e.detail.value))}
              >
                <View className={styles.selectWrap}>
                  <View className={styles.select}>
                    <Text>{INDUSTRY_OPTIONS[industryIdx]?.label}</Text>
                  </View>
                  <FigmaIcon src={assets.onboarding.chevronDown} width={12} height={8} className={styles.chevron} />
                </View>
              </Picker>
            </View>
            <View className={styles.fieldGroup}>
              <Text className={styles.fieldLabel}>当前职级</Text>
              <View className={styles.levelGrid}>
                {LEVELS.map((lv) => (
                  <View
                    key={lv}
                    className={[styles.levelPill, level === lv ? styles.levelPillActive : ''].join(' ')}
                    onClick={() => setLevel(lv)}
                  >
                    <Text>{lv}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View className={styles.radarCard}>
            <View className={styles.radarGlow} />
            <View className={styles.cardHeading}>
              <FigmaIcon src={assets.onboarding.radarIcon} width={20} height={16} />
              <Text className={styles.cardTitle}>供需雷达</Text>
            </View>
            <View className={styles.tagSection}>
              <Text className={styles.fieldLabel}>我能提供 (Supply)</Text>
              <View className={styles.tagRow}>
                {SUPPLY_TAGS.map((tag) => (
                  <View
                    key={tag}
                    className={[styles.supplyTag, supply.includes(tag) ? styles.supplyTagActive : ''].join(' ')}
                    onClick={() => toggleTag(supply, tag, setSupply)}
                  >
                    <Text>{tag}</Text>
                    {supply.includes(tag) && (
                      <FigmaIcon src={assets.onboarding.tagCloseSupply} size={10} />
                    )}
                  </View>
                ))}
                <View className={styles.customTag} onClick={showCustomTagToast}>
                  <FigmaIcon src={assets.onboarding.plusIcon} size={12} />
                  <Text>自定义</Text>
                </View>
              </View>
            </View>
            <View className={styles.tagSection}>
              <Text className={styles.fieldLabel}>我正在寻找 (Demand)</Text>
              <View className={styles.tagRow}>
                {DEMAND_TAGS.map((tag) => (
                  <View
                    key={tag}
                    className={[styles.demandTag, demand.includes(tag) ? styles.demandTagActive : ''].join(' ')}
                    onClick={() => toggleTag(demand, tag, setDemand)}
                  >
                    <Text>{tag}</Text>
                    {demand.includes(tag) && (
                      <FigmaIcon src={assets.onboarding.tagCloseDemand} size={10} />
                    )}
                  </View>
                ))}
                <View className={styles.customTag} onClick={showCustomTagToast}>
                  <FigmaIcon src={assets.onboarding.plusIcon} size={12} />
                  <Text>自定义</Text>
                </View>
              </View>
            </View>
          </View>

          <View className={styles.aiParseCard}>
            <View className={styles.cardHeading}>
              <FigmaIcon src={assets.onboarding.aiSparkle} width={20} height={16} />
              <Text className={styles.cardTitle}>AI 画像解析</Text>
            </View>
            <View className={styles.fieldGroup}>
              <Text className={styles.fieldLabel}>个人简介 / 公司 / 项目 / BP / 希望认识谁</Text>
              <Textarea
                className={styles.introTextarea}
                value={introText}
                onInput={(e) => setIntroText(String(e.detail.value))}
                placeholder="例如：我是某 SaaS 公司创始人，专注 AI 产品落地，希望认识投资人和渠道合作伙伴…"
              />
            </View>
            <View className={styles.aiParseBtn} onClick={() => void handleAiParse()}>
              <Text>{parsing ? '解析中…' : 'AI 解析画像'}</Text>
            </View>
          </View>

          <View className={styles.uploadCard} onClick={showUploadToast}>
            <View className={styles.uploadIconWrap}>
              <FigmaIcon src={assets.onboarding.uploadIcon} width={22} height={16} />
            </View>
            <Text className={styles.uploadTitle}>上传简历或 BP (可选)</Text>
            <Text className={styles.uploadDesc}>
              支持 PDF, DOCX 格式，最高 10MB。系统将自动提取关键信息优化匹配。
            </Text>
          </View>
        </View>
      </View>

      <View className={styles.ctaBar}>
        <View className={styles.ctaBtn} onClick={() => void handleComplete()}>
          <Text>生成商务画像</Text>
          <FigmaIcon src={assets.icons.arrowRight} size={16} className={styles.ctaArrow} />
        </View>
      </View>
    </PageShell>
  )
}
