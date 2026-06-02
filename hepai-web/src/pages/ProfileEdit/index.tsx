import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageShell } from '../../components/layout/PageShell'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { assets } from '../../constants/assets'
import { useToast } from '../../components/ui/Toast'
import { DEMO_TOAST } from '../../constants/demoCopy'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import styles from './ProfileEdit.module.css'

export default function ProfileEditPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppStore()
  const { updateProfile } = useAppActions()
  const user = state.currentUser
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [avatar, setAvatar] = useState(user.avatar ?? assets.avatars.profileLiMing)
  const [wechatPublic, setWechatPublic] = useState(true)
  const [phonePublic, setPhonePublic] = useState(false)
  const [outfitDesc, setOutfitDesc] = useState(user.outfitDesc ?? '')

  const handleAvatarPick = () => fileInputRef.current?.click()

  const handleAvatarFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.show('请选择图片文件')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatar(reader.result)
        toast.show('头像已更新，记得保存')
      }
    }
    reader.onerror = () => toast.show(DEMO_TOAST.uploadAvatar)
    reader.readAsDataURL(file)
  }

  const save = async () => {
    const res = await updateProfile({ outfitDesc, avatar, wechatPublic, phonePublic })
    if (!res.success) {
      toast.show(res.error ?? '保存失败')
      return
    }
    toast.show('资料已保存')
    navigate('/profile')
  }

  const showCustomTagToast = () => toast.show(DEMO_TOAST.customTag)

  return (
    <PageShell
      headerProps={{
        title: '编辑名片',
        variant: 'back',
        showBack: true,
        showScan: false,
        showBell: false,
      }}
      contentClassName={styles.shellContent}
    >
      <div className={styles.page}>
        <section className={styles.avatarSection}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className={styles.avatarFileInput}
            onChange={(e) => {
              handleAvatarFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button type="button" className={styles.avatarWrap} onClick={handleAvatarPick} aria-label="更换头像">
            <img src={avatar} alt="" className={styles.avatarImg} />
            <span className={styles.cameraOverlay}>
              <FigmaIcon src={assets.profileEdit.camera} width={16} height={16} />
            </span>
          </button>
          <button type="button" className={styles.avatarHint} onClick={handleAvatarPick}>
            点击更换头像
          </button>
        </section>

        <section className={styles.card}>
          <FieldRow label="姓名" value={user.name} />
          <FieldRow label="公司" value={user.company} />
          <FieldRow label="职位" value={user.title} />
          <FieldRow label="行业" value="人工智能 / SaaS" last />
        </section>

        <section className={styles.card}>
          <header className={styles.contactHeader}>
            <h2>联系方式</h2>
            <span>公开显示</span>
          </header>
          <div className={styles.contactRow}>
            <FigmaIcon src={assets.profileEdit.wechat} width={20} height={20} />
            <input className={styles.contactInput} defaultValue="zhangwei_tech" readOnly />
            <Toggle on={wechatPublic} onChange={setWechatPublic} />
          </div>
          <div className={[styles.contactRow, styles.contactRowLast].join(' ')}>
            <FigmaIcon src={assets.profileEdit.phone} width={20} height={20} />
            <input className={styles.contactInput} defaultValue="138 0000 0000" readOnly />
            <Toggle on={phonePublic} onChange={setPhonePublic} />
          </div>
        </section>

        <section className={styles.card}>
          <TagSection
            title="我的供给"
            accent="#5c5892"
            tags={user.supply.length ? user.supply : ['产品战略规划', 'AI大模型落地']}
            addIcon={assets.profileEdit.addSupply}
            closeIcon={assets.profileEdit.tagClose}
            variant="outline"
            onTagAction={showCustomTagToast}
          />
          <TagSection
            title="我的需求"
            accent="#903e77"
            tags={user.demand.length ? user.demand : ['寻找A轮融资', '技术合伙人']}
            addIcon={assets.profileEdit.addDemand}
            closeIcon={assets.profileEdit.demandClose}
            variant="filled"
            onTagAction={showCustomTagToast}
          />
        </section>

        <section className={styles.card}>
          <header className={styles.outfitHeader}>
            <FigmaIcon src={assets.profileEdit.outfit} width={20} height={20} />
            <h2>今日穿着描述</h2>
          </header>
          <p className={styles.outfitHint}>
            提供您的衣着特征，有助于在峰会现场快速完成「和拍」相认。
          </p>
          <textarea
            className={styles.outfitArea}
            placeholder={'例如：黑色高领毛衣，银色边框眼镜，\n背着深蓝色双肩包...'}
            value={outfitDesc}
            onChange={(e) => setOutfitDesc(e.target.value)}
          />
        </section>

        <button type="button" className={styles.saveBtn} onClick={save}>
          保存资料
        </button>
      </div>
    </PageShell>
  )
}

function FieldRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div className={[styles.fieldRow, last ? styles.fieldRowLast : ''].filter(Boolean).join(' ')}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.fieldValue}>{value}</span>
    </div>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      className={[styles.toggle, on ? styles.toggleOn : ''].filter(Boolean).join(' ')}
      onClick={() => onChange(!on)}
      aria-pressed={on}
    >
      {on && <FigmaIcon src={assets.profileEdit.toggleKnob} width={20} height={20} />}
    </button>
  )
}

function TagSection({
  title,
  accent,
  tags,
  addIcon,
  closeIcon,
  variant,
  onTagAction,
}: {
  title: string
  accent: string
  tags: string[]
  addIcon: string
  closeIcon: string
  variant: 'outline' | 'filled'
  onTagAction: () => void
}) {
  return (
    <div className={styles.tagBlock}>
      <div className={styles.tagHead}>
        <div className={styles.tagTitle}>
          <span className={styles.tagBar} style={{ background: accent }} />
          <h3>{title}</h3>
        </div>
        <button type="button" className={styles.tagAdd} style={{ color: accent }} onClick={onTagAction}>
          <img src={addIcon} alt="" />
          添加
        </button>
      </div>
      <div className={styles.tagList}>
        {tags.map((t) => (
          <span
            key={t}
            className={variant === 'filled' ? styles.tagFilled : styles.tagOutline}
            style={variant === 'outline' ? { borderColor: accent, color: accent } : undefined}
          >
            {t}
            <img src={closeIcon} alt="" />
          </span>
        ))}
        {variant === 'outline' && (
          <button type="button" className={styles.tagCustom} onClick={onTagAction}>
            <FigmaIcon src={assets.profileEdit.customPlus} width={16} height={16} />
            自定义
          </button>
        )}
      </div>
    </div>
  )
}
