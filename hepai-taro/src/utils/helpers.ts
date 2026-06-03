export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

/** Fallback initials when no avatar asset is available */
export function getInitials(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'

  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
  }

  return trimmed.slice(0, 1)
}

export function formatMatchScore(score: number): string {
  return `${Math.round(score)}%`
}

/** 本地日期 YYYY-MM-DD（备忘跟进、mock 落库等） */
export function formatTodayIsoDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function assetUrl(path: string): string {
  return path.startsWith('/') ? path : `/${path}`
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    const Taro = (await import('@tarojs/taro')).default
    await Taro.setClipboardData({ data: text })
    return true
  } catch {
    return false
  }
}
