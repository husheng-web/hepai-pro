import { View, Text } from '@tarojs/components'
import { useState } from 'react'
import { PageShell } from '../../components/layout/PageShell'
import { Avatar } from '../../components/ui/Avatar'
import { useAppStore } from '../../store/appStore'
import { getContactsByTab } from '../../store/selectors'
import { navigateTo } from '../../utils/navigation'
import styles from './index.module.scss'

import { CRM_TAB } from '../../constants/status'

const TABS = [
  { key: CRM_TAB.ALL, label: '全部' },
  { key: CRM_TAB.PENDING, label: '待见面' },
  { key: CRM_TAB.PROGRESS, label: '推进中' },
] as const

export default function CrmPage() {
  const state = useAppStore()
  const [tab, setTab] = useState<string>(CRM_TAB.ALL)
  const contacts = getContactsByTab(state, tab)

  return (
    <PageShell showTabBar tabKey="crm" headerProps={{ title: '人脉 CRM' }}>
      <View className={styles.page}>
        <View className={styles.tabs}>
          {TABS.map((t) => (
            <View
              key={t.key}
              className={[styles.tab, tab === t.key ? styles.tabActive : ''].join(' ')}
              onClick={() => setTab(t.key)}
            >
              <Text>{t.label}</Text>
            </View>
          ))}
        </View>

        {contacts.map((c) => (
          <View
            key={c.id}
            className={styles.item}
            onClick={() => navigateTo(`/packageCrm/pages/contact-detail/index?id=${c.id}`)}
          >
            <Avatar src={c.avatar} alt={c.name} size="sm" />
            <View className={styles.body}>
              <Text className={styles.name}>{c.name}</Text>
              <Text className={styles.meta}>{c.title} · {c.company}</Text>
              {c.memo ? (
                <Text className={styles.memo}>{c.memo}</Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </PageShell>
  )
}
