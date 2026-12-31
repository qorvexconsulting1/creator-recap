// Draws the 1200 x 1200 card. The screen and the PNG use the same drawing.
import { format } from './recap.js';

export const SIZE = 1200;
export const STYLES = {
  harbour: { bg: '#0b1a3a', ink: '#ffffff', soft: '#b9c6e4', mark: '#f2b84b', dim: '#33466f' },
  teal: { bg: '#0b5f58', ink: '#ffffff', soft: '#c3e6df', mark: '#ffe08a', dim: '#2f8079' },
  signal: { bg: '#a93418', ink: '#ffffff', soft: '#ffdccb', mark: '#ffd36e', dim: '#c9603f' },
  paper: { bg: '#eef2f8', ink: '#0b1a3a', soft: '#4a5a7d', mark: '#c8401f', dim: '#b6c2d8' },
};
export const LABELS = { impressions: 'impressions', followers: 'new followers', engagements: 'engagements', posts: 'posts', connections: 'new connections', comments: 'comments written' };
const MONTHS = 'JFMAMJJASOND';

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

export function ranked(stats) {
  return Object.keys(LABELS).filter((k) => stats[k] !== null && stats[k] !== undefined).map((k) => [k, stats[k]]);
}

export function drawCard(ctx, card) {
  const c = STYLES[card.style] ?? STYLES.harbour;
  const pad = 84, width = SIZE - pad * 2;
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = c.ink;
  ctx.textAlign = 'right';
  ctx.font = font(700, 44, 'wide');
  ctx.fillText(String(card.year), SIZE - pad, 124);
  ctx.textAlign = 'left';
  fit(ctx, card.name || 'Your name', 600, 44, width - 180);
  ctx.fillText(card.name || 'Your name', pad, 124);

  const [hero, ...rest] = ranked(card.stats);
  if (hero) {
    const text = format(hero[1]);
    fit(ctx, text, 800, 216, width, 'wide');
    ctx.fillText(text, pad - 6, 372);
    ctx.fillStyle = c.soft;
    ctx.font = font(500, 42);
    ctx.fillText(`${LABELS[hero[0]]} in ${card.year}`, pad, 474);
  }

  const base = 800, tall = 250;
  const peak = card.trend ? Math.max(...card.trend) : 0;
  if (peak > 0) {
    const gap = 14, w = (width - gap * 11) / 12;
    ctx.textAlign = 'center';
    card.trend.forEach((v, i) => {
      const h = Math.max(6, (v / peak) * tall);
      ctx.fillStyle = v === peak ? c.mark : c.dim;
      ctx.fillRect(pad + i * (w + gap), base - h, w, h);
      ctx.fillStyle = c.soft;
      ctx.font = font(500, 24);
      ctx.fillText(MONTHS[i], pad + i * (w + gap) + w / 2, base + 36);
    });
    ctx.textAlign = 'left';
  }

  if (card.line) {
    ctx.fillStyle = c.ink;
    const size = peak > 0 ? 36 : 60;
    ctx.font = font(600, size);
    const lines = wrap(ctx, card.line, width, peak > 0 ? 2 : 4);
    lines.forEach((l, i) => ctx.fillText(l, pad, (peak > 0 ? 898 : 620) + i * size * 1.25));
  }

  const small = rest.slice(0, 4), w = width / Math.max(small.length, 3);
  small.forEach(([key, value], i) => {
    ctx.fillStyle = c.ink;
    fit(ctx, format(value), 700, 58, w - 24, 'wide');
    ctx.fillText(format(value), pad + i * w, 1040);
    ctx.fillStyle = c.soft;
    fit(ctx, LABELS[key], 500, 28, w - 24);
    ctx.fillText(LABELS[key], pad + i * w, 1080);
  });

  ctx.fillStyle = c.soft;
  ctx.font = font(500, 24);
  if (card.credit) ctx.fillText('Made with Creator Recap', pad, 1144);
  if (card.sample) {
    ctx.textAlign = 'right';
    ctx.fillStyle = c.mark;
    ctx.font = font(700, 26);
    ctx.fillText('Sample data', SIZE - pad, 1144);
    ctx.textAlign = 'left';
  }
}
