import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { FOLLOWUP_STATUS } from '../../constants/status'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getFollowUps } from '../../store/selectors'
import { copyTextToClipboard } from '../../utils/helpers'
import styles from './Followups.module.css'

export default function FollowupsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { markFollowUpDone, markProgressing, markDealClosed } = useAppActions()
  const tasks = getFollowUps(state).filter((f) => f.status === FOLLOWUP_STATUS.TODO)

  const handleDone = async (followUpId: string) => {
    const res = await markFollowUpDone(followUpId)
    if (res.success) toast.show('已标记完成')
  }

  const handleProgressing = async (contactId: string) => {
    const res = await markProgressing(contactId)
    if (res.success) toast.show('已标记为推进中')
    else toast.show(res.error ?? '操作失败')
  }

  const handleDealClosed = async (contactId: string) => {
    const res = await markDealClosed(contactId)
    if (res.success) toast.show('已标记为成交')
    else toast.show(res.error ?? '操作失败')
  }

  const handleCopyScript = async (task: (typeof tasks)[0]) => {
    const script = `您好，${task.contactName}，跟进事项：${task.action}`
    const ok = await copyTextToClipboard(script)
    toast.show(ok ? '已复制' : '复制失败，请手动复制')
    await handleProgressing(task.contactId)
  }

  return (
    <PageShell
      headerProps={{
        title: '跟进提醒',
        variant: 'back',
        showBack: true,
        showScan: false,
        showBell: false,
        rightSlot: (
          <button type="button" className={styles.moreBtn} aria-label="更多">
            <FigmaIcon src={assets.icons.more} width={20} height={20} />
          </button>
        ),
      }}
    >
      <div className={styles.page}>
        <header className={styles.intro}>
          <h1>今日待办</h1>
          <p>你有 {tasks.length} 个重要人脉需要跟进</p>
        </header>

        <div className={styles.list}>
          {tasks.map((task, i) => (
            <article key={task.id} className={styles.card}>
              {i === 0 && (
                <div className={styles.aiBadge}>
                  <FigmaIcon src={assets.followups.aiBadge} width={14} height={14} />
                  AI 建议跟进
                </div>
              )}
              <div className={styles.cardHead}>
                <div className={styles.person}>
                  <img src={task.avatar ?? assets.avatars.sarahChen} alt="" className={styles.avatar} />
                  <div>
                    <h3>{task.contactName}</h3>
                    <p>{task.title ? `${task.title} @ ${task.company}` : task.company ?? '—'}</p>
                  </div>
                </div>
                {task.dueAt && <span className={styles.timeBadge}>{task.dueAt}</span>}
              </div>
              <div className={styles.detailBox}>
                <p className={styles.matter} style={{ color: 'var(--color-accent)' }}>
                  <span className={styles.matterDot} style={{ background: 'var(--color-accent)' }} />
                  事项: {task.action}
                </p>
                <p className={styles.memo}>上次备忘: {task.action}</p>
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={i === 0 ? styles.btnPrimary : styles.btnMuted}
                  onClick={() => void handleCopyScript(task)}
                >
                  <FigmaIcon src={assets.followups.copyScript} width={16} height={16} />
                  复制跟进话术
                </button>
                <button
                  type="button"
                  className={styles.btnCheck}
                  aria-label="完成"
                  onClick={() => {
                    handleDone(task.id)
                    handleDealClosed(task.contactId)
                  }}
                >
                  <FigmaIcon src={assets.followups.check} width={20} height={20} />
                </button>
              </div>
            </article>
          ))}
        </div>

        <button type="button" className={styles.completedToggle} onClick={() => navigate('/crm?tab=closed')}>
          查看已成交
          <FigmaIcon src={assets.followups.chevronDown} width={16} height={16} />
        </button>
      </div>
    </PageShell>
  )
}
