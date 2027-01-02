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
//   - 2027-01-02：**日本語の検索語は、これだけでは見つけられませんでした。** 日本語は言葉と言葉の間に
//     空白がないので、「公務員ボーナス支給日」はまるごと1語として扱われ、記事の題名
//     「公務員のボーナス2026冬は…いつ支給…」の中には、その並びそのままでは入っていません。
//     そのため「記事が無い」と判定され、すでにある記事と共食いする題材が候補に出ていました
//     （2026-12-30 の失敗：ボーナスの専用記事を書こうとしたが、/kyouin-fuyu-bonus/ がすでにあった）。
//     そこで、2文字ずつの並び（バイグラム）がどれだけ重なっているかでも見るようにしました。
//     重なりが SIMILAR_MIN 以上なら「にている記事がある」として候補から外します。外した検索語は
//     出力の「にている記事で外した」に、どの記事とどれだけ重なったかつきで出るので、目で確かめられます。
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

// 日本語の検索語で「にている記事」と見なす、2文字ずつの並びの重なりの割合（0〜1）。
// 0.6＝検索語の2文字の並びのうち6割が、その記事の題名・説明文・スラッグの中にある、という意味。
const SIMILAR_MIN = 0.6;
// 2文字ずつの並びがこれより少ない検索語は、判定を「あいまい」と書きます。
// 4つしかないと、1つ外れただけで関係ない記事と同点になってしまうためです。
const SHORT_QUERY_GRAMS = 6;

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

// 3b. 日本語むけ：2文字ずつの並び（バイグラム）の重なりで、にている記事を探す。
//     日本語は空白で区切れないので、上の findArticle は日本語の検索語をほとんど拾えません。
const bigrams = s => {
  const t = norm(s).replace(/[\s・、。？?！!｜|【】\[\]（）()]/g, '');
  const out = new Set();
  for (let i = 0; i + 2 <= t.length; i++) out.add(t.slice(i, i + 2));
  return out;
};
const pageGrams = new Map(), titleGrams = new Map();
const share = (q, g) => { let hit = 0; for (const b of q) if (g.has(b)) hit++; return hit / q.size; };
function findSimilar(query) {
  const q = bigrams(query);
  if (q.size < 2) return null;
  const hits = [];
  for (const p of pages) {
    if (!pageGrams.has(p.slug)) {
      pageGrams.set(p.slug, bigrams(p.haystack));
      titleGrams.set(p.slug, bigrams(p.title));
    }
    const score = share(q, pageGrams.get(p.slug));
    if (score < SIMILAR_MIN) continue;
    // どの記事の名前を出すかは、題名の重なりで決めます。説明文やスラッグまで入れて選ぶと、
    // たまたま同じ言葉を含むだけの別の記事が出てしまいます
    // （2027-01-02：「冬ボーナス」で /freeschool-kyuyo/ が出ていました）。
    const titleScore = share(q, titleGrams.get(p.slug));
    hits.push({ slug: p.slug, lang: p.lang, title: p.title, score, titleScore });
  }
  if (!hits.length) return null;
  hits.sort((a, b) => b.titleScore - a.titleScore || b.score - a.score);
  const best = hits[0];
  // 同じ点の記事がほかにもあるか。短い検索語は2文字の並びが少ないので、1つ外れただけで
  // 関係ない記事と同点になります（2027-01-02：「冬ボーナス」は2文字の並びが4つしかなく、
  // /kyouin-fuyu-bonus/ と /ibaraki-kyoin-tenshoku/ がどの数字でも同点でした）。
  // どちらか決めようがないので、順位をでっち上げずに「あいまい」と書いて、同点の記事を並べます。
  const tied = hits.filter(x => x.titleScore === best.titleScore && x.score === best.score);
  best.確か = q.size >= SHORT_QUERY_GRAMS && tied.length === 1;
  best.同点の記事 = tied.length > 1 ? tied.slice(0, 3).map(x => x.slug) : null;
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
  const sim = art ? null : findSimilar(q.query);
  return { ...q, 記事がある: !!art, いちばん近い記事: art ? `${art.slug}（${art.title.slice(0, 28)}）` : null,
    にている記事: sim ? `${sim.slug}（${sim.title.slice(0, 28)}）` : null,
    にている割合: sim ? Number(sim.score.toFixed(2)) : null,
    題名の重なり: sim ? Number(sim.titleScore.toFixed(2)) : null,
    判定: sim ? (sim.確か ? '確か' : 'あいまい（検索語が短く、同点の記事がある）') : null,
    同点の記事: sim ? sim.同点の記事 : null,
    応募につながりそう: onMission(q.query), もう書いた: done.has(norm(q.query)) };
});
const candidates = list
  .filter(x => !x.記事がある && !x.にている記事 && !x.もう書いた && x.impressions >= min)
  .sort((a, b) => b.impressions - a.impressions);
// にている記事があるので外したもの。共食いを避けた記録として、目で確かめられるように出します。
const similarSkipped = list
  .filter(x => !x.記事がある && x.にている記事 && !x.もう書いた && x.impressions >= min)
  .sort((a, b) => b.impressions - a.impressions);

const out = {
  date: new Date().toISOString().slice(0, 10),
  読んだ検索語: queries.length,
  ページ: pages.length,
  しきい値: { 表示回数: min },
  候補の数: candidates.length,
  にている記事で外した数: similarSkipped.length,
  候補: candidates.slice(0, n),
  にている記事で外した: similarSkipped.slice(0, n).map(x => ({
    query: x.query, impressions: x.impressions, position: x.position,
    にている記事: x.にている記事, にている割合: x.にている割合, 題名の重なり: x.題名の重なり,
    判定: x.判定, 同点の記事: x.同点の記事,
  })),
  応募につながりそうな候補: candidates.filter(x => x.応募につながりそう).slice(0, n),
};
if (all) out.全部 = list;
console.log(JSON.stringify(out, null, 2));
