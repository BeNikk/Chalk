// The bookmark button at the bottom right of every post card.

import { bookmarkPost, unbookmarkPost } from './api.js';
import { goToLogin } from './session.js';

function spawnConfettiBurst(button) {
  const burst = document.createElement('span');
  burst.className = 'bookmark-confetti';
  burst.setAttribute('aria-hidden', 'true');

  const particles = [
    { tx: '-14px', ty: '-14px' },
    { tx: '-6px', ty: '-20px' },
    { tx: '6px', ty: '-20px' },
    { tx: '14px', ty: '-14px' },
    { tx: '-18px', ty: '-6px' },
    { tx: '18px', ty: '-6px' },
  ];

  for (const { tx, ty } of particles) {
    const dot = document.createElement('span');
    dot.className = 'bookmark-confetti-dot';
    dot.style.setProperty('--tx', tx);
    dot.style.setProperty('--ty', ty);
    burst.append(dot);
  }

  button.append(burst);
  setTimeout(() => burst.remove(), 550);
}

function triggerBookmarkAnimation(button) {
  button.classList.remove('is-animating');
  // Force reflow so rapid taps replay the animation.
  void button.offsetWidth;
  button.classList.add('is-animating');
  spawnConfettiBurst(button);
  setTimeout(() => button.classList.remove('is-animating'), 450);
}

function showBookmarked(button, bookmarkedByMe) {
  button.setAttribute('aria-pressed', String(Boolean(bookmarkedByMe)));
  button.setAttribute('aria-label', bookmarkedByMe ? 'Remove from saved' : 'Save post');
}

export function setUpBookmarkButton(button, post, user) {
  let { bookmarkedByMe } = post;
  showBookmarked(button, bookmarkedByMe);

  button.addEventListener('click', async () => {
    if (!user) return goToLogin();

    button.disabled = true;
    try {
      const result = bookmarkedByMe ? await unbookmarkPost(post.id) : await bookmarkPost(post.id);
      bookmarkedByMe = result.bookmarkedByMe;
      showBookmarked(button, bookmarkedByMe);
      if (bookmarkedByMe) {
        triggerBookmarkAnimation(button);
      }
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  });
}
