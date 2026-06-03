import { View, Text, Image } from '@tarojs/components'
import { useEffect, useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { EmptyState } from '../../../components/ui/EmptyState'
import { assets } from '../../../constants/assets'
import { MEETUP_STATUS } from '../../../constants/status'
import { DEMO_TOAST } from '../../../constants/demoCopy'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import { getMeetupById } from '../../../store/selectors'
import { navigateBack, navigateTo } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import styles from './index.module.scss'

function parseMeetupCode(code: string): [string, string] {
  const parts = code.split(/[-\s]+/)
  if (parts.length >= 2) return [parts[0], parts[1]]
  return [code.slice(0, 1) || 'A', code.slice(1) || '27']
}

function formatTimer(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function FindModePage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const { startFinding, confirmMet } = useAppActions()
  const meetup = getMeetupById(state, id)
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 54)

  useEffect(() => {
    if (!meetup) return
    if (meetup.status === MEETUP_STATUS.ACCEPTED || meetup.status === MEETUP_STATUS.RESCHEDULED) {
      void startFinding(id)
    }
  }, [id, meetup?.id, meetup?.status, startFinding, meetup])

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => clearInterval(t)
  }, [])

  const handleConfirmMet = async () => {
    if (!meetup) return
    if (meetup.status === MEETUP_STATUS.ACCEPTED || meetup.status === MEETUP_STATUS.RESCHEDULED) {
      await startFinding(id)
    }
    const res = await confirmMet(id)
    if (!res.success) {
      showToast(res.error ?? '确认失败')
      return
    }
    showToast('已确认碰面')
    navigateTo(`/packageMeetup/pages/memo/index?id=${id}`)
  }

  if (!meetup) {
    return (
      <PageShell
        theme="dark"
        headerProps={{ title: '找人模式', variant: 'dark', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <EmptyState title="约见不存在" description="返回收件箱查看其他约见" />
          <View className={styles.confirmBtn} onClick={() => navigateBack()}>
            <Text>返回收件箱</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  const peer = meetup.peer
  const [codeA, codeB] = parseMeetupCode(meetup.code)

  return (
    <PageShell
      theme="dark"
      contentClassName={styles.shellContent}
      headerProps={{
        title: '找人模式',
        variant: 'dark',
        showBack: true,
        showScan: false,
        showBell: false,
        leftSlot: (
          <View className={styles.headerBtn} onClick={() => navigateBack()}>
            <Image src={assets.findMode.iconBack} mode="aspectFit" />
          </View>
        ),
        rightSlot: (
          <View className={styles.headerBtn} onClick={() => showToast(DEMO_TOAST.mapNav)}>
            <Image src={assets.findMode.iconTarget} mode="aspectFit" />
          </View>
        ),
      }}
    >
      <View className={styles.page}>
        <View className={styles.timerSection}>
          <View className={styles.statusPill}>
            <View className={styles.statusDot} />
            <Text>正在靠近目标...</Text>
          </View>
          <Text className={styles.timer}>{formatTimer(secondsLeft)}</Text>
          <Text className={styles.timerHint}>请在倒计时结束前完成碰面</Text>
        </View>

        <View className={styles.profileCard}>
          <View className={styles.profileGlowAccent} />
          <View className={styles.profileGlowMuted} />
          <View className={styles.avatarBlock}>
            <View className={styles.avatarRing} />
            <Image
              src={peer?.avatar ?? assets.avatars.aliceChen}
              className={styles.avatar}
              mode="aspectFill"
            />
          </View>
          <Text className={styles.name}>{meetup.targetName}</Text>
          {peer ? (
            <Text className={styles.role}>{peer.title} @ {peer.company}</Text>
          ) : null}

          <View className={styles.detailsBox}>
            {peer?.outfitDesc ? (
              <>
                <View className={styles.detailItem}>
                  <Image src={assets.findMode.iconShirt} className={styles.detailIconShirt} mode="aspectFit" />
                  <View>
                    <Text className={styles.detailLabel}>今日穿着</Text>
                    <Text className={styles.detailValue}>{peer.outfitDesc}</Text>
                  </View>
                </View>
                <View className={styles.detailDivider} />
              </>
            ) : null}
            <View className={styles.detailItem}>
              <Image src={assets.findMode.iconPin} className={styles.detailIconPin} mode="aspectFit" />
              <View>
                <Text className={styles.detailLabel}>官方会合点</Text>
                <Text className={styles.detailValue}>{meetup.point}</Text>
              </View>
            </View>
          </View>
        </View>

        <View className={styles.codeCard}>
          <View className={styles.codePattern} />
          <Text className={styles.codeLabel}>请向对方出示此相认码</Text>
          <View className={styles.codeDigits}>
            <Text className={styles.codePart}>{codeA}</Text>
            <View className={styles.codeDot} />
            <Text className={styles.codePart}>{codeB}</Text>
          </View>
        </View>
      </View>

      <View className={styles.bottomBar}>
        <View className={styles.confirmBtn} onClick={() => void handleConfirmMet()}>
          <Image src={assets.findMode.iconConfirm} mode="aspectFit" />
          <Text>确认已碰面</Text>
        </View>
      </View>
    </PageShell>
  )
}
