// Draws the 1200 x 1200 card. The screen and the PNG use the same drawing.
import { AGENTS, drawAgent } from './agents.js';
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

const PAPER = '#ffffff', INK = '#0b1a3a';

function sign(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function board(ctx, key, value, trend) {
  const x = 408, y = 262, w = 722, h = 336, inner = w - 72;
  sign(ctx, x, y, w, h);
  const peak = trend ? Math.max(...trend) : 0;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = font(650, 34);
  ctx.fillText(AGENTS[key].name, x + 36, y + 58);
  const text = format(value);
  const size = fit(ctx, text, 800, peak > 0 ? 136 : 170, inner, 'wide');
  ctx.fillText(text, x + 32, y + (peak > 0 ? 84 : 130) + size * 0.76);
  if (!(peak > 0)) return;
  const gap = 10, bar = (inner - gap * 11) / 12, base = y + h - 34;
  trend.forEach((v, i) => {
    const tall = Math.max(4, (v / peak) * 88);
    ctx.fillStyle = v === peak ? '#e59a12' : '#b4c2de';
    ctx.fillRect(x + 36 + i * (bar + gap), base - tall, bar, tall);
    ctx.fillStyle = '#4a5a7d';
    ctx.font = font(600, 19);
    ctx.textAlign = 'center';
    ctx.fillText(MONTHS[i], x + 36 + i * (bar + gap) + bar / 2, base + 22);
  });
}

export function drawCard(ctx, card) {
  const c = STYLES[card.style] ?? STYLES.harbour;
  const pad = 70, width = SIZE - pad * 2, floor = 958;
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = c.dim;
  ctx.fillRect(0, floor - 22, SIZE, SIZE - floor + 22);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = c.soft;
  ctx.textAlign = 'left';
  fit(ctx, card.name || 'Your name', 600, 40, width);
  ctx.fillText(card.name || 'Your name', pad, 104);
  ctx.fillStyle = c.ink;
  const title = `My ${card.year} LinkedIn agents`;
  fit(ctx, title, 780, 72, width, 'wide');
  ctx.fillText(title, pad - 2, 190);

  const [hero, ...rest] = ranked(card.stats);
  if (hero) {
    board(ctx, hero[0], hero[1], hero[0] === 'impressions' ? card.trend : null);
    drawAgent(ctx, hero[0], 222, 622, 1.68, 'side');
  }

  const slot = Math.min(width / Math.max(rest.length, 1), 330), left = (SIZE - slot * rest.length) / 2;
  // One size for every name, small enough for the longest.
  const nameSize = Math.min(27, ...rest.map(([key]) => fit(ctx, AGENTS[key].name, 650, 27, slot - 14)));
  rest.forEach(([key, value], i) => {
    const x = left + slot * (i + 0.5), w = Math.min(slot - 16, 236);
    drawAgent(ctx, key, x, floor, 0.94);
    sign(ctx, x - w / 2, 644, w, 84);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    const size = fit(ctx, format(value), 800, 56, w - 28, 'wide');
    ctx.fillText(format(value), x, 686 + size * 0.36);
    ctx.fillStyle = c.ink;
    ctx.font = font(650, nameSize);
    ctx.fillText(AGENTS[key].name, x, floor + 42);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = c.ink;
  if (card.line) {
    const size = fit(ctx, card.line, 600, 38, width) < 30 ? 30 : null;
    if (size) ctx.font = font(600, size);
    wrap(ctx, card.line, width, 2).forEach((l, i, all) => ctx.fillText(l, pad, (all.length > 1 ? 1064 : 1080) + i * 38));
  }
  ctx.font = font(550, 24);
  if (card.credit) ctx.fillText('Made with Creator Recap', pad, 1158);
  if (card.sample) {
    ctx.textAlign = 'right';
    ctx.font = font(700, 26);
    ctx.fillText('Sample data', SIZE - pad, 1158);
    ctx.textAlign = 'left';
  }
}
