import type { User } from '../types/domain'
import type { AppState } from '../store/appTypes'

export type MatchFilterKey = 'none' | 'high_match' | 'favorited' | 'industry' | 'supply_demand'

export const MATCH_FILTER_OPTIONS: {
  key: MatchFilterKey
  label: string
  hint?: string
}[] = [
  { key: 'none', label: '默认推荐' },
  { key: 'high_match', label: '高匹配优先', hint: '按匹配度分数排序' },
  { key: 'favorited', label: '已收藏', hint: '仅显示已收藏的人' },
  { key: 'industry', label: '行业相近', hint: '优先展示同行业或相近公司' },
  { key: 'supply_demand', label: '供需互补', hint: '优先展示供给/需求标签互补的人' },
]

function hasSupplyDemandOverlap(a: User, b: User): boolean {
  const aSupply = a.supply.join(' ')
  const aDemand = a.demand.join(' ')
  const bSupply = b.supply.join(' ')
  const bDemand = b.demand.join(' ')
  return (
    a.supply.some((s) => b.demand.some((d) => d.includes(s) || s.includes(d))) ||
    b.supply.some((s) => a.demand.some((d) => d.includes(s) || s.includes(d))) ||
    aDemand.split(/、|,| /).some((w) => w.length > 1 && bSupply.includes(w)) ||
    bDemand.split(/、|,| /).some((w) => w.length > 1 && aSupply.includes(w))
  )
}

export function filterMatchUsers(state: AppState, users: User[], filter: MatchFilterKey): User[] {
  const me = state.currentUser
  if (filter === 'none') return users

  switch (filter) {
    case 'high_match':
      return [...users]
        .filter((u) => u.matchScore >= 88)
        .sort((a, b) => b.matchScore - a.matchScore)
    case 'favorited':
      return users.filter((u) => state.favorites.includes(u.id))
    case 'industry': {
      const myIndustry = me.industry ?? '人工智能'
      return users.filter(
        (u) =>
          (u.industry && u.industry === myIndustry) ||
          u.company.includes(myIndustry.slice(0, 2)) ||
          (me.company && u.company.includes(me.company.slice(0, 2))),
      )
    }
    case 'supply_demand':
      return users.filter((u) => hasSupplyDemandOverlap(me, u))
    default:
      return users
  }
}
