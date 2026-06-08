import { View, Text, Image, Input } from '@tarojs/components'
import { useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { StatusBarSpacer } from '../../components/layout/StatusBarSpacer'
import { applyDarkStatusBar } from '../../utils/systemLayout'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { assets } from '../../constants/assets'
import { PageShell } from '../../components/layout/PageShell'
import { useAppActions } from '../../hooks/useAppActions'
import { showToast } from '../../utils/toast'
import { goHome, redirectTo } from '../../utils/navigation'
import styles from './index.module.scss'

export default function LoginPage() {
  const { login, hydrateApp } = useAppActions()
  const [code, setCode] = useState('')

  useDidShow(() => {
    applyDarkStatusBar()
  })

  const enterApp = async () => {
    const res = await login()
    if (!res.success) {
      showToast(res.error ?? '登录失败，请稍后重试')
      return
    }
    if (res.message === DEMO_TOAST.demoLoginMode) {
      showToast(res.message)
    }
    console.log('[login] start hydrate after login')
    try {
      await hydrateApp()
    } catch (e) {
      const msg = e instanceof Error ? e.message : '同步失败'
      console.error('[login] hydrate failed', msg)
      showToast('数据同步失败，请刷新重试')
    }
    const auth = res.data?.auth
    if (auth?.profileConfirmed) {
      void goHome()
    } else if (auth?.onboardingDone) {
      redirectTo('/pages/profile-confirm/index')
    } else {
      redirectTo('/pages/onboarding/index')
    }
  }

  return (
    <PageShell showHeader={false} bare>
      <View className={styles.page}>
        <StatusBarSpacer background="#100b2b" />
        <View className={styles.motif}>
          <View className={styles.motifInner}>
            <Image src={assets.login.aiMotif1} className={styles.motif1} mode="aspectFit" />
            <Image src={assets.login.aiMotif2} className={styles.motif2} mode="aspectFit" />
            <Image src={assets.login.aiMotif3} className={styles.motif3} mode="aspectFit" />
          </View>
        </View>

        <View className={styles.content}>
          <View className={styles.brandWrap}>
            <View className={styles.brandPill}>
              <Image
                src={assets.login.brandLogo}
                className={styles.brandLogo}
                mode="aspectFit"
              />
              <Text className={styles.brand}>和·拍</Text>
            </View>
            <Text className={styles.slogan}>让每一次相遇，都能变成可跟进的合作机会</Text>
          </View>

          <View className={styles.panel}>
            <View className={styles.wechatBtn} onClick={enterApp}>
              <Image src={assets.login.wechat} className={styles.wechatIcon} mode="aspectFit" />
              <Text>微信一键登录</Text>
            </View>

            <View className={styles.divider}>
              <View className={styles.dividerLine} />
              <Text className={styles.dividerText}>OR</Text>
              <View className={styles.dividerLine} />
            </View>

            <View>
              <Text className={styles.label}>输入活动邀请码</Text>
              <View className={styles.inputWrap}>
                <Image src={assets.login.inviteCode} className={styles.inputIcon} mode="aspectFit" />
                <Input
                  className={styles.input}
                  placeholder="ENTER CODE"
                  value={code}
                  onInput={(e) => setCode(String(e.detail.value).toUpperCase())}
                />
              </View>
              <View className={styles.verifyWrap}>
                <View className={styles.verifyBtn} onClick={enterApp}>
                  <Text>验证并进入</Text>
                </View>
              </View>
              <Text className={styles.demoHint}>演示版任意邀请码可进入</Text>
            </View>
          </View>

          <View className={styles.footer}>
            <Text className={styles.footerText}>需配合参会凭证使用</Text>
            <View className={styles.support}>
              <Image src={assets.login.support} className={styles.supportIcon} mode="aspectFit" />
              <Text className={styles.footerText}>联系会务组获取帮助</Text>
            </View>
          </View>
        </View>
      </View>
    </PageShell>
  )
}
