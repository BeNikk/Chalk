// The Saved page: lists posts the signed-in user has bookmarked.

import { getMyBookmarks } from './api.js';
import { renderPostCard } from './render.js';
import { goToLogin, loadSession } from './session.js';

const postsEl = document.getElementById('posts');
const statusEl = document.getElementById('status');
const moreButton = document.getElementById('more-button');

let user = null;
let oldestId = null;

async function loadMore() {
  moreButton.disabled = true;
  try {
    const { posts } = await getMyBookmarks(oldestId);
    for (const post of posts) {
      postsEl.append(renderPostCard(post, user));
      oldestId = post.id;
    }
    moreButton.hidden = posts.length < 20;
    if (postsEl.children.length === 0) {
      statusEl.textContent = 'No saved posts yet. Tap the bookmark icon on any post to save it here.';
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

user = await loadSession();
if (!user) {
  goToLogin();
} else {
  loadMore();
}
