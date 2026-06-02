import { useState } from 'react'
import { BottomSheet } from '../../ui/BottomSheet'
import { assets } from '../../../constants/assets'
import styles from './MeetupManageSheet.module.css'

export interface MeetupManageSheetProps {
  open: boolean
  onClose: () => void
  peerName?: string
  peerCompany?: string
  peerAvatar?: string
  onConfirmReschedule?: (payload: { delay: '15' | '30'; reason: string }) => void
  onCancel?: (reason: string) => void
}

const RESCHEDULE_REASONS = ['会议拖延', '会场太远', '其他原因'] as const
const CANCEL_REASONS = ['临时有事', '已离场'] as const

export function MeetupManageSheet({
  open,
  onClose,
  peerName = '张明远',
  peerCompany = '极客创投 | 资深合伙人',
  peerAvatar,
  onConfirmReschedule,
  onCancel,
}: MeetupManageSheetProps) {
  const [delay, setDelay] = useState<'15' | '30'>('15')
  const [rescheduleReason, setRescheduleReason] = useState<string>('会议拖延')
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0])

  return (
    <BottomSheet open={open} onClose={onClose} closeOnOverlay className={styles.sheet}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h2 className={styles.headerTitle}>管理您的约见</h2>
          <p className={styles.headerSub}>
            在快节奏的峰会中，随时灵活调整您的商务日程。
          </p>
        </header>

        {/* Reschedule — Figma 51:1428 */}
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <span className={styles.stateTagReschedule}>STATE: RESCHEDULE</span>
              <h3 className={styles.panelTitle}>调整约见时间</h3>
            </div>
            <img src={assets.meetupManage.iconReschedule} alt="" className={styles.panelIcon} />
          </div>

          <p className={styles.sectionLabel}>快捷顺延选项</p>
          <div className={styles.delayRow}>
            <button
              type="button"
              className={[styles.delayBtn, delay === '15' ? styles.delayBtnActive : ''].join(' ')}
              onClick={() => setDelay('15')}
            >
              15分钟后
            </button>
            <button
              type="button"
              className={[styles.delayBtn, delay === '30' ? styles.delayBtnActive : ''].join(' ')}
              onClick={() => setDelay('30')}
            >
              30分钟后
            </button>
          </div>

          <p className={styles.sectionLabel}>改期原因</p>
          <div className={styles.chipRow}>
            {RESCHEDULE_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                className={[styles.reasonChip, rescheduleReason === r ? styles.reasonChipActive : ''].join(' ')}
                onClick={() => setRescheduleReason(r)}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={styles.confirmBtn}
            onClick={() => {
              onConfirmReschedule?.({ delay, reason: rescheduleReason })
              if (!onConfirmReschedule) onClose()
            }}
          >
            确认调整
          </button>
          <p className={styles.hint}>系统将自动通知对方并重新匹配空档</p>
        </section>

        {/* Cancel — Figma 51:1458 */}
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <span className={styles.stateTagCancel}>STATE: CANCEL</span>
              <h3 className={styles.panelTitle}>确认取消约见</h3>
            </div>
            <img src={assets.meetupManage.iconCancel} alt="" className={styles.panelIconCancel} />
          </div>

          <p className={styles.cancelDesc}>
            真遗憾无法如约。选择礼貌取消理由，对方将更理解您的变动。
          </p>

          <p className={styles.sectionLabel}>礼貌理由</p>
          <div className={styles.cancelGrid}>
            {CANCEL_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                className={[styles.cancelReasonBtn, cancelReason === r ? styles.reasonChipActive : ''].join(' ')}
                onClick={() => setCancelReason(r)}
              >
                {r}
              </button>
            ))}
          </div>

          <div className={styles.onlineBox}>
            <img src={assets.meetupManage.iconMessage} alt="" />
            <div>
              <p className={styles.onlineTitle}>无法见面？</p>
              <p className={styles.onlineSub}>点击下方按钮转为线上留言，保持商业联络。</p>
            </div>
          </div>

          <div className={styles.cancelActions}>
            <button
              type="button"
              className={styles.cancelHard}
              onClick={() => {
                onCancel?.(cancelReason)
                if (!onCancel) onClose()
              }}
            >
              坚持取消
            </button>
            <button type="button" className={styles.cancelSoft} onClick={onClose}>
              转为线上留言
            </button>
          </div>
        </section>

        {/* Profile preview — Figma 51:1487 */}
        <section className={styles.preview}>
          <div className={styles.previewRow}>
            <img
              src={peerAvatar ?? assets.meetupManage.previewAvatar}
              alt={peerName}
              className={styles.previewAvatar}
            />
            <div>
              <p className={styles.previewName}>{peerName} · 约见对象</p>
              <p className={styles.previewCompany}>{peerCompany}</p>
            </div>
          </div>
          <div className={styles.previewTags}>
            <span className={styles.supplyTag}>供给：AIGC 投融资</span>
            <span className={styles.demandTag}>需求：创新硬件初创企业</span>
          </div>
        </section>
      </div>
    </BottomSheet>
  )
}
