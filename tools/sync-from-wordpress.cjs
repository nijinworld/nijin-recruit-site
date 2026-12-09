// WordPress（nijin.co.jp/recruit）の今の中身を、もう一度この静的サイト（site/）へ写す道具。
// 引っ越しのあいだ（WordPress の予約投稿が出た日など）に使う。いつもの編集は GitHub で直接してください。
//
// 使い方（この置き場のいちばん上で）：
//   node tools/sync-from-wordpress.cjs            … 今あるページを全部と、新しく出た記事を写す
//   node tools/sync-from-wordpress.cjs --since 2026-12-08T00:00:00   … その時刻より後に出た記事も足す
//
// 旧サイトの .htaccess は、利用者を recruit.nijin.co.jp へ転送する。この道具は
// User-Agent に「NIJIN-recruit-sync」を付けて読むので、転送されずに WordPress の中身を読める。
// 写したあとは：点検（tools/check-site.cjs）→ commit → Cloud Build（cloudbuild.yaml）。
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SITE = path.join(ROOT, 'site');
const OLD = 'https://nijin.co.jp/recruit';
const UA = { 'user-agent': 'Mozilla/5.0 (NIJIN-recruit-sync)' };
const sinceArg = process.argv.indexOf('--since');
const SINCE = sinceArg > 0 ? process.argv[sinceArg + 1] : new Date(Date.now() - 3 * 86400e3).toISOString().slice(0, 19);

function walk(d, o = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else o.push(p); } return o; }
const run = (file, args) => execFileSync(process.execPath, [path.join(__dirname, file), ...args], { cwd: ROOT, stdio: 'inherit' });

async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const it = items[i++]; await fn(it); } })); }

(async () => {
  // 1) 写すページ：今の site/ にあるページ全部 ＋ 新しく出た記事・ページ
  const pages = new Set();
  for (const f of walk(SITE)) {
    const rel = path.relative(SITE, f).split(path.sep).join('/');
    if (!rel.endsWith('index.html') || rel.startsWith('wp-content/') || rel.startsWith('data/')) continue;
    pages.add('/' + rel.slice(0, -'index.html'.length));
  }
  for (const type of ['posts', 'pages']) {
    const r = await fetch(`${OLD}/wp-json/wp/v2/${type}?after=${encodeURIComponent(SINCE)}&per_page=100&_fields=link`, { headers: UA });
    if (!r.ok) throw new Error(`新しい ${type} を読めない：${r.status}`);
    for (const p of await r.json()) { const u = new URL(p.link); if (u.pathname.startsWith('/recruit/')) pages.add(decodeURI(u.pathname.slice('/recruit'.length))); }
  }
  console.log('写すページ', pages.size, '（' + SINCE + ' より後の新しい記事・ページを含む）');

  // 2) WordPress の HTML を一時フォルダへ
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'recruit-sync-'));
  const html = path.join(tmp, 'html'), empty = path.join(tmp, 'assets');
  fs.mkdirSync(empty, { recursive: true });
  const bad = [];
  await pool([...pages], 8, async p => {
    try {
      const r = await fetch(OLD + encodeURI(p), { headers: UA, redirect: 'manual' });
      if (r.status !== 200) { bad.push(r.status + ' ' + p); return; }
      const out = path.join(html, p === '/' ? 'index' : p, 'index.html');
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, await r.text());
    } catch (e) { bad.push('ERR ' + p); }
  });
  if (bad.length) console.log('読めなかったページ（そのまま残す）', bad.length, bad.slice(0, 20));
  if (bad.some(b => !b.startsWith('404'))) throw new Error('WordPress が 404 以外で読めなかったページがあります。止めました（site/ は変えていません）。');

  // 3) 静的サイトに作り変えて site/ に上書き
  run('migrate-build-from-wordpress.cjs', [html, empty, path.join(__dirname, 'png-to-jpg.json'), SITE]);

  // 4) 新しく使われた画像などを WordPress から持ってくる（wp-content は転送していない）
  const need = new Set();
  for (const f of walk(SITE)) {
    if (!f.endsWith('.html')) continue;
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/\/wp-(?:content|includes)\/[^"'\s)<>,]+/g)) need.add(m[0].replace(/&amp;/g, '&').split('?')[0].split('#')[0]);
  }
  const missing = [...need].filter(u => { try { return !fs.existsSync(path.join(SITE, decodeURI(u))); } catch { return false; } });
  console.log('足りない画像など', missing.length);
  const assetBad = [];
  await pool(missing, 8, async u => {
    const r = await fetch(OLD + u, { headers: UA }).catch(() => null);
    if (!r || !r.ok) { assetBad.push((r ? r.status : 'ERR') + ' ' + u); return; }
    const out = path.join(SITE, decodeURI(u));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  });
  if (assetBad.length) console.log('持ってこられなかったもの', assetBad.slice(0, 20));

  // 5) 社員カード・言語の一覧・サイトマップ・GA4 の住所をそろえて、点検
  run('migrate-gen-data.cjs', [SITE, path.join(__dirname, 'png-to-jpg.json')]);
  run('gen-sitemap.cjs', []);
  run('gen-lang-pages.cjs', []);
  run('ga-continuity.cjs', []);
  run('cta-2612.cjs', []);
  run('en-2612.cjs', []); // 英語・スペイン語のページ：まわりをその言語に・記事のヒーローの要約と CTA 上・中・下（2026-12-09） // 記事の CTA を上・中・下の3つにそろえる（WordPress から来た古い CTA を入れかえる）
  run('after-sync-zz-jugyoterrace-host.cjs', []); // 授業てらすの古い住所 jugyoterrace.nijin.co.jp を jugyoterrace.com に（2026-12-08 の引っ越し）
  fs.rmSync(tmp, { recursive: true, force: true });
  run('check-site.cjs', []);
})().catch(e => { console.error('止めました：', e.message); process.exit(1); });
