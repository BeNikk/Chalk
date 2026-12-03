// Addresses under /api/users: public profiles, and following people.

import { Router } from 'express';
import { loadUserIfSignedIn, requireSignIn } from '../middleware/requireSignIn.js';
import { likeLimiter } from '../middleware/rateLimits.js';
import {
  followUser,
  getFollowers,
  getFollowing,
  getProfile,
  getUserPosts,
  block,
  unblock,
  unfollowUser,
} from '../controllers/users.js';

const router = Router();

router.get('/:handle', loadUserIfSignedIn, getProfile);
router.get('/:handle/posts', loadUserIfSignedIn, getUserPosts);
router.get('/:handle/followers', loadUserIfSignedIn, getFollowers);
router.get('/:handle/following', loadUserIfSignedIn, getFollowing);
router.put('/:handle/follow', requireSignIn, likeLimiter, followUser);
router.delete('/:handle/follow', requireSignIn, likeLimiter, unfollowUser);
router.put('/:handle/block', requireSignIn, likeLimiter, block);
router.delete('/:handle/block', requireSignIn, likeLimiter, unblock);

export default router;
