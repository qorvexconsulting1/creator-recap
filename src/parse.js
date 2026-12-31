// Reads the files LinkedIn gives you. No page code here, so Node can test it.
import { unzipSync, strFromU8 } from '../vendor/fflate.js';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MAX_BYTES = 80 * 1024 * 1024;
// The only archive files this tool opens. Messages are never unpacked.
const ARCHIVE = /(^|\/)(connections|shares)\.csv$/i;
const pad = (n) => String(n).padStart(2, '0');

export const emptyData = () => ({ days: [], followers: [], topPosts: [], postLimitHit: false, reached: null, posts: [], connections: [], found: [] });

export function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const text = String(value ?? '').replace(/[,\s\u00a0\u202f]/g, '');
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const s = text.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  return rows;
}

// 7/3 can be July or March. A list of dates usually settles it.
export function dayFirst(values) {
  for (const v of values) {
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-]\d{4}/.exec(String(v).trim());
    if (m && +m[1] > 12) return true;
    if (m && +m[2] > 12) return false;
  }
  return false;
}

export function toDate(value, isDayFirst = false) {
  const s = String(value ?? '').trim();
  let y, mo, d, m;
  if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s))) {
    y = +m[3];
    [mo, d] = isDayFirst ? [+m[2], +m[1]] : [+m[1], +m[2]];
  } else if ((m = /^(\d{1,2}) ([A-Za-z]{3})[a-z]*\.? (\d{4})/.exec(s))) [y, mo, d] = [+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]];
  else if ((m = /^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})/.exec(s))) [y, mo, d] = [+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]];
  else if (/^\d{5}(\.\d+)?$/.test(s)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5).toISOString().slice(0, 10);
  else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${pad(mo)}-${pad(d)}`;
}

const unescapeXml = (s) => s.replace(/&(#x?[\da-f]+|amp|lt|gt|quot|apos);/gi, (_, e) => {
  if (e[0] === '#') return String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1));
  return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()];
});
const texts = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescapeXml(m[1])).join('');

export function readWorkbook(files) {
  const get = (name) => (files[name] ? strFromU8(files[name]) : '');
  const shared = [...get('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => texts(m[1]));
  const rels = {};
  for (const [tag] of get('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\s[^>]*>/g)) {
    rels[/\sId="([^"]+)"/.exec(tag)?.[1]] = /\sTarget="([^"]+)"/.exec(tag)?.[1]?.replace(/^\/?(xl\/)?/, '');
  }
  const sheets = {};
  for (const [tag] of get('xl/workbook.xml').matchAll(/<sheet\s[^>]*>/g)) {
    const name = unescapeXml(/\sname="([^"]*)"/.exec(tag)?.[1] ?? '');
    const xml = get('xl/' + rels[/r:id="([^"]+)"/.exec(tag)?.[1]]);
    sheets[name.trim().toUpperCase()] = [...xml.matchAll(/<row[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map(([, body = '']) => {
      const row = [];
      for (const [, attrs, inner = ''] of body.matchAll(/<c((?:\s[^>]*?)?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const col = /\sr="([A-Z]+)/.exec(attrs)?.[1];
        const at = col ? [...col].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
        const type = /\st="([^"]+)"/.exec(attrs)?.[1];
        const v = /<v[^>]*>([\s\S]*?)<\/v>/.exec(inner)?.[1];
        row[at] = type === 's' ? shared[+v] : type === 'inlineStr' ? texts(inner) : v === undefined ? '' : unescapeXml(v);
      }
      return Array.from(row, (x) => x ?? '');
    });
  }
  return sheets;
}

const findHeader = (rows, ...names) => rows.findIndex((r) => names.every((n) => r.some((c) => String(c).trim().toLowerCase() === n)));
const column = (row, name, from = 0) => row.findIndex((c, i) => i >= from && String(c).trim().toLowerCase() === name);

export function readAnalytics(sheets) {
  const data = emptyData();
  const engagement = sheets.ENGAGEMENT ?? [];
  let h = findHeader(engagement, 'date', 'impressions');
  const order = dayFirst([...engagement, ...(sheets.FOLLOWERS ?? [])].map((r) => r[0] ?? ''));
  if (h >= 0) {
    const [d, i, e] = ['date', 'impressions', 'engagements'].map((n) => column(engagement[h], n));
    for (const r of engagement.slice(h + 1)) {
      const date = toDate(r[d], order);
      if (date) data.days.push({ date, impressions: toNumber(r[i]) ?? 0, engagements: toNumber(r[e]) ?? 0 });
    }
  }
  // One total for the whole export, so it only counts for the year the export ends in.
  const reach = (sheets.DISCOVERY ?? []).find((r) => String(r[0]).trim().toLowerCase() === 'members reached');
  data.reached = reach ? toNumber(reach[1]) : null;
  const followers = sheets.FOLLOWERS ?? [];
  h = findHeader(followers, 'date', 'new followers');
  if (h >= 0) {
    const [d, n] = ['date', 'new followers'].map((x) => column(followers[h], x));
    for (const r of followers.slice(h + 1)) {
      const date = toDate(r[d], order);
      if (date) data.followers.push({ date, count: toNumber(r[n]) ?? 0 });
    }
  }
  // Two lists sit side by side: posts by engagements, then posts by impressions.
  const top = sheets['TOP POSTS'] ?? [];
  h = findHeader(top, 'post url');
  if (h >= 0) {
    const byUrl = new Map();
    for (const metric of ['engagements', 'impressions']) {
      const m = column(top[h], metric);
      if (m < 2) continue;
      const rows = top.slice(h + 1).filter((r) => /^https?:/.test(r[m - 2] ?? ''));
      if (rows.length >= 50) data.postLimitHit = true;
      for (const r of rows) {
        const post = byUrl.get(r[m - 2]) ?? { url: r[m - 2], date: toDate(r[m - 1], order) };
        post[metric] = toNumber(r[m]) ?? 0;
        byUrl.set(post.url, post);
      }
    }
    data.topPosts = [...byUrl.values()];
  }
  if (data.days.length || data.followers.length) data.found.push('analytics');
  return data;
}

export function readArchiveCsv(name, text) {
  const data = emptyData();
  const rows = parseCsv(text);
  const take = (header) => {
    const h = findHeader(rows, header);
    if (h < 0) return null;
    const c = column(rows[h], header);
    const values = rows.slice(h + 1).map((r) => r[c] ?? '');
    const order = dayFirst(values);
    return values.map((v) => toDate(v, order)).filter(Boolean);
  };
  const base = name.toLowerCase().split('/').pop();
  const [key, header] = base.startsWith('connections') ? ['connections', 'connected on'] : base.startsWith('shares') ? ['posts', 'date'] : [];
  const dates = key && take(header);
  if (dates) { data[key] = dates; data.found.push(key); }
  return data;
}

export function merge(a, b) {
  const out = { ...a, found: [...new Set([...a.found, ...b.found])] };
  for (const k of ['days', 'followers', 'topPosts', 'posts', 'connections']) if (b[k].length) out[k] = b[k];
  if (b.reached !== null) out.reached = b.reached;
  if (b.topPosts.length) out.postLimitHit = b.postLimitHit;
  return out;
}

export function readFile(name, bytes) {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const files = unzipSync(bytes, {
      filter: (f) => {
        const wanted = ARCHIVE.test(f.name) || /^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(f.name);
        if (wanted && f.originalSize > MAX_BYTES) throw new Error('A file inside this is too big to read.');
        return wanted;
      },
    });
    if (files['xl/workbook.xml']) return readAnalytics(readWorkbook(files));
    return Object.entries(files).reduce((d, [n, b]) => merge(d, readArchiveCsv(n, strFromU8(b))), emptyData());
  }
  return /\.csv$/i.test(name) ? readArchiveCsv(name, strFromU8(bytes)) : emptyData();
}
