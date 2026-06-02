import { prisma } from '../db/client.js'
import type { Contact, ContactStatus, FollowUp } from '../data/types.js'
import { toContact, toFollowUp } from '../mappers/index.js'
import * as userRepo from './userRepo.js'
import * as activityRepo from './activityRepo.js'

export async function listContacts(ownerUserId: string, tabKey: string): Promise<Contact[]> {
  const rows = await prisma.contact.findMany({ where: { ownerUserId } })
  const contacts = rows.map(toContact)
  const pending = ['unknown', 'favorited', 'meetup_sent', 'meetup_confirmed', 'finding']
  if (!tabKey || tabKey === 'all') return contacts
  if (tabKey === 'pending') return contacts.filter((c) => pending.includes(c.status))
  if (tabKey === 'progress') return contacts.filter((c) => c.status === 'progressing')
  if (tabKey === 'closed') return contacts.filter((c) => c.status === 'deal_closed')
  if (tabKey === 'none') return contacts.filter((c) => c.status === 'no_need')
  return contacts.filter((c) => c.status === tabKey)
}

export async function getContact(ownerUserId: string, contactId: string): Promise<Contact | null> {
  const row = await prisma.contact.findFirst({
    where: {
      ownerUserId,
      OR: [{ id: contactId }, { userId: contactId }],
    },
  })
  return row ? toContact(row) : null
}

export async function upsertContact(
  ownerUserId: string,
  userId: string,
  patch: Partial<Contact>,
): Promise<Contact> {
  const existing = await prisma.contact.findFirst({
    where: { ownerUserId, userId },
  })
  if (existing) {
    const row = await prisma.contact.update({
      where: { id: existing.id },
      data: {
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.intent !== undefined ? { intent: patch.intent } : {}),
        ...(patch.memo !== undefined ? { memo: patch.memo } : {}),
        ...(patch.lastMeetAt !== undefined ? { lastMeetAt: patch.lastMeetAt } : {}),
        ...(patch.nextAction !== undefined ? { nextAction: patch.nextAction } : {}),
        ...(patch.followUpAt !== undefined ? { followUpAt: patch.followUpAt } : {}),
        ...(patch.demand !== undefined ? { demand: patch.demand } : {}),
        ...(patch.supply !== undefined ? { supply: patch.supply } : {}),
        ...(patch.avatar !== undefined ? { avatar: patch.avatar } : {}),
      },
    })
    return toContact(row)
  }

  const user = await userRepo.getUserById(userId)
  if (!user) throw new Error('用户不存在')
  const prefs = await prisma.userPrefs.findUnique({ where: { userId: ownerUserId } })
  const activity = prefs
    ? await activityRepo.getActivityById(prefs.currentActivityId)
    : null

  const row = await prisma.contact.create({
    data: {
      id: `c_${userId}`,
      ownerUserId,
      userId,
      name: user.name,
      company: user.company,
      title: user.title,
      status: (patch.status as ContactStatus) ?? 'unknown',
      intent: patch.intent ?? '',
      memo: patch.memo ?? '',
      lastMeetAt: patch.lastMeetAt ?? '',
      activityName: activity?.name ?? '',
      demand: patch.demand ?? user.demand.join('、'),
      supply: patch.supply ?? user.supply.join('、'),
      nextAction: patch.nextAction ?? '',
      followUpAt: patch.followUpAt ?? '',
      avatar: patch.avatar ?? user.avatar ?? null,
    },
  })
  return toContact(row)
}

export async function updateContactStatus(
  ownerUserId: string,
  contactId: string,
  status: ContactStatus,
): Promise<Contact> {
  const existing = await getContact(ownerUserId, contactId)
  if (!existing) throw new Error('联系人不存在')
  const row = await prisma.contact.update({
    where: { id: existing.id },
    data: { status },
  })
  if (status === 'deal_closed') {
    await prisma.followUp.updateMany({
      where: { contactId: existing.id },
      data: { status: 'closed' },
    })
  }
  return toContact(row)
}

export async function saveMemo(
  ownerUserId: string,
  meetupId: string,
  payload: { intent: string; actions: string[]; followUpAt: string; note: string },
  peerUserId: string,
) {
  const contact = await upsertContact(ownerUserId, peerUserId, {
    status: 'follow_pending',
    memo: payload.note,
    nextAction: payload.actions[0] ?? payload.note.slice(0, 20),
    followUpAt: payload.followUpAt,
    intent: payload.intent,
  })
  const followUpId = `fu_${Date.now()}`
  await prisma.followUp.create({
    data: {
      id: followUpId,
      contactId: contact.id,
      userId: peerUserId,
      action: payload.actions[0] ?? payload.note.slice(0, 20),
      dueAt: payload.followUpAt,
      status: 'todo',
    },
  })
  await prisma.memo.create({
    data: {
      id: `memo_${Date.now()}`,
      meetupId,
      contactId: contact.id,
      userId: peerUserId,
      intent: payload.intent,
      actions: payload.actions,
      followUpAt: payload.followUpAt,
      note: payload.note,
      createdAt: BigInt(Date.now()),
    },
  })
  return { contactId: contact.id }
}

export async function listFollowUps(): Promise<FollowUp[]> {
  return (await prisma.followUp.findMany()).map(toFollowUp)
}

export async function createFollowUp(
  ownerUserId: string,
  contactId: string,
  payload: { action: string; dueAt: string },
): Promise<FollowUp> {
  const contact = await getContact(ownerUserId, contactId)
  if (!contact) throw new Error('联系人不存在')
  const row = await prisma.followUp.create({
    data: {
      id: `fu_${Date.now()}`,
      contactId: contact.id,
      userId: contact.userId,
      action: payload.action,
      dueAt: payload.dueAt,
      status: 'todo',
    },
  })
  return toFollowUp(row)
}

export async function updateFollowUp(
  id: string,
  payload: Partial<{ action: string; dueAt: string; status: string }>,
): Promise<FollowUp | null> {
  const existing = await prisma.followUp.findUnique({ where: { id } })
  if (!existing) return null
  const row = await prisma.followUp.update({
    where: { id },
    data: {
      ...(payload.action ? { action: payload.action } : {}),
      ...(payload.dueAt ? { dueAt: payload.dueAt } : {}),
      ...(payload.status ? { status: payload.status } : {}),
    },
  })
  return toFollowUp(row)
}

export async function markFollowUpDone(id: string): Promise<FollowUp | null> {
  return updateFollowUp(id, { status: 'done' })
}
