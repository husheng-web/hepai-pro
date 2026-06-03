import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { assets } from '../../constants/assets'
import { PageShell } from '../../components/layout/PageShell'
import { useToast } from '../../components/ui/Toast'
import { useAppActions } from '../../hooks/useAppActions'
import styles from './Login.module.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { login } = useAppActions()
  const [code, setCode] = useState('')

  const enterApp = async () => {
    const res = await login()
    if (!res.success) {
      toast.show(res.error ?? '登录失败，请稍后重试')
      return
    }
    if (res.message === DEMO_TOAST.demoLoginMode) {
      toast.show(res.message)
    }
    navigate('/onboarding')
  }

  return (
    <PageShell showHeader={false} bare>
      <div className={styles.page}>
        <div className={styles.motif} aria-hidden>
          <div className={styles.motifInner}>
            <img src={assets.login.aiMotif1} alt="" />
            <img src={assets.login.aiMotif2} alt="" />
            <img src={assets.login.aiMotif3} alt="" />
          </div>
        </div>

        <div className={styles.content}>
          <div className={styles.brandWrap}>
            <div className={styles.brandPill}>
              <h1 className={styles.brand}>和拍 Pro</h1>
            </div>
            <p className={styles.slogan}>让每一次相遇，都能变成可跟进的合作机会</p>
          </div>

          <div className={styles.panel}>
            <button type="button" className={styles.wechatBtn} onClick={enterApp}>
              <img src={assets.login.wechat} alt="" />
              微信一键登录
            </button>

            <div className={styles.divider}>
              <span className={styles.dividerLine} />
              <span className={styles.dividerText}>OR</span>
              <span className={styles.dividerLine} />
            </div>

            <div>
              <p className={styles.label}>输入活动邀请码</p>
              <div className={styles.inputWrap}>
                <img src={assets.login.inviteCode} alt="" className={styles.inputIcon} />
                <input
                  className={styles.input}
                  placeholder="ENTER CODE"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
              </div>
              <div className={styles.verifyWrap}>
                <button type="button" className={styles.verifyBtn} onClick={enterApp}>
                  验证并进入
                </button>
              </div>
              <p className={styles.demoHint}>演示版任意邀请码可进入</p>
            </div>
          </div>

          <div className={styles.footer}>
            <p className={styles.footerText}>需配合参会凭证使用</p>
            <div className={styles.support}>
              <img src={assets.login.support} alt="" />
              <p className={styles.footerText}>联系会务组获取帮助</p>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
