import { useNavigate, useSearchParams } from 'react-router-dom'
import { FixedBottomBar } from '../../components/layout/FixedBottomBar/FixedBottomBar'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { useToast } from '../../components/ui/Toast'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getContactById, getUserById } from '../../store/selectors'
import styles from './QuotaLimit.module.css'

export default function QuotaLimitPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const state = useAppStore()
  const { favoriteUser, exchangeCard, createFollowUp } = useAppActions()
  const targetUserId = params.get('userId') ?? 'u1'
  const targetUser = getUserById(state, targetUserId)
  const { quota } = state

  const handleSendCard = async () => {
    if (!targetUser) return
    const res = await exchangeCard(targetUser.id)
    if (!res.success) {
      toast.show(res.error ?? '发送失败')
      return
    }
    toast.show('名片已发送，对方可稍后查看')
  }

  const handleLaterMeetup = async () => {
    if (!targetUser) return
    const favRes = await favoriteUser(targetUser.id)
    if (!favRes.success) {
      toast.show(favRes.error ?? '收藏失败')
      return
    }
    const contact = getContactById(state, targetUser.id)
    if (contact) {
      await createFollowUp(contact.id, {
        action: `稍后约见 · ${targetUser.name}`,
        dueAt: '3天后',
      })
    }
    toast.show('已加入稍后约见，可在 CRM 查看')
    navigate(-1)
  }

  return (
    <PageShell
      showHeader={false}
      bare
      contentClassName={styles.shell}
    >
      <header className={styles.topBar}>
        <button type="button" className={styles.closeBtn} onClick={() => navigate(-1)} aria-label="关闭">
          <FigmaIcon src={assets.icons.close} width={20} height={20} />
        </button>
        <span className={styles.topSpacer} />
      </header>

      <div className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.iconBox}>
            <FigmaIcon src={assets.quota.hourglass} width={48} height={48} />
          </div>
          <h1>今日约见卡已用完</h1>
          <p>
            为了保障平台社交的高质量与专注度，每日主动约见次数存在限制。
          </p>
        </section>

        <section className={styles.quotaCard}>
          <div className={styles.quotaHead}>
            <h2>约见额度</h2>
            <p className={styles.quotaValue}>
              <span>{quota.used}</span>
              <span className={styles.quotaTotal}>/{quota.total}</span>
            </p>
          </div>
          <div className={styles.progress}>
            <div className={styles.progressFill} />
          </div>
          <p className={styles.reset}>
            <FigmaIcon src={assets.quota.resetClock} width={14} height={14} />
            次日 00:00 自动重置
          </p>
        </section>

        <section className={styles.targetSection}>
          <p className={styles.targetLabel}>当前想约见的对象</p>
          <article className={styles.targetCard}>
            <img src={targetUser?.avatar ?? assets.meetupSend.profilePhoto} alt="" className={styles.targetAvatar} />
            <div>
              <p className={styles.targetName}>
                {targetUser?.name ?? 'Alexander Chen'}
                <span className={styles.aiDot} />
              </p>
              <p className={styles.targetTitle}>{targetUser?.title ?? 'Design Director'} · {targetUser?.company ?? 'TechVision Inc.'}</p>
            </div>
          </article>
        </section>
      </div>

      <FixedBottomBar variant="gradient" className={styles.bottomBar}>
        <div className={styles.secondaryRow}>
          <button type="button" className={styles.secondaryBtn} onClick={async () => {
            if (targetUser) {
              const res = await favoriteUser(targetUser.id)
              if (!res.success) {
                toast.show(res.error ?? '收藏失败')
                return
              }
            }
            toast.show('已收藏')
          }}>
            <FigmaIcon src={assets.quota.bookmark} width={18} height={18} />
            收藏此人
          </button>
          <button type="button" className={styles.secondaryBtn} onClick={() => void handleSendCard()}>
            <FigmaIcon src={assets.quota.sendCard} width={18} height={18} />
            发送名片
          </button>
        </div>
        <button type="button" className={styles.primaryBtn} onClick={() => void handleLaterMeetup()}>
          <FigmaIcon src={assets.quota.addLater} width={18} height={18} />
          加入稍后约见
        </button>
      </FixedBottomBar>
    </PageShell>
  )
}
