import { prisma } from '../db/client.js'
import { createSeedState } from '../data/seed.js'
import type { Meetup, MeetupStatus } from '../data/types.js'
import { toMeetup } from '../mappers/index.js'
import * as crmRepo from './crmRepo.js'

function normalizeMeetupId(id: string): string {
  if (id === '1') return 'm1'
  if (/^\d+$/.test(id)) return `m${id}`
  return id.replace(/^meetup-/, 'm')
}

async function nextMeetupId(): Promise<string> {
  const rows = await prisma.meetup.findMany({ select: { id: true } })
  let max = 100
  for (const row of rows) {
    const m = row.id.match(/^m(\d+)$/)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `m${max + 1}`
}

export async function getMeetupById(id: string): Promise<Meetup | null> {
  const nid = normalizeMeetupId(id)
  const row = await prisma.meetup.findUnique({ where: { id: nid } })
  return row ? toMeetup(row) : null
}

export async function listMeetupsForUser(userId: string): Promise<Meetup[]> {
  const rows = await prisma.meetup.findMany({
    where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
  })
  return rows.map(toMeetup).sort((a, b) => b.createdAt - a.createdAt)
}

export async function hasOutgoingMeetup(ownerUserId: string, peerUserId: string): Promise<boolean> {
  const OUTGOING_ACTIVE: MeetupStatus[] = ['pending', 'accepted', 'rescheduled', 'finding']
  const row = await prisma.meetup.findFirst({
    where: {
      fromUserId: ownerUserId,
      toUserId: peerUserId,
      status: { in: OUTGOING_ACTIVE },
    },
  })
  return !!row
}

export async function createMeetup(
  ownerUserId: string,
  peerUserId: string,
  payload: { time: string; pointId: string; point: string },
): Promise<Meetup> {
  const id = await nextMeetupId()
  const seq = Number(id.slice(1))
  const seed = createSeedState()
  const point = seed.meetingPoints.find((p) => p.id === payload.pointId)
  const row = await prisma.meetup.create({
    data: {
      id,
      fromUserId: ownerUserId,
      toUserId: peerUserId,
      status: 'pending',
      time: payload.time,
      point: payload.point || point?.name || 'A区 咖啡吧',
      pointId: payload.pointId,
      code: `${payload.pointId.toUpperCase().replace('P', '')}-${String(seq).padStart(2, '0')}`,
      createdAt: BigInt(Date.now()),
    },
  })
  await crmRepo.upsertContact(ownerUserId, peerUserId, {
    status: 'meetup_sent',
    nextAction: '等待对方确认约见',
    followUpAt: payload.time,
  })
  return toMeetup(row)
}

export async function respondMeetup(id: string, action: 'accept' | 'reject', ownerUserId: string) {
  const nid = normalizeMeetupId(id)
  const meetup = await getMeetupById(nid)
  if (!meetup) throw new Error('约见不存在')
  const status: MeetupStatus = action === 'accept' ? 'accepted' : 'rejected'
  const row = await prisma.meetup.update({
    where: { id: nid },
    data: { status },
  })
  if (action === 'accept') {
    const peerId = meetup.fromUserId === ownerUserId ? meetup.toUserId : meetup.fromUserId
    await crmRepo.upsertContact(ownerUserId, peerId, { status: 'meetup_confirmed' })
  }
  return toMeetup(row)
}

export async function rescheduleMeetup(
  id: string,
  payload: { time: string; point?: string; pointId?: string },
) {
  const nid = normalizeMeetupId(id)
  const meetup = await getMeetupById(nid)
  if (!meetup) throw new Error('约见不存在')
  const seed = createSeedState()
  const point = payload.pointId
    ? seed.meetingPoints.find((p) => p.id === payload.pointId)
    : null
  const row = await prisma.meetup.update({
    where: { id: nid },
    data: {
      status: 'rescheduled',
      time: payload.time,
      point: payload.point ?? point?.name ?? meetup.point,
      pointId: payload.pointId ?? meetup.pointId,
    },
  })
  return toMeetup(row)
}

export async function updateMeetupStatus(id: string, status: string, ownerUserId: string, reason?: string) {
  const nid = normalizeMeetupId(id)
  const meetup = await getMeetupById(nid)
  if (!meetup) throw new Error('约见不存在')
  if (status === 'arrived') return meetup
  const row = await prisma.meetup.update({
    where: { id: nid },
    data: { status },
  })
  const peerId = meetup.fromUserId === ownerUserId ? meetup.toUserId : meetup.fromUserId
  if (status === 'finding') {
    await crmRepo.upsertContact(ownerUserId, peerId, { status: 'finding' })
  }
  if (status === 'met') {
    await crmRepo.upsertContact(ownerUserId, peerId, {
      status: 'met',
      lastMeetAt: new Date().toISOString().slice(0, 10),
    })
  }
  if (status === 'cancelled' && reason) {
    /* reason stored client-side only */
  }
  return toMeetup(row)
}

export { normalizeMeetupId }
