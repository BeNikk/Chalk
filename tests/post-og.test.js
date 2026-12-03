import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderPostPage } from '../server/services/postPage.js';

const template = readFileSync(new URL('../public/post.html', import.meta.url), 'utf8');

test('renderPostPage fills Open Graph tags with title, label, first line, and image', () => {
  const html = renderPostPage(
    template,
    {
      id: 7,
      label: 'rant',
      title: 'The Wi-Fi is down',
      body: 'First line of the post.\nSecond line of the post.',
      author: { handle: 'inkyfox', avatarUrl: null },
    },
    'https://chalk-client.vercel.app/',
  );

  assert.match(html, /<title>The Wi-Fi is down · #rant · Chalk<\/title>/);
  assert.match(html, /<meta property="og:title" content="The Wi-Fi is down · #rant · Chalk" \/>/);
  assert.match(html, /<meta property="og:description" content="First line of the post\." \/>/);
  assert.match(
    html,
    /<meta property="og:image" content="https:\/\/chalk-client\.vercel\.app\/apple-touch-icon\.png" \/>/,
  );
  assert.match(
    html,
    /<meta property="og:url" content="https:\/\/chalk-client\.vercel\.app\/post\.html\?id=7" \/>/,
  );
  assert.equal(html.includes('Second line of the post.'), false);
});

test('renderPostPage uses label and author handle when title is null, and uses author avatar if set', () => {
  const html = renderPostPage(
    template,
    {
      id: 12,
      label: 'poetry',
      title: null,
      body: '\n  Quiet rain on tin roofs.\nMore lines here.',
      author: { handle: 'rain', avatarUrl: '/uploads/avatars/rain.png' },
    },
    'http://localhost:3000',
  );

  assert.match(html, /<meta property="og:title" content="#poetry by @rain · Chalk" \/>/);
  assert.match(html, /<meta property="og:description" content="Quiet rain on tin roofs\." \/>/);
  assert.match(html, /<meta property="og:image" content="http:\/\/localhost:3000\/uploads\/avatars\/rain\.png" \/>/);
});

test('renderPostPage escapes HTML and preserves $& patterns', () => {
  const html = renderPostPage(
    template,
    {
      id: 99,
      label: 'mess',
      title: '"><script>alert(1)</script> $&',
      body: `<b>bold</b> & "double" 'single' $$`,
      author: { handle: 'xss', avatarUrl: 'https://res.cloudinary.com/demo/image/upload/a.jpg' },
    },
    'https://chalk-client.vercel.app',
  );

  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.match(
    html,
    /<meta property="og:title" content="&quot;&gt;&lt;script&gt;alert\(1\)&lt;\/script&gt; \$&amp; · #mess · Chalk" \/>/,
  );
  assert.match(
    html,
    /<meta property="og:description" content="&lt;b&gt;bold&lt;\/b&gt; &amp; &quot;double&quot; &#39;single&#39; \$\$" \/>/,
  );
  assert.match(
    html,
    /<meta property="og:image" content="https:\/\/res\.cloudinary\.com\/demo\/image\/upload\/a\.jpg" \/>/,
  );
});

test('renderPostPage falls back to normal tags when post is null', () => {
  const html = renderPostPage(template, null, 'http://localhost:3000');
  assert.equal(html, template);
  assert.match(html, /<meta property="og:title" content="Post · Chalk" \/>/);
  assert.match(html, /<meta property="og:image" content="\/apple-touch-icon\.png" \/>/);
});
