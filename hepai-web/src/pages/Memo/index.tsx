import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { RouteFallback } from '../../components/ui/RouteFallback/RouteFallback'
import { useToast } from '../../components/ui/Toast'
import { assets } from '../../constants/assets'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { getMeetupById } from '../../store/selectors'
import styles from './Memo.module.css'

const INTENTS = ['迫切', '跟进', '暂无'] as const
const ACTION_TAGS = ['发送 Deck', '安排线上会', '引荐资源', '加微信群'] as const

export default function MemoPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { saveMemo } = useAppActions()
  const meetup = getMeetupById(state, id)
  const [intent, setIntent] = useState<string>('迫切')
  const [actions, setActions] = useState<string[]>(['发送 Deck'])
  const [followUpAt, setFollowUpAt] = useState('')
  const [note, setNote] = useState('')

  const handleSubmit = async () => {
    if (!intent || !note.trim()) {
      toast.show('请填写意向评级和备注')
      return
    }
    if (!followUpAt) {
      toast.show('请选择下次跟进时间')
      return
    }
    const res = await saveMemo(id, {
      intent,
      actions,
      followUpAt,
      note: note.trim(),
    })
    if (!res.success) {
      toast.show(res.error ?? '保存失败')
      return
    }
    toast.show('备忘已保存')
    navigate('/crm')
  }

  if (!meetup) {
    return (
      <PageShell
        headerProps={{ title: '确认碰面', variant: 'back', showBack: true, showScan: false, showBell: false }}
      >
        <RouteFallback title="约见不存在" backTo="/inbox" backLabel="返回收件箱" />
      </PageShell>
    )
  }

  const peerName = meetup.peer?.name ?? meetup.targetName

  const toggleAction = (value: string) => {
    setActions((prev) =>
      prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value],
    )
  }

  return (
    <PageShell
      headerProps={{
        title: '确认碰面',
        showScan: false,
        showBell: false,
        showBack: false,
        leftSlot: (
          <button type="button" className={styles.closeBtn} onClick={() => navigate(-1)} aria-label="关闭">
            <img src={assets.memo.iconClose} alt="" />
          </button>
        ),
      }}
    >
      <div className={styles.page}>
        <header className={styles.hero}>
          <div className={styles.heroIcon}>
            <img src={assets.memo.iconHandshake} alt="" />
          </div>
          <h1 className={styles.heroTitle}>添加商业备忘</h1>
          <p className={styles.heroSub}>
            与 <span className={styles.heroName}>{peerName}</span> 的会面记录
          </p>
        </header>

        <div className={styles.formCard}>
          <div className={styles.formGlow} aria-hidden />

          <div className={styles.field}>
            <p className={styles.label}>意向评级</p>
            <div className={styles.intentGrid}>
              {INTENTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`${styles.intentBtn} ${intent === item ? styles.intentBtnActive : ''}`}
                  onClick={() => setIntent(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <p className={styles.label}>行动标签 (可多选)</p>
            <div className={styles.tagGrid}>
              {ACTION_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`${styles.tagBtn} ${actions.includes(tag) ? styles.tagBtnActive : ''}`}
                  onClick={() => toggleAction(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <p className={styles.label}>下次跟进时间</p>
            <div className={styles.inputWrap}>
              <img src={assets.memo.iconCalendar} alt="" className={styles.inputIcon} />
              <input
                type="date"
                className={styles.input}
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <p className={styles.label}>一句话备注</p>
            <textarea
              className={styles.textarea}
              placeholder="记录关键信息..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
            />
          </div>

          <button
            type="button"
            className={styles.submitBtn}
            onClick={handleSubmit}
          >
            <img src={assets.memo.iconSave} alt="" />
            保存并生成任务
          </button>
        </div>
      </div>
    </PageShell>
  )
}
