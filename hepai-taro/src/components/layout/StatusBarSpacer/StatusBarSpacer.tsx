import { View } from '@tarojs/components'
import { getSystemLayout } from '../../../utils/systemLayout'

export interface StatusBarSpacerProps {
  /** 与顶栏/页面顶部背景一致，避免状态栏区域露黑 */
  background?: string
}

export function StatusBarSpacer({ background = '#f9f9f9' }: StatusBarSpacerProps) {
  const { statusBarHeight } = getSystemLayout()
  if (statusBarHeight <= 0) return null
  return (
    <View
      className="hepai-status-bar-spacer"
      style={{ height: `${statusBarHeight}px`, background }}
    />
  )
}
