import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { StatCard } from '../../components/ui/StatCard'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { getHomeStats, getFollowUps, getMeetupsInbox, getRecommendations } from '../../store/selectors'
import { useAppStore } from '../../store/appStore'
import { formatMatchScore } from '../../utils/helpers'
import { MEETUP_STATUS } from '../../constants/status'
import styles from './Home.module.css'

export default function HomePage() {
  const navigate = useNavigate()
  const state = useAppStore()
  const stats = getHomeStats(state)
  const recommendations = getRecommendations(state)
  const followUps = getFollowUps(state).filter(
    (f) => f.status === 'todo' || f.status === 'progressing',
  )
  const nextMeetup = getMeetupsInbox(state).find(
    (m) =>
      m.direction === 'received' &&
      (m.status === MEETUP_STATUS.ACCEPTED || m.status === MEETUP_STATUS.FINDING),
  )

  const scrollRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef({ active: false, startX: 0, startScrollLeft: 0, pointerId: -1 })
  const [scrollBar, setScrollBar] = useState({ canScroll: false, thumbWidth: 100, thumbLeft: 0 })

  const updateScrollBar = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const { scrollWidth, clientWidth, scrollLeft } = el
    const canScroll = scrollWidth > clientWidth + 2
    if (!canScroll) {
      setScrollBar({ canScroll: false, thumbWidth: 100, thumbLeft: 0 })
      return
    }
    const thumbWidth = Math.max(18, (clientWidth / scrollWidth) * 100)
    const maxScroll = scrollWidth - clientWidth
    const thumbLeft = maxScroll > 0 ? (scrollLeft / maxScroll) * (100 - thumbWidth) : 0
    setScrollBar({ canScroll: true, thumbWidth, thumbLeft })
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    updateScrollBar()
    const ro = new ResizeObserver(updateScrollBar)
    ro.observe(el)
    window.addEventListener('resize', updateScrollBar)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', updateScrollBar)
    }
  }, [recommendations.length, updateScrollBar])

  /** 横向滑动时避免被外层纵向滚动抢走手势（移动端） */
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return

    let startX = 0
    let startY = 0
    let axis: 'x' | 'y' | null = null

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      startX = e.touches[0].clientX
      startY = e.touches[0].clientY
      axis = null
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return
      const dx = e.touches[0].clientX - startX
      const dy = e.touches[0].clientY - startY
      if (axis === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      }
      if (axis === 'x') {
        e.preventDefault()
      }
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
    }
  }, [recommendations.length])

  const scrollToTrackPosition = useCallback((clientX: number) => {
    const track = trackRef.current
    const el = scrollRef.current
    if (!track || !el) return
    const rect = track.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const maxScroll = el.scrollWidth - el.clientWidth
    el.scrollLeft = pct * maxScroll
  }, [])

  const handleTrackPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    const track = trackRef.current
    track?.setPointerCapture(e.pointerId)
    scrollToTrackPosition(e.clientX)

    const onMove = (ev: PointerEvent) => scrollToTrackPosition(ev.clientX)
    const onUp = () => {
      track?.releasePointerCapture(e.pointerId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const handleScrollPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if ((e.target as HTMLElement).closest('button')) return

    const el = scrollRef.current
    if (!el) return

    dragRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      pointerId: e.pointerId,
    }
    el.setPointerCapture(e.pointerId)
  }

  const handleScrollPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag.active || drag.pointerId !== e.pointerId) return

    const el = scrollRef.current
    if (!el) return

    el.scrollLeft = drag.startScrollLeft + (drag.startX - e.clientX)
  }

  const handleScrollPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (drag.pointerId !== e.pointerId) return

    dragRef.current.active = false
    scrollRef.current?.releasePointerCapture(e.pointerId)
    updateScrollBar()
  }

  return (
    <PageShell
      showTabBar
      headerProps={{
        title: '和拍 Pro',
        onScan: () => navigate('/scan?type=card'),
        onBell: () => navigate('/followups'),
      }}
    >
      <div className={styles.main}>
        <div className={styles.bento}>
          <div className={styles.hero}>
            <div className={styles.heroGlow} aria-hidden />
            <div className={styles.heroTop}>
              <div className={styles.heroText}>
                <p className={styles.heroLabel}>今日剩余约见卡</p>
                <p className={styles.heroQuota}>
                  <span className={styles.heroQuotaMain}>{stats.quotaRemaining}</span>
                  <span className={styles.heroQuotaSub}>/{stats.quotaTotal}</span>
                </p>
              </div>
              <div className={styles.heroIcon}>
                <FigmaIcon src={assets.icons.heroCalendar} width={48} height={48} />
              </div>
            </div>
            <button type="button" className={styles.ctaBtn} onClick={() => navigate('/match')}>
              立即发送约见邀请
              <FigmaIcon src={assets.icons.ctaArrowSmall} width={14} height={14} />
            </button>
          </div>

          <StatCard layout="bento" iconSrc={assets.icons.bentoClock} label="待确认约见" value={String(stats.pendingMeetups)} sub="需尽快回复" />
          <StatCard layout="bento" iconSrc={assets.icons.bentoTarget} label="进行中任务" value={String(stats.activeTasks)} sub="找人 & 合作" />
        </div>

        <section className={`${styles.section} ${styles.sectionCards}`}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>今日高价值人脉</h2>
            <button type="button" className={styles.link} onClick={() => navigate('/match')}>
              查看全部
            </button>
          </div>
          <div className={styles.scrollWrap}>
            <div
              ref={scrollRef}
              className={styles.scroll}
              aria-label="推荐人脉列表，可左右滑动"
              onScroll={updateScrollBar}
              onPointerDown={handleScrollPointerDown}
              onPointerMove={handleScrollPointerMove}
              onPointerUp={handleScrollPointerUp}
              onPointerCancel={handleScrollPointerUp}
            >
            {recommendations.map((user) => (
                <article key={user.id} className={styles.homeCard}>
                  <span className={styles.homeCardAccent} aria-hidden />
                  <div className={styles.cardRow}>
                    <div
                      className={styles.cardProfile}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/card/${user.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') navigate(`/card/${user.id}`)
                      }}
                    >
                      <img src={user.avatar} alt={user.name} className={styles.cardAvatar} />
                      <div className={styles.cardBody}>
                        <h3 className={styles.cardName}>{user.name}</h3>
                        <p className={styles.cardMeta}>{user.title} @ {user.company}</p>
                      </div>
                    </div>
                    <span className={styles.scoreBadge}>
                      <FigmaIcon src={assets.icons.starMatch} width={12} height={12} />
                      {formatMatchScore(user.matchScore)}
                    </span>
                  </div>
                  <div className={styles.cardTags}>
                    <span className={styles.cardTagDemand}>需求: {user.demand[0] ?? '—'}</span>
                    <span className={styles.cardTagSupply}>提供: {user.supply[0] ?? '—'}</span>
                  </div>
                  <button
                    type="button"
                    className={`${styles.cardBtn} ${styles.cardBtnPrimary}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/meetup/send/${user.id}`)
                    }}
                  >
                    发送名片
                  </button>
                </article>
              ))}
            </div>
            {scrollBar.canScroll && (
              <div
                ref={trackRef}
                className={styles.scrollBar}
                role="scrollbar"
                aria-orientation="horizontal"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(scrollBar.thumbLeft)}
                onPointerDown={handleTrackPointerDown}
              >
                <div
                  className={styles.scrollThumb}
                  style={{
                    width: `${scrollBar.thumbWidth}%`,
                    left: `${scrollBar.thumbLeft}%`,
                  }}
                />
              </div>
            )}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>待跟进任务</h2>
          <div className={styles.tasks}>
            {nextMeetup && (
              <div
                className={`${styles.task} ${styles.taskActive}`}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/meetup/${nextMeetup.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/meetup/${nextMeetup.id}`)
                }}
              >
                <div className={styles.taskLeft}>
                  <div className={`${styles.taskIcon} ${styles.taskIconAccent}`}>
                    <FigmaIcon src={assets.icons.taskHandshake} width={22} height={20} />
                  </div>
                  <div>
                    <p className={styles.taskTitle}>与 {nextMeetup.targetName} 的商务洽谈</p>
                    <p className={styles.taskSub}>
                      {nextMeetup.time}
                      {nextMeetup.point ? ` · ${nextMeetup.point}` : ''}
                    </p>
                  </div>
                </div>
                <span className={styles.taskDot} aria-hidden />
              </div>
            )}
            {followUps.slice(0, nextMeetup ? 1 : 2).map((fu) => (
              <div
                key={fu.id}
                className={`${styles.task} ${styles.taskMuted}`}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/contact/${fu.contactId}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/contact/${fu.contactId}`)
                }}
              >
                <div className={styles.taskLeft}>
                  <div className={`${styles.taskIcon} ${styles.taskIconGray}`}>
                    <FigmaIcon src={assets.icons.taskDocument} width={16} height={20} />
                  </div>
                  <div>
                    <p className={styles.taskTitle}>{fu.action}</p>
                    <p className={styles.taskSub}>
                      {fu.targetName} · 截止 {fu.dueAt}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            {!nextMeetup && followUps.length === 0 && (
              <div className={`${styles.task} ${styles.taskMuted}`}>
                <div className={styles.taskLeft}>
                  <div className={`${styles.taskIcon} ${styles.taskIconGray}`}>
                    <FigmaIcon src={assets.icons.taskDocument} width={16} height={20} />
                  </div>
                  <div>
                    <p className={styles.taskTitle}>完善个人供给侧信息</p>
                    <p className={styles.taskSub}>提升匹配精准度</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.taskAction}
                  onClick={() => navigate('/profile/edit')}
                >
                  去完善
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </PageShell>
  )
}
