// Turns the dates and counts from parse.js into one year's recap.
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const sum = (list, key) => list.reduce((n, x) => n + x[key], 0);
const inYear = (year) => (x) => (x.date ?? x).startsWith(year + '-');
export const format = (n) => Math.round(n).toLocaleString('en-US');

export function yearsIn(data) {
  const dates = [...data.days, ...data.followers, ...data.posts, ...data.connections].map((x) => (x.date ?? x).slice(0, 4));
  return [...new Set(dates)].map(Number).sort((a, b) => b - a);
}

// In January and February people still want last year.
export const defaultYear = (now = new Date()) => (now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear());

function weekStart(date) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.getTime();
}

export function postingStreak(dates) {
  const weeks = [...new Set(dates.map(weekStart))].sort((a, b) => a - b);
  let best = 0, run = 0;
  weeks.forEach((w, i) => { run = i && w - weeks[i - 1] === 7 * 864e5 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}

export function buildRecap(data, year) {
  const y = inYear(String(year));
  const days = data.days.filter(y), followers = data.followers.filter(y);
  const posts = data.posts.filter(y), top = data.topPosts.filter((p) => p.date && y(p));
  const has = (key) => data.found.includes(key);
  const stats = {
    impressions: days.length ? sum(days, 'impressions') : null,
    reached: data.reached !== null && days.length && days.length === data.days.length ? data.reached : null,
    followers: followers.length ? sum(followers, 'count') : null,
    engagements: days.length ? sum(days, 'engagements') : null,
    posts: has('posts') ? posts.length : top.length && !data.postLimitHit ? top.length : null,
    connections: has('connections') ? data.connections.filter(y).length : null,
  };
  const months = Array(12).fill(0);
  if (days.length) days.forEach((d) => { months[+d.date.slice(5, 7) - 1] += d.impressions; });
  const trend = days.length ? months : null;

  const facts = [];
  if (stats.impressions > 0) {
    const m = months.indexOf(Math.max(...months));
    facts.push(`${MONTH_NAMES[m]} was my biggest month, with ${format(months[m])} impressions`);
    const best = days.reduce((a, b) => (b.impressions > a.impressions ? b : a));
    facts.push(`My best day was ${+best.date.slice(8)} ${MONTH_NAMES[+best.date.slice(5, 7) - 1]}, with ${format(best.impressions)} impressions`);
    if (stats.engagements) facts.push(`1 in every ${format(stats.impressions / stats.engagements)} views turned into a reaction, comment or repost`);
  }
  if (posts.length >= 5) {
    const counts = Array(7).fill(0);
    posts.forEach((d) => counts[new Date(d + 'T00:00:00Z').getUTCDay()]++);
    facts.push(`${DAY_NAMES[counts.indexOf(Math.max(...counts))]} was my favourite day to post`);
    const streak = postingStreak(posts);
    if (streak >= 3) facts.push(`I posted ${streak} weeks in a row`);
  }
  const lead = top.filter((p) => p.impressions).sort((a, b) => b.impressions - a.impressions)[0];
  if (lead) facts.push(`My top post was seen ${format(lead.impressions)} times`);
  if (stats.connections) facts.push(`I made ${format(stats.connections)} new connections`);

  // A year with missing days should not be passed off as a full one.
  const dates = days.map((d) => d.date).sort();
  const partial = dates.length && (dates[0] > `${year}-01-07` || dates.at(-1) < `${year}-12-24`) ? [dates[0], dates.at(-1)] : null;
  return { year, stats, trend, facts, partial };
}
