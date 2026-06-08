import { View, Text, Image, Picker, Textarea } from '@tarojs/components'
import { useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { EmptyState } from '../../../components/ui/EmptyState'
import { assets } from '../../../constants/assets'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import { getMeetupById } from '../../../store/selectors'
import { formatTodayIsoDate } from '../../../utils/helpers'
import { goCrm, navigateBack } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import styles from './index.module.scss'

const INTENTS = ['迫切', '跟进', '暂无'] as const
const ACTION_TAGS = ['发送 Deck', '安排线上会', '引荐资源', '加微信群'] as const

export default function MemoPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const { saveMemo } = useAppActions()
  const meetup = getMeetupById(state, id)
  const [intent, setIntent] = useState<string>('迫切')
  const [actions, setActions] = useState<string[]>(['发送 Deck'])
  const [followUpAt, setFollowUpAt] = useState(() => formatTodayIsoDate())
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (submitting) return
    if (!intent) {
      showToast('请选择意向评级')
      return
    }
    if (!note.trim()) {
      showToast('请填写一句话备注')
      return
    }
    if (!followUpAt) {
      showToast('请选择下次跟进时间')
      return
    }
    setSubmitting(true)
    try {
      const res = await saveMemo(id, {
        intent,
        actions,
        followUpAt,
        note: note.trim(),
      })
      if (!res.success) {
        showToast(res.error ?? '保存备忘失败，请稍后重试')
        return
      }
      const navigated = await goCrm()
      if (!navigated) {
        showToast('备忘已保存，请从底部进入人脉')
      }
    } catch {
      showToast('保存失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (!meetup) {
    return (
      <PageShell headerProps={{ title: '确认碰面', showBack: true, showScan: false, showBell: false }}>
        <View className={styles.page}>
          <EmptyState title="约见不存在" description="返回收件箱查看其他约见" />
          <View className={styles.submitBtn} onClick={() => navigateBack()}>
            <Text>返回收件箱</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  const peerName = meetup.peer?.name ?? meetup.targetName

  const toggleAction = (value: string) => {
    setActions((prev) =>
      prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value],
    )
  }

  return (
    <PageShell
      headerProps={{
        title: '确认碰面',
        showScan: false,
        showBell: false,
        showBack: false,
        leftSlot: (
          <View className={styles.closeBtn} onClick={() => navigateBack()}>
            <Image src={assets.memo.iconClose} mode="aspectFit" />
          </View>
        ),
      }}
    >
      <View className={styles.page}>
        <View className={styles.hero}>
          <View className={styles.heroIcon}>
            <Image src={assets.memo.iconHandshake} mode="aspectFit" />
          </View>
          <Text className={styles.heroTitle}>添加商业备忘</Text>
          <Text className={styles.heroSub}>
            与 <Text className={styles.heroName}>{peerName}</Text> 的会面记录
          </Text>
        </View>

        <View className={styles.formCard}>
          <View className={styles.formGlow} />

          <View className={styles.field}>
            <Text className={styles.label}>意向评级</Text>
            <View className={styles.intentGrid}>
              {INTENTS.map((item) => (
                <View
                  key={item}
                  className={`${styles.intentBtn} ${intent === item ? styles.intentBtnActive : ''}`}
                  onClick={() => setIntent(item)}
                >
                  <Text>{item}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className={styles.field}>
            <Text className={styles.label}>行动标签 (可多选)</Text>
            <View className={styles.tagGrid}>
              {ACTION_TAGS.map((tag) => (
                <View
                  key={tag}
                  className={`${styles.tagBtn} ${actions.includes(tag) ? styles.tagBtnActive : ''}`}
                  onClick={() => toggleAction(tag)}
                >
                  <Text>{tag}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className={styles.field}>
            <Text className={styles.label}>下次跟进时间</Text>
            <View className={styles.datePicker}>
              <Picker
                mode="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(String(e.detail.value))}
              >
                <View className={styles.inputWrap}>
                  <Image src={assets.memo.iconCalendar} className={styles.inputIcon} mode="aspectFit" />
                  <Text className={styles.dateValue}>{followUpAt}</Text>
                </View>
              </Picker>
            </View>
          </View>

          <View className={styles.field}>
            <Text className={styles.label}>一句话备注</Text>
            <Textarea
              className={styles.textarea}
              placeholder="记录关键信息..."
              value={note}
              onInput={(e) => setNote(String(e.detail.value))}
            />
          </View>

          <View className={styles.submitBtn} onClick={() => void handleSubmit()}>
            <Image src={assets.memo.iconSave} mode="aspectFit" />
            <Text>{submitting ? '保存中…' : '保存并生成任务'}</Text>
          </View>
        </View>
      </View>
    </PageShell>
  )
}
