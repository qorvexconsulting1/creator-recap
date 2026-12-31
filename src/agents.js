// The agent team. Pictures live in /agents; each one presents a number or a project.
export const AGENTS = {
  impressions: 'Impressions agent',
  reached: 'Reach agent',
  followers: 'Followers agent',
  engagements: 'Engagement agent',
  posts: 'Posts agent',
  connections: 'Connections agent',
};

export async function loadAgents() {
  const art = {};
  await Promise.all(Object.keys(AGENTS).map(async (key) => {
    const img = new Image();
    img.src = `agents/${key}.webp`;
    try { await img.decode(); art[key] = img; } catch (e) { console.error(`Could not load ${img.src}`, e); }
  }));
  return art;
}
