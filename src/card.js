// Draws the 1200 x 1200 card. The screen and the PNG use the same drawing.
import { AGENTS } from './agents.js';
import { format } from './recap.js';

export const SIZE = 1200;
export const STYLES = {
  copper: { bg: '#faf7f2', panel: '#c4501f', tile: '#ffffff', shelf: '#f0dccd', ink: '#1b1b1d', soft: '#5e5a55', edge: '#e4dbcf' },
  graphite: { bg: '#1e1f22', panel: '#c4501f', tile: '#2a2b2f', shelf: '#e9e1d7', ink: '#ffffff', soft: '#c9c4bc', edge: '#3c3d42' },
  forest: { bg: '#f7f7f1', panel: '#1f5a3c', tile: '#ffffff', shelf: '#d8e6da', ink: '#17211b', soft: '#55605a', edge: '#d9ded4' },
  gold: { bg: '#fffaf0', panel: '#e0a030', tile: '#ffffff', shelf: '#f7e6c2', ink: '#1f1a12', soft: '#625a4c', edge: '#eadfc8' },
};
export const LABELS = { impressions: 'impressions', reached: 'people reached', followers: 'new followers', engagements: 'engagements', posts: 'posts', connections: 'new connections' };

const font = (weight, size, width = 'normal') => `${weight} ${width === 'wide' ? 'expanded ' : ''}${size}px Archivo, Arial, sans-serif`;

function fit(ctx, text, weight, size, max, width) {
  do ctx.font = font(weight, size, width); while (ctx.measureText(text).width > max && (size -= 2) > 20);
  return size;
}

function wrap(ctx, text, max, lines) {
  const out = [''];
  for (const word of text.split(/\s+/)) {
    const next = (out.at(-1) + ' ' + word).trim();
    if (ctx.measureText(next).width <= max || !out.at(-1)) out[out.length - 1] = next;
    else out.push(word);
  }
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/[\s,.]+$/, '') + '…'; }
  out.forEach((line, i) => { while (ctx.measureText(out[i]).width > max) out[i] = out[i].replace(/…$/, '').slice(0, -1) + '…'; });
  return out;
}

// "Red teaming: LAAF" becomes { area, project }. One per line, five at most.
export function readWork(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5).map((l) => {
    const at = l.indexOf(':');
    return at > 0 ? { area: l.slice(0, at).trim(), project: l.slice(at + 1).trim() || l.slice(0, at).trim() } : { area: '', project: l };
  });
}

export function ranked(stats) {
  return Object.keys(LABELS).filter((k) => stats[k] !== null && stats[k] !== undefined).map((k) => [k, stats[k]]);
}

function bust(ctx, img, x, y, w, h) {
  if (!img) return;
  // Fill the frame with the head and shoulders, feet end cropped away.
  const scale = Math.min(Math.max(w / img.width, h / img.height), (h * 1.6) / img.height);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [14, 14, 0, 0]);
  ctx.clip();
  ctx.drawImage(img, x + w / 2 - (img.width * scale) / 2, y + 12, img.width * scale, img.height * scale);
  ctx.restore();
}

export function drawCard(ctx, card, art = {}) {
  const c = STYLES[card.style] ?? STYLES.copper;
  const pad = 64, split = 660, shelfTop = 706;
  const work = card.mode === 'work', looks = Object.keys(AGENTS).slice(1);
  const [hero, ...rest] = work
    ? card.work.length ? [{ look: 'impressions', text: format(card.work.length), label: card.work.length === 1 ? 'project' : 'projects' }, ...card.work.map((x, i) => ({ look: looks[i], text: x.project, label: x.area }))] : []
    : ranked(card.stats).map(([key, value], i) => ({ look: key, text: format(value), label: i ? AGENTS[key] : `${LABELS[key]} in ${card.year}` }));
  ctx.imageSmoothingQuality = 'high';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.fillStyle = c.panel;
  ctx.fillRect(split, 0, SIZE - split, shelfTop - 36);
  const lead = art[hero?.look ?? 'impressions'];
  if (lead) {
    const h = 610, w = (lead.width / lead.height) * h, fitW = Math.min(1, 530 / w);
    ctx.drawImage(lead, split + (SIZE - split - w * fitW) / 2, shelfTop - 36 - h * fitW, w * fitW, h * fitW);
  }

  const left = split - pad - 36;
  ctx.fillStyle = c.ink;
  fit(ctx, card.name || 'Your name', 700, 36, left);
  ctx.fillText(card.name || 'Your name', pad, 98);
  ctx.fillStyle = c.soft;
  if (card.focus) { fit(ctx, card.focus, 500, 26, left); ctx.fillText(card.focus, pad, 136); }
  ctx.fillStyle = c.ink;
  ctx.font = font(760, 56, 'wide');
  (work ? ['What I built', `in ${card.year}`] : ['Meet my AI', 'agent team']).forEach((l, i) => ctx.fillText(l, pad - 2, 234 + i * 62));
  if (hero) {
    const size = fit(ctx, hero.text, 820, 150, left, 'wide');
    ctx.fillText(hero.text, pad - 5, 376 + size * 0.5);
    ctx.fillStyle = c.soft;
    ctx.font = font(600, 32);
    ctx.fillText(hero.label, pad, 442 + size * 0.5);
  }
  if (card.line) {
    ctx.fillStyle = c.ink;
    ctx.font = font(500, 28);
    wrap(ctx, card.line, left, 4).forEach((l, i, all) => ctx.fillText(l, pad, 652 - (all.length - 1 - i) * 36));
  }

  const gap = 18, count = Math.max(rest.length, 3), w = (SIZE - pad * 2 - gap * (count - 1)) / count, h = 368, shelf = 214;
  const labelSize = Math.min(25, ...rest.map((r) => fit(ctx, r.label, 600, 25, w - 32)));
  let size = 36;
  if (work) for (; size > 18; size--) {
    ctx.font = font(720, size);
    if (rest.every((r) => { const l = wrap(ctx, r.text, w - 32, 9); return l.length < 3 && !l.some((t) => t.endsWith('…')); })) break;
  }
  rest.forEach((r, i) => {
    const x = pad + i * (w + gap);
    ctx.beginPath();
    ctx.roundRect(x, shelfTop, w, h, 14);
    ctx.fillStyle = c.tile;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.edge;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(x, shelfTop, w, shelf, [14, 14, 0, 0]);
    ctx.fillStyle = c.shelf;
    ctx.fill();
    bust(ctx, art[r.look], x, shelfTop, w, shelf);
    ctx.fillStyle = c.ink;
    if (work) {
      ctx.font = font(720, size);
      const lines = wrap(ctx, r.text, w - 32, 2);
      lines.forEach((l, n) => ctx.fillText(l, x + 18, shelfTop + shelf + 54 + (n - (lines.length - 1) / 2) * size * 1.1 + 6));
    } else {
      fit(ctx, r.text, 780, 54, w - 34, 'wide');
      ctx.fillText(r.text, x + 17, shelfTop + shelf + 72);
    }
    ctx.fillStyle = c.soft;
    ctx.font = font(600, labelSize);
    ctx.fillText(r.label, x + 18, shelfTop + shelf + 122);
  });

  ctx.fillStyle = c.soft;
  ctx.font = font(550, 23);
  if (card.credit) ctx.fillText('Make yours free: qorvexconsulting1.github.io/creator-recap', pad, 1136);
  if (card.sample) {
    ctx.textAlign = 'right';
    ctx.font = font(700, 25);
    ctx.fillText('Sample data', SIZE - pad, 1136);
    ctx.textAlign = 'left';
  }
}
