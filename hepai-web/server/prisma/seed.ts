import { PrismaClient } from '@prisma/client'
import { createSeedState } from '../src/data/seed.js'

const prisma = new PrismaClient()

async function main() {
  const seed = createSeedState()

  for (const user of seed.users) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        name: user.name,
        nameEn: user.nameEn ?? null,
        company: user.company,
        title: user.title,
        matchScore: user.matchScore,
        creditScore: user.creditScore ?? null,
        avatar: user.avatar ?? null,
        supply: user.supply,
        demand: user.demand,
        reason: user.reason ?? null,
        outfitDesc: user.outfitDesc ?? null,
      },
      update: {
        name: user.name,
        nameEn: user.nameEn ?? null,
        company: user.company,
        title: user.title,
        matchScore: user.matchScore,
        creditScore: user.creditScore ?? null,
        avatar: user.avatar ?? null,
        supply: user.supply,
        demand: user.demand,
        reason: user.reason ?? null,
        outfitDesc: user.outfitDesc ?? null,
      },
    })
  }

  await prisma.userPrefs.upsert({
    where: { userId: 'u0' },
    create: {
      userId: 'u0',
      currentActivityId: seed.currentActivityId,
      onboardingDone: false,
      profileConfirmed: false,
      quotaUsed: seed.quota.used,
      quotaTotal: seed.quota.total,
      quotaResetAt: seed.quota.resetAt,
    },
    update: {
      currentActivityId: seed.currentActivityId,
      quotaUsed: seed.quota.used,
      quotaTotal: seed.quota.total,
      quotaResetAt: seed.quota.resetAt,
    },
  })

  for (const activity of seed.activities) {
    await prisma.activity.upsert({
      where: { id: activity.id },
      create: {
        id: activity.id,
        name: activity.name,
        inviteCode: activity.inviteCode,
        meta: activity.meta ?? null,
      },
      update: {
        name: activity.name,
        inviteCode: activity.inviteCode,
        meta: activity.meta ?? null,
      },
    })
  }

  await prisma.recommendation.deleteMany({ where: { ownerUserId: 'u0' } })
  await prisma.recommendation.createMany({
    data: seed.recommendations.map((peerUserId, index) => ({
      ownerUserId: 'u0',
      peerUserId,
      sortOrder: index,
    })),
  })

  await prisma.favorite.deleteMany({ where: { ownerUserId: 'u0' } })

  for (const meetup of seed.meetups) {
    await prisma.meetup.upsert({
      where: { id: meetup.id },
      create: {
        id: meetup.id,
        fromUserId: meetup.fromUserId,
        toUserId: meetup.toUserId,
        status: meetup.status,
        time: meetup.time,
        point: meetup.point,
        pointId: meetup.pointId,
        code: meetup.code,
        createdAt: BigInt(meetup.createdAt),
      },
      update: {
        fromUserId: meetup.fromUserId,
        toUserId: meetup.toUserId,
        status: meetup.status,
        time: meetup.time,
        point: meetup.point,
        pointId: meetup.pointId,
        code: meetup.code,
        createdAt: BigInt(meetup.createdAt),
      },
    })
  }

  const seedContactIds = seed.contacts.map((c) => c.id)
  await prisma.contact.deleteMany({
    where: { ownerUserId: 'u0', id: { notIn: seedContactIds } },
  })
  for (const contact of seed.contacts) {
    await prisma.contact.upsert({
      where: { id: contact.id },
      create: {
        id: contact.id,
        ownerUserId: 'u0',
        userId: contact.userId,
        name: contact.name,
        company: contact.company,
        title: contact.title,
        status: contact.status,
        intent: contact.intent,
        memo: contact.memo,
        lastMeetAt: contact.lastMeetAt,
        activityName: contact.activityName,
        demand: contact.demand,
        supply: contact.supply,
        nextAction: contact.nextAction,
        followUpAt: contact.followUpAt,
        avatar: contact.avatar ?? null,
      },
      update: {
        userId: contact.userId,
        name: contact.name,
        company: contact.company,
        title: contact.title,
        status: contact.status,
        intent: contact.intent,
        memo: contact.memo,
        lastMeetAt: contact.lastMeetAt,
        activityName: contact.activityName,
        demand: contact.demand,
        supply: contact.supply,
        nextAction: contact.nextAction,
        followUpAt: contact.followUpAt,
        avatar: contact.avatar ?? null,
      },
    })
  }

  await prisma.memo.deleteMany()

  const seedFollowUpIds = seed.followUps.map((f) => f.id)
  await prisma.followUp.deleteMany({ where: { id: { notIn: seedFollowUpIds } } })
  for (const fu of seed.followUps) {
    await prisma.followUp.upsert({
      where: { id: fu.id },
      create: {
        id: fu.id,
        contactId: fu.contactId,
        userId: fu.userId,
        action: fu.action,
        dueAt: fu.dueAt,
        status: fu.status,
      },
      update: {
        contactId: fu.contactId,
        userId: fu.userId,
        action: fu.action,
        dueAt: fu.dueAt,
        status: fu.status,
      },
    })
  }

  await prisma.notificationPreference.upsert({
    where: { id: 'default' },
    create: { id: 'default', subscribed: false },
    update: { subscribed: false },
  })

  console.log('Seed complete: users, activities, meetups, contacts, follow-ups')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
