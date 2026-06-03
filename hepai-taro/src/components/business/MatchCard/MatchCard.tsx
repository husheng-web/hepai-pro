import { View, Text } from '@tarojs/components'
import { assets } from '../../../constants/assets'
import { Avatar } from '../../ui/Avatar'
import { Button } from '../../ui/Button'
import { Tag } from '../../ui/Tag'
import { FigmaIcon } from '../../ui/FigmaIcon'
import { cn } from '../../../utils/helpers'
import styles from './MatchCard.module.scss'

export interface MatchCardUser {
  id: string
  name: string
  company: string
  title: string
  matchScore: number
  avatar: string
  supply?: string[]
  demand?: string[]
  reason?: string
}

export interface MatchCardProps {
  user: MatchCardUser
  compact?: boolean
  onSendCard?: (userId: string) => void
  onViewCard?: (userId: string) => void
  onClick?: (userId: string) => void
  className?: string
}

export function MatchCard({
  user,
  compact = false,
  onSendCard,
  onViewCard,
  onClick,
  className,
}: MatchCardProps) {
  return (
    <View
      className={cn(styles.card, compact && styles.compact, className)}
      onClick={() => onClick?.(user.id)}
    >
      <View className={styles.row}>
        <Avatar src={user.avatar} alt={user.name} size={compact ? 'sm' : 'md'} shape="rounded" />
        <View className={styles.body}>
          <View className={styles.nameRow}>
            <Text className={styles.name}>{user.name}</Text>
            <View className={styles.score}>
              <FigmaIcon src={assets.icons.starMatch} width={14} height={14} />
              <Text className={styles.scoreText}>{user.matchScore}%</Text>
            </View>
          </View>
          <Text className={styles.meta}>
            {user.title} · {user.company}
          </Text>
        </View>
      </View>

      {!compact && (user.demand?.length || user.supply?.length) ? (
        <View className={styles.tags}>
          {user.demand?.slice(0, 2).map((tag) => (
            <Tag key={`d-${tag}`} variant="need">
              {tag}
            </Tag>
          ))}
          {user.supply?.slice(0, 2).map((tag) => (
            <Tag key={`s-${tag}`} variant="supply">
              {tag}
            </Tag>
          ))}
        </View>
      ) : null}

      {!compact && user.reason ? <Text className={styles.reason}>{user.reason}</Text> : null}

      {(onSendCard || onViewCard) && (
        <View className={styles.actions}>
          {onViewCard && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onViewCard(user.id)
              }}
            >
              查看名片
            </Button>
          )}
          {onSendCard && (
            <Button
              variant="primary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onSendCard(user.id)
              }}
            >
              发约见卡
            </Button>
          )}
        </View>
      )}
    </View>
  )
}
