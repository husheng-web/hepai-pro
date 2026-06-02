import { prisma } from '../db/client.js'

export async function getSubscribed(): Promise<boolean> {
  const row = await prisma.notificationPreference.findUnique({ where: { id: 'default' } })
  return row?.subscribed ?? false
}

export async function setSubscribed(subscribed: boolean): Promise<void> {
  await prisma.notificationPreference.upsert({
    where: { id: 'default' },
    create: { id: 'default', subscribed },
    update: { subscribed },
  })
}
