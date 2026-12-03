// Slows down anyone trying to guess passwords or spam emails:
// at most 20 tries per 15 minutes from the same address.

import { rateLimit } from 'express-rate-limit';
import config from '../config.js';
import prisma from '../db.js';

// express-rate-limit calls increment once per request. The conditional upsert makes that
// increment atomic in Postgres, so two Vercel functions cannot both accept the same old count.
export class PostgresRateLimitStore {
  constructor(prefix, database = prisma) {
    this.prefix = prefix;
    this.database = database;
    this.windowMs = 15 * 60 * 1000;
    this.lastCleanupAt = 0;
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  async increment(key) {
    const namespacedKey = `${this.prefix}:${key}`;
    const resetAt = new Date(Date.now() + this.windowMs);

    // Cleanup is intentionally opportunistic: no cron job is needed, and old keys disappear
    // whenever this limiter is used. Throttle cleanup so it does not add a query to every request.
    if (Date.now() - this.lastCleanupAt >= 60_000) {
      await this.database.rateLimit.deleteMany({ where: { resetAt: { lte: new Date() } } });
      this.lastCleanupAt = Date.now();
    }

    const [row] = await this.database.$queryRaw`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${namespacedKey}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE
      SET "count" = CASE
            WHEN "RateLimit"."resetAt" <= CURRENT_TIMESTAMP THEN 1
            ELSE "RateLimit"."count" + 1
          END,
          "resetAt" = CASE
            WHEN "RateLimit"."resetAt" <= CURRENT_TIMESTAMP THEN EXCLUDED."resetAt"
            ELSE "RateLimit"."resetAt"
          END
      RETURNING "count", "resetAt"
    `;

    return { totalHits: row.count, resetTime: row.resetAt };
  }

  async decrement() {
    // Counts only move forward for this application; express-rate-limit may call this
    // method when a request is rolled back, but leaving the count is safer than undercounting.
  }

  async resetKey(key) {
    await this.database.rateLimit.deleteMany({ where: { key: `${this.prefix}:${key}` } });
  }

  async resetAll() {
    await this.database.rateLimit.deleteMany({ where: { key: { startsWith: `${this.prefix}:` } } });
  }
}

const store = (prefix) => new PostgresRateLimitStore(prefix);

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 20, // tests make many requests quickly
  store: store('auth'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many tries. Please wait a few minutes and try again.' },
});

// Posting and commenting: at most 30 per 15 minutes, which is plenty for a person and stops spam.
export const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 30,
  store: store('write'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'You are posting very fast. Please wait a few minutes.' },
});

// Liking and following: looser, because people tap these a lot.
export const likeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 1000 : 200,
  store: store('like'),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Slow down a little! Try again in a few minutes.' },
});
