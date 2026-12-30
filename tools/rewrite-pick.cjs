// 検索順位を見て、その日にリライトする記事を選ぶ道具（2026-12-08）。
//   node tools/rewrite-pick.cjs <ページの順位の表.json> [ページ×キーワードの表.json] [--b 2] [--c 2] [--skip スラッグ,スラッグ] [--all]
//   node tools/rewrite-pick.cjs <表.json> --ctr 4            ← 題名・説明文だけ直して、取りこぼしクリックを拾う
//   --lang ja,en,es   どの言語の記事を対象にするか（はじめから3つとも。ja だけにしたいときは --lang ja）
//   --target 3        --ctr のときの目標CTR（%）。表示回数 ×（目標CTR − 今のCTR）が大きい順に選ぶ
//
// 順位の分け方（Google サーチコンソールの「平均掲載順位」。小数は四捨五入）：
//   A … 1〜4位
//   B … 5〜20位   → リライトして A（4位以内）へ
//   C … 21位より下 → リライトして B（20位以内）へ
//
// 選び方：
//   - 日本語・英語・スペイン語の記事（日本語は応募の案内 nj-cta2612、英語とスペイン語は njg- が入っている記事）。
//     2026-12-30 まで日本語だけでした。英語・スペイン語のページは njg- なので道具から見えておらず、
//     11〜29位・表示回数が数千あるページが手つかずで残っていました（10万UU を目指すため対象に入れました）。
//   - インタビューの記事（interview-… と、下の INTERVIEW_SLUGS）は、本人の言葉なので選ばない。
//   - この30日のうちにリライトした記事（tools/data/rewrites/<日付>-<スラッグ>.json。1本＝1ファイル）と、--skip の記事（PR を出してまだマージされていない記事）は選ばない。
//   - 記事の中の「更新日」（ld+json の dateModified）がこの7日のうちの記事も選ばない。
//     記録ファイルを書かずにリライトされた記事（ほかの回がまとめて直した分など）も、これで対象から外れる。
//     ただし 2026-12-06・2026-12-07 は、WordPress から写した日なので「リライト」として数えない（--all で数は見られる）。
//   - 「表示回数 ÷ 順位」が大きい順（よく見られていて、上に近い記事ほど、上がったときの効き目が大きい）。
//
// 入れる表：Google スプレッドシートの「ページ」タブを、そのまま JSON（{"values":[[見出し…],[…]]} か [[…],[…]]）にしたもの。
//   見出しの名前で列を探すので、サーチコンソールの書き出し（上位のページ・クリック数・表示回数・CTR・掲載順位）でも、
//   Search Analytics for Sheets（page・clicks・impressions・ctr・position）でも読めます。
//   住所は https://recruit.nijin.co.jp/… でも、引っ越し前の https://nijin.co.jp/recruit/… でも読めます。
//   「#sec1」などのページ内の住所は、もとの記事にまとめます（順位は表示回数で重みをつけて平均）。
// 2つ目の表（ページ×キーワード）があれば、選んだ記事ごとに、表示回数の多いキーワードを10個出します。
//
// 出力：JSON（選んだ記事・A/B/C の数・前にリライトした記事の今の順位）。--all で、全部の記事の A/B/C を出します。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const LOG_DIR = path.join(__dirname, 'data', 'rewrites');
const COOLDOWN_DAYS = 30;      // 記録ファイルに残っているリライトから、何日あけるか
const RECENT_EDIT_DAYS = 7;    // 記事の「更新日」から、何日あけるか（記録が無いリライトも外すため）
const MIGRATION_DATES = ['2026-12-06', '2026-12-07'];  // WordPress から写した日（リライトではない）
const CTR_LOG_DIR = path.join(__dirname, 'data', 'ctr');   // 題名・説明文だけ直した記録（本文のリライトとは別に数える）
const CTR_COOLDOWN_DAYS = 14;  // 題名・説明文を直してから、次に直すまで何日あけるか
const CTR_MIN_IMPRESSIONS = 2000;  // 表示回数がこれ未満の記事は、題名を直しても拾える数が少ないので選ばない
// 2026-12-31：11位以下（検索結果の2ページ目）の記事は --ctr では選びません。
// 2ページ目はそもそも人が見に行かないので CTR が低いのは当たり前で、原因は題名ではなく順位です。
// 例：/pbb-deped/ は11位・CTR 0.08%。題名を直しても拾えません。先に順位を上げる側（--b/--c）の仕事です。
const CTR_MAX_POSITION = 10;

// 順位は高いのにクリックされない理由が「題名」ではなく「検索した人の目的と記事が合っていない」ページ。
// 題名を直しても拾えないので、--ctr では選びません。
// 調べ方：サーチコンソールのクエリ別を見て、表示回数の多いクエリがその記事の話題と違っていたら、ここに足す。
// 2026-12-30 時点：/kyouin-fuyu-bonus/ は表示 370,300 のうち約 170,000 が「公務員 ボーナス」「冬のボーナス いつ」など
//   教員と関係ない検索でした（同じ記事でも「教員 ボーナス 冬」では CTR 11.0%）。
// 2026-12-31 時点：/shumu-kyouyu-towa/ は表示 29,876・CTR 1.06%。「主務教諭とは」（表示252）では CTR 7.1%、
//   「主務教諭」（表示245）では 6.1% ですが、表示の大半は「令和8年度 東京都公立学校 主任教諭 選考 合格者 名簿」
//   （表示2,747・CTR 0.7%）「主任教諭選考 令和8年度」（表示2,311・CTR 1.4%）など、別の階級（主任教諭・主幹教諭）の
//   選考結果を探している検索でした。合格発表を探している人は、用語の解説記事を開きません。
const MISMATCH_SLUGS = new Set([
  'kyouin-fuyu-bonus',
  'shumu-kyouyu-towa',
]);

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); if (i < 0) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const nB = Number(opt('--b', 2)), nC = Number(opt('--c', 2));
const skip = new Set(String(opt('--skip', '')).split(',').map(s => s.trim()).filter(Boolean));
const ctrMode = args.includes('--ctr') ? true : false; if (ctrMode) args.splice(args.indexOf('--ctr'), 1);
const nCtr = Number(opt('--ctr-n', 4));
const targetCtr = Number(opt('--target', 3));
const langs = String(opt('--lang', 'ja,en,es')).split(',').map(s => s.trim()).filter(Boolean);
const all = args.includes('--all'); if (all) args.splice(args.indexOf('--all'), 1);
const [pagesFile, queriesFile] = args;
if (!pagesFile) { console.error('使い方：node tools/rewrite-pick.cjs <ページの順位の表.json> [ページ×キーワードの表.json] [--b 2] [--c 2] [--skip a,b]'); process.exit(2); }

function readTable(file) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = Array.isArray(j) ? j : j.values;
  const head = rows[0].map(h => String(h).trim().toLowerCase());
  const col = re => head.findIndex(h => re.test(h));
  return { rows: rows.slice(1), col };
}
const num = v => Number(String(v ?? '').replace(/[,%\s]/g, '')) || 0;
// 住所 → スラッグ（日本語のスラッグもそのまま）。サイトの外の住所は null。
function slugOf(url) {
  let u = String(url).trim();
  const m = u.match(/^https?:\/\/(?:recruit\.nijin\.co\.jp|(?:www\.)?nijin\.co\.jp\/recruit)(\/[^#?]*)?/);
  if (!m) return null;
  let p = m[1] || '/';
  try { p = decodeURIComponent(p); } catch { /* そのまま */ }
  return p.replace(/^\/+|\/+$/g, '');
}

// 1. ページの表を、記事ごとにまとめる
const P = readTable(pagesFile);
const cPage = P.col(/page|ページ|url/), cClk = P.col(/click|クリック/), cImp = P.col(/impression|表示回数/), cPos = P.col(/position|順位/);
if ([cPage, cImp, cPos].some(i => i < 0)) { console.error('列が見つかりません（ページ・表示回数・掲載順位が要ります）：', P.col.toString()); process.exit(2); }
const pages = new Map();
for (const r of P.rows) {
  const slug = slugOf(r[cPage]);
  if (slug === null) continue;
  const imp = num(r[cImp]), pos = num(r[cPos]), clk = cClk >= 0 ? num(r[cClk]) : 0;
  if (!imp || !pos) continue;
  const p = pages.get(slug) || { slug, clicks: 0, impressions: 0, posSum: 0 };
  p.clicks += clk; p.impressions += imp; p.posSum += pos * imp;
  pages.set(slug, p);
}

// 2. 日本語の記事かどうか・最近リライトしたか
const log = fs.existsSync(LOG_DIR) ? fs.readdirSync(LOG_DIR).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(LOG_DIR, f), 'utf8'))) : [];
const today = new Date();
const recent = new Set(log.filter(e => (today - new Date(e.date)) / 864e5 < COOLDOWN_DAYS).map(e => e.slug));
function readArticle(slug) {
  if (!slug || /^(category|tag|page|en|es|wp-content|images|assets|data)(\/|$)/.test(slug) || slug.includes('/')) return null;
  const f = path.join(ROOT, slug, 'index.html');
  if (!fs.existsSync(f)) return null;
  const h = fs.readFileSync(f, 'utf8');
  const lm = h.match(/<html lang="([a-z]{2})"/);
  const lang = lm ? lm[1] : null;
  if (!lang || !langs.includes(lang)) return null;
  // 記事かどうかの見分け：日本語は nj-cta2612（cta-2612.cjs が入れる）、英語・スペイン語は njg-（en-2612.cjs が入れる）
  const isArticle = lang === 'ja' ? h.includes('nj-cta2612:top:start') : h.includes('njg-');
  if (!isArticle) return null;
  const m = h.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/);
  return { modified: m ? m[1] : null, lang };
}
// 記事の「更新日」がこの7日のうちか（＝ごく最近リライトされたか）。写した日（MIGRATION_DATES）は数えない。
function editedRecently(modified) {
  if (!modified || MIGRATION_DATES.includes(modified)) return false;
  return (today - new Date(modified + 'T00:00:00+09:00')) / 864e5 < RECENT_EDIT_DAYS;
}
const group = pos => { const r = Math.round(pos); return r <= 4 ? 'A' : r <= 20 ? 'B' : 'C'; };

const list = [];
for (const p of pages.values()) {
  const art = readArticle(p.slug);
  if (!art) continue;
  const position = Math.round(p.posSum / p.impressions * 10) / 10;
  const ctr = p.impressions ? Math.round(p.clicks / p.impressions * 10000) / 100 : 0;
  // 取りこぼしクリック＝表示回数 ×（目標CTR − 今のCTR）。「あと何クリック拾えるか」の見積もり。
  const headroom = Math.max(0, Math.round(p.impressions * (targetCtr - ctr) / 100));
  list.push({ slug: p.slug, lang: art.lang, group: group(position), position, impressions: p.impressions, clicks: p.clicks, ctr, headroom, modified: art.modified, url: `https://recruit.nijin.co.jp/${p.slug}/` });
}
const counts = { A: 0, B: 0, C: 0 };
for (const x of list) counts[x.group]++;

// インタビューの記事のうち、住所が interview- で始まらないもの（2026-12-26 に見つけたぶん）。
// 本人の言葉なのでリライトしない。新しくインタビューの記事を足したら、ここにも足してください。
const INTERVIEW_SLUGS = new Set([
  "nike",              // 元教員のリモート勤務｜…メタバース担任のにけさん
  "internship-maho",   // 渡邊真帆｜教育インターンで見た不登校の子の輝き
  "volunteer-micchi",  // みっちー先生インタビュー
  "volunteer-koji",    // …コージーさんが語る言葉の力
  "jugyo-terrace-fan", // 横山竜也さん（ファン先生）
  "note-2",            // NIJIN CROSS TALK｜ママ先生が語るニジアカという働き方
]);
const isInterview = slug => /^interview-/.test(slug) || INTERVIEW_SLUGS.has(slug);

// 題名・説明文だけ直した記録（本文のリライトとは別の引き出し）
const ctrLog = fs.existsSync(CTR_LOG_DIR)
  ? fs.readdirSync(CTR_LOG_DIR).filter(f => f.endsWith('.json'))
      .map(f => ({ date: f.slice(0, 10), slug: f.slice(11, -5) }))
  : [];
const ctrRecent = new Set(ctrLog.filter(e => (today - new Date(e.date)) / 864e5 < CTR_COOLDOWN_DAYS).map(e => e.slug));
const usable = x => !isInterview(x.slug) && !recent.has(x.slug) && !skip.has(x.slug) && !editedRecently(x.modified);
const score = x => x.impressions / x.position;
const pick = (g, n) => list.filter(x => x.group === g && usable(x)).sort((a, b) => score(b) - score(a)).slice(0, n)
  .map(x => ({ ...x, goal: g === 'B' ? 'A（4位以内）' : 'B（20位以内）' }));
// --ctr：題名と説明文だけを直して、取りこぼしクリックを拾う。本文は変えないので、
// 本文のリライトのお休み期間（30日）とは別に数える（CTR_COOLDOWN_DAYS）。
const ctrUsable = x => !isInterview(x.slug) && !skip.has(x.slug) && !ctrRecent.has(x.slug)
  && !MISMATCH_SLUGS.has(x.slug) && x.impressions >= CTR_MIN_IMPRESSIONS && x.ctr < targetCtr
  && x.position > 0 && x.position <= CTR_MAX_POSITION;
const pickCtr = n => list.filter(ctrUsable).sort((a, b) => b.headroom - a.headroom).slice(0, n)
  .map(x => ({ ...x, goal: `CTR ${targetCtr}%（いま ${x.ctr}%）`, work: '題名と説明文だけ' }));

const picked = ctrMode ? pickCtr(nCtr) : [...pick('B', nB), ...pick('C', nC)];

// 3. 選んだ記事のキーワード
if (queriesFile) {
  const Q = readTable(queriesFile);
  const qPage = Q.col(/page|ページ|url/), qQuery = Q.col(/query|クエリ|キーワード/), qImp = Q.col(/impression|表示回数/), qPos = Q.col(/position|順位/), qClk = Q.col(/click|クリック/);
  for (const x of picked) {
    x.queries = Q.rows.filter(r => slugOf(r[qPage]) === x.slug)
      .map(r => ({ query: r[qQuery], impressions: num(r[qImp]), position: num(r[qPos]), clicks: qClk >= 0 ? num(r[qClk]) : 0 }))
      .sort((a, b) => b.impressions - a.impressions).slice(0, 10);
  }
}

// 4. 前にリライトした記事の、そのときの順位と今の順位（効き目を見る）
const bySlug = new Map(list.map(x => [x.slug, x]));
const results = log.map(e => { const now = bySlug.get(e.slug); return { slug: e.slug, date: e.date, before: `${e.group} ${e.position}位`, now: now ? `${now.group} ${now.position}位` : '表にない', goal: e.goal, reached: now ? (e.group === 'B' ? now.group === 'A' : now.group !== 'C') : false }; })
  .sort((a, b) => a.date < b.date ? 1 : -1);

const skippedByEdit = list.filter(x => editedRecently(x.modified) && !recent.has(x.slug)).map(x => `${x.slug}（更新日 ${x.modified}）`);
const byLang = {};
for (const x of list) byLang[x.lang] = (byLang[x.lang] || 0) + 1;
const headroomTotal = list.filter(x => !MISMATCH_SLUGS.has(x.slug) && x.impressions >= CTR_MIN_IMPRESSIONS
    && x.position > 0 && x.position <= CTR_MAX_POSITION)
  .reduce((a, x) => a + x.headroom, 0);
const out = { date: today.toISOString().slice(0, 10), mode: ctrMode ? 'ctr' : 'rank', counts, byLang,
  headroomTotal, targetCtr, picked, results, skippedByEdit };
if (all) out.all = list.sort((a, b) => a.position - b.position);
console.log(JSON.stringify(out, null, 2));
