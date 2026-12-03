import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createUser, logIn, prisma, resetDatabase } from './helpers.js';

beforeEach(resetDatabase);

test('blocking removes follows both ways and can be managed in settings', async () => {
  const blocker = await createUser({ handle: 'blocker' });
  const blocked = await createUser({ handle: 'blocked' });
  await prisma.follow.createMany({
    data: [
      { followerId: blocker.id, followingId: blocked.id },
      { followerId: blocked.id, followingId: blocker.id },
    ],
  });

  const browser = await logIn(blocker);
  await browser.put('/api/users/blocked/block').expect(200);
  assert.equal(await prisma.follow.count(), 0);

  const list = await browser.get('/api/me/blocked').expect(200);
  assert.deepEqual(list.body.people, [{ handle: 'blocked', avatarUrl: null }]);
  await browser.put('/api/users/blocked/follow').expect(403);

  await browser.delete('/api/users/blocked/block').expect(200);
  assert.deepEqual((await browser.get('/api/me/blocked')).body.people, []);
  await browser.put('/api/users/blocked/follow').expect(200);
});

test('blocked people disappear from feeds, profiles, comments, likers and follow lists', async () => {
  const viewer = await createUser({ handle: 'viewer' });
  const blocked = await createUser({ handle: 'blocked' });
  const visible = await createUser({ handle: 'visible' });
  const viewerBrowser = await logIn(viewer);
  await viewerBrowser.put('/api/users/blocked/block').expect(200);

  const blockedPost = await prisma.post.create({ data: { authorId: blocked.id, label: 'RANT', body: 'hidden post' } });
  const visiblePost = await prisma.post.create({ data: { authorId: visible.id, label: 'RANT', body: 'visible post' } });
  await prisma.comment.create({ data: { postId: visiblePost.id, authorId: blocked.id, body: 'hidden comment' } });
  await prisma.like.create({ data: { postId: visiblePost.id, userId: blocked.id } });
  await prisma.follow.create({ data: { followerId: blocked.id, followingId: visible.id } });

  const feed = await viewerBrowser.get('/api/posts').expect(200);
  assert.deepEqual(feed.body.posts.map((post) => post.body), ['visible post']);
  await viewerBrowser.get('/api/users/blocked').expect(404);
  await viewerBrowser.get('/api/users/blocked/posts').expect(404);

  const comments = await viewerBrowser.get(`/api/posts/${visiblePost.id}/comments`).expect(200);
  assert.deepEqual(comments.body.comments, []);
  const likers = await viewerBrowser.get(`/api/posts/${visiblePost.id}/likes`).expect(200);
  assert.deepEqual(likers.body.people, []);

  const followers = await viewerBrowser.get('/api/users/visible/followers').expect(200);
  assert.deepEqual(followers.body.people, []);
  const following = await viewerBrowser.get('/api/users/visible/following').expect(200);
  assert.deepEqual(following.body.people, []);
  assert.equal(blockedPost.authorId, blocked.id);
});
