// WordPress の API を読んでいたページの部品のために、同じ中身を静的な JSON にして置く。
//  - 社員インタビューの自動カード（/staff/）：site/data/staff/categories.json・posts.json
//  - 英語・スペイン語の「最新の記事」（カテゴリ 65・66）：site/data/category-posts/<番号>.json
const fs = require('fs'), path = require('path');
const [OUT, MAPFILE] = process.argv.slice(2);
const API = 'https://nijin.co.jp/recruit/wp-json/wp/v2/';
const UA = { 'user-agent': 'Mozilla/5.0 (NIJIN-recruit-sync)' };
const pngMap = JSON.parse(fs.readFileSync(MAPFILE, 'utf8'));
const toPath = u => { if (!u) return u; let p = String(u).replace(/^https:\/\/nijin\.co\.jp\/recruit\//, '/'); try { const d = decodeURI(p); if (pngMap[d]) p = pngMap[d]; } catch { } return p; };
const fixHtml = h => { h = String(h || '').split('https://nijin.co.jp/recruit/').join('/'); for (const [a, b] of Object.entries(pngMap)) if (h.includes(a)) h = h.split(a).join(b); return h; };
async function all(endpoint, params) {
  let rows = [];
  for (let page = 1; ; page++) {
    const q = new URLSearchParams({ ...params, per_page: '100', page: String(page) });
    const r = await fetch(API + endpoint + '?' + q, { headers: UA });
    if (r.status === 400) break;
    if (!r.ok) throw new Error(endpoint + ' ' + r.status);
    const a = await r.json(); rows = rows.concat(a);
    if (page >= Number(r.headers.get('x-wp-totalpages') || 1)) break;
  }
  return rows;
}
(async () => {
  fs.mkdirSync(path.join(OUT, 'data', 'staff'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'data', 'category-posts'), { recursive: true });
  const categories = await all('categories', { _fields: 'id,name,slug,parent' });
  fs.writeFileSync(path.join(OUT, 'data', 'staff', 'categories.json'), JSON.stringify(categories));
  const root = categories.find(c => c.slug === 'staff-interview');
  const ids = new Set([root.id]); let changed;
  do { changed = false; for (const c of categories) if (ids.has(c.parent) && !ids.has(c.id)) { ids.add(c.id); changed = true; } } while (changed);
  const posts = await all('posts', { status: 'publish', categories: [...ids].join(','), order: 'desc', orderby: 'date', _embed: 'wp:featuredmedia', _fields: 'id,status,date,link,title,content,categories,featured_media,_links,_embedded' });
  const slim = posts.map(p => {
    const m = p._embedded?.['wp:featuredmedia']?.[0];
    return {
      id: p.id, status: p.status, date: p.date, link: toPath(p.link), title: p.title, categories: p.categories,
      content: { rendered: fixHtml(p.content?.rendered), protected: !!p.content?.protected },
      _embedded: m ? { 'wp:featuredmedia': [{ source_url: toPath(m.source_url), media_details: { sizes: { large: m.media_details?.sizes?.large ? { source_url: toPath(m.media_details.sizes.large.source_url) } : undefined } } }] } : undefined,
    };
  });
  fs.writeFileSync(path.join(OUT, 'data', 'staff', 'posts.json'), JSON.stringify(slim));
  for (const cat of [65, 66]) {
    const rows = await all('posts', { categories: String(cat), _fields: 'id,link,title' });
    fs.writeFileSync(path.join(OUT, 'data', 'category-posts', cat + '.json'), JSON.stringify(rows.slice(0, 8).map(r => ({ id: r.id, link: toPath(r.link), title: r.title }))));
  }
  console.log('categories', categories.length, 'interview posts', posts.length);
})().catch(e => { console.error('STOP', e.message); process.exit(1); });
