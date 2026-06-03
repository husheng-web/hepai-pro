import Taro from '@tarojs/taro'

export function showToast(title: string, icon: 'none' | 'success' | 'error' = 'none'): void {
  Taro.showToast({ title, icon, duration: 2200 })
}
