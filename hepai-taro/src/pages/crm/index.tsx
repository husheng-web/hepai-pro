import { View, Text, ScrollView } from '@tarojs/components'
import { useMemo, useState } from 'react'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../components/layout/PageShell'
import { StatusBarSpacer } from '../../components/layout/StatusBarSpacer'
import { CrmContactRow } from '../../components/business/CrmContactRow'
import { CrmTaskCard } from '../../components/business/CrmTaskCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { SearchBar } from '../../components/ui/SearchBar'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { SimpleSheet } from '../../components/ui/SimpleSheet/SimpleSheet'
import { assets } from '../../constants/assets'
import {
  CONTACT_STATUS,
  CRM_ALL_SUB,
  CRM_ALL_SUB_TABS,
  CRM_MAIN_TABS,
  CRM_TAB,
  type CrmTabKey,
} from '../../constants/status'
import {
  filterAllListRows,
  filterPendingCards,
  PENDING_TASK_FILTER_OPTIONS,
  toAllListRows,
  toClosedCards,
  toNoneCards,
  toPendingCards,
  toProgressCards,
  type PendingTaskFilterKey,
} from '../../store/crmViewModels'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { navigateTo } from '../../utils/navigation'
import { showToast } from '../../utils/toast'
import styles from './index.module.scss'

const QUICK_FILTERS = ['最近联系', '高匹配', '已碰面', '待跟进'] as const
const AZ_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', '•', 'Z', '#'] as const

function isAllTab(tab: string) {
  return tab === CRM_TAB.ALL
}

export default function CrmPage() {
  const router = useRouter()
  const state = useAppStore()
  const { createFollowUp, updateContactStatus } = useAppActions()
  const [tab, setTab] = useState<CrmTabKey>((router.params.tab as CrmTabKey) ?? CRM_TAB.ALL)
  const [subTab, setSubTab] = useState(router.params.sub ?? CRM_ALL_SUB.ALL)
  const [activeFilter, setActiveFilter] = useState<string>('高匹配')
  const [searchQuery, setSearchQuery] = useState('')
  const [pendingFilter, setPendingFilter] = useState<PendingTaskFilterKey>('all')
  const [pendingFilterOpen, setPendingFilterOpen] = useState(false)
  const [scrollIntoView, setScrollIntoView] = useState('')

  const figmaList = useMemo(() => toAllListRows(state, subTab), [state.contacts, subTab, state.starredContactIds])
  const filteredList = useMemo(
    () => filterAllListRows(state, figmaList, { query: searchQuery, quickFilter: activeFilter }),
    [state, figmaList, searchQuery, activeFilter],
  )
  const pendingCards = useMemo(() => toPendingCards(state), [state.meetups, state.contacts])
  const filteredPendingCards = useMemo(
    () => filterPendingCards(state, pendingCards, pendingFilter),
    [state, pendingCards, pendingFilter],
  )
  const progressCards = useMemo(() => toProgressCards(state), [state.contacts])
  const closedCards = useMemo(() => toClosedCards(state), [state.contacts])
  const noneCards = useMemo(() => toNoneCards(state), [state.contacts])

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filteredList>()
    filteredList.forEach((c) => {
      const letter = c.letter
      if (!map.has(letter)) map.set(letter, [])
      map.get(letter)!.push(c)
    })
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [filteredList])

  const hasLatinIndex = useMemo(
    () => grouped.some(([letter]) => /^[A-Z#]$/.test(letter)),
    [grouped],
  )

  const handleAzClick = (ch: string) => {
    if (ch === '•') return
    if (!hasLatinIndex) {
      showToast('当前演示数据较少，暂不需要字母定位')
      return
    }
    const target = grouped.find(([letter]) => letter === ch || letter.startsWith(ch))
    if (!target) {
      showToast(`暂无 ${ch} 开头的联系人`)
      return
    }
    setScrollIntoView(`section-${target[0]}`)
  }

  const handlePendingFilterSelect = (key: PendingTaskFilterKey) => {
    setPendingFilter(key)
    setPendingFilterOpen(false)
    const label = PENDING_TASK_FILTER_OPTIONS.find((o) => o.key === key)?.label ?? ''
    if (key !== 'all') showToast(`会议筛选：${label}`)
  }

  const setTabKey = (key: string) => {
    setTab(key as CrmTabKey)
    if (key === CRM_TAB.ALL) setSubTab(CRM_ALL_SUB.ALL)
  }

  const openContact = (userId: string) => {
    navigateTo(`/packageCrm/pages/contact-detail/index?id=${userId}`)
  }

  const handleNoneRemind = async (contactId: string) => {
    const res = await createFollowUp(contactId, {
      action: '重新评估合作窗口',
      dueAt: '7天后',
    })
    if (!res.success) {
      showToast(res.error ?? '操作失败')
      return
    }
    showToast('已设置稍后提醒')
  }

  const handleNoneReactivate = async (contactId: string) => {
    const res = await updateContactStatus(contactId, CONTACT_STATUS.FAVORITED)
    if (!res.success) {
      showToast(res.error ?? '操作失败')
      return
    }
    showToast('已重新激活人脉')
  }

  return (
    <PageShell showTabBar tabKey="crm" showHeader={false} contentClassName={styles.shellContent}>
      <View className={styles.header}>
        <StatusBarSpacer background="rgba(255, 255, 255, 0.98)" />
        <View className={styles.headerBar}>
          <View
            className={styles.headerIconBtn}
            onClick={() => navigateTo('/pages/scan/index')}
          >
            <FigmaIcon src={assets.icons.scan} width={20} height={20} />
          </View>
          <Text className={styles.headerTitle}>和拍 Pro</Text>
          <View className={styles.headerIconPlaceholder} />
        </View>

        <View className={styles.mainTabs}>
          {CRM_MAIN_TABS.map((t) => (
            <View
              key={t.key}
              className={`${styles.mainTab} ${tab === t.key ? styles.mainTabActive : ''}`}
              onClick={() => setTabKey(t.key)}
            >
              <Text className={styles.mainTabText}>{t.label}</Text>
              {tab === t.key && <View className={styles.mainTabIndicator} />}
            </View>
          ))}
        </View>

        {isAllTab(tab) && (
          <View className={styles.subTabs}>
            {CRM_ALL_SUB_TABS.map((t) => (
              <View
                key={t.key}
                className={`${styles.subTab} ${subTab === t.key ? styles.subTabActive : ''}`}
                onClick={() => setSubTab(t.key)}
              >
                <Text>{t.label}</Text>
              </View>
            ))}
          </View>
        )}

        {isAllTab(tab) && (
          <View className={styles.allToolbar}>
            <SearchBar
              className={styles.search}
              value={searchQuery}
              onInput={setSearchQuery}
              onSearch={setSearchQuery}
            />
            <ScrollView scrollX className={styles.filters} enableFlex showScrollbar={false}>
              {QUICK_FILTERS.map((label) => (
                <View
                  key={label}
                  className={`${styles.filterChip} ${activeFilter === label ? styles.filterChipActive : ''}`}
                  onClick={() => setActiveFilter(label)}
                >
                  {label === '高匹配' && <View className={styles.filterDot} />}
                  <Text>{label}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <ScrollView
        scrollY
        scrollX={false}
        scrollIntoView={scrollIntoView}
        className={styles.scrollArea}
        enableFlex
        showScrollbar={false}
      >
        <View className={styles.page}>
        {isAllTab(tab) && (
          <>
            <View className={styles.listWrap}>
              {filteredList.length === 0 ? (
                <EmptyState
                  title="未找到匹配的联系人"
                  description="试试调整搜索关键词或切换快捷筛选"
                />
              ) : (
                <View className={styles.list}>
                  {grouped.map(([letter, items]) => (
                    <View key={letter} id={`section-${letter}`} className={styles.section}>
                      <Text className={styles.letter}>{letter}</Text>
                      <View className={styles.sectionCards}>
                        {items.map((c) => (
                          <CrmContactRow
                            key={c.id}
                            id={c.id}
                            name={c.name}
                            company={c.company}
                            title={c.title}
                            avatar={c.avatar}
                            initials={c.initials}
                            statusLabel={c.statusLabel}
                            badge={c.badge}
                            activityName={c.activityName}
                            activityIcon={c.activityIcon}
                            tags={c.tags}
                            onClick={() => openContact(c.userId)}
                          />
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {filteredList.length > 0 && (
                <View className={styles.azIndex}>
                  {AZ_LETTERS.map((ch) => (
                    <View key={ch} className={styles.azLetter} onClick={() => handleAzClick(ch)}>
                      <Text>{ch}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        )}

        {tab === CRM_TAB.PENDING && (
          <View className={styles.taskPane}>
            <View className={styles.taskHeader}>
              <View className={styles.paneIntroInline}>
                <Text className={styles.taskTitle}>即将开始</Text>
                <Text className={styles.taskSub}>
                  {filteredPendingCards.length} 个已预约会议
                  {pendingFilter !== 'all' ? ' · 已筛选会议' : ''}
                </Text>
              </View>
              <View className={styles.filterLink} onClick={() => setPendingFilterOpen(true)}>
                <FigmaIcon src={assets.icons.filterSliders} width={12} height={8} />
                <Text>会议筛选</Text>
              </View>
            </View>
            <View className={styles.taskStack}>
              {filteredPendingCards.length === 0 ? (
                <EmptyState
                  title="暂无符合条件的会议"
                  description="试试切换会议筛选条件，或查看其他 Tab"
                />
              ) : (
                filteredPendingCards.map((card) => (
                  <CrmTaskCard
                    key={card.id}
                    variant="meetup"
                    data={card}
                    onClick={() => navigateTo(`/packageMeetup/pages/meetup-detail/index?id=${card.id}`)}
                  />
                ))
              )}
            </View>
          </View>
        )}

        {tab === CRM_TAB.PROGRESS && (
          <View className={styles.taskPane}>
            <View className={styles.paneIntro}>
              <View className={styles.paneIntroInline}>
                <Text className={styles.paneTitle}>推进中</Text>
                <Text className={styles.paneSub}>{progressCards.length} 位合作对象</Text>
              </View>
            </View>
            <View className={styles.taskStack}>
              {progressCards.length === 0 ? (
                <EmptyState title="暂无推进中的合作" description="碰面并添加备忘后，人脉会出现在这里" />
              ) : (
                progressCards.map((card) => (
                  <CrmTaskCard
                    key={card.id}
                    variant="progress"
                    data={card}
                    onClick={() => openContact(card.userId)}
                  />
                ))
              )}
            </View>
          </View>
        )}

        {tab === CRM_TAB.CLOSED && (
          <View className={styles.taskPane}>
            <View className={styles.paneIntro}>
              <View className={styles.paneIntroInline}>
                <Text className={styles.paneTitle}>已成交</Text>
                <Text className={styles.paneSub}>{closedCards.length} 位合作伙伴</Text>
              </View>
            </View>
            <View className={styles.taskStack}>
              {closedCards.length === 0 ? (
                <EmptyState title="暂无已成交记录" description="标记成交后，合作伙伴会汇总在此" />
              ) : (
                closedCards.map((card) => (
                  <CrmTaskCard
                    key={card.id}
                    variant="closed"
                    data={card}
                    onClick={() => openContact(card.userId)}
                  />
                ))
              )}
            </View>
          </View>
        )}

        {tab === CRM_TAB.NONE && (
          <View className={styles.taskPane}>
            <View className={styles.paneIntro}>
              <View className={styles.paneIntroText}>
                <Text className={styles.paneTitle}>暂无需求 · {noneCards.length} 位联系人</Text>
                <Text className={`${styles.paneSub} ${styles.paneSubLine}`}>
                  合适时机可重新激活这些潜在资源。
                </Text>
              </View>
            </View>
            <View className={styles.taskStack}>
              {noneCards.length === 0 ? (
                <EmptyState title="暂无标记为暂无需求的人脉" description="可在联系人详情中标记暂无需求" />
              ) : (
                noneCards.map((card) => (
                  <CrmTaskCard
                    key={card.id}
                    variant="none"
                    data={card}
                    onClick={() => openContact(card.userId)}
                    onRemind={() => void handleNoneRemind(card.id)}
                    onReactivate={() => void handleNoneReactivate(card.id)}
                  />
                ))
              )}
            </View>
            <Text className={styles.noneFooter}>
              这些人脉仍保留在您的 CRM 中，合适时机可重新激活。
            </Text>
          </View>
        )}
        </View>
      </ScrollView>

      <SimpleSheet open={pendingFilterOpen} title="会议筛选" onClose={() => setPendingFilterOpen(false)}>
        <View className={styles.sheetFilters}>
          {PENDING_TASK_FILTER_OPTIONS.map((opt) => (
            <View
              key={opt.key}
              className={`${styles.sheetFilterOption} ${pendingFilter === opt.key ? styles.sheetFilterOptionActive : ''}`}
              onClick={() => handlePendingFilterSelect(opt.key)}
            >
              <Text>{opt.label}</Text>
            </View>
          ))}
        </View>
      </SimpleSheet>
    </PageShell>
  )
}
