import Taro from '@tarojs/taro'

/** 导航内容区高度，与 tokens $header-height 一致 */
export const NAV_BAR_CONTENT_HEIGHT = 56

export interface SystemLayout {
  statusBarHeight: number
  navBarHeight: number
  topInset: number
}

let cached: SystemLayout | null = null

/** 小程序 custom 导航栏需预留的状态栏 + 标题栏高度（勿用 process.env） */
export function getSystemLayout(): SystemLayout {
  if (cached) return cached
  const sys = Taro.getSystemInfoSync()
  const statusBarHeight = sys.statusBarHeight ?? 20
  cached = {
    statusBarHeight,
    navBarHeight: NAV_BAR_CONTENT_HEIGHT,
    topInset: statusBarHeight + NAV_BAR_CONTENT_HEIGHT,
  }
  return cached
}

/** 默认浅色页：状态栏文字黑、背景与页面顶栏一致 */
export function applyLightStatusBar(): void {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) return
  try {
    Taro.setNavigationBarColor({
      frontColor: '#000000',
      backgroundColor: '#f9f9f9',
      animation: { duration: 0, timingFunc: 'linear' },
    })
  } catch {
    // ignore
  }
}

/** 沉浸式深色页（登录等） */
export function applyDarkStatusBar(): void {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) return
  try {
    Taro.setNavigationBarColor({
      frontColor: '#ffffff',
      backgroundColor: '#100b2b',
      animation: { duration: 0, timingFunc: 'linear' },
    })
  } catch {
    // ignore
  }
}
