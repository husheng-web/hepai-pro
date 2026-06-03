import { View, Text } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'
import { PageShell } from '../../../components/layout/PageShell'
import { Avatar } from '../../../components/ui/Avatar'
import { Tag } from '../../../components/ui/Tag'
import { useAppStore } from '../../../store/appStore'
import { getContactById } from '../../../store/selectors'
import styles from './index.module.scss'

export default function ContactDetailPage() {
  const router = useRouter()
  const id = router.params.id ?? ''
  const state = useAppStore()
  const contact = getContactById(state, id)

  if (!contact) return null

  return (
    <PageShell headerProps={{ title: '联系人', variant: 'back' }}>
      <View className={styles.page}>
        <View className={styles.hero}>
          <Avatar src={contact.avatar} alt={contact.name} size="lg" />
          <Text className={styles.name}>{contact.name}</Text>
          <Text className={styles.meta}>{contact.title} · {contact.company}</Text>
          <Text className={styles.status}>{contact.statusLabel}</Text>
        </View>

        {(contact.demand || contact.supply) && (
          <View className={styles.tags}>
            {contact.demand?.split('、').filter(Boolean).map((t) => (
              <Tag key={t} variant="need">{t}</Tag>
            ))}
            {contact.supply?.split('、').filter(Boolean).map((t) => (
              <Tag key={t} variant="supply">{t}</Tag>
            ))}
          </View>
        )}

        {contact.memo ? (
          <View className={styles.memoBlock}>
            <Text className={styles.memoTitle}>商业备忘</Text>
            <Text className={styles.memo}>{contact.memo}</Text>
          </View>
        ) : null}

        {contact.nextAction ? (
          <View className={styles.action}>
            <Text className={styles.actionLabel}>下一步</Text>
            <Text>{contact.nextAction}</Text>
          </View>
        ) : null}
      </View>
    </PageShell>
  )
}
