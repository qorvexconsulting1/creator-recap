// The post comparison page's sums.
import { parseCsv, toNumber } from './parse.js';

const STOP = new Set('about after again also because been before being but can could did does each every for from get has have here how into its just more most much must not now our out over she should some than that the their them then there these they this those too very was way were what when where which while who why will with would you your'.split(' '));

export function readPosts(text) {
  const rows = parseCsv(text).filter((r) => r.some((c) => c.trim()));
  const head = (rows[0] ?? []).map((c) => c.trim().toLowerCase());
  const col = (...names) => head.findIndex((h) => names.some((n) => h === n || h.startsWith(n + ' ')));
  const at = { title: col('title', 'post', 'text'), impressions: col('impressions', 'views'), reactions: col('reactions', 'likes'), comments: col('comments') };
  if (at.title < 0 || at.impressions < 0) throw new Error('This file needs a "title" column and an "impressions" column. Copy the template to see the layout.');
  const posts = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const impressions = toNumber(r[at.impressions]), title = (r[at.title] ?? '').trim();
    if (!title || !impressions) { skipped++; continue; }
    const reactions = toNumber(r[at.reactions]) ?? 0, comments = toNumber(r[at.comments]) ?? 0;
    posts.push({ title, impressions, reactions, comments, rate: (reactions + comments) / impressions });
  }
  if (!posts.length) throw new Error('No posts found. Each row needs a title and an impressions number above zero.');
  return { posts, skipped };
}

export function topics(posts) {
  const seen = new Map();
  for (const p of posts) {
    for (const w of new Set(p.title.toLowerCase().match(/[\p{L}\d]{2,}/gu) ?? [])) {
      if (STOP.has(w) || /^\d+$/.test(w) || (w.length < 3 && !['ai', 'hr', 'it', 'ux'].includes(w)) || w === 'it') continue;
      const t = seen.get(w) ?? { word: w, posts: 0, impressions: 0, actions: 0 };
      t.posts++; t.impressions += p.impressions; t.actions += p.reactions + p.comments;
      seen.set(w, t);
    }
  }
  return [...seen.values()].filter((t) => t.posts > 1).map((t) => ({ ...t, rate: t.actions / t.impressions })).sort((a, b) => b.posts - a.posts || b.rate - a.rate).slice(0, 8);
}

export function brief(posts) {
  const byRate = [...posts].sort((a, b) => b.rate - a.rate), reach = [...posts].sort((a, b) => b.impressions - a.impressions)[0];
  const best = [...topics(posts)].sort((a, b) => b.rate - a.rate)[0];
  const pct = (n) => (n * 100).toFixed(1) + '%';
  const lines = [`Most seen: "${reach.title}" (${reach.impressions.toLocaleString('en-US')} impressions).`, `Best response: "${byRate[0].title}" (${pct(byRate[0].rate)} reacted or commented).`];
  if (best) lines.push(`Topic to try next: "${best.word}". ${best.posts} posts used it, with ${pct(best.rate)} responding.`);
  lines.push(byRate[0] === reach ? 'One post won on both counts. Write a follow-up that answers its best comment.' : 'Try the subject of the first post with the opening style of the second.');
  if (posts.length < 10) lines.push(`This is based on ${posts.length} posts, so treat it as a hint.`);
  return lines.join('\n');
}
