// Fills Open Graph tags into public/post.html so shared post links show rich previews
// in WhatsApp, Discord and Twitter. Missing posts fall back to the template's normal tags.

const OG_BLOCK_PATTERN = /<!-- open-graph:start -->[\s\S]*?<!-- open-graph:end -->/;
const MAX_DESCRIPTION_LENGTH = 200;

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function firstLine(body) {
  const line = String(body ?? '')
    .split(/\r?\n/)
    .find((part) => part.trim().length > 0)
    ?.trim();
  if (!line) return 'Read this post on Chalk.';
  if (line.length <= MAX_DESCRIPTION_LENGTH) return line;
  return `${line.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`;
}

function resolveImageUrl(avatarUrl, baseUrl) {
  if (!avatarUrl) return `${baseUrl}/apple-touch-icon.png`;
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }
  const imagePath = avatarUrl.startsWith('/') ? avatarUrl : `/${avatarUrl}`;
  return `${baseUrl}${imagePath}`;
}

export function renderPostPage(template, post, appUrl) {
  if (!post) return template;

  const baseUrl = appUrl.replace(/\/+$/, '');
  const titleText = post.title
    ? `${post.title} · #${post.label} · Chalk`
    : `#${post.label} by @${post.author.handle} · Chalk`;
  const description = firstLine(post.body);
  const imageUrl = resolveImageUrl(post.author.avatarUrl, baseUrl);
  const postUrl = `${baseUrl}/post.html?id=${post.id}`;

  const metaBlock = [
    `<title>${escapeHtml(titleText)}</title>`,
    `    <meta name="description" content="${escapeHtml(description)}" />`,
    `    <meta property="og:type" content="article" />`,
    `    <meta property="og:site_name" content="Chalk" />`,
    `    <meta property="og:url" content="${escapeHtml(postUrl)}" />`,
    `    <meta property="og:title" content="${escapeHtml(titleText)}" />`,
    `    <meta property="og:description" content="${escapeHtml(description)}" />`,
    `    <meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `    <meta name="twitter:card" content="summary" />`,
  ].join('\n');

  return template.replace(OG_BLOCK_PATTERN, () => metaBlock);
}
