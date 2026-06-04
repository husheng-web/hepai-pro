/** Safe display helpers — avoid rendering undefined/null on UI. */
export function safeText(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined) return fallback
  const s = String(value).trim()
  return s.length > 0 ? s : fallback
}

export function safeCount(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback
}
