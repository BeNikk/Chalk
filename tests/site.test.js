import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { app, request } from './helpers.js';

test('the health check says the server is alive', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.deepEqual(res.body, { ok: true });
});

test('the website pages are served', async () => {
  await request(app).get('/').expect(200);
  await request(app).get('/feed.html').expect(200);
  await request(app).get('/rules.html').expect(200);
});

test('unknown pages get the friendly 404 page, even deep addresses', async () => {
  const res = await request(app).get('/no-such-page').expect(404);
  assert.match(res.text, /Page not found/);

  // From /a/b/c a relative "css/base.css" would point at /a/b/css/…, so the 404 page uses /css/….
  const deep = await request(app).get('/a/b/c').expect(404);
  assert.match(deep.text, /href="\/css\/base\.css"/);
});

test('unknown API addresses answer in JSON', async () => {
  const res = await request(app).get('/api/no-such-thing').expect(404);
  assert.equal(res.body.error, 'Not found');
});

test('the app.js that Vercel runs answers like the real server', async () => {
  const { default: vercelApp } = await import('../app.js');
  const res = await request(vercelApp).get('/api/health').expect(200);
  assert.deepEqual(res.body, { ok: true });
  await request(vercelApp).get('/no-such-page').expect(404);
  await request(vercelApp).post('/api/auth/login').send({}).expect(400);
});

test('/favicon.ico points browsers to the SVG icon', async () => {
  const res = await request(app).get('/favicon.ico').expect(301);
  assert.equal(res.headers.location, '/favicon.svg');
});

test('post.html and /post fall back to default Open Graph tags without a valid post id, and vercel.json rewrites /post.html', async () => {
  for (const route of ['/post.html', '/post', '/post.html?id=not-a-number']) {
    const res = await request(app).get(route).expect(200);
    assert.match(res.text, /<meta property="og:title" content="Post · Chalk" \/>/);
    assert.match(res.text, /<meta property="og:image" content="\/apple-touch-icon\.png" \/>/);
  }

  const vercelConfig = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(vercelConfig.rewrites, [{ source: '/post.html', destination: '/post' }]);
});
