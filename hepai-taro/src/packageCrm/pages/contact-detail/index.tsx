import { View, Text, Image } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { StatusBarSpacer } from '../../../components/layout/StatusBarSpacer'
import { EmptyState } from '../../../components/ui/EmptyState'
import { FigmaIcon } from '../../../components/ui/FigmaIcon'
import { assets } from '../../../constants/assets'
import { DEMO_TOAST } from '../../../constants/demoCopy'
import { CONTACT_STATUS, canMarkDealClosed, canMarkNoNeed, canMarkProgressing } from '../../../constants/status'
import { FIGMA_CONTACT_DETAIL } from '../../../data/crmFigmaMock'
import { useAppActions } from '../../../hooks/useAppActions'
import { useAppStore } from '../../../store/appStore'
import { getContactById, getUserById } from '../../../store/selectors'
import { copyTextToClipboard } from '../../../utils/helpers'
import { goCrm, goHome, goMeetupSend, navigateBack } from '../../../utils/navigation'
import { showToast } from '../../../utils/toast'
import { showMeetupActionToast } from '../../../utils/meetupToast'
import styles from './index.module.scss'

export default function ContactDetailPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const { markProgressing, markDealClosed, markNoNeed } = useAppActions()

  const contact = getContactById(state, id)
  const user = getUserById(state, contact?.userId ?? id)
  const detail = contact ? mapContactToDetail(contact, user) : null

  const handleMarkProgressing = async () => {
    if (!contact || !canMarkProgressing(contact.status)) {
      showToast('当前状态无法标记推进中')
      return
    }
    const res = await markProgressing(contact.id)
    if (!res.success) {
      showToast(res.error ?? '操作失败')
      return
    }
    showMeetupActionToast(res, '已标记为推进中')
  }

  const handleMarkDealClosed = async () => {
    if (!contact || !canMarkDealClosed(contact.status)) {
      showToast('当前状态无法标记成交')
      return
    }
    const res = await markDealClosed(contact.id)
    if (!res.success) {
      showToast(res.error ?? '操作失败')
      return
    }
    showMeetupActionToast(res, '已标记为成交')
    void goHome()
  }

  const handleMarkNoNeed = async () => {
    if (!contact || !canMarkNoNeed(contact.status)) {
      showToast('当前状态无法标记暂无需求')
      return
    }
    const res = await markNoNeed(contact.id)
    if (!res.success) {
      showToast(res.error ?? '操作失败')
      return
    }
    showMeetupActionToast(res, '已标记为暂无需求')
  }

  const handleCopyWechat = async () => {
    if (!detail) return
    const ok = await copyTextToClipboard(detail.wechat)
    showToast(ok ? '已复制' : '复制失败，请手动复制')
  }

  if (!detail) {
    return (
      <PageShell showHeader={false}>
        <View className={styles.page}>
          <EmptyState title="联系人不存在" description="返回 CRM 继续浏览" />
          <View className={styles.footerGhost} onClick={() => navigateBack()}>
            <Text>返回 CRM</Text>
          </View>
        </View>
      </PageShell>
    )
  }

  return (
    <PageShell showHeader={false} showTabBar contentClassName={styles.shell}>
      <View className={styles.topBar}>
        <StatusBarSpacer background="rgba(255, 255, 255, 0.98)" />
        <View className={styles.topBarRow}>
        <View className={styles.topBtn} onClick={() => void goCrm()}>
          <FigmaIcon src={assets.icons.back} width={16} height={16} />
        </View>
        <Text className={styles.topTitle}>人脉档案</Text>
        <View className={styles.topBtn} onClick={() => showToast(DEMO_TOAST.notOpen)}>
          <FigmaIcon src={assets.icons.moreDots} width={16} height={4} />
        </View>
        </View>
      </View>

      <View className={styles.page}>
        <View className={styles.profile}>
          <View className={styles.avatarBlock}>
            <Image src={detail.avatar} className={styles.avatar} mode="aspectFill" />
            <View className={styles.matchBadge}>
              <FigmaIcon src={assets.icons.matchBolt} width={8} height={10} />
              <Text>{detail.matchScore}%</Text>
            </View>
          </View>
          <Text className={styles.name}>{detail.name}</Text>
          <Text className={styles.role}>{detail.title} @ {detail.company}</Text>
          <View className={styles.statusPill}>
            <View className={styles.statusDot} />
            <Text>{detail.statusLabel}</Text>
          </View>
        </View>

        <View className={styles.card}>
          <View className={styles.cardTitle}>
            <FigmaIcon src={assets.icons.contactArchive} width={13} height={11} />
            <Text>联系档案</Text>
          </View>
          <View className={styles.rows}>
            <View className={styles.row}>
              <Text className={styles.rowLabel}>微信号</Text>
              <View className={styles.rowValue}>
                <Text>{detail.wechat}</Text>
                <View className={styles.copyBtn} onClick={() => void handleCopyWechat()}>
                  <FigmaIcon src={assets.icons.copy} width={11} height={13} />
                </View>
              </View>
            </View>
            <View className={styles.row}>
              <Text className={styles.rowLabel}>手机号</Text>
              <View className={styles.rowValue}>
                <Text>{detail.phone}</Text>
                <Text className={styles.unlocked}>已解锁</Text>
              </View>
            </View>
            <View className={styles.row}>
              <Text className={styles.rowLabel}>所属活动</Text>
              <Text className={styles.rowValue}>{detail.activityName}</Text>
            </View>
            <View className={`${styles.row} ${styles.rowLast}`}>
              <Text className={styles.rowLabel}>认识时间</Text>
              <Text className={styles.rowValue}>{detail.metAt}</Text>
            </View>
          </View>
        </View>

        <View className={styles.card}>
          <View className={styles.cardTitle}>
            <FigmaIcon src={assets.icons.valueMatrix} width={13} height={11} />
            <Text>价值交换矩阵</Text>
          </View>
          <View className={styles.matrixBlock}>
            <Text className={styles.matrixLabel}>TA能提供</Text>
            <View className={styles.tagRow}>
              {detail.supplyTags.map((t) => (
                <Text key={t} className={styles.tagOutline}>{t}</Text>
              ))}
            </View>
          </View>
          <View className={styles.matrixBlock}>
            <Text className={styles.matrixLabel}>TA正在寻找</Text>
            <View className={styles.tagRow}>
              {detail.demandTags.map((t) => (
                <Text key={t} className={styles.tagFill}>{t}</Text>
              ))}
            </View>
          </View>
          <View className={styles.aiBox}>
            <View className={styles.aiGlow} />
            <View className={styles.aiTitle}>
              <FigmaIcon src={assets.icons.spark} width={17} height={19} />
              <Text>合作切入点 (AI建议)</Text>
            </View>
            <Text className={styles.aiText}>{detail.aiSuggestion}</Text>
          </View>
        </View>

        <View className={styles.card}>
          <View className={styles.memoHead}>
            <View className={styles.cardTitle}>
              <FigmaIcon src={assets.icons.memo} width={13} height={13} />
              <Text>商业备忘录</Text>
            </View>
            {detail.urgent ? (
              <View className={styles.urgentBadge}>
                <View className={styles.urgentDot} />
                <Text>迫切跟进</Text>
              </View>
            ) : null}
          </View>
          <View className={styles.memoBlock}>
            <Text className={styles.matrixLabel}>上次沟通共识</Text>
            <View className={styles.memoQuote}>
              <Text>{detail.memoConsensus}</Text>
            </View>
          </View>
          <View className={styles.memoBlock}>
            <Text className={styles.matrixLabel}>下一步动作</Text>
            <View className={styles.taskRow}>
              <View className={styles.checkbox} onClick={() => showToast(DEMO_TOAST.notOpen)} />
              <Text className={styles.taskText}>{detail.nextAction}</Text>
              <Text className={styles.taskDue}>{detail.nextDue}</Text>
            </View>
          </View>
        </View>

        <View className={styles.timelineSection}>
          <Text className={styles.timelineTitle}>交互时间线</Text>
          <View className={styles.timeline}>
            {detail.timeline.map((item) => (
              <View
                key={`${item.time}-${item.title}`}
                className={`${styles.timelineItem} ${item.active ? styles.timelineItemActive : ''}`}
              >
                <View className={styles.timelineDot} />
                <Text className={styles.timelineTime}>{item.time}</Text>
                <Text className={styles.timelineBody}>
                  <Text className={styles.timelineLead}>{item.title}</Text>
                  {item.detail ? <Text className={styles.timelineDetail}>{item.detail}</Text> : null}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View className={styles.footer}>
        <View
          className={styles.footerGhost}
          onClick={() => void goMeetupSend(detail.userId)}
        >
          <Text>再次约见</Text>
        </View>
        <View className={styles.footerPrimary} onClick={() => void handleMarkProgressing()}>
          <Text>标记推进中</Text>
        </View>
        <View className={styles.footerDeal} onClick={() => void handleMarkDealClosed()}>
          <Text>标记已成交</Text>
        </View>
        <View className={styles.footerGhost} onClick={() => void handleMarkNoNeed()}>
          <Text>暂无需求</Text>
        </View>
      </View>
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
