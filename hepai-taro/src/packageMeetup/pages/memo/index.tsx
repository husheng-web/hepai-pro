import { View, Text, Textarea } from '@tarojs/components'
import { useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { Button } from '../../../components/ui/Button'
import { useAppStore } from '../../../store/appStore'
import { getMeetupById } from '../../../store/selectors'
import { useAppActions } from '../../../hooks/useAppActions'
import { reLaunch } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import styles from './index.module.scss'

export default function MemoPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const meetup = getMeetupById(state, id)
  const { saveMemo } = useAppActions()
  const [memo, setMemo] = useState('')

  const handleSave = async () => {
    if (!memo.trim()) {
      showToast('请填写备忘内容')
      return
    }
    const res = await saveMemo(meetup.id, {
      intent: '跟进',
      actions: ['安排线上会'],
      followUpAt: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      note: memo.trim(),
    })
    if (res.success) {
      showToast('备忘已保存')
      reLaunch('/pages/crm/index')
    }
  }

  if (!meetup) return null

  return (
    <PageShell headerProps={{ title: '商业备忘', variant: 'back', showScan: false }}>
      <View className={styles.page}>
        <Text className={styles.heading}>记录与 {meetup.targetName} 的会面要点</Text>
        <Textarea
          className={styles.textarea}
          placeholder="合作意向、下一步行动、关键信息…"
          value={memo}
          onInput={(e) => setMemo(String(e.detail.value))}
        />
        <Button fullWidth onClick={handleSave}>保存到 CRM</Button>
      </View>
    </PageShell>
  )
}
