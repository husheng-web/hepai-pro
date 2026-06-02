import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { CrmContactRow } from '../../components/business/CrmContactRow'
import { CrmTaskCard } from '../../components/business/CrmTaskCard'
import { BottomSheet } from '../../components/ui/BottomSheet/BottomSheet'
import { EmptyState } from '../../components/ui/EmptyState'
import { SearchBar } from '../../components/ui/SearchBar'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useToast } from '../../components/ui/Toast'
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
import styles from './Crm.module.css'

const QUICK_FILTERS = ['最近联系', '高匹配', '已碰面', '待跟进'] as const
const AZ_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', '•', 'Z', '#'] as const

function isAllTab(tab: string) {
  return tab === CRM_TAB.ALL
}

export default function CrmPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { createFollowUp, updateContactStatus } = useAppActions()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') ?? CRM_TAB.ALL) as CrmTabKey
  const subTab = params.get('sub') ?? CRM_ALL_SUB.ALL
  const [activeFilter, setActiveFilter] = useState<string>('高匹配')
  const [searchQuery, setSearchQuery] = useState('')
  const [pendingFilter, setPendingFilter] = useState<PendingTaskFilterKey>('all')
  const [pendingFilterOpen, setPendingFilterOpen] = useState(false)
  const sectionRefs = useRef<Map<string, HTMLElement>>(new Map())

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
      toast.show('当前演示数据较少，暂不需要字母定位')
      return
    }
    const target = grouped.find(([letter]) => letter === ch || letter.startsWith(ch))
    if (!target) {
      toast.show(`暂无 ${ch} 开头的联系人`)
      return
    }
    const el = sectionRefs.current.get(target[0])
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handlePendingFilterSelect = (key: PendingTaskFilterKey) => {
    setPendingFilter(key)
    setPendingFilterOpen(false)
    const label = PENDING_TASK_FILTER_OPTIONS.find((o) => o.key === key)?.label ?? ''
    if (key !== 'all') toast.show(`会议筛选：${label}`)
  }

  const setTab = (key: string) => {
    const next = new URLSearchParams(params)
    next.set('tab', key)
    if (key === CRM_TAB.ALL) {
      next.set('sub', CRM_ALL_SUB.ALL)
    } else {
      next.delete('sub')
    }
    setParams(next)
  }

  const setSubTab = (key: string) => {
    const next = new URLSearchParams(params)
    next.set('sub', key)
    setParams(next)
  }

  const openContact = (userId: string) => navigate(`/contact/${userId}`)

  const handleNoneRemind = async (contactId: string) => {
    const res = await createFollowUp(contactId, {
      action: '重新评估合作窗口',
      dueAt: '7天后',
    })
    if (!res.success) {
      toast.show(res.error ?? '操作失败')
      return
    }
    toast.show('已设置稍后提醒')
  }

  const handleNoneReactivate = async (contactId: string) => {
    const res = await updateContactStatus(contactId, CONTACT_STATUS.FAVORITED)
    if (!res.success) {
      toast.show(res.error ?? '操作失败')
      return
    }
    toast.show('已重新激活人脉')
  }

  return (
    <PageShell
      showTabBar
      showHeader={false}
      contentClassName={styles.shellContent}
    >
      <header className={styles.header}>
        <div className={styles.headerBar}>
          <button
            type="button"
            className={styles.headerIconBtn}
            aria-label="扫码"
            onClick={() => navigate('/scan?type=card')}
          >
            <FigmaIcon src={assets.icons.scan} width={20} height={20} />
          </button>
          <h1 className={styles.headerTitle}>和拍 Pro</h1>
          <button
            type="button"
            className={styles.headerIconBtn}
            aria-label="通知"
            onClick={() => navigate('/followups')}
          >
            <FigmaIcon src={assets.icons.bell} width={16} height={20} />
          </button>
        </div>

        <nav className={styles.mainTabs} aria-label="人脉分类">
          {CRM_MAIN_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`${styles.mainTab} ${tab === t.key ? styles.mainTabActive : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {isAllTab(tab) && (
          <nav className={styles.subTabs} aria-label="列表筛选">
            {CRM_ALL_SUB_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`${styles.subTab} ${subTab === t.key ? styles.subTabActive : ''}`}
                onClick={() => setSubTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <div className={styles.page}>
        {isAllTab(tab) && (
          <>
            <SearchBar
              className={styles.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onSearch={(value) => setSearchQuery(value)}
            />
            <div className={styles.filters} role="group" aria-label="快捷筛选">
              {QUICK_FILTERS.map((label) => (
                <button
                  key={label}
                  type="button"
                  className={`${styles.filterChip} ${activeFilter === label ? styles.filterChipActive : ''}`}
                  onClick={() => setActiveFilter(label)}
                >
                  {label === '高匹配' && <span className={styles.filterDot} aria-hidden />}
                  {label}
                </button>
              ))}
            </div>

            <div className={styles.listWrap}>
              {filteredList.length === 0 ? (
                <EmptyState
                  title="未找到匹配的联系人"
                  description="试试调整搜索关键词或切换快捷筛选"
                />
              ) : (
              <div className={styles.list}>
                {grouped.map(([letter, items]) => (
                  <section
                    key={letter}
                    className={styles.section}
                    ref={(el) => {
                      if (el) sectionRefs.current.set(letter, el)
                    }}
                  >
                    <h3 className={styles.letter}>{letter}</h3>
                    <div className={styles.sectionCards}>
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
                    </div>
                  </section>
                ))}
              </div>
              )}

              {filteredList.length > 0 && (
              <aside className={styles.azIndex} aria-label="字母索引">
                {AZ_LETTERS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={styles.azLetter}
                    onClick={() => handleAzClick(ch)}
                  >
                    {ch}
                  </button>
                ))}
              </aside>
              )}
            </div>
          </>
        )}

        {tab === CRM_TAB.PENDING && (
          <div className={styles.taskPane}>
            <div className={styles.taskHeader}>
              <div>
                <h2 className={styles.taskTitle}>即将开始</h2>
                <p className={styles.taskSub}>
                  {filteredPendingCards.length} 个已预约会议
                  {pendingFilter !== 'all' && ` · 已筛选会议`}
                </p>
              </div>
              <button
                type="button"
                className={styles.filterLink}
                onClick={() => setPendingFilterOpen(true)}
              >
                <FigmaIcon src={assets.icons.filterSliders} width={12} height={8} />
                会议筛选
              </button>
            </div>
            <div className={styles.taskStack}>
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
                  onClick={() => navigate(`/meetup/${card.id}`)}
                />
              ))
              )}
            </div>
          </div>
        )}

        {tab === CRM_TAB.PROGRESS && (
          <div className={styles.taskPane}>
            <header className={styles.paneIntro}>
              <div>
                <h2 className={styles.paneTitle}>推进中</h2>
                <p className={styles.paneSub}>{progressCards.length} 位合作对象</p>
              </div>
            </header>
            <div className={styles.taskStack}>
              {progressCards.map((card) => (
                <CrmTaskCard
                  key={card.id}
                  variant="progress"
                  data={card}
                  onClick={() => openContact(card.userId)}
                />
              ))}
            </div>
          </div>
        )}

        {tab === CRM_TAB.CLOSED && (
          <div className={styles.taskPane}>
            <header className={styles.paneIntro}>
              <div>
                <h2 className={styles.paneTitle}>已成交</h2>
                <p className={styles.paneSub}>{closedCards.length} 位合作伙伴</p>
              </div>
            </header>
            <div className={styles.taskStack}>
              {closedCards.map((card) => (
                <CrmTaskCard
                  key={card.id}
                  variant="closed"
                  data={card}
                  onClick={() => openContact(card.userId)}
                />
              ))}
            </div>
          </div>
        )}

        {tab === CRM_TAB.NONE && (
          <div className={styles.taskPane}>
            <header className={styles.paneIntro}>
              <div>
                <h2 className={styles.paneTitle}>暂无需求 · {noneCards.length} 位联系人</h2>
                <p className={styles.paneSub}>合适时机可重新激活这些潜在资源。</p>
              </div>
            </header>
            <div className={styles.taskStack}>
              {noneCards.map((card) => (
                <CrmTaskCard
                  key={card.id}
                  variant="none"
                  data={card}
                  onClick={() => openContact(card.userId)}
                  onRemind={() => handleNoneRemind(card.id)}
                  onReactivate={() => handleNoneReactivate(card.id)}
                />
              ))}
            </div>
            <p className={styles.noneFooter}>
              这些人脉仍保留在您的 CRM 中，合适时机可重新激活。
            </p>
          </div>
        )}
      </div>

      <BottomSheet
        open={pendingFilterOpen}
        title="会议筛选"
        onClose={() => setPendingFilterOpen(false)}
      >
        <div className={styles.sheetFilters}>
          {PENDING_TASK_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`${styles.sheetFilterOption} ${pendingFilter === opt.key ? styles.sheetFilterOptionActive : ''}`}
              onClick={() => handlePendingFilterSelect(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </BottomSheet>
    </PageShell>
  )
}
