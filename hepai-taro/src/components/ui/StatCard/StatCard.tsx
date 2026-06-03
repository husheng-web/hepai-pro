import { View, Text } from '@tarojs/components'
import { cn } from '../../../utils/helpers'
import { FigmaIcon } from '../FigmaIcon'
import styles from './StatCard.module.scss'

export type StatCardLayout = 'default' | 'bento'

export interface StatCardProps {
  iconSrc?: string
  label: string
  value: React.ReactNode
  sub?: string
  layout?: StatCardLayout
  className?: string
  onClick?: () => void
}

export function StatCard({
  iconSrc,
  label,
  value,
  sub,
  layout = 'default',
  className,
  onClick,
}: StatCardProps) {
  const isBento = layout === 'bento'
  const Wrapper = onClick ? View : View

  return (
    <Wrapper
      className={cn(styles.card, isBento && styles.bento, className)}
      onClick={onClick}
    >
      {isBento ? (
        <>
          <View className={styles.bentoHead}>
            {iconSrc && (
              <View className={styles.bentoIconWrap}>
                <FigmaIcon src={iconSrc} size={15} className={styles.bentoIcon} />
              </View>
            )}
            <Text className={styles.bentoLabel}>{label}</Text>
          </View>
          <View className={styles.bentoFoot}>
            <Text className={styles.bentoValue}>{value}</Text>
            {sub ? <Text className={styles.bentoSub}>{sub}</Text> : null}
          </View>
        </>
      ) : (
        <>
          {iconSrc && (
            <View className={styles.iconWrap}>
              <FigmaIcon src={iconSrc} size={24} className={styles.iconImg} />
            </View>
          )}
          <Text className={styles.value}>{value}</Text>
          <Text className={styles.label}>{label}</Text>
          {sub ? <Text className={styles.sub}>{sub}</Text> : null}
        </>
      )}
    </Wrapper>
  )
}
