import { prisma } from '../db/client.js'
import type { User } from '../data/types.js'
import { toUser } from '../mappers/index.js'

const OUTGOING_ACTIVE = ['pending', 'accepted', 'rescheduled', 'finding']

export async function listUsers(): Promise<User[]> {
  return (await prisma.user.findMany()).map(toUser)
}

export async function getRecommendations(ownerUserId: string): Promise<User[]> {
  const [recs, meetups, users] = await Promise.all([
    prisma.recommendation.findMany({
      where: { ownerUserId },
      orderBy: { sortOrder: 'asc' },
    }),
    prisma.meetup.findMany({ where: { fromUserId: ownerUserId } }),
    prisma.user.findMany(),
  ])
  const userMap = new Map(users.map((u) => [u.id, toUser(u)]))
  const activeOutgoingPeers = new Set(
    meetups
      .filter((m) => OUTGOING_ACTIVE.includes(m.status))
      .map((m) => m.toUserId),
  )
  return recs
    .map((r) => userMap.get(r.peerUserId))
    .filter((u): u is User => !!u && !activeOutgoingPeers.has(u.id))
}

export async function addFavorite(ownerUserId: string, peerUserId: string) {
  await prisma.favorite.upsert({
    where: { ownerUserId_peerUserId: { ownerUserId, peerUserId } },
    create: { ownerUserId, peerUserId },
    update: {},
  })
}

export async function removeFavorite(ownerUserId: string, peerUserId: string) {
  await prisma.favorite.deleteMany({ where: { ownerUserId, peerUserId } })
}

export async function removeRecommendation(ownerUserId: string, peerUserId: string) {
  await prisma.recommendation.deleteMany({ where: { ownerUserId, peerUserId } })
}

export async function listFavorites(ownerUserId: string): Promise<string[]> {
  const rows = await prisma.favorite.findMany({ where: { ownerUserId } })
  return rows.map((r) => r.peerUserId)
}
