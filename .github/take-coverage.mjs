// Fetches this site's finished phone coverage pack, proves it is the checked one, and puts it in place.
// node .github/take-coverage.mjs take <pack> <tag> <earliest>     prints "ready", "waiting" or "done"; exits 1 if anything is wrong
// node .github/take-coverage.mjs live <pack> <site address>       compares every published file with the folder
import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
// One fingerprint per pack over the sorted "path sha256" lines of its tiles, taken from the map checked on 1 January 2027.
const CHECKED = {
  'cover-luzon': '3a3cb7cc4063d7cfb6773d091d25e6046a902637be6e64985cc9558627de05d5',
  'cover-visayas': '0a1d1ec6e23cfbaafccba569143430fb37c5926006638d151777a1195dfdec58',
  'cover-mindanao': 'f0e18b743bdd74428fcbb82061e36a778a0562cf4d33d668dcc20cfbdbee41c3',
};
const sha = b => createHash('sha256').update(b).digest('hex');
const say = state => { console.log(state); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `state=${state}\n`); };
const die = why => { console.error(`ERROR: ${why}`); process.exit(1); };
const [cmd, pack, a, b] = process.argv.slice(2);
if (!CHECKED[pack]) die(`unknown pack ${pack}`);
const files = dir => readdirSync(dir, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => statSync(join(dir, f)).isFile()).sort();

function check(dir, earliest) {
  const m = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')), meta = JSON.parse(readFileSync(join(dir, 'coverage/meta.json'), 'utf8'));
  if (m.region !== pack) die(`the manifest is for ${m.region}`);
  if (!(m.version >= earliest) || !(meta.built >= earliest)) die(`dated ${m.version} and ${meta.built}, needs ${earliest} or later`);
  if (meta.failedSites !== 0 || meta.failedReach !== 0) die('the map has failed sites');
  const have = files(dir).filter(f => f !== 'manifest.json'), listed = m.files.map(f => f.path).sort();
  if (JSON.stringify(have) !== JSON.stringify(listed)) die('the files are not the ones the manifest lists');
  for (const f of m.files) { const d = readFileSync(join(dir, f.path)); if (d.length !== f.bytes || sha(d) !== f.sha256) die(`${f.path} does not match the manifest`); }
  const print = sha(have.filter(f => f.endsWith('.lcc')).map(f => `${f} ${sha(readFileSync(join(dir, f)))}\n`).join(''));
  if (print !== CHECKED[pack]) die('the tiles are not the ones that were checked');
}

if (cmd === 'take') {
  const tag = a, earliest = b, rehearse = tag === 'rehearsal';
  const now = existsSync(`${pack}/manifest.json`) ? JSON.parse(readFileSync(`${pack}/manifest.json`, 'utf8')).version : '';
  if (!rehearse && now >= earliest) { say('done'); process.exit(0); }
  const from = `https://github.com/Atticus-42/los-radios-maps/releases/download/${tag}/`;
  const get = async n => { const r = await fetch(from + n); if (r.status === 404) return null; if (!r.ok) die(`${n}: ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
  const sums = await get('SHA256SUMS'), gz = sums && await get(`${pack}.tar.gz`);
  if (!gz) { say('waiting'); process.exit(0); }
  if (!sums.toString().split('\n').includes(`${sha(gz)}  ${pack}.tar.gz`)) die('the download does not match its checksum');
  const tmp = mkdtempSync('take-'); writeFileSync(join(tmp, 'p.tgz'), gz); execFileSync('tar', ['-xzf', 'p.tgz'], { cwd: tmp });
  check(join(tmp, pack), earliest);
  rmSync(pack, { recursive: true, force: true }); renameSync(join(tmp, pack), pack); rmSync(tmp, { recursive: true, force: true });
  say('ready');
} else if (cmd === 'live') {
  const all = files(pack); let left = all;
  for (let n = 0; n < 40 && left.length; n++) {
    if (n) await new Promise(r => setTimeout(r, 30_000));
    const wrong = [];
    for (let i = 0; i < left.length; i += 8) await Promise.all(left.slice(i, i + 8).map(async f => {
      try { const r = await fetch(`${a}/${pack}/${f}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok || sha(Buffer.from(await r.arrayBuffer())) !== sha(readFileSync(join(pack, f)))) wrong.push(f); } catch { wrong.push(f); }
    }));
    left = wrong; console.log(`${all.length - left.length} of ${all.length} files right online`);
  }
  if (left.length) die(`not right online: ${left.slice(0, 5).join(', ')}`);
} else die('use take or live');
