import { brief, readPosts, topics } from './posts.js';

const $ = (id) => document.getElementById(id);
const HEADER = 'title,impressions,reactions,comments\n';
const SAMPLE = HEADER + `Five mistakes I made in my first automation project,14200,310,64
What a security review looks like for an AI agent,9800,268,51
Our team is hiring two developers,6100,72,9
How to explain an AI agent to your manager,8700,241,47
Photos from the conference,5200,95,6
The checklist I use before any automation project,7600,198,33`;
const pct = (n) => (n * 100).toFixed(1) + '%';
const el = (tag, text, className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

function show(posts) {
  $('rows').replaceChildren(...[...posts].sort((a, b) => b.rate - a.rate).slice(0, 100).map((p) => {
    const tr = document.createElement('tr');
    tr.append(el('td', p.title), el('td', p.impressions.toLocaleString('en-US'), 'num'), el('td', pct(p.rate), 'num'));
    return tr;
  }));
  $('brief').textContent = brief(posts);
  const list = topics(posts), most = Math.max(...list.map((t) => t.posts));
  $('topicbox').hidden = !list.length;
  $('topics').replaceChildren(...list.map((t) => {
    const box = el('div', `${t.word}: ${t.posts} posts, ${pct(t.rate)} response`), bar = el('i', '');
    bar.style.width = (t.posts / most) * 100 + '%';
    box.append(bar);
    return box;
  }));
}

async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); $('status').textContent = done; } catch { $('status').textContent = 'Your browser blocked copying.'; }
}
$('pick').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  $('file').value = '';
  if (!file) return;
  try {
    const { posts, skipped } = readPosts(await file.text());
    show(posts);
    $('status').textContent = `Compared ${posts.length} posts.` + (skipped ? ` Skipped ${skipped} rows with no title or impressions.` : '');
  } catch (e) { $('status').textContent = e.message; }
};
$('template').onclick = () => copy(HEADER + 'My first post,1200,40,6\n', 'Template copied. Paste it into a text file and save it as posts.csv.');
$('copy').onclick = () => copy($('brief').textContent, 'Copied.');
show(readPosts(SAMPLE).posts);
