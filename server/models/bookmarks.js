// The Bookmark table: one row per person per saved post.

import prisma from '../db.js';

// skipDuplicates: if you already bookmarked it, nothing happens. So bookmarking twice is harmless.
export function bookmarkPost(userId, postId) {
  return prisma.bookmark.createMany({ data: [{ userId, postId }], skipDuplicates: true });
}

export function unbookmarkPost(userId, postId) {
  return prisma.bookmark.deleteMany({ where: { userId, postId } });
}
