import { prisma } from '../db/client.js'
import type { User } from '../data/types.js'
import { toUser } from '../mappers/index.js'

export async function getUserById(id: string): Promise<User | null> {
  const row = await prisma.user.findUnique({ where: { id } })
  return row ? toUser(row) : null
}

export async function updateUser(id: string, patch: Partial<User>): Promise<User> {
  const row = await prisma.user.update({
    where: { id },
    data: {
      ...(patch.name ? { name: patch.name } : {}),
      ...(patch.nameEn !== undefined ? { nameEn: patch.nameEn } : {}),
      ...(patch.company ? { company: patch.company } : {}),
      ...(patch.title ? { title: patch.title } : {}),
      ...(patch.matchScore !== undefined ? { matchScore: patch.matchScore } : {}),
      ...(patch.creditScore !== undefined ? { creditScore: patch.creditScore } : {}),
      ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}),
      ...(patch.supply ? { supply: patch.supply } : {}),
      ...(patch.demand ? { demand: patch.demand } : {}),
      ...(patch.reason !== undefined ? { reason: patch.reason } : {}),
      ...(patch.outfitDesc !== undefined ? { outfitDesc: patch.outfitDesc } : {}),
    },
  })
  return toUser(row)
}

export async function completeOnboarding(userId: string, payload?: Partial<User>) {
  await updateUser(userId, payload ?? {})
  await prisma.userPrefs.update({
    where: { userId },
    data: { onboardingDone: true, profileConfirmed: false },
  })
}

export async function confirmProfile(userId: string) {
  await prisma.userPrefs.update({
    where: { userId },
    data: { profileConfirmed: true },
  })
}

export async function getPrefs(userId: string) {
  return prisma.userPrefs.findUniqueOrThrow({ where: { userId } })
}

export async function switchActivity(userId: string, activityId: string) {
  await prisma.userPrefs.update({
    where: { userId },
    data: { currentActivityId: activityId },
  })
}

export async function incrementQuotaUsed(userId: string) {
  const prefs = await getPrefs(userId)
  await prisma.userPrefs.update({
    where: { userId },
    data: { quotaUsed: prefs.quotaUsed + 1 },
  })
}

export async function getQuota(userId: string) {
  const prefs = await getPrefs(userId)
  return { used: prefs.quotaUsed, total: prefs.quotaTotal, resetAt: prefs.quotaResetAt }
}
