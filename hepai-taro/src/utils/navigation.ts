import Taro from '@tarojs/taro'

export function navigateTo(url: string): void {
  Taro.navigateTo({ url })
}

export function redirectTo(url: string): void {
  Taro.redirectTo({ url })
}

export function reLaunch(url: string): void {
  Taro.reLaunch({ url })
}

export function navigateBack(delta = 1): void {
  Taro.navigateBack({ delta })
}

export function switchTab(url: string): void {
  Taro.switchTab({ url }).catch(() => {
    reLaunch(url)
  })
}

export function tabPath(key: 'home' | 'match' | 'inbox' | 'crm' | 'profile'): string {
  const map = {
    home: '/pages/home/index',
    match: '/pages/match/index',
    inbox: '/pages/inbox/index',
    crm: '/pages/crm/index',
    profile: '/pages/profile/index',
  }
  return map[key]
}
