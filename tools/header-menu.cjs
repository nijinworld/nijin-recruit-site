// 会社サイトと合わせた日本語のヘッダー。公開用コピーと確認用サーバーで同じ変換を使う。
const fs = require('node:fs');
const path = require('node:path');

const labels = new Map([
  ['放課後プロジェクトスクール', 'NIJINアカデミー放課後PJ'],
  ['先生キャリアコーチ｜教育のキャリアサービス転職支援サービス', '先生キャリアコーチ｜教員のキャリア転職支援サービス'],
  ['受賞アワード', '受賞・アワード'],
  ['企業・大学の方', '企業の方'],
]);

// 既存のリンク、応募計測パラメーター、言語メニューは保持する。
function syncMenu(menu) {
  const mobile = menu.startsWith('<ul class="c-spnav');
  const links = new Set(Array.from(menu.matchAll(/href="([^"]+)"/g), m => m[1]));
  function add(url, name, id) {
    if (links.has(url)) return '';
    links.add(url);
    const text = mobile ? name : '<span class="ttl">' + name + '</span>';
    return '\n\t<li class="menu-item menu-item-type-custom menu-item-object-custom menu-item-' + id +
      '"><a href="' + url + '">' + text + '</a></li>';
  }
  const items = /(<li class="[^"]*"><a [^>]*>(?:<span class="ttl">)?)([^<]+)((?:<\/span>)?<\/a><\/li>)/g;
  return menu.replace(items, (_, start, label, end) => {
    const name = labels.get(label) || label;
    const item = start + name + end;
    switch (name) {
      case '社内起業プログラム':
        return item + add('/training/', 'ビジネス研修プログラム', 'training');
      case '企業の方':
        return item + add('https://nijin.co.jp/university-cocreation/', '大学の方', 'university');
      case '学校の先生':
        return item + add('https://nijin.co.jp/parents/', '保護者の方', 'parents');
      default:
        return item;
    }
  });
}

function withHeaderMenu(html) {
  if (!/<html\b[^>]*\blang="ja(?:-[^"]+)?"/i.test(html)) return html;
  // PC、追従、スマホそれぞれの最後のサブメニューと言語選択までに限定。
  return html.replace(/<ul class="c-(?:spnav c-listMenu|gnav)">[\s\S]*?<\/ul>\s*<\/li>\s*<\/ul>/g, syncMenu);
}
module.exports = withHeaderMenu;

if (require.main === module) {
  const site = process.argv[2];
  if (!site) throw new Error('公開用の site ディレクトリを指定してください');
  for (const entry of fs.readdirSync(site, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
    const file = path.join(entry.parentPath, entry.name);
    const before = fs.readFileSync(file, 'utf8');
    const after = withHeaderMenu(before);
    if (after !== before) fs.writeFileSync(file, after);
  }
}
