import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { DEMO_TOAST } from '../../constants/demoCopy'
import styles from './Enterprise.module.css'

const TEAM = [
  { name: '张三丰', title: 'Senior Experience Designer', leads: '342', meetups: '12', avatar: assets.enterprise.avatarZhang },
  { name: '李思思', title: 'Product Manager', leads: '289', meetups: '8', avatar: assets.enterprise.avatarLi },
  { name: '王武', title: 'Marketing Director', leads: '210', meetups: '15', avatar: assets.enterprise.avatarWang },
]

export default function EnterprisePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const showDemoToast = () => toast.show(DEMO_TOAST.enterprise)

  return (
    <PageShell
      headerProps={{
        title: '企业看板',
        variant: 'back',
        showBack: true,
        showScan: false,
        showBell: false,
        rightSlot: (
          <button type="button" className={styles.moreBtn} aria-label="更多" onClick={showDemoToast}>
            <FigmaIcon src={assets.icons.more} width={20} height={20} />
          </button>
        ),
      }}
    >
      <div className={styles.page}>
        <header className={styles.head}>
          <div>
            <h1>企业数据看板</h1>
            <p>IXDC 2025 国际体验设计大会 · 团队表现</p>
          </div>
          <span className={styles.syncBadge}>
            <FigmaIcon src={assets.enterprise.sync} width={14} height={14} />
            实时同步
          </span>
        </header>

        <div className={styles.metricGrid}>
          <article className={styles.metricCard}>
            <div className={styles.metricTop}>
              <FigmaIcon src={assets.enterprise.leads} width={20} height={20} />
              <span>Leads 总数</span>
            </div>
            <strong className={styles.metricBig}>1,284</strong>
            <p className={styles.metricTrend}>
              <FigmaIcon src={assets.enterprise.trendUp} width={12} height={12} />
              +12% 今日
            </p>
          </article>
          <article className={[styles.metricCard, styles.metricAccent].join(' ')}>
            <div className={styles.metricTop}>
              <FigmaIcon src={assets.enterprise.star} width={20} height={20} />
              <span>高匹配线索</span>
            </div>
            <strong className={[styles.metricBig, styles.metricPurple].join(' ')}>342</strong>
            <p className={styles.metricSub}>占比 26.6%</p>
          </article>
          <article className={styles.metricCard}>
            <div className={styles.metricTop}>
              <FigmaIcon src={assets.enterprise.tasks} width={20} height={20} />
              <span>已生成任务</span>
            </div>
            <strong className={styles.metricMid}>856</strong>
            <div className={styles.progress}>
              <div className={styles.progressFill} />
            </div>
            <p className={styles.progressLabel}>65% 完成度</p>
          </article>
          <article className={[styles.metricCard, styles.metricDark].join(' ')}>
            <div className={styles.metricTop}>
              <FigmaIcon src={assets.enterprise.conversion} width={20} height={20} />
              <span>整体转化率</span>
            </div>
            <strong className={styles.metricPink}>18.4%</strong>
            <p className={styles.metricHint}>
              <FigmaIcon src={assets.enterprise.trendUp} width={12} height={12} />
              超行业平均 5%
            </p>
          </article>
        </div>

        <section className={styles.chartCard}>
          <div className={styles.chartHead}>
            <h2>线索获取趋势</h2>
            <div className={styles.toggle}>
              <button type="button" className={styles.toggleActive} onClick={showDemoToast}>
                本周
              </button>
              <button type="button" onClick={showDemoToast}>本月</button>
            </div>
          </div>
          <img src={assets.enterprise.chart} alt="线索趋势图" className={styles.chartImg} />
        </section>

        <section className={styles.teamCard}>
          <div className={styles.teamHead}>
            <h2>团队贡献榜</h2>
            <button type="button" className={styles.viewAll} onClick={showDemoToast}>
              查看全部
              <FigmaIcon src={assets.icons.arrowRight} width={12} height={12} />
            </button>
          </div>
          <ul className={styles.teamList}>
            {TEAM.map((m) => (
              <li key={m.name}>
                <img src={m.avatar} alt="" />
                <div>
                  <strong>{m.name}</strong>
                  <span>{m.title}</span>
                </div>
                <div className={styles.teamStats}>
                  <span>
                    <em>{m.leads}</em> Leads
                  </span>
                  <span>
                    <em>{m.meetups}</em> 约见
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <button type="button" className={styles.backLink} onClick={() => navigate('/profile')}>
          返回个人中心
        </button>
      </div>
    </PageShell>
  )
}
