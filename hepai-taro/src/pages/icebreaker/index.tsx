import { View, Text, Image } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { useEffect, useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getUserById } from '../../store/selectors'
import { copyTextToClipboard } from '../../utils/helpers'
import { navigateBack } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import styles from './index.module.scss'

const FALLBACK_ITEMS = [
  {
    text: '可以从对方的行业经验切入，询问他最近关注的机会。',
    scene: 'industry' as const,
    tone: 'professional' as const,
  },
  {
    text: '可以围绕双方供需标签，聊一个具体合作场景，看双方资源如何互补。',
    scene: 'common_interest' as const,
    tone: 'casual' as const,
  },
  {
    text: '可以先从本次活动话题切入，再自然过渡到业务需求。',
    scene: 'opening' as const,
    tone: 'professional' as const,
  },
]

export default function IcebreakerPage() {
  const router = useRouter()
  const userId = router.params.userId ?? ''
  const state = useAppStore()
  const { generateIcebreakers } = useAppActions()
  const user = getUserById(state, userId)

  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<Array<{ text: string; scene: string; tone: string }>>([])
  const [isFallback, setIsFallback] = useState(false)
  const [generated, setGenerated] = useState(false)

  useEffect(() => {
    if (userId && !generated) {
      void handleGenerate()
    }
  }, [userId])

  const handleGenerate = async () => {
    if (!userId || loading) return
    setLoading(true)
    try {
      const res = await generateIcebreakers(userId)
      const data = res.data
      console.log('[icebreaker] ai result source:', data?.isFallback ? 'fallback' : 'ai', 'count:', data?.icebreakers?.length)
      if (data && data.icebreakers && data.icebreakers.length > 0) {
        const mapped = data.icebreakers.map((text: string, i: number) => ({
          text,
          scene: 'opening' as const,
          tone: 'professional' as const,
        }))
        setItems(mapped)
        setIsFallback(Boolean(data.isFallback))
        setGenerated(true)
        if (data.isFallback) {
          showToast('AI 暂不可用，已为你生成基础破冰建议')
        }
      } else {
        setItems(FALLBACK_ITEMS)
        setIsFallback(true)
        setGenerated(true)
        showToast('AI 暂不可用，已为你生成基础破冰建议')
      }
    } catch {
      setItems(FALLBACK_ITEMS)
      setIsFallback(true)
      setGenerated(true)
      showToast('AI 暂不可用，已为你生成基础破冰建议')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async (text: string) => {
    const ok = await copyTextToClipboard(text)
    showToast(ok ? '已复制' : '复制失败，请手动复制')
  }

  const sceneLabel: Record<string, string> = {
    opening: '开场',
    common_interest: '共同兴趣',
    industry: '行业话题',
  }

  const toneLabel: Record<string, string> = {
    professional: '专业',
    casual: '轻松',
    warm: '亲切',
  }

  return (
    <PageShell
      showHeader
      showTabBar={false}
      headerProps={{
        title: 'AI 破冰助手',
        showBack: true,
        showScan: false,
        showBell: false,
      }}
      className={styles.page}
    >
      <View className={styles.hero}>
        <View className={styles.heroIcon}>
          <Image src={assets.icebreaker.robot} mode="aspectFit" />
        </View>
        <Text className={styles.heroTitle}>
          {user ? `与 ${user.name} 的破冰话题` : 'AI 破冰助手'}
        </Text>
        <Text className={styles.heroSub}>
          AI 根据双方画像与活动场景，为你生成最适合的开场话题
        </Text>
      </View>

      {!generated && (
        <View className={styles.generateArea}>
          <View className={styles.generateBtn} onClick={handleGenerate}>
            <Image src={assets.icebreaker.sparkle} mode="aspectFit" className={styles.sparkleIcon} />
            <Text>{loading ? '正在生成…' : '生成破冰话题'}</Text>
          </View>
        </View>
      )}

      {generated && (
        <View className={styles.result}>
          {isFallback && (
            <View className={styles.fallbackNote}>
              <Text>AI 暂不可用，已为你生成基础破冰建议</Text>
            </View>
          )}

          {items.map((item, idx) => (
            <View key={idx} className={styles.topicCard}>
              <View className={styles.topicMeta}>
                <Text className={styles.sceneTag}>{sceneLabel[item.scene] || item.scene}</Text>
                <Text className={styles.toneTag}>{toneLabel[item.tone] || item.tone}</Text>
              </View>
              <Text className={styles.topicText}>&ldquo;{item.text}&rdquo;</Text>
              <View className={styles.copyRow}>
                <View className={styles.copyBtn} onClick={() => handleCopy(item.text)}>
                  <FigmaIcon src={assets.icebreaker.copy} width={14} height={14} />
                  <Text>复制话术</Text>
                </View>
              </View>
            </View>
          ))}

          <View className={styles.refreshArea}>
            <View className={styles.refreshBtn} onClick={handleGenerate}>
              <FigmaIcon src={assets.icebreaker.refresh} width={16} height={16} />
              <Text>{loading ? '生成中…' : '重新生成'}</Text>
            </View>
          </View>
        </View>
      )}

      <View className={styles.tips}>
        <Text className={styles.tipsTitle}>使用小贴士</Text>
        <Text className={styles.tipsItem}>1. 话题仅供参考，可根据实际情况调整语气</Text>
        <Text className={styles.tipsItem}>2. 初次见面建议从轻松话题开始，避免过于直接</Text>
        <Text className={styles.tipsItem}>3. 观察对方反应，灵活切换话题方向</Text>
      </View>
    </PageShell>
  )
}
