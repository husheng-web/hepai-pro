import Taro from '@tarojs/taro'

export function getStorageItem(key: string): string | null {
  try {
    const value = Taro.getStorageSync(key)
    if (value === '' || value == null) return null
    return typeof value === 'string' ? value : JSON.stringify(value)
  } catch {
    return null
  }
}

export function setStorageItem(key: string, value: string): void {
  try {
    Taro.setStorageSync(key, value)
  } catch {
    // ignore quota errors
  }
}

export function removeStorageItem(key: string): void {
  try {
    Taro.removeStorageSync(key)
  } catch {
    // ignore
  }
}

export function getStorageJson<T>(key: string): T | null {
  try {
    const raw = Taro.getStorageSync(key)
    if (!raw) return null
    if (typeof raw === 'object') return raw as T
    return JSON.parse(String(raw)) as T
  } catch {
    return null
  }
}

export function setStorageJson(key: string, value: unknown): void {
  try {
    Taro.setStorageSync(key, value)
  } catch {
    // ignore
  }
}
