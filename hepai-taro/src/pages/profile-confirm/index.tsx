import { View, Text, Input, Textarea } from '@tarojs/components'
import { useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { StatusBarSpacer } from '../../components/layout/StatusBarSpacer'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import type { AppState, ProfileDraft } from '../../store/appTypes'
import Taro from '@tarojs/taro'
import { tabPath } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import {
  isAuthUnauthorizedResponse,
  redirectToLoginPage,
  useRequireCloudLoginOnShow,
} from '../../utils/cloudAuthGuard'
import styles from './index.module.scss'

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
    <View className={styles.tagGrid}>
      {tags.map((tag) => (
        <View key={tag} className={chipClass}>
          <Text>{tag}</Text>
          <View className={styles.chipRemoveBtn} onClick={() => removeTag(tag)}>
            <FigmaIcon src={closeIcon} size={10} />
          </View>
        </View>
      ))}
      <View className={styles.tagInputWrap}>
        <Input
          className={styles.tagInput}
          value={input}
          onInput={(e) => setInput(String(e.detail.value))}
          onConfirm={addTag}
          placeholder="添加标签"
        />
        <View className={styles.addChip} onClick={addTag}>
          <FigmaIcon src={assets.onboarding.chipAdd} size={10} />
        </View>
      </View>
    </View>
  )
}

export default function ProfileConfirmPage() {
  useRequireCloudLoginOnShow()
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
    try {
      const res = await confirmProfile({
        name: form.name || state.currentUser.name,
        title: form.title,
        company: form.company,
        industry: form.industry,
        summary: form.summary,
        supply: form.supply,
        demand: form.demand,
      })
      if (!res.success) {
        if (isAuthUnauthorizedResponse(res)) {
          showToast('请先登录')
          await redirectToLoginPage()
          return
        }
        showToast(res.error ?? '保存失败，请稍后重试')
        return
      }
      try {
        await hydrateApp()
      } catch {
        /* mock 模式或离线时跳过同步 */
      }
      const homeUrl = tabPath('home')
      await Taro.reLaunch({ url: homeUrl })
    } catch (e) {
      const msg = e instanceof Error ? e.message : '跳转失败'
      showToast(msg)
      try {
        await Taro.reLaunch({ url: tabPath('home') })
      } catch {
        /* ignore */
      }
    }
  }

  return (
    <PageShell bare showHeader={false} showTabBar={false} className={styles.page}>
      <StatusBarSpacer background="#f9f9f9" />
      <View className={styles.header}>
        <Text className={styles.headerTitle}>AI 已为你生成商务画像</Text>
        <Text className={styles.headerSub}>请确认以下信息，匹配结果将基于这些内容生成</Text>
      </View>

      <View className={styles.main}>
        <View className={styles.confidenceBanner}>
          <FigmaIcon src={assets.onboarding.aiSparkle} size={22} />
          <View className={styles.confidenceText}>
            <View className={styles.confidenceLine}>
              <Text className={styles.confidenceLabel}>AI 置信度 </Text>
              <Text className={styles.confidenceValue}>{confidencePct}%</Text>
            </View>
            <Text className={styles.confidenceHint}>建议确认后开始匹配</Text>
          </View>
        </View>

        {(showReviewHint || showFallbackHint) && (
          <View className={styles.hintBanner}>
            {showReviewHint ? (
              <Text className={styles.hintText}>AI 判断可能不完整，请确认后再继续。</Text>
            ) : null}
            {showFallbackHint ? (
              <Text className={styles.hintText}>当前为基础画像，请根据实际情况补充。</Text>
            ) : null}
          </View>
        )}

        <View className={styles.listCard}>
          <View className={styles.listHeader}>
            <Text className={styles.listTitle}>基本信息</Text>
          </View>
          <View className={styles.listBody}>
            <View className={styles.fieldRow}>
              <Text className={styles.rowLabel}>姓名</Text>
              <Input
                className={styles.fieldInput}
                value={form.name}
                onInput={(e) => patch({ name: String(e.detail.value) })}
              />
            </View>
            <View className={styles.fieldRow}>
              <Text className={styles.rowLabel}>公司</Text>
              <Input
                className={styles.fieldInput}
                value={form.company}
                onInput={(e) => patch({ company: String(e.detail.value) })}
              />
            </View>
            <View className={styles.fieldRow}>
              <Text className={styles.rowLabel}>职位</Text>
              <Input
                className={styles.fieldInput}
                value={form.title}
                onInput={(e) => patch({ title: String(e.detail.value) })}
              />
            </View>
            <View className={styles.fieldRow}>
              <Text className={styles.rowLabel}>行业</Text>
              <Input
                className={styles.fieldInput}
                value={form.industry}
                onInput={(e) => patch({ industry: String(e.detail.value) })}
              />
            </View>
            <View className={styles.purposeBlock}>
              <Text className={styles.rowLabel}>参会目的 / 简介</Text>
              <Textarea
                className={styles.summaryTextarea}
                value={form.summary}
                onInput={(e) => patch({ summary: String(e.detail.value) })}
              />
            </View>
          </View>
        </View>

        <View className={styles.tagCard}>
          <View className={styles.tagCardHeader}>
            <FigmaIcon src={assets.onboarding.supplyArrow} width={19} height={18} />
            <Text className={styles.tagCardTitle}>我能提供 Supply</Text>
          </View>
          <EditableTags tags={form.supply} variant="supply" onChange={(supply) => patch({ supply })} />
        </View>

        <View className={styles.tagCard}>
          <View className={styles.tagCardHeader}>
            <FigmaIcon src={assets.onboarding.radarIcon} width={20} height={16} />
            <Text className={styles.tagCardTitle}>我正在寻找 Demand</Text>
          </View>
          <EditableTags tags={form.demand} variant="demand" onChange={(demand) => patch({ demand })} />
        </View>
      </View>

      <View className={styles.confirmBar}>
        <View className={styles.confirmBtn} onClick={() => void handleConfirm()}>
          <Text>确认并开始匹配</Text>
          <FigmaIcon src={assets.icons.arrowRight} size={16} className={styles.confirmArrow} />
        </View>
      </View>
    </PageShell>
  )
}
