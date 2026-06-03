import { View, Text } from '@tarojs/components'
import { PageShell } from '../../components/layout/PageShell'
import { Button } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Tag } from '../../components/ui/Tag'
import { useAppActions } from '../../hooks/useAppActions'
import { useAppStore } from '../../store/appStore'
import { reLaunch } from '../../utils/navigation'
import styles from './index.module.scss'

export default function ProfileConfirmPage() {
  const { confirmProfile } = useAppActions()
  const state = useAppStore()
  const user = state.currentUser

  const handleConfirm = async () => {
    const res = await confirmProfile()
    if (res.success) {
      reLaunch('/pages/home/index')
    }
  }

  if (!user) return null

  return (
    <PageShell headerProps={{ title: '确认名片', variant: 'back', showScan: false, showBell: false }}>
      <View className={styles.page}>
        <Text className={styles.heading}>请确认你的名片信息</Text>
        <View className={styles.card}>
          <Avatar src={user.avatar} alt={user.name} size="lg" />
          <Text className={styles.name}>{user.name}</Text>
          <Text className={styles.meta}>{user.title} · {user.company}</Text>
          <View className={styles.tags}>
            {user.demand?.slice(0, 3).map((t) => (
              <Tag key={t} variant="need">{t}</Tag>
            ))}
            {user.supply?.slice(0, 2).map((t) => (
              <Tag key={t} variant="supply">{t}</Tag>
            ))}
          </View>
        </View>
        <Button fullWidth onClick={handleConfirm}>确认并进入首页</Button>
      </View>
    </PageShell>
  )
}
