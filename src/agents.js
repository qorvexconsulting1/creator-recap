// The agent characters on the card. They are drawings: each one holds up a number.
const LINE = '#0b1a3a', FACE = '#0b1a3a', GLOW = '#ffffff';
export const AGENTS = {
  impressions: { name: 'Impressions agent', color: '#f2b84b' },
  followers: { name: 'Followers agent', color: '#8fc1ff' },
  engagements: { name: 'Engagement agent', color: '#ff9d85' },
  posts: { name: 'Posts agent', color: '#8be0c3' },
  connections: { name: 'Connections agent', color: '#cdb8ff' },
  comments: { name: 'Comments agent', color: '#ffe3b3' },
};

function shape(ctx, fill, build, width = 4) {
  ctx.beginPath();
  build();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (width) { ctx.lineWidth = width; ctx.strokeStyle = LINE; ctx.stroke(); }
}
const box = (ctx, fill, x, y, w, h, r, width) => shape(ctx, fill, () => ctx.roundRect(x, y, w, h, r), width);
const dot = (ctx, fill, x, y, r, width) => shape(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2), width);
function heart(ctx, fill, x, y, s, width) {
  shape(ctx, fill, () => {
    ctx.moveTo(x, y + s);
    ctx.bezierCurveTo(x - s * 1.7, y - s * 0.1, x - s * 0.8, y - s * 1.2, x, y - s * 0.4);
    ctx.bezierCurveTo(x + s * 0.8, y - s * 1.2, x + s * 1.7, y - s * 0.1, x, y + s);
    ctx.closePath();
  }, width);
}
function limb(ctx, color, points, width = 14) {
  for (const [w, c] of [[width + 8, LINE], [width, color]]) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
}
const eyes = (ctx, y, gap = 17, r = 8) => { dot(ctx, GLOW, -gap, y, r, 0); dot(ctx, GLOW, gap, y, r, 0); };
const smile = (ctx, y, r = 11) => { ctx.beginPath(); ctx.arc(0, y, r, 0.2, Math.PI - 0.2); ctx.lineWidth = 4; ctx.strokeStyle = GLOW; ctx.lineCap = 'round'; ctx.stroke(); };

// Heads are drawn around (0, -145). Feet stand on y = 0. About 200 tall.
const HEADS = {
  impressions(ctx, c) {
    limb(ctx, c, [[0, -185], [0, -203]], 6);
    dot(ctx, GLOW, 0, -208, 8);
    box(ctx, c, -52, -186, 104, 78, 30);
    dot(ctx, FACE, 0, -147, 31, 0);
    dot(ctx, GLOW, 0, -147, 21, 0);
    dot(ctx, FACE, 5, -147, 11, 0);
    dot(ctx, GLOW, 9, -151, 4, 0);
  },
  followers(ctx, c) {
    for (const [x, y] of [[-32, -204], [0, -214], [32, -204]]) { limb(ctx, c, [[x * 0.7, -180], [x, y + 8]], 5); dot(ctx, GLOW, x, y, 9); }
    box(ctx, c, -54, -186, 108, 76, 22);
    box(ctx, FACE, -42, -174, 84, 52, 14, 0);
    eyes(ctx, -153);
    smile(ctx, -144);
  },
  engagements(ctx, c) {
    heart(ctx, '#e2452c', 0, -208, 14);
    limb(ctx, c, [[0, -194], [0, -184]], 5);
    dot(ctx, GLOW, -54, -148, 13);
    dot(ctx, GLOW, 54, -148, 13);
    dot(ctx, c, 0, -148, 46);
    box(ctx, FACE, -34, -171, 68, 47, 20, 0);
    heart(ctx, GLOW, -15, -154, 8, 0);
    heart(ctx, GLOW, 15, -154, 8, 0);
    smile(ctx, -141, 9);
  },
  posts(ctx, c) {
    ctx.save();
    ctx.translate(46, -178);
    ctx.rotate(0.5);
    box(ctx, '#f2b84b', -7, -44, 14, 52, 2, 3);
    shape(ctx, GLOW, () => { ctx.moveTo(-7, -44); ctx.lineTo(0, -60); ctx.lineTo(7, -44); ctx.closePath(); }, 3);
    ctx.restore();
    shape(ctx, c, () => { ctx.moveTo(-46, -190); ctx.lineTo(24, -190); ctx.lineTo(48, -166); ctx.lineTo(48, -106); ctx.lineTo(-46, -106); ctx.closePath(); });
    shape(ctx, GLOW, () => { ctx.moveTo(24, -190); ctx.lineTo(24, -166); ctx.lineTo(48, -166); ctx.closePath(); });
    box(ctx, FACE, -36, -160, 74, 42, 8, 0);
    eyes(ctx, -144, 16, 7);
    smile(ctx, -136, 8);
  },
  connections(ctx, c) {
    for (const x of [-15, 15]) shape(ctx, null, () => ctx.ellipse(x, -205, 20, 12, 0, 0, Math.PI * 2), 13);
    for (const x of [-15, 15]) { ctx.beginPath(); ctx.ellipse(x, -205, 20, 12, 0, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = GLOW; ctx.stroke(); }
    shape(ctx, c, () => { for (let i = 0; i < 6; i++) ctx[i ? 'lineTo' : 'moveTo'](Math.cos((i * Math.PI) / 3) * 58, -147 + Math.sin((i * Math.PI) / 3) * 48); ctx.closePath(); });
    box(ctx, FACE, -36, -168, 72, 44, 18, 0);
    eyes(ctx, -150, 15, 8);
    smile(ctx, -142, 9);
  },
  comments(ctx, c) {
    shape(ctx, c, () => { ctx.roundRect(-56, -198, 112, 84, 34); });
    shape(ctx, c, () => { ctx.moveTo(26, -116); ctx.lineTo(56, -96); ctx.lineTo(46, -128); }, 4);
    box(ctx, FACE, -42, -182, 84, 50, 22, 0);
    for (const x of [-20, 0, 20]) dot(ctx, GLOW, x, -157, 7, 0);
  },
};

// arms: 'up' holds a sign overhead, 'side' presents a board on the right.
export function drawAgent(ctx, key, x, floor, scale, arms = 'up') {
  const { color } = AGENTS[key];
  ctx.save();
  ctx.translate(x, floor);
  ctx.scale(scale, scale);
  for (const s of [-1, 1]) { limb(ctx, color, [[s * 17, -34], [s * 17, -12]], 13); box(ctx, GLOW, s * 17 - 16, -15, 32, 15, 7, 3); }
  if (arms === 'up') for (const s of [-1, 1]) { limb(ctx, color, [[s * 36, -86], [s * 70, -118], [s * 70, -246]], 11); }
  else { limb(ctx, color, [[-36, -86], [-62, -62], [-44, -46]], 12); limb(ctx, color, [[36, -86], [64, -72], [96, -96]], 12); dot(ctx, GLOW, 98, -98, 11); }
  box(ctx, color, -40, -106, 80, 78, 20);
  box(ctx, GLOW, -21, -88, 42, 34, 8, 3);
  for (const [i, h] of [10, 16, 22].entries()) { ctx.fillStyle = LINE; ctx.fillRect(-13 + i * 10, -60 - h, 6, h); }
  HEADS[key](ctx, color);
  ctx.restore();
}
