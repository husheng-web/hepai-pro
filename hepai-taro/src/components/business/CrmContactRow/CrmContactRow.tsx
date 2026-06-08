import { View, Text, Image } from '@tarojs/components'
import type { CrmListBadge } from '../../../data/crmFigmaMock'
import { assets } from '../../../constants/assets'
import { FigmaIcon } from '../../ui/FigmaIcon'
import { cn } from '../../../utils/helpers'
import styles from './CrmContactRow.module.scss'

export interface CrmContactRowProps {
  id: string
  name: string
  company?: string
  title?: string
  avatar?: string
  initials?: string
  statusLabel: string
  badge: CrmListBadge
  activityName?: string
  activityIcon?: 'calendar' | 'tag'
  tags?: string[]
  onClick?: (id: string) => void
  className?: string
}

export function CrmContactRow({
  id,
  name,
  company,
  title,
  avatar,
  initials,
  statusLabel,
  badge,
  activityName,
  activityIcon = 'calendar',
  tags,
  onClick,
  className,
}: CrmContactRowProps) {
  const roleLine = [title, company ? `@ ${company}` : ''].filter(Boolean).join(' ')
  const activityIconSrc =
    activityIcon === 'tag' ? assets.icons.tagSmall : assets.icons.calendarSmall

  return (
    <View
      className={cn(styles.card, onClick && styles.clickable, className)}
      onClick={() => onClick?.(id)}
    >
      {avatar ? (
        <View className={styles.avatarWrap}>
          <Image src={avatar} className={styles.avatarImg} mode="aspectFill" />
        </View>
      ) : (
        <View className={styles.initials}>
          <Text>{initials ?? name.slice(0, 2).toUpperCase()}</Text>
        </View>
      )}

      <View className={styles.body}>
        <View className={styles.topRow}>
          <Text className={styles.identityText}>
            <Text className={styles.name}>{name}</Text>
            {roleLine ? (
              <>
                {'\n'}
                <Text className={styles.meta}>{roleLine}</Text>
              </>
            ) : null}
          </Text>
          <View
            className={cn(
              styles.badge,
              badge === 'exchanged' && styles.badgeExchanged,
              badge === 'followup' && styles.badgeFollowup,
              badge === 'closed' && styles.badgeClosed,
            )}
          >
            {badge === 'followup' && <View className={styles.badgeDot} />}
            <Text>{statusLabel}</Text>
          </View>
        </View>

        {activityName ? (
          <View className={styles.activity}>
            <FigmaIcon src={activityIconSrc} width={10} height={10} />
            <Text>{activityName}</Text>
          </View>
        ) : null}

        {tags && tags.length > 0 ? (
          <View className={styles.tags}>
            {tags.map((tag) => (
              <Text key={tag} className={styles.tag}>{tag}</Text>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  )
}
