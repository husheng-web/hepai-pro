import { PageShell } from '../../components/layout/PageShell'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { DEMO_TOAST } from '../../constants/demoCopy'
import styles from './Organizer.module.css'

const MEETING_POINTS = [
  {
    name: 'A区精品咖啡吧',
    sub: '负载率: 45%',
    icon: assets.organizer.coffee,
    iconBg: '#c3bdfe',
    status: '开放中',
    open: true,
  },
  {
    name: 'B区商务洽谈间',
    sub: '预约已满',
    icon: assets.organizer.meetingRoom,
    iconBg: '#e2e2e2',
    status: '维护中',
    open: false,
  },
]

const TAGS = ['#人工智能', '#跨境电商', '#Web3.0', '#供应链优化']

export default function OrganizerPage() {
  const toast = useToast()
  const showDemoToast = () => toast.show(DEMO_TOAST.organizer)

  return (
    <PageShell
      headerProps={{
        title: '主办方配置台',
        showScan: true,
        showBell: false,
        leftSlot: (
          <button type="button" className={styles.headerScan} aria-label="扫码" onClick={showDemoToast}>
            <img src={assets.organizer.headerShield} alt="" />
          </button>
        ),
        rightSlot: (
          <button type="button" className={styles.headerMore} aria-label="更多" onClick={showDemoToast}>
            <img src={assets.organizer.headerMore} alt="" />
          </button>
        ),
      }}
      contentClassName={styles.shell}
    >
      <div className={styles.page}>
        <section>
          <div className={styles.sectionHead}>
            <h2>官方会合点管理</h2>
            <span className={styles.live}>LIVE STATUS</span>
          </div>
          {MEETING_POINTS.map((p) => (
            <article key={p.name} className={styles.pointCard}>
              <div className={styles.pointLeft}>
                <span className={styles.pointIcon} style={{ background: p.iconBg }}>
                  <img src={p.icon} alt="" />
                </span>
                <div>
                  <strong>{p.name}</strong>
                  <span>{p.sub}</span>
                </div>
              </div>
              <div className={styles.pointStatus}>
                <span className={p.open ? styles.dotOpen : styles.dotClosed} />
                {p.status}
              </div>
            </article>
          ))}
        </section>

        <section>
          <h2 className={styles.sectionTitle}>热门标签池配置</h2>
          <div className={styles.tagPanel}>
            <div className={styles.tagPanelHead}>
              <span>活跃需求标签</span>
              <button type="button" onClick={showDemoToast}>管理全部</button>
            </div>
            <div className={styles.tagCloud}>
              {TAGS.slice(0, 3).map((t) => (
                <span key={t} className={styles.tagPink}>
                  {t}
                </span>
              ))}
              <span className={styles.tagOutline}>{TAGS[3]}</span>
              <button type="button" className={styles.tagAddBtn} aria-label="添加标签" onClick={showDemoToast}>
                <img src={assets.organizer.tagAdd} alt="" />
              </button>
            </div>
          </div>
          <div className={styles.tagStats}>
            <div>
              <strong className={styles.statAccent}>128</strong>
              <span>待审标签</span>
            </div>
            <div>
              <strong className={styles.statPurple}>3.4k</strong>
              <span>昨日点击</span>
            </div>
          </div>
        </section>

        <section>
          <h2 className={styles.sectionTitle}>嘉宾/VIP 身份标识规则</h2>
          <article className={styles.vipCard}>
            <div className={styles.vipRow}>
              <div className={styles.vipLeft}>
                <span className={styles.vipIcon}>
                  <img src={assets.organizer.vipStar} alt="" />
                </span>
                <div>
                  <strong>超级VIP嘉宾</strong>
                  <span>MAGENTA IDENTIFIER</span>
                </div>
              </div>
              <button type="button" className={styles.toggleOn} aria-pressed="true" onClick={showDemoToast}>
                <img src={assets.organizer.toggle} alt="" />
              </button>
            </div>
            <div className={styles.vipRules}>
              <p>
                <img src={assets.organizer.ruleInfo} alt="" />
                规则：优先AI匹配 + 隐藏手机号
              </p>
              <div className={styles.ruleTags}>
                <span>紫金标识</span>
                <span>独占勋章</span>
              </div>
            </div>
          </article>
        </section>

        <section>
          <h2 className={styles.sectionTitle}>企业团队成员权限</h2>
          <article className={styles.teamCard}>
            <div className={styles.teamRow}>
              <img src={assets.avatars.organizerAdmin} alt="" />
              <div>
                <strong>李承欢 (主管理员)</strong>
                <span>拥有者 • 权限全开</span>
              </div>
              <img src={assets.icons.chevronRight} alt="" className={styles.chevron} />
            </div>
            <hr />
            <div className={styles.teamRow}>
              <span className={styles.teamIcon}>
                <img src={assets.organizer.teamGroup} alt="" />
              </span>
              <div>
                <strong>运营执行小组 (4人)</strong>
                <span>仅查看/扫码核销</span>
              </div>
              <img src={assets.icons.chevronRight} alt="" className={styles.chevron} />
            </div>
            <button type="button" className={styles.addMember} onClick={showDemoToast}>
              + 添加新成员或角色
            </button>
          </article>
        </section>
      </div>
    </PageShell>
  )
}
