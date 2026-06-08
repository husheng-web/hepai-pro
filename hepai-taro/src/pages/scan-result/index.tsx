import { View, Text, Image } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { useEffect, useMemo, useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { EmptyState } from '../../components/ui/EmptyState'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { useAppStore } from '../../store/appStore'
import { getMeetupById, getUserById } from '../../store/selectors'
import { goMatch, navigateBack, navigateTo } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import { mockScanResult, type ParsedScanResult } from '../../services/scanService'
import styles from './index.module.scss'

const ENABLE_DEV_PANEL = process.env.NODE_ENV === 'development'

export default function ScanResultPage() {
  const router = useRouter()
  const rawType = router.params.type ?? ''
  const rawTargetId = router.params.targetId ?? ''
  const rawMessage = router.params.message ?? ''
  const state = useAppStore()

  const [verifyLoaded, setVerifyLoaded] = useState(false)

  const result = useMemo<ParsedScanResult>(() => {
    if (rawTargetId) {
      const t = rawType as ParsedScanResult['type']
      if (['user_card', 'activity_invite', 'meetup_recognition', 'invalid'].includes(t)) {
        return { ok: true, type: t, targetId: rawTargetId, title: '', message: rawMessage || undefined }
      }
    }
    return {
      ok: rawType === 'invalid' || rawType === 'expired' ? false : false,
      type: (rawType as ParsedScanResult['type']) || 'invalid',
      error: decodeURIComponent(rawMessage || '无法识别该二维码'),
    }
  }, [rawType, rawTargetId, rawMessage])

  // Verify the target exists
  const user = useMemo(() => {
    if (result.type === 'user_card' && result.targetId) {
      return getUserById(state, result.targetId)
    }
    return null
  }, [result, state.users])

  const meetup = useMemo(() => {
    if (result.type === 'meetup_recognition' && result.targetId) {
      return getMeetupById(state, result.targetId)
    }
    return null
  }, [result, state.meetups, result.targetId])

  useEffect(() => {
    if (rawTargetId) {
      setVerifyLoaded(true)
    } else {
      setVerifyLoaded(true)
    }
  }, [rawTargetId])

  const handleRescan = () => {
    navigateBack(1)
  }

  const handleMock = (type: ParsedScanResult['type']) => {
    const r = mockScanResult(type)
    if (r.ok) {
      navigateTo(`/pages/scan-result/index?type=${r.type}&targetId=${r.targetId || ''}`)
    } else {
      navigateTo(`/pages/scan-result/index?type=invalid&message=${encodeURIComponent(r.error || '')}`)
    }
  }

  // State: Invalid / Error
  if (!result.ok) {
    return (
      <PageShell
        headerProps={{ title: '扫码识别', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <View className={styles.heroCard}>
            <View className={styles.heroIconWrap} data-state="error">
              <Image src={assets.scan.stateD.invalid} mode="aspectFit" className={styles.heroIcon} />
            </View>
            <Text className={styles.heroTitle}>无法识别</Text>
            <Text className={styles.heroSub}>{result.error || '该二维码无法被识别，请尝试重新扫码'}</Text>
          </View>

          <View className={styles.actions}>
            <View className={styles.btnPrimary} onClick={handleRescan}>
              <FigmaIcon src={assets.scan.stateD.rescan} width={18} height={18} />
              <Text>重新扫码</Text>
            </View>
            <View className={styles.btnSecondary} onClick={() => navigateTo('/pages/home/index')}>
              <Text>返回首页</Text>
            </View>
          </View>

          {ENABLE_DEV_PANEL && <DevPanel onMock={handleMock} />}
        </View>
      </PageShell>
    )
  }

  // State: User card recognized
  if (result.type === 'user_card') {
    return (
      <PageShell
        headerProps={{ title: '名片码', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <View className={styles.heroCard}>
            <View className={styles.heroIconWrap} data-state="success">
              <Image src={user?.avatar || assets.avatars.aliceChen} mode="aspectFill" className={styles.heroAvatar} />
            </View>
            <Text className={styles.heroTitle}>{user?.name || '识别成功'}</Text>
            <Text className={styles.heroSub}>
              {user ? `${user.title} @ ${user.company}` : `用户 ${result.targetId || ''}`}
            </Text>
            {user && (
              <View className={styles.tags}>
                {user.matchScore !== undefined && user.matchScore > 0 && (
                  <Text className={styles.tag}>匹配度 {user.matchScore}%</Text>
                )}
              </View>
            )}
          </View>

          <View className={styles.actions}>
            <View
              className={styles.btnPrimary}
              onClick={() => {
                if (result.targetId) {
                  navigateTo(`/packageCrm/pages/card-detail/index?id=${result.targetId}`)
                } else {
                  showToast('未找到目标用户')
                }
              }}
            >
              <Text>查看名片</Text>
            </View>
            <View className={styles.btnSecondary} onClick={() => goMatch()}>
              <Text>继续浏览</Text>
            </View>
          </View>

          {ENABLE_DEV_PANEL && <DevPanel onMock={handleMock} />}
        </View>
      </PageShell>
    )
  }

  // State: Activity invite recognized
  if (result.type === 'activity_invite') {
    return (
      <PageShell
        headerProps={{ title: '活动码', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <View className={styles.heroCard}>
            <View className={styles.heroIconWrap} data-state="activity">
              <FigmaIcon src={assets.icons.heroCalendar} width={40} height={40} />
            </View>
            <Text className={styles.heroTitle}>活动邀请码</Text>
            <Text className={styles.heroSub}>
              活动 {result.targetId || ''}{result.message ? `（${result.message}）` : ''}
            </Text>
            <Text className={styles.heroHint}>扫码加入本次活动，开始商务社交</Text>
          </View>

          <View className={styles.actions}>
            <View
              className={styles.btnPrimary}
              onClick={() => {
                showToast('活动加入功能演示版暂未开放，请从首页进入')
                navigateTo('/pages/home/index')
              }}
            >
              <Text>加入活动</Text>
            </View>
            <View className={styles.btnSecondary} onClick={() => navigateTo('/pages/home/index')}>
              <Text>返回首页</Text>
            </View>
          </View>

          {ENABLE_DEV_PANEL && <DevPanel onMock={handleMock} />}
        </View>
      </PageShell>
    )
  }

  // State: Meetup recognition code
  if (result.type === 'meetup_recognition') {
    const peer = meetup?.peer
    const code = result.message || meetup?.code || ''

    return (
      <PageShell
        headerProps={{ title: '相认码', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <View className={styles.page}>
          <View className={styles.heroCard}>
            <View className={styles.heroIconWrap} data-state="success">
              <Image src={peer?.avatar || assets.avatars.aliceChen} mode="aspectFill" className={styles.heroAvatar} />
            </View>
            <Text className={styles.heroTitle}>约见相认码</Text>
            <Text className={styles.heroSub}>
              {meetup ? `与 ${meetup.targetName} 的约见` : `约见 ${result.targetId || ''}`}
            </Text>
            {code && (
              <View className={styles.codeBox}>
                <Text className={styles.codeLabel}>相认码</Text>
                <Text className={styles.codeValue}>{code}</Text>
              </View>
            )}
            {meetup?.point && (
              <Text className={styles.heroHint}>会合点：{meetup.point}</Text>
            )}
          </View>

          <View className={styles.actions}>
            {meetup && (meetup.status === 'accepted' || meetup.status === 'finding' || meetup.status === 'rescheduled') ? (
              <View
                className={styles.btnPrimary}
                onClick={() => {
                  navigateTo(`/packageMeetup/pages/find-mode/index?id=${result.targetId || ''}`)
                }}
              >
                <Text>进入找人模式</Text>
              </View>
            ) : (
              <View
                className={styles.btnPrimary}
                onClick={() => {
                  navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${result.targetId || ''}`)
                }}
              >
                <Text>查看约见详情</Text>
              </View>
            )}
            <View className={styles.btnSecondary} onClick={() => navigateTo('/pages/home/index')}>
              <Text>返回首页</Text>
            </View>
          </View>

          {ENABLE_DEV_PANEL && <DevPanel onMock={handleMock} />}
        </View>
      </PageShell>
    )
  }

  return (
    <PageShell
      headerProps={{ title: '扫码识别', variant: 'back', showBack: true, showScan: false, showBell: false }}
    >
      <View className={styles.page}>
        <EmptyState title="未知扫码结果" description="请重新扫码" />
        <View className={styles.actions}>
          <View className={styles.btnPrimary} onClick={handleRescan}>
            <Text>重新扫码</Text>
          </View>
        </View>
        {ENABLE_DEV_PANEL && <DevPanel onMock={handleMock} />}
      </View>
    </PageShell>
  )
}

function DevPanel({ onMock }: { onMock: (type: ParsedScanResult['type']) => void }) {
  return (
    <View className={styles.devPanel}>
      <Text className={styles.devTitle}>开发测试</Text>
      <View className={styles.devBtns}>
        <View className={styles.devBtn} onClick={() => onMock('user_card')}>
          <Text>名片码</Text>
        </View>
        <View className={styles.devBtn} onClick={() => onMock('activity_invite')}>
          <Text>活动码</Text>
        </View>
        <View className={styles.devBtn} onClick={() => onMock('meetup_recognition')}>
          <Text>相认码</Text>
        </View>
        <View className={styles.devBtn} onClick={() => onMock('invalid')}>
          <Text>无效码</Text>
        </View>
      </View>
    </View>
  )
}
