import { emptyData, merge, readFile, toNumber } from './parse.js';
import { buildRecap, defaultYear, format, yearsIn } from './recap.js';
import { loadAgents } from './agents.js';
import { drawCartoons } from './cartoons.js';
import { drawCard, LABELS, ranked, readWork, STYLES } from './card.js';

const $ = (id) => document.getElementById(id);
const KEYS = Object.keys(LABELS);
const NAMES = { impressions: 'Impressions', reached: 'People reached', followers: 'New followers', engagements: 'Engagements', posts: 'Posts', connections: 'New connections' };
const SAMPLE = {
  name: 'Sample Creator', focus: 'Agentic AI security', line: 'October was my biggest month, with 14,200 impressions',
  work: 'AI safety: Agent Watch\nPrompt security: Prompt Guard\nRed teaming: LAAF\nGovernance: QSAF Tool\nSafe design: Architecture Designer',
  workLine: 'Open source tools for agentic AI security and safety',
  stats: { impressions: 84000, reached: 23500, followers: 1250, engagements: 3400, posts: 48 },
};
let data = emptyData(), sample = true;
const art = { pro: {}, cartoon: drawCartoons() };
const mode = () => document.querySelector('[name=mode]:checked').value;
const lines = { numbers: SAMPLE.line, work: SAMPLE.workLine };

for (const key of KEYS) {
  const box = document.createElement('div'), label = document.createElement('label'), input = document.createElement('input');
  Object.assign(label, { htmlFor: 's-' + key, textContent: NAMES[key] });
  Object.assign(input, { id: 's-' + key, type: 'text', inputMode: 'numeric' });
  input.setAttribute('aria-describedby', 'error');
  box.append(label, input);
  $('stats').append(box);
}
Object.keys(STYLES).forEach((key, i) => {
  const label = document.createElement('label'), input = document.createElement('input'), chip = document.createElement('i');
  Object.assign(input, { type: 'radio', name: 'style', value: key, checked: i === 0 });
  chip.style.background = `linear-gradient(90deg, ${STYLES[key].bg} 50%, ${STYLES[key].panel} 50%)`;
  chip.style.border = '1px solid #17191d';
  label.append(input, chip, key[0].toUpperCase() + key.slice(1));
  $('styles').append(label);
});

function setYears(found = []) {
  const now = new Date().getFullYear(), list = [...new Set([...found, now, now - 1])].sort((a, b) => b - a);
  $('year').replaceChildren(...list.map((y) => new Option(y, y)));
  const want = defaultYear();
  $('year').value = !found.length || found.includes(want) ? want : found[0];
}

function setFacts(facts) {
  $('factbox').hidden = !facts.length;
  $('facts').replaceChildren(...facts.map((text) => {
    const label = document.createElement('label'), input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'fact', value: text, checked: text === $('line').value });
    label.append(input, text);
    return label;
  }));
}

function read() {
  const stats = {}, errors = [];
  for (const key of KEYS) {
    const raw = $('s-' + key).value.trim(), n = raw === '' ? null : toNumber(raw);
    const bad = raw !== '' && (n === null || n > 1e12);
    $('s-' + key).setAttribute('aria-invalid', bad);
    if (bad) errors.push(`${NAMES[key]} needs a number, such as 1200.`);
    stats[key] = bad ? null : n;
  }
  const work = readWork($('work').value), isWork = mode() === 'work';
  return { errors: isWork ? [] : errors, card: { mode: mode(), work, stats, focus: $('focus').value.trim(), name: $('name').value.trim(), year: +$('year').value, line: $('line').value.trim(), style: document.querySelector('[name=style]:checked').value, credit: $('credit').checked, sample: isWork ? $('work').value === SAMPLE.work && $('name').value === SAMPLE.name : sample } };
}

const summary = (card) => card.mode === 'work' ? card.work.map((w) => (w.area ? `${w.area}: ${w.project}` : w.project)) : ranked(card.stats).map(([k, v]) => `${format(v)} ${LABELS[k]}`);

function showMode() {
  const isWork = mode() === 'work';
  for (const [id, hide] of [['workbox', !isWork], ['numberbox', isWork], ['drop', isWork]]) $(id).hidden = hide;
  $('factbox').hidden = isWork || !$('facts').children.length;
  $('line').value = lines[mode()];
}

function draw() {
  lines[mode()] = $('line').value;
  const { errors, card } = read();
  $('error').textContent = errors.join(' ');
  drawCard($('card').getContext('2d'), card, art[document.querySelector('[name=look]:checked').value]);
  writePost(card);
  $('card').setAttribute('aria-label', `Recap card for ${card.name || 'you'}, ${card.year}: ${summary(card).join(', ')}. ${card.line}`);
}

function fill(recap) {
  for (const key of KEYS) if (recap.stats[key] !== null && recap.stats[key] !== undefined) $('s-' + key).value = format(recap.stats[key]);
}

function blank() {
  for (const key of KEYS) $('s-' + key).value = '';
  for (const id of ['line', 'name']) $(id).value = '';
  sample = false;
  setFacts([]);
}

function useData() {
  const recap = buildRecap(data, +$('year').value);
  for (const key of KEYS) $('s-' + key).value = '';
  fill(recap);
  $('line').value = recap.facts[0] ?? '';
  setFacts(recap.facts);
  const names = { analytics: 'analytics', posts: 'posts', connections: 'connections' };
  let text = `Read your ${data.found.map((f) => names[f]).join(', ')} for ${recap.year}.`;
  $('status').classList.toggle('bad', !!recap.partial);
  if (recap.partial) text = `This file only covers ${recap.partial[0]} to ${recap.partial[1]}, so your totals are too low. In LinkedIn, choose 365 days, press Show results, then Export again.`;
  if (data.found.includes('analytics') && recap.stats.posts === null) text += ' Your post count is not in this file, so type it in.';
  $('status').textContent = text;
  draw();
}

async function load(files) {
  if (!files.length) return;
  let added = emptyData();
  const problems = [];
  $('status').textContent = 'Reading…';
  for (const file of files) {
    try {
      if (file.size > 500 * 1024 * 1024) throw new Error('It is too big.');
      const one = readFile(file.name, new Uint8Array(await file.arrayBuffer()));
      if (one.found.length) added = merge(added, one);
      else problems.push(`${file.name} has none of the lists this tool reads.`);
    } catch (e) { console.error(e); problems.push(`${file.name} could not be read. Try downloading it from LinkedIn again.`); }
  }
  if (added.found.length) {
    if (sample) blank();
    data = merge(data, added);
    setYears(yearsIn(data));
    useData();
  } else $('status').textContent = '';
  if (problems.length) $('status').textContent += ' ' + problems.join(' ');
}

$('pick').onclick = () => $('file').click();
$('file').onchange = () => { load([...$('file').files]); $('file').value = ''; };
for (const type of ['dragover', 'drop', 'dragleave']) addEventListener(type, (e) => {
  e.preventDefault();
  $('drop').classList.toggle('over', type === 'dragover');
  if (type === 'drop') load([...e.dataTransfer.files]);
});
$('clear').onclick = () => { edited = false; $('status').classList.remove('bad'); data = emptyData(); blank(); setYears(); $('status').textContent = 'Cleared. Type your numbers or choose a file.'; draw(); $('name').focus(); };
$('year').onchange = () => { if (data.found.length) useData(); else draw(); };
$('facts').onchange = (e) => { $('line').value = e.target.value; draw(); };
document.querySelector('.form').addEventListener('input', (e) => {
  if (e.target.type === 'file') return;
  if (e.target.name === 'mode') showMode();
  // Changing a number, name or month makes it the person's own card.
  if (sample && /^s-/.test(e.target.id)) {
    const { id, value } = e.target, name = $('name').value;
    blank();
    if (name !== SAMPLE.name) $('name').value = name;
    $(id).value = value;
    $('status').classList.remove('bad');
    $('status').textContent = 'Sample cleared. Add the rest of your numbers.';
  }
  draw();
});

const say = (text) => { $('said').textContent = text; };
// Writes the post from the card. Once someone edits the text, their words stay until they press Rewrite.
let edited = false;
function writePost(card) {
  if (edited) return;
  const list = summary(card);
  $('post').value = !list.length ? '' : [
    card.mode === 'work' ? `What I built in ${card.year}:` : `My ${card.year} on LinkedIn, presented by my agent team:`,
    '', ...list.map((x) => '• ' + x), ...(card.line ? ['', card.line.replace(/\.?$/, '.')] : []),
    '', 'How was your year?', ...(card.credit ? ['', 'Make your own card, free: https://qorvexconsulting1.github.io/creator-recap/'] : []),
    '', '#YearInReview #CreatorRecap'].join('\n');
}
$('post').addEventListener('input', () => { edited = true; });
$('rewrite').onclick = () => { edited = false; draw(); say('Post written again from your card.'); };

// Returns the finished card as an image, or null after saying what is missing.
async function image() {
  const { errors, card } = read();
  if (errors.length) return say('Fix the number marked in the form first.');
  if (!summary(card).length) return say(card.mode === 'work' ? 'Add at least one project first.' : 'Add at least one number first.');
  await document.fonts.ready;
  draw();
  const blob = await new Promise((done) => $('card').toBlob(done, 'image/png'));
  if (!blob) return say('The image was not made. Try again.');
  return { blob, card, filename: `creator-recap-${card.year}.png` };
}
function download({ blob, filename }) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('save').onclick = async () => {
  const made = await image();
  if (!made) return;
  download(made);
  say('Image ready. Check the numbers, then post it.');
};

// Touch laptops count as computers. An iPad says it is a Mac, but no Mac has a touch screen.
const isPhone = () => /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);

// A web page can't attach a picture to a LinkedIn post, so the picture goes on the clipboard and the text in the link.
$('share').onclick = async () => {
  if (read().card.sample) return say('This is still the sample. Add your own numbers first.');
  const made = await image();
  if (!made) return;
  const text = $('post').value, file = new File([made.blob], made.filename, { type: 'image/png' });
  if (isPhone() && navigator.canShare?.({ files: [file] })) {
    try { await navigator.clipboard.writeText(text); } catch { /* the share sheet still gets the text */ }
    try { await navigator.share({ files: [file], text }); say('If your text is missing in LinkedIn, paste it. It is copied.'); } catch (e) { if (e.name !== 'AbortError') say('Sharing did not open. Download the image instead.'); }
    return;
  }
  const key = /Mac/.test(navigator.platform) ? 'Cmd + V' : 'Ctrl + V';
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': made.blob })]);
    say(`LinkedIn is open with your text. Click in the post, press ${key} to add your card, then press Post.`);
  } catch {
    download(made);
    say('LinkedIn is open with your text. Add the image that was just downloaded, then press Post.');
  }
  open('https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(text), '_blank', 'noopener');
};
$('copy').onclick = async () => {
  if (!$('post').value) return say('Fill in your card first.');
  try { await navigator.clipboard.writeText($('post').value); say('Post text copied.'); } catch { say('Your browser blocked copying.'); }
};

loadAgents().then((loaded) => { art.pro = loaded; draw(); });
setYears();
$('name').value = SAMPLE.name;
$('line').value = SAMPLE.line;
$('focus').value = SAMPLE.focus;
$('work').value = SAMPLE.work;
fill({ stats: SAMPLE.stats });
setFacts([]);
$('status').prepend('This is sample data. ');
draw();
Promise.all(['800 expanded 60px', '500 30px', '600 30px', '700 expanded 40px'].map((f) => document.fonts.load(f + ' Archivo'))).then(draw, draw);
