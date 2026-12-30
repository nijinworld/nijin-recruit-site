// 新しい記事の題材を選ぶ道具（2026-12-30）。
//   node tools/new-pick.cjs <クエリの表.json> [--n 5] [--min 1000] [--all]
//
// せれてぃー「条件を変えてつねに10万UU目指し続けようよ」（2026-12-30）。目標は月10万UU。
// すでにある記事を直すだけでは目標の14%までしか届かないので、新しい記事も書きます（週に1本）。
//
// 選び方：
//   - サーチコンソールで「表示はされているのに、その言葉の記事がまだ無い」検索語を探します。
//     表示されている＝Google はこのサイトをその話題に関係があると見ている、ということです。
//     そこに専用の記事を置くと、順位もクリック率も上がりやすい。
//   - 検索語を空白で区切って、その言葉が全部そろって入っている記事（題名・説明文・スラッグ）を探します。
//     見つかれば「もう記事がある」。見つからなければ「まだ無い」＝候補。
//   - 表示回数の多い順。--min より少ない検索語は出しません（書いても拾える数が少ないため）。
//   - すでに書いた記録（tools/data/new/<日付>-<スラッグ>.json）に同じ検索語があれば出しません。
//
// 出力：JSON。each 候補に、その検索語・表示回数・順位・いちばん近い既存の記事・応募につながりそうか。
//
// 「応募につながりそうか」の見分け：検索語に「教員・教師・先生・学校・教育・保育・塾」などが
//   入っていれば本命（ねらい通りの人が来る）。入っていなければ、人は来るが応募はしにくい。
//   どちらを優先するかは、そのときの方針で決めます（2026-12-30 時点は UU 最優先）。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const LOG_DIR = path.join(__dirname, 'data', 'new');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); if (i < 0) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const n = Number(opt('--n', 5)), min = Number(opt('--min', 1000));
const all = args.includes('--all'); if (all) args.splice(args.indexOf('--all'), 1);
const [queriesFile] = args;
if (!queriesFile) { console.error('使い方：node tools/new-pick.cjs <クエリの表.json> [--n 5] [--min 1000] [--all]'); process.exit(2); }

const num = v => Number(String(v == null ? '' : v).replace(/[,%\s]/g, '')) || 0;
const norm = s => String(s == null ? '' : s).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

// 1. 検索語の表を読む
const j = JSON.parse(fs.readFileSync(queriesFile, 'utf8'));
const rows = Array.isArray(j) ? j : j.values;
const head = rows[0].map(h => norm(h));
const col = re => head.findIndex(h => re.test(h));
const cQ = col(/query|クエリ|キーワード|検索/), cClk = col(/click|クリック/), cImp = col(/impression|表示/), cPos = col(/position|順位/);
if (cQ < 0) { console.error('検索語の列が見つかりません（query / クエリ / キーワード）'); process.exit(2); }
const queries = rows.slice(1).filter(r => r && r[cQ]).map(r => ({
  query: String(r[cQ]).trim(),
  clicks: cClk >= 0 ? num(r[cClk]) : 0,
  impressions: cImp >= 0 ? num(r[cImp]) : 0,
  position: cPos >= 0 ? num(r[cPos]) : 0,
}));

// 2. 今あるページの題名・説明文・スラッグを集める（日本語・英語・スペイン語ぜんぶ）
const pages = [];
for (const slug of fs.readdirSync(ROOT, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)) {
  const f = path.join(ROOT, slug, 'index.html');
  if (!fs.existsSync(f)) continue;
  const h = fs.readFileSync(f, 'utf8');
  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const desc = (h.match(/<meta\s+name="description"\s+content="([^"]*)"/) || [])[1] || '';
  const lang = (h.match(/<html lang="([a-z]{2})"/) || [])[1] || '';
  pages.push({ slug, lang, title: title.trim(), haystack: norm(`${title} ${desc} ${slug.replace(/-/g, ' ')}`) });
}

// 3. その検索語の記事がもうあるか
//    検索語を空白で区切り、どの言葉も入っているページを探す。1語だけの検索語はその語で探す。
function findArticle(query) {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return null;
  let best = null;
  for (const p of pages) {
    if (!words.every(w => p.haystack.includes(w))) continue;
    // 題名に入っているほうが「専用の記事」に近い
    const inTitle = words.filter(w => norm(p.title).includes(w)).length;
    if (!best || inTitle > best.inTitle) best = { slug: p.slug, lang: p.lang, title: p.title, inTitle };
  }
  return best;
}

// 4. 応募につながりそうか
const ONMISSION = ['教員', '教師', '先生', '学校', '教育', '保育', '塾', 'フリースクール', '不登校', '生徒', '児童',
  'teacher', 'teaching', 'school', 'education', 'educator', 'maestro', 'docente', 'escuela', 'profesor'];
const onMission = q => ONMISSION.some(w => norm(q).includes(norm(w)));

// 5. もう書いた記録
const done = new Set();
if (fs.existsSync(LOG_DIR)) {
  for (const f of fs.readdirSync(LOG_DIR).filter(f => f.endsWith('.json'))) {
    try { const e = JSON.parse(fs.readFileSync(path.join(LOG_DIR, f), 'utf8')); if (e.query) done.add(norm(e.query)); } catch (_) {}
  }
}

const list = queries.map(q => {
  const art = findArticle(q.query);
  return { ...q, 記事がある: !!art, いちばん近い記事: art ? `${art.slug}（${art.title.slice(0, 28)}）` : null,
    応募につながりそう: onMission(q.query), もう書いた: done.has(norm(q.query)) };
});
const candidates = list
  .filter(x => !x.記事がある && !x.もう書いた && x.impressions >= min)
  .sort((a, b) => b.impressions - a.impressions);

const out = {
  date: new Date().toISOString().slice(0, 10),
  読んだ検索語: queries.length,
  ページ: pages.length,
  しきい値: { 表示回数: min },
  候補の数: candidates.length,
  候補: candidates.slice(0, n),
  応募につながりそうな候補: candidates.filter(x => x.応募につながりそう).slice(0, n),
};
if (all) out.全部 = list;
console.log(JSON.stringify(out, null, 2));
