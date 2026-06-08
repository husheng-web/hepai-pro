import { View, Text } from '@tarojs/components'
import { useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { EmptyState } from '../../../components/ui/EmptyState'
import { canEnterFinding } from '../../../constants/status'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import { getMeetupById } from '../../../store/selectors'
import { goInbox, goMeetupDetail, navigateBack } from '../../../utils/navigation'
import { safeText } from '../../../utils/safeDisplay'
import { showToast } from '../../../utils/toast'
import styles from './index.module.scss'

export default function FindMissedPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const { markMissed } = useAppActions()
  const meetup = getMeetupById(state, id)
  const [submitting, setSubmitting] = useState(false)

  const handleMarkMissed = async () => {
    if (!meetup || submitting) return
    setSubmitting(true)
    try {
      const res = await markMissed(id)
      if (!res.success) {
        showToast(res.error ?? '操作失败')
        return
      }
      const navigated = await goInbox()
      if (!navigated) {
        showToast('已记录未碰面，请从底部进入收件箱')
      }
    } catch {
      showToast('操作失败，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (!meetup) {
    return (
      <PageShell
        theme="dark"
        headerProps={{ title: '碰面补救', variant: 'dark', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <EmptyState title="约见不存在" description="返回收件箱查看其他约见" />
          <View className={styles.btnSecondary} onClick={() => navigateBack()}>
            <Text>返回</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  if (!canEnterFinding(meetup.status)) {
    return (
      <PageShell
        theme="dark"
        headerProps={{ title: '碰面补救', variant: 'dark', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <EmptyState title="当前状态无法补救" description="该约见已结束，请返回收件箱" />
          <View className={styles.btnSecondary} onClick={() => void goInbox()}>
            <Text>返回收件箱</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  const targetName = safeText(meetup.targetName, '对方')

  return (
    <PageShell
      theme="dark"
      headerProps={{ title: '碰面补救', variant: 'dark', showBack: true, showScan: false, showBell: false }}
    >
      <View className={styles.page}>
        <EmptyState
          title="未找到对方？"
          description={`若无法在会合点与 ${targetName} 碰面，可标记未碰面或返回约见详情改期。`}
        />
        <View className={styles.actions}>
          <View className={styles.btnPrimary} onClick={() => void handleMarkMissed()}>
            <Text>{submitting ? '提交中…' : '标记未碰面'}</Text>
          </View>
          <View
            className={styles.btnSecondary}
            onClick={() => void goMeetupDetail(id)}
          >
            <Text>返回约见详情改期</Text>
          </View>
          <View className={styles.btnGhost} onClick={() => void goInbox()}>
            <Text>返回收件箱</Text>
          </View>
        </View>
      </View>
    </PageShell>
  )
}
