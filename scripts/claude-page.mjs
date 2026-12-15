// Turns `expo export --platform web` output (built with EXPO_BASE_URL=.) into files a claude.ai page can host:
// no path segment may start with "_", and the page needs a title and a search description.
// Usage: node scripts/claude-page.mjs <export dir>
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.argv[2] ?? 'dist-page');
const renames = [
  ['_expo/static/js/web/__expo-metro-runtime-', 'bundle/js/metro-runtime-'],
  ['_expo/static/js/web/__common-', 'bundle/js/common-'],
  ['_expo/static/js/web/_layout-', 'bundle/js/web/layout-'],
  ['_expo/static/', 'bundle/'],
];

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

// 1. Rewrite references inside text files.
for (const file of walk(dir)) {
  if (!/\.(html|js|json|css|map)$/.test(file)) continue;
  let s = fs.readFileSync(file, 'utf8');
  const before = s;
  for (const [from, to] of renames) s = s.split(from).join(to);
  if (s !== before) fs.writeFileSync(file, s);
}

// 2. Move the files.
for (const file of walk(dir)) {
  const rel = path.relative(dir, file).split(path.sep).join('/');
  let next = rel;
  for (const [from, to] of renames) if (next.startsWith(from)) next = to + next.slice(from.length);
  if (next !== rel) {
    fs.mkdirSync(path.dirname(path.join(dir, next)), { recursive: true });
    fs.renameSync(file, path.join(dir, next));
  }
}
fs.rmSync(path.join(dir, '_expo'), { recursive: true, force: true });
fs.rmSync(path.join(dir, 'metadata.json'), { force: true });

// 3. Anything left starting with "_" can't be published.
const bad = walk(dir).filter((f) => path.relative(dir, f).split(path.sep).some((seg) => seg.startsWith('_') || seg.startsWith('.')));
if (bad.length) {
  console.error('Paths a claude.ai page cannot host:\n' + bad.join('\n'));
  process.exit(1);
}

// 4. Title + search description.
const index = path.join(dir, 'index.html');
let html = fs.readFileSync(index, 'utf8');
html = html.replace(
  /<title>[^<]*<\/title>/,
  '<title>Poise setup prototype</title>\n    <meta name="claude:search" content="An interactive phone prototype of Poise, a posture-correcting shirt with six sensors and a companion app. Walk through pairing, putting on the shirt, placement checks, voice-guided standing, sitting and slouch calibration, an alert test, preferences and a home dashboard. Soft blue and navy app screens in a phone frame, with demo controls that simulate the sensors.">',
);
// 5. The viewer serves the page at a path of its own (e.g. /_f/v1), which expo-router can't match.
// Pin relative loads (route chunks, fonts) to the page's folder with <base>, then present "/" to the router.
const boot = `<script>(function(){try{var d=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,'');var b=document.createElement('base');b.href=d;document.head.appendChild(b);if(location.origin&&location.origin!=='null'){history.replaceState(null,'',location.origin+'/');}}catch(e){}})();</script>`;
html = html.replace(/<head>/, '<head>\n    ' + boot);
fs.writeFileSync(index, html);
console.log('claude.ai page ready:', dir);
