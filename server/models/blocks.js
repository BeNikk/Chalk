// The Block table: a directed block between two users.

import prisma from '../db.js';

export async function isBlockedEither(firstId, secondId) {
  const count = await prisma.block.count({
    where: {
      OR: [
        { blockerId: firstId, blockedId: secondId },
        { blockerId: secondId, blockedId: firstId },
      ],
    },
  });
  return count > 0;
}

export async function blockUser(blockerId, blockedId) {
  await prisma.$transaction([
    prisma.block.createMany({ data: [{ blockerId, blockedId }], skipDuplicates: true }),
    prisma.follow.deleteMany({
      where: {
        OR: [
          { followerId: blockerId, followingId: blockedId },
          { followerId: blockedId, followingId: blockerId },
        ],
      },
    }),
  ]);
}

export function unblockUser(blockerId, blockedId) {
  return prisma.block.deleteMany({ where: { blockerId, blockedId } });
}

export async function listBlockedUsers(blockerId) {
  const rows = await prisma.block.findMany({
    where: { blockerId },
    orderBy: [{ createdAt: 'desc' }, { blockedId: 'desc' }],
    select: { blocked: { select: { handle: true, avatarUrl: true } } },
  });
  return rows.map((row) => row.blocked);
}
