import { prisma } from '../db/client.js'
import { createSeedState } from '../data/seed.js'
import type { AppState, AuthState } from '../data/types.js'
import {
  toActivity,
  toContact,
  toFollowUp,
  toMeetup,
  toMemo,
  toUser,
} from '../mappers/index.js'

const DEMO_OWNER = 'u0'

export async function loadAppState(userId: string, auth: AuthState): Promise<AppState> {
  const seed = createSeedState()
  const prefs = await prisma.userPrefs.findUnique({ where: { userId } })
  if (!prefs) {
    throw new Error('USER_PREFS_NOT_FOUND')
  }

  const [users, activities, recommendations, favorites, meetups, contacts, memos, followUps] =
    await Promise.all([
      prisma.user.findMany(),
      prisma.activity.findMany(),
      prisma.recommendation.findMany({
        where: { ownerUserId: userId },
        orderBy: { sortOrder: 'asc' },
      }),
      prisma.favorite.findMany({ where: { ownerUserId: userId } }),
      prisma.meetup.findMany(),
      prisma.contact.findMany({ where: { ownerUserId: userId } }),
      prisma.memo.findMany(),
      prisma.followUp.findMany(),
    ])

  const currentUser = users.find((u) => u.id === userId)
  if (!currentUser) throw new Error('USER_NOT_FOUND')

  const contactIds = new Set(contacts.map((c) => c.id))

  return {
    auth,
    currentUser: toUser(currentUser),
    currentActivityId: prefs.currentActivityId,
    activities: activities.map(toActivity),
    users: users.map(toUser),
    recommendations: recommendations.map((r) => r.peerUserId),
    meetups: meetups.map(toMeetup),
    contacts: contacts.map(toContact),
    memos: memos.filter((m) => contactIds.has(m.contactId)).map(toMemo),
    followUps: followUps.filter((f) => contactIds.has(f.contactId)).map(toFollowUp),
    quota: {
      used: prefs.quotaUsed,
      total: prefs.quotaTotal,
      resetAt: prefs.quotaResetAt,
    },
    meetingPoints: seed.meetingPoints,
    scanResults: seed.scanResults,
    favorites: favorites.map((f) => f.peerUserId),
  }
}

export function getOwnerUserId(userId: string): string {
  return userId || DEMO_OWNER
}

export { DEMO_OWNER }
