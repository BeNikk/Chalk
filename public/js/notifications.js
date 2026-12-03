// Notifications page: lists likes, comments, and new followers and marks them as read.

import { getMyNotifications, markNotificationsRead } from './api.js';
import { el } from './render.js';
import { goToLogin, loadSession } from './session.js';

const listEl = document.getElementById('notifications');
const statusEl = document.getElementById('status');
const moreButton = document.getElementById('more-button');

let oldestId = null;

function describe(n) {
  if (n.type === 'like') return 'liked your post';
  if (n.type === 'comment') return 'commented on your post';
  return 'started following you';
}

function renderNotification(n) {
  const card = el('article', 'post-card');
  const text = el('p', 'post-body');

  const actorLink = el('a', '', `@${n.actor.handle}`);
  actorLink.href = `profile.html?handle=${n.actor.handle}`;
  text.append(actorLink, ` ${describe(n)}`);

  if (n.post) {
    const postLink = el('a', '', n.post.title || 'View post');
    postLink.href = `post.html?id=${n.post.id}`;
    text.append(' · ', postLink);
  }

  card.append(text);
  return card;
}

async function loadMore() {
  moreButton.disabled = true;
  try {
    const { notifications } = await getMyNotifications(oldestId);
    for (const n of notifications) {
      listEl.append(renderNotification(n));
      oldestId = n.id;
    }
    moreButton.hidden = notifications.length < 20;
    if (listEl.children.length === 0) {
      statusEl.textContent = 'No notifications yet.';
      statusEl.hidden = false;
    }
  } catch (error) {
    statusEl.textContent = error.message;
    statusEl.hidden = false;
  } finally {
    moreButton.disabled = false;
  }
}

moreButton.addEventListener('click', loadMore);

const user = await loadSession();
if (!user) {
  goToLogin();
} else {
  await loadMore();
  await markNotificationsRead();
  const badge = document.querySelector('.bell-badge');
  if (badge) badge.remove();
}
