// 記事の「だれが見たか」（E-E-A-T）をそろえる（2026-12-17 校長「今の採用チームに入っている4人の名前は出していい」）。
//   node tools/author-2612.cjs            → 日本語の記事すべて
//   node tools/author-2612.cjs <スラッグ>  → その記事だけ（新しい記事を足したら、cta-2612 のあとに動かす）
// 何度動かしても同じ結果。やること：
//  1. 日本語の記事の書き手の行「執筆：NIJIN 採用チーム」に、監修の人（採用チーム4人のうち、記事の内容に近い経歴の人）とその人のインタビューへのリンクを足す
//  2. 構造化データ：会社の名前を「株式会社NIJIN」に直し、代表者・SNS（sameAs）を入れる。書き手のリンク先（404 だった /author/nijin_recruit/）を /staff/ に。
//     記事のページ（WebPage）に reviewedBy（監修の人）を入れる
const fs = require("fs"), path = require("path");
const SITE = path.join(__dirname, "..", "site");
const ORIGIN = "https://recruit.nijin.co.jp";

// 採用チーム4人（チーム表 2026-12-17）。経歴は本人のインタビューページから。
const PEOPLE = {
  juritarou: { nick: "じゅりたろう", name: "國吉樹里", page: "/interview-juritarou/", short: "元公立中学校教員",
    desc: "公立中学校の保健体育教員を7年務め、休職・退職を経てNIJINアカデミーのメタバース担任に。NIJINの採用チーム。" },
  kocchan: { nick: "こっちゃん", name: "田原口和華子", page: "/interview-kocchan/", short: "元小学校教員・日本人学校",
    desc: "元小学校教員。シンガポールの日本人学校などで教え、帰国後にNIJINアカデミーの担任に。NIJINの採用チーム。" },
  seren: { nick: "せれてぃー", name: "菊地世恋", page: "/interview-seren/", short: "元公立小学校教員・フリーランス教師",
    desc: "公立小学校の教員からフリーランス教師に。NIJINでメタバース担任と企業連携マネージャーを担う。NIJINの採用チーム。" },
  zono: { nick: "ぞの", name: "中村愛", page: "/interview-zono/", short: "NIJIN 採用・広報",
    desc: "ウェディングプランナー、マーケティング、海外での子育てとフリーランスを経て、NIJINで採用・広報と専任サポートを担う。NIJINの採用チーム。" },
};
// 記事の住所・題名の言葉で、経歴が近い人を選ぶ（上から順に見る。どれでもなければ ぞの）。
const RULES = [
  ["juritarou", /byou|kyushoku|kyuushoku|kyuusyoku|taishoku|yame|mental|utsu|seishin|kyuryo|kyuyo|kyuuyo|bonus|zangyou|shoukyuu|nenshu|nenkin|hoken|taiiku|kyouin-kyuryo|tsurai|burnout|病|休職|退職|給料|給与|ボーナス|年収|残業|昇給|辞め|疲れ|メンタル/],
  ["kocchan", /kaigai|nihonjin|overseas|holiday|wahori|idou|naiji|shougakkou|shogakko|syougakkou|saiyou-shiken|saiyo-shiken|bairitsu|shunin|shukan|koushin|menkyo|kanrishoku|kyoutou|kouchou|海外|日本人学校|ワーホリ|異動|内示|小学校|採用試験|倍率|主任|主幹|免許|管理職|教頭|校長/],
  ["seren", /kigyou|kaigyo|kaigyou|freelance|furiiransu|fukugyo|fukugyou|side-job|kyoshitsu|kyoushitsu|freeschool|juku|alternative|metaverse|online|zaitaku|kominkan|piano|dokuritsu|houkago|起業|開業|フリーランス|副業|教室|フリースクール|塾|オルタナティブ|メタバース|オンライン|在宅|独立/],
];
const pick = (slug, title) => { for (const [k, re] of RULES) if (re.test(slug) || re.test(title)) return k; return "zono"; };

const ORG = {
  name: "株式会社NIJIN", alternateName: "NIJIN", url: "https://nijin.co.jp/",
  founder: { "@type": "Person", name: "星野達郎", url: "https://nijin.co.jp/message/" },
  sameAs: ["https://www.youtube.com/@nijincompany", "https://x.com/nijin_education", "https://www.instagram.com/nijin.official/", "https://www.facebook.com/nijinlabo", "https://nijin.co.jp/"],
};

function fixGraph(graph, slug, who) {
  let changed = false;
  for (const n of graph) {
    const types = [].concat(n["@type"] || []);
    if (types.includes("Organization") && /NIJIN/.test(n.name || "")) {
      for (const [k, v] of Object.entries(ORG)) { if (k === "url") continue; if (JSON.stringify(n[k]) !== JSON.stringify(v)) { n[k] = v; changed = true; } }
    }
    if (types.includes("Person") && n.name === "NIJIN 採用チーム" && n.url !== ORIGIN + "/staff/") { n.url = ORIGIN + "/staff/"; n.description = "株式会社NIJINの採用チーム。元教員のメンバーが、先生のキャリアと教育の仕事について書いています。"; changed = true; }
    if (who && types.includes("WebPage")) {
      const p = PEOPLE[who];
      const rb = { "@type": "Person", name: p.name, alternateName: p.nick, url: ORIGIN + p.page, description: p.desc, worksFor: { "@type": "Organization", name: ORG.name, url: ORG.url } };
      if (JSON.stringify(n.reviewedBy) !== JSON.stringify(rb)) { n.reviewedBy = rb; changed = true; }
    }
  }
  return changed;
}

function run(file) {
  let h = fs.readFileSync(file, "utf8"); const before = h;
  const slug = path.relative(SITE, path.dirname(file)).replace(/\\/g, "/");
  const ja = /<html[^>]*lang="ja/.test(h);
  const isArticle = /"@type":"Article"/.test(h) || /"@type":\["Article"/.test(h);
  const title = (h.match(/<title>([^<]*)/) || [, ""])[1];
  const who = ja && isArticle && /<div class="meta">執筆：NIJIN 採用チーム/.test(h) && !/^interview-/.test(slug) ? pick(slug, title) : null;
  // 構造化データ
  h = h.replace(/(<script type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/g, (all, a, body, c) => {
    let j; try { j = JSON.parse(body); } catch { return all; }
    const graph = j["@graph"] || [j];
    return fixGraph(graph, slug, who) ? a + JSON.stringify(j) + c : all;
  });
  // 書き手の行
  if (who) {
    const p = PEOPLE[who];
    h = h.replace(/<div class="meta">執筆：NIJIN 採用チーム(?:／監修：.*?<\/a>[^／<]*)?／/, `<div class="meta">執筆：NIJIN 採用チーム／監修：<a href="${p.page}" class="nj-reviewer">${p.nick}（${p.name}）</a>・${p.short}／`);
  }
  if (h !== before) { fs.writeFileSync(file, h); return who || "org"; }
  return "";
}

const args = process.argv.slice(2);
const files = args.length ? args.map(s => path.join(SITE, s.replace(/^\/|\/$/g, ""), "index.html")) :
  (function walk(d, out = []) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/^(wp-content|images|assets)$/.test(f.name)) walk(p, out); } else if (f.name === "index.html") out.push(p); } return out; })(SITE);
const count = {};
for (const f of files) { if (!fs.existsSync(f)) { console.log("ない:", f); continue; } const r = run(f); if (r) count[r] = (count[r] || 0) + 1; }
console.log("直したページ", JSON.stringify(count));
