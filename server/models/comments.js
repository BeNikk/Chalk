// Everything Chalk reads from or writes to the Comment table.

import prisma from '../db.js';

const withAuthor = { author: { select: { handle: true, avatarUrl: true } } };

function toPublicComment(comment) {
  return {
    id: comment.id,
    postId: comment.postId,
    parentId: comment.parentId,
    body: comment.body,
    createdAt: comment.createdAt,
    author: comment.author,
  };
}

// Oldest first, so a conversation reads top to bottom.
export async function listComments(postId) {
  const comments = await prisma.comment.findMany({
    where: { postId },
    orderBy: { id: 'asc' },
    include: withAuthor,
  });
  return comments.map(toPublicComment);
}

export async function createComment({ postId, authorId, body, parentId = null }) {
  const comment = await prisma.comment.create({
    data: { postId, authorId, body, parentId },
    include: withAuthor,
  });
  return toPublicComment(comment);
}

// Enough to check that a reply's parent belongs to the same post and isn't itself a reply.
export function findCommentParentInfo(id) {
  return prisma.comment.findUnique({ where: { id }, select: { postId: true, parentId: true } });
}

// Just the author's id: enough to check who may delete the comment.
export function findCommentAuthorId(id) {
  return prisma.comment.findUnique({ where: { id }, select: { authorId: true } });
}

export function deleteComment(id) {
  return prisma.comment.delete({ where: { id } });
}
