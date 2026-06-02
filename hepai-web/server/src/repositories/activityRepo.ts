import { prisma } from '../db/client.js'
import type { Activity } from '../data/types.js'
import { toActivity } from '../mappers/index.js'

export async function listActivities(): Promise<Activity[]> {
  const rows = await prisma.activity.findMany()
  return rows.map(toActivity)
}

export async function getActivityById(id: string): Promise<Activity | null> {
  const row = await prisma.activity.findUnique({ where: { id } })
  return row ? toActivity(row) : null
}

export async function getActivityByInviteCode(inviteCode: string): Promise<Activity | null> {
  const row = await prisma.activity.findUnique({ where: { inviteCode } })
  return row ? toActivity(row) : null
}
