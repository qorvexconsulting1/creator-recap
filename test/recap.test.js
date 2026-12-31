// All people, posts and numbers here are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { strToU8, zipSync } from '../vendor/fflate.js';
import { merge, parseCsv, readFile, toDate, toNumber } from '../src/parse.js';
import { buildRecap, defaultYear, postingStreak, yearsIn } from '../src/recap.js';
import { brief, readPosts, topics } from '../src/posts.js';

const cell = (v) => (v === '' ? '<c/>' : typeof v === 'number' ? `<c><v>${v}</v></c>` : `<c t="inlineStr"><is><t>${v}</t></is></c>`);
export function workbook(sheets) {
  const names = Object.keys(sheets), files = {
    'xl/workbook.xml': strToU8(`<workbook><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<Relationships>${names.map((_, i) => `<Relationship Id="rId${i + 1}" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`),
  };
  names.forEach((n, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(`<worksheet><sheetData>${sheets[n].map((r) => `<row>${r.map(cell).join('')}</row>`).join('')}</sheetData></worksheet>`); });
  return zipSync(files);
}
const analytics = (dates) => workbook({
  DISCOVERY: [['Impressions', 600], ['Members reached', 450]],
  ENGAGEMENT: [['Date', 'Impressions', 'Engagements'], ...dates.map((d, i) => [d, 100 * (i + 1), 5])],
  'TOP POSTS': [['Maximum of 50 posts available'], ['Post URL', 'Post publish date', 'Engagements', '', 'Post URL', 'Post publish date', 'Impressions'], ['https://example.com/a', dates[0], 9, '', 'https://example.com/b', dates[1], 700]],
  FOLLOWERS: [['Total followers on 12/31/2026:', 900], [''], ['Date', 'New followers'], [dates[0], 3], [dates[1], 4]],
});

test('reads an analytics export', () => {
  const r = buildRecap(readFile('a.xlsx', analytics(['1/1/2026', '1/31/2026', '12/30/2026'])), 2026);
  assert.deepEqual(r.stats, { impressions: 600, reached: 450, followers: 7, engagements: 15, posts: 2, connections: null });
  assert.equal(r.trend[0], 300);
  assert.equal(r.trend[11], 300);
  assert.equal(r.partial, null);
  assert.ok(r.facts.includes('My top post was seen 700 times'));
});
test('works out day-first dates and flags part of a year', () => {
  const r = buildRecap(readFile('a.xlsx', analytics(['01/03/2026', '31/03/2026'])), 2026);
  assert.equal(r.trend[2], 300);
  assert.deepEqual(r.partial, ['2026-03-01', '2026-03-31']);
});
test('reads an archive without unpacking messages', () => {
  const zip = zipSync({
    'Connections.csv': strToU8('Notes:\n"When exporting, some emails are missing"\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nAda,Example,,,"Acme, Inc",Lead,03 Feb 2026\nBo,Example,,,,,30 Dec 2025\n'),
    'Shares.csv': strToU8('Date,ShareLink,ShareCommentary\n2026-01-05 10:00:00,x,"Hello ""there""\nline, two"\n2026-01-12 10:00:00,x,b\n'),
    'messages.csv': strToU8('CONTENT,DATE\nprivate,2026-01-01\n'),
  });
  const d = readFile('archive.zip', zip);
  assert.deepEqual(d.found.sort(), ['connections', 'posts']);
  assert.ok(!JSON.stringify(d).includes('private'));
  const { stats } = buildRecap(d, 2026);
  assert.equal(stats.connections, 1);
  assert.equal(stats.posts, 2);
  assert.deepEqual(yearsIn(d), [2026, 2025]);
  const both = merge(d, readFile('a.xlsx', analytics(['1/1/2026', '12/30/2026'])));
  assert.equal(buildRecap(both, 2026).stats.posts, 2);
  assert.equal(buildRecap(both, 2026).stats.connections, 1);
});
test('files it does not know give nothing', () => {
  assert.deepEqual(readFile('x.csv', strToU8('a,b\n1,2')).found, []);
  assert.deepEqual(readFile('x.zip', zipSync({ 'a.txt': strToU8('hi') })).found, []);
});
test('numbers and dates', () => {
  assert.equal(toNumber('1,234'), 1234);
  assert.equal(toNumber('12k'), null);
  assert.equal(toNumber(''), null);
  assert.equal(toDate('31 Dec 2026'), '2026-12-31');
  assert.equal(toDate('46022'), '2025-12-31');
  assert.equal(toDate('nope'), null);
  assert.equal(postingStreak(['2026-01-05', '2026-01-11', '2026-01-12', '2026-01-26']), 2);
  assert.equal(defaultYear(new Date(2027, 0, 1)), 2026);
  assert.equal(defaultYear(new Date(2026, 11, 31)), 2026);
  assert.deepEqual(parseCsv('a,"b ""c"", d"\r\n'), [['a', 'b "c", d']]);
});
test('compares posts', () => {
  const { posts, skipped } = readPosts('Title,Impressions,Reactions,Comments\nAgent testing guide,1000,50,10\nAgent launch,5000,50,0\nEmpty,0,1,1\n');
  assert.equal(skipped, 1);
  assert.equal(posts[0].rate, 0.06);
  assert.equal(topics(posts)[0].word, 'agent');
  assert.match(brief(posts), /Most seen: "Agent launch"/);
  assert.throws(() => readPosts('a,b\n1,2'), /title/);
});
test('reads a list of projects', async () => {
  const { readWork } = await import('../src/card.js');
  assert.deepEqual(readWork('Red teaming: Kit: two\n\nNo area\n'), [{ area: 'Red teaming', project: 'Kit: two' }, { area: '', project: 'No area' }]);
  assert.equal(readWork('a\nb\nc\nd\ne\nf').length, 5);
});
