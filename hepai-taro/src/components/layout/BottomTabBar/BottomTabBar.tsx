import { View, Text } from '@tarojs/components'
import { TAB_ITEMS } from '../../../constants/assets'
import { reLaunch, tabPath } from '../../../utils/navigation'
import { FigmaIcon } from '../../ui/FigmaIcon'
import styles from './BottomTabBar.module.scss'

const TAB_ICON_DIMS: Record<string, { width: number; height: number }> = {
  home: { width: 20, height: 22 },
  match: { width: 22, height: 22 },
  meetup: { width: 20, height: 22 },
  crm: { width: 24, height: 16 },
  profile: { width: 18, height: 20 },
}

const TAB_PATHS: Record<string, string> = {
  home: tabPath('home'),
  match: tabPath('match'),
  meetup: tabPath('inbox'),
  crm: tabPath('crm'),
  profile: tabPath('profile'),
}

export interface BottomTabBarProps {
  activeKey?: string
}

export function BottomTabBar({ activeKey }: BottomTabBarProps) {
  return (
    <View className={styles.tabbar}>
      <View className={styles.shadow} />
      <View className={styles.list}>
        {TAB_ITEMS.map((tab) => {
          const isActive = activeKey === tab.key
          const dims = TAB_ICON_DIMS[tab.key] ?? { width: 24, height: 24 }
          const taroPath = TAB_PATHS[tab.key] ?? tabPath('home')

          return (
            <View
              key={tab.key}
              className={styles.item}
              onClick={() => reLaunch(taroPath)}
            >
              <View className={[styles.link, isActive ? styles.linkActive : ''].filter(Boolean).join(' ')}>
                <View className={styles.iconWrap}>
                  <FigmaIcon
                    src={isActive ? tab.iconActive : tab.icon}
                    width={dims.width}
                    height={dims.height}
                  />
                </View>
                <Text className={styles.label}>{tab.label}</Text>
              </View>
            </View>
          )
        })}
      </View>
    </View>
  )
}
