import { useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { CONTACT_STATUS, canMarkDealClosed, canMarkNoNeed, canMarkProgressing } from '../../constants/status'
import { FIGMA_CONTACT_DETAIL } from '../../data/crmFigmaMock'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getContactById, getUserById } from '../../store/selectors'
import { copyTextToClipboard } from '../../utils/helpers'
import styles from './ContactDetail.module.css'

export default function ContactDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { markProgressing, markDealClosed, markNoNeed } = useAppActions()

  const contact = getContactById(state, id)
  const user = getUserById(state, contact?.userId ?? id)
  const detail = contact ? mapContactToDetail(contact, user) : null

  const handleMarkProgressing = async () => {
    if (!contact || !canMarkProgressing(contact.status)) {
      toast.show('当前状态无法标记推进中')
      return
    }
    const res = await markProgressing(contact.id)
    if (!res.success) {
      toast.show(res.error ?? '操作失败')
      return
    }
    toast.show('已标记为推进中')
  }

  const handleMarkDealClosed = async () => {
    if (!contact || !canMarkDealClosed(contact.status)) {
      toast.show('当前状态无法标记成交')
      return
    }
    const res = await markDealClosed(contact.id)
    if (!res.success) {
      toast.show(res.error ?? '操作失败')
      return
    }
    toast.show('已标记为成交')
    navigate('/home')
  }

  const handleMarkNoNeed = async () => {
    if (!contact || !canMarkNoNeed(contact.status)) {
      toast.show('当前状态无法标记暂无需求')
      return
    }
    const res = await markNoNeed(contact.id)
    if (!res.success) {
      toast.show(res.error ?? '操作失败')
      return
    }
    toast.show('已标记为暂无需求')
  }

  const handleCopyWechat = async () => {
    if (!detail) return
    const ok = await copyTextToClipboard(detail.wechat)
    toast.show(ok ? '已复制' : '复制失败，请手动复制')
  }

  if (!detail) {
    return (
      <PageShell
        showHeader={false}
        headerProps={{ title: '人脉档案', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <RouteFallback title="联系人不存在" backTo="/crm" backLabel="返回 CRM" />
      </PageShell>
    )
  }

  return (
    <PageShell showHeader={false} showTabBar contentClassName={styles.shell}>
      <header className={styles.topBar}>
        <button type="button" className={styles.topBtn} onClick={() => navigate('/crm')} aria-label="返回">
          <img src={assets.icons.back} alt="" width={16} height={16} />
        </button>
        <h1 className={styles.topTitle}>人脉档案</h1>
        <button type="button" className={styles.topBtn} aria-label="更多">
          <img src={assets.icons.moreDots} alt="" width={16} height={4} />
        </button>
      </header>

      <div className={styles.page}>
        <section className={styles.profile}>
          <div className={styles.avatarBlock}>
            <img src={detail.avatar} alt="" className={styles.avatar} />
            <span className={styles.matchBadge}>
              <img src={assets.icons.matchBolt} alt="" width={8} height={10} />
              {detail.matchScore}%
            </span>
          </div>
          <h2 className={styles.name}>{detail.name}</h2>
          <p className={styles.role}>
            {detail.title} @ {detail.company}
          </p>
          <p className={styles.statusPill}>
            <span className={styles.statusDot} aria-hidden />
            {detail.statusLabel}
          </p>
        </section>

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>
            <img src={assets.icons.contactArchive} alt="" width={13} height={11} />
            联系档案
          </h3>
          <dl className={styles.rows}>
            <div className={styles.row}>
              <dt>微信号</dt>
              <dd>
                {detail.wechat}
                <button
                  type="button"
                  className={styles.copyBtn}
                  aria-label="复制微信号"
                  onClick={() => void handleCopyWechat()}
                >
                  <img src={assets.icons.copy} alt="" width={11} height={13} />
                </button>
              </dd>
            </div>
            <div className={styles.row}>
              <dt>手机号</dt>
              <dd>
                {detail.phone}
                <span className={styles.unlocked}>已解锁</span>
              </dd>
            </div>
            <div className={styles.row}>
              <dt>所属活动</dt>
              <dd>{detail.activityName}</dd>
            </div>
            <div className={`${styles.row} ${styles.rowLast}`}>
              <dt>认识时间</dt>
              <dd>{detail.metAt}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.card}>
          <h3 className={styles.cardTitle}>
            <img src={assets.icons.valueMatrix} alt="" width={13} height={11} />
            价值交换矩阵
          </h3>
          <div className={styles.matrixBlock}>
            <p className={styles.matrixLabel}>TA能提供</p>
            <div className={styles.tagRow}>
              {detail.supplyTags.map((t) => (
                <span key={t} className={styles.tagOutline}>
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className={styles.matrixBlock}>
            <p className={styles.matrixLabel}>TA正在寻找</p>
            <div className={styles.tagRow}>
              {detail.demandTags.map((t) => (
                <span key={t} className={styles.tagFill}>
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className={styles.aiBox}>
            <div className={styles.aiGlow} aria-hidden />
            <p className={styles.aiTitle}>
              <img src={assets.icons.spark} alt="" width={17} height={19} />
              合作切入点 (AI建议)
            </p>
            <p className={styles.aiText}>{detail.aiSuggestion}</p>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.memoHead}>
            <h3 className={styles.cardTitle}>
              <img src={assets.icons.memo} alt="" width={13} height={13} />
              商业备忘录
            </h3>
            {detail.urgent && (
              <span className={styles.urgentBadge}>
                <span className={styles.urgentDot} aria-hidden />
                迫切跟进
              </span>
            )}
          </div>
          <div className={styles.memoBlock}>
            <p className={styles.matrixLabel}>上次沟通共识</p>
            <div className={styles.memoQuote}>{detail.memoConsensus}</div>
          </div>
          <div className={styles.memoBlock}>
            <p className={styles.matrixLabel}>下一步动作</p>
            <div className={styles.taskRow}>
              <span className={styles.checkbox} aria-hidden />
              <span className={styles.taskText}>{detail.nextAction}</span>
              <span className={styles.taskDue}>{detail.nextDue}</span>
            </div>
          </div>
        </section>

        <section className={styles.timelineSection}>
          <h3 className={styles.timelineTitle}>交互时间线</h3>
          <div className={styles.timeline}>
            {detail.timeline.map((item) => (
              <article
                key={`${item.time}-${item.title}`}
                className={`${styles.timelineItem} ${item.active ? styles.timelineItemActive : ''}`}
              >
                <span className={styles.timelineDot} aria-hidden />
                <p className={styles.timelineTime}>{item.time}</p>
                <p className={styles.timelineBody}>
                  <span className={styles.timelineLead}>{item.title}</span>
                  {item.detail && <span className={styles.timelineDetail}>{item.detail}</span>}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <footer className={styles.footer}>
        <button type="button" className={styles.footerGhost} onClick={() => navigate(`/meetup/send/${detail.userId}`)}>
          再次约见
        </button>
        <button type="button" className={styles.footerPrimary} onClick={handleMarkProgressing}>
          标记推进中
        </button>
        <button type="button" className={styles.footerDeal} onClick={handleMarkDealClosed}>
          标记已成交
        </button>
        <button type="button" className={styles.footerGhost} onClick={handleMarkNoNeed}>
          暂无需求
        </button>
      </footer>
    </PageShell>
  )
}

function mapContactToDetail(
  contact: NonNullable<ReturnType<typeof getContactById>>,
  user: ReturnType<typeof getUserById>,
) {
  const supplyTags = user?.supply ?? contact.supply.split('、').filter(Boolean)
  const demandTags = user?.demand ?? contact.demand.split('、').filter(Boolean)
  return {
    ...FIGMA_CONTACT_DETAIL,
    id: contact.id,
    userId: contact.userId,
    name: contact.name,
    title: contact.title,
    company: contact.company,
    avatar: contact.avatar ?? FIGMA_CONTACT_DETAIL.avatar,
    matchScore: user?.matchScore ?? 92,
    statusLabel: contact.statusLabel,
    activityName: contact.activityName || FIGMA_CONTACT_DETAIL.activityName,
    nextAction: contact.nextAction || FIGMA_CONTACT_DETAIL.nextAction,
    nextDue: contact.followUpAt || FIGMA_CONTACT_DETAIL.nextDue,
    memoConsensus: contact.memo || FIGMA_CONTACT_DETAIL.memoConsensus,
    supplyTags: supplyTags.length ? supplyTags : FIGMA_CONTACT_DETAIL.supplyTags,
    demandTags: demandTags.length ? demandTags : FIGMA_CONTACT_DETAIL.demandTags,
    urgent: contact.status === CONTACT_STATUS.FOLLOW_PENDING,
  }
}
