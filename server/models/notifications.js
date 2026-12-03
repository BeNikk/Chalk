// The Notification table: likes, comments, and new followers.

import prisma from '../db.js';

const PAGE_SIZE = 20;

export function createNotification({ userId, actorId, type, postId = null }) {
  if (userId === actorId) return null;
  return prisma.notification.create({
    data: { userId, actorId, type, postId },
  });
}

export function deleteNotification({ userId, actorId, type, postId = null }) {
  return prisma.notification.deleteMany({
    where: { userId, actorId, type, postId },
  });
}

export async function listNotifications({ userId, before }) {
  const rows = await prisma.notification.findMany({
    where: {
      userId,
      id: before ? { lt: before } : undefined,
    },
    orderBy: { id: 'desc' },
    take: PAGE_SIZE,
    include: {
      actor: { select: { handle: true, avatarUrl: true } },
      post: { select: { id: true, title: true, body: true } },
    },
  });
  return rows.map((n) => ({
    id: n.id,
    type: n.type.toLowerCase(),
    postId: n.postId,
    readAt: n.readAt,
    createdAt: n.createdAt,
    actor: n.actor,
    post: n.post,
  }));
}

export function countUnreadNotifications(userId) {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export function markNotificationsRead(userId) {
  return prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
