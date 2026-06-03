import { View, Text, Textarea } from '@tarojs/components'
import { useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { Button } from '../../components/ui/Button'
import { useAppActions } from '../../hooks/useAppActions'
import { redirectTo } from '../../utils/navigation'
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
  const { completeOnboarding } = useAppActions()
  const [industry, setIndustry] = useState(INDUSTRY_OPTIONS[0].value)
  const [level, setLevel] = useState<string>(LEVELS[1])
  const [supply] = useState<string[]>([...SUPPLY_TAGS])
  const [demand] = useState<string[]>([...DEMAND_TAGS])
  const [introText, setIntroText] = useState('')

  const handleComplete = async () => {
    const industryLabel =
      INDUSTRY_OPTIONS.find((o) => o.value === industry)?.label ?? INDUSTRY_OPTIONS[0].label
    const res = await completeOnboarding({ supply, demand, title: level, industry: industryLabel })
    if (res.success) {
      redirectTo('/pages/profile-confirm/index')
    }
  }

  return (
    <PageShell headerProps={{ title: '完善资料', variant: 'back', showScan: false, showBell: false }}>
      <View className={styles.page}>
        <Text className={styles.heading}>告诉我们你的商务画像</Text>
        <Text className={styles.sub}>用于生成更精准的匹配与约见推荐</Text>

        <View className={styles.section}>
          <Text className={styles.label}>行业</Text>
          <View className={styles.chips}>
            {INDUSTRY_OPTIONS.map((opt) => (
              <View
                key={opt.value}
                className={[styles.chip, industry === opt.value ? styles.chipActive : ''].join(' ')}
                onClick={() => setIndustry(opt.value)}
              >
                <Text>{opt.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className={styles.section}>
          <Text className={styles.label}>职级</Text>
          <View className={styles.chips}>
            {LEVELS.map((lv) => (
              <View
                key={lv}
                className={[styles.chip, level === lv ? styles.chipActive : ''].join(' ')}
                onClick={() => setLevel(lv)}
              >
                <Text>{lv}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className={styles.section}>
          <Text className={styles.label}>自我介绍（可选）</Text>
          <Textarea
            className={styles.textarea}
            placeholder="例如：我负责 AI 产品落地，寻找设计合伙人…"
            value={introText}
            onInput={(e) => setIntroText(String(e.detail.value))}
          />
        </View>

        <View className={styles.footer}>
          <Button fullWidth onClick={handleComplete}>
            下一步：确认名片
          </Button>
        </View>
      </View>
    </PageShell>
  )
}
