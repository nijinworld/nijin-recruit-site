// 英語・スペイン語のページを、その言語のサイトとして整える道具（2026-12-09 校長）。
//   node tools/en-2612.cjs            … <html lang="en|es"> の全部のページを直す（何度動かしても同じ結果になる）
//   node tools/en-2612.cjs <スラッグ>  … そのページだけ（新しい英語・スペイン語の記事を足したときに使う）
//
// 校長の言葉（2026-12-09）：
//   「英語記事のヒーロービューが全然ダメ。ちゃんといい記事を真似て」
//   「日本語とかもなんかある、下の方。英語なのに」
//   「表が多いけど図解が少ない。もっと図解」
//   「CTA も上部・中部・下部にちゃんと設置して、NIJINアカデミーでやりたいな、NIJINで働きたいなと思ってもらえる記事に」
//
// することは2つ：
//  1. まわり（全ページ）：上のメニュー・スマホのメニュー・横の列・記事の下の帯・フッター・パンくず・シェア・日付を、その言語に。
//  2. 記事（投稿）だけ：
//     - ヒーローに一文の要約（meta description）と、書き手・出典・読む時間の行を足す（見た目は assets/nj-en-2612.css）。
//     - CTA を上・中・下の3つに（<!-- nj-cta2612e:位置:start --> 〜 :end --> で囲む）。
//         上 ：英語＝NIJINアカデミーの先生（リモート・14の国と地域の立ち上げチーム）／スペイン語＝Director de País。見出し4案×写真3案（assets/nj-cta-2612.js）
//         中 ：先生たちのインタビュー3人（英語・スペイン語のインタビューへ）。前の njg-mid の場所に入れる。
//         下 ：株式会社NIJIN「教育問題を仕組みから解決する」＋その記事の国の Country Head。前の njg-cta の場所に入れる（見出しの id は残し、目次の文字だけ変える）。
//     - 記事の国（njg-mid・njg-cta のリンクから読む）の立ち上げチーム・Country Head のページへのリンクを CTA に入れる。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site');
const APPLY = 'https://studio.nijin.app/recruit/apply';
const HEAD = `<!--nje-l--><link rel="stylesheet" href="/assets/nj-cta-2612.css?v=1"><link rel="stylesheet" href="/assets/nj-en-2612.css?v=3"><script defer src="/assets/nj-cta-2612.js?v=6"></script><!--/nje-l-->`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unent = s => String(s).replace(/&#0?39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&#8217;/g, '’').replace(/&#8211;/g, '–').replace(/&#8212;/g, '—').replace(/&amp;/g, '&');

// ---- 国（スラッグの一部 → 表示名・立ち上げチームのページの有無） ----
const TEAM = new Set(['us', 'uk', 'europe', 'canada', 'australia', 'new-zealand', 'kenya', 'india', 'philippines', 'saudi-arabia', 'turkiye', 'poland', 'france', 'netherlands']);
const NAME = { us: 'the US', uk: 'the UK', europe: 'Europe', canada: 'Canada', australia: 'Australia', 'new-zealand': 'New Zealand', kenya: 'Kenya', india: 'India', philippines: 'the Philippines', 'saudi-arabia': 'Saudi Arabia', turkiye: 'Türkiye', poland: 'Poland', france: 'France', netherlands: 'the Netherlands', bangladesh: 'Bangladesh', indonesia: 'Indonesia', ireland: 'Ireland', malaysia: 'Malaysia', nigeria: 'Nigeria', pakistan: 'Pakistan', singapore: 'Singapore', 'south-africa': 'South Africa', thailand: 'Thailand', vietnam: 'Vietnam',
  argentina: 'Argentina', colombia: 'Colombia', espana: 'España', mexico: 'México' };
const SHORT = { us: 'US', uk: 'UK', 'new-zealand': 'New Zealand', philippines: 'Philippines', 'saudi-arabia': 'Saudi Arabia', 'south-africa': 'South Africa', netherlands: 'Netherlands' };
const short = c => SHORT[c] || (NAME[c] || '').replace(/^the /, '');
const exists = rel => fs.existsSync(path.join(ROOT, rel, 'index.html'));

// ---- 先生のインタビュー（日本語の CTA と同じ人。英語・スペイン語のインタビューがある人だけ） ----
const PEOPLE = {
  en: [
    { slug: 'interview-haiji', nick: 'Haiji', name: 'Mami Matsumoto', img: '/images/2026-12/haiji-avatar.jpg', before: '8 years as a public school teacher in Japan', now: 'Metaverse homeroom teacher, campus lead and PR', quote: 'My own challenges lead to children’s happiness.' },
    { slug: 'interview-issa', nick: 'Issa', name: 'Takashi Isa', img: '/wp-content/uploads/2026/05/採用HP-職種-17-150x150.jpg', before: 'Working at a private company', now: 'Homeroom teacher of two classes, alongside his company job', quote: 'Business and education together. I grow in both.' },
    { slug: 'interview-kobaharu', nick: 'Kobaharu', name: 'Haruka Kobayashi', img: '/wp-content/uploads/2026/05/採用HP-職種-5-300x169.jpg', before: 'High school, junior high and English school teacher', now: 'Raising three children, teaching from home', quote: 'Raising three kids, and still there for every child.' },
  ],
  es: [
    { slug: 'interview-haiji', nick: 'Haiji', name: 'Mami Matsumoto', img: '/images/2026-12/haiji-avatar.jpg', before: '8 años como docente en escuelas públicas de Japón', now: 'Tutora en el metaverso, responsable de campus y comunicación', quote: 'Mis propios retos llevan a la felicidad de los niños.' },
    { slug: 'interview-issa', nick: 'Issa', name: 'Takashi Isa', img: '/wp-content/uploads/2026/05/採用HP-職種-17-150x150.jpg', before: 'Trabajaba en una empresa privada', now: 'Tutor de dos clases, sin dejar su empresa', quote: 'Empresa y educación a la vez: crezco en las dos.' },
    { slug: 'interview-kobaharu', nick: 'Kobaharu', name: 'Haruka Kobayashi', img: '/wp-content/uploads/2026/05/採用HP-職種-5-300x169.jpg', before: 'Docente de bachillerato, secundaria e inglés', now: 'Cría a tres hijos y enseña desde casa', quote: 'Tres hijos, y aun así presente para cada niño.' },
  ],
};

// ---- 文言 ----
const T = {
  en: {
    home: 'Home', share: 'Share this article', copied: 'Link copied!', published: 'Published', updated: 'Updated', close: 'Close', menu: 'Menu', closeMenu: 'Close menu',
    siteName: 'NIJIN Careers', langLabel: 'English',
    byTeam: 'NIJIN Careers editorial team', byNote: 'An education company from Japan', checked: 'Official sources checked', read: n => `${n} min read`,
    date: d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
    tocBottom: 'Work with NIJIN',
    attrs: [['title="Facebookでシェア"', 'title="Share on Facebook"'], ['title="X(Twitter)でシェア"', 'title="Share on X"'], ['title="URLをコピーする"', 'title="Copy link"'], ['aria-label="ページトップボタン"', 'aria-label="Back to top"'], ['aria-label="検索を実行する"', 'aria-label="Search"'], ['aria-label="検索ワード"', 'aria-label="Search words"'], ['placeholder="検索"', 'placeholder="Search"']],
  },
  es: {
    home: 'Inicio', share: 'Comparte este artículo', copied: '¡Enlace copiado!', published: 'Publicado', updated: 'Actualizado', close: 'Cerrar', menu: 'Menú', closeMenu: 'Cerrar menú',
    siteName: 'Empleo en NIJIN', langLabel: 'Español',
    byTeam: 'Equipo editorial de NIJIN', byNote: 'Una empresa educativa de Japón', checked: 'Fuentes oficiales verificadas', read: n => `${n} min de lectura`,
    date: d => new Date(d + 'T00:00:00Z').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
    tocBottom: 'Trabaja con NIJIN',
    attrs: [['title="Facebookでシェア"', 'title="Compartir en Facebook"'], ['title="X(Twitter)でシェア"', 'title="Compartir en X"'], ['title="URLをコピーする"', 'title="Copiar enlace"'], ['aria-label="ページトップボタン"', 'aria-label="Volver arriba"'], ['aria-label="検索を実行する"', 'aria-label="Buscar"'], ['aria-label="検索ワード"', 'aria-label="Palabras de búsqueda"'], ['placeholder="検索"', 'placeholder="Buscar"']],
  },
};
const applyUrl = (lang, slug, medium, content, job) => `${APPLY}?lang=${lang}${job ? `&amp;job=${job}` : ''}&amp;utm_source=recruit&amp;utm_medium=${medium}&amp;utm_campaign=cta2612&amp;utm_content=${encodeURIComponent(content)}&amp;article_id=${encodeURIComponent(slug)}`;

// ---- CTA ----
function topBlock(lang, slug, c) {
  if (lang === 'en') {
    const team = c && TEAM.has(c) ? `<span class="nj26-local">Based in ${esc(NAME[c])}? <a href="/nijin-academy-${c}/">Meet the NIJIN Academy ${esc(short(c))} founding team →</a></span>` : '';
    return `<!-- nj-cta2612e:top:start --><aside class="nj26 nj26-top" data-nj26="top" data-slug="${esc(slug)}" aria-label="Teach at NIJIN Academy">
<img class="nj26-photo" src="/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg" alt="A live class on the NIJIN Academy metaverse campus" width="768" height="576" loading="lazy">
<div class="nj26-main"><p class="nj26-eyebrow">NIJIN Academy · Now hiring teachers</p>
<p class="nj26-h" data-nj26-h>Teach the children school didn’t fit. From home.</p>
<p class="nj26-t" data-nj26-t>NIJIN Academy is an alternative school from Japan with a metaverse campus. We are forming founding teacher teams in 14 countries and regions.</p>
<ul class="nj26-chips"><li>Remote</li><li>Small live online classes</li><li>Founding team</li><li>Dual-career OK</li></ul>
<div class="nj26-btns"><a class="nj26-btn" data-nj26-apply href="${applyUrl('en', slug, 'article_top', `${slug}|top-A`, 'overseas-team-teacher')}">Apply to teach at NIJIN Academy</a><a class="nj26-sub" href="/nijin-academy-remote-teacher/">See the teacher role →</a></div>
<p class="nj26-note">The English form takes about 10 to 15 minutes. Pay, hours and contract are discussed in the interview.</p>${team}</div>
</aside><!-- nj-cta2612e:top:end -->`;
  }
  const page = c && exists(`nijin-academy-${c}-director-de-pais`) ? `/nijin-academy-${c}-director-de-pais/` : '/nijin-academy-director-de-pais/';
  return `<!-- nj-cta2612e:top:start --><aside class="nj26 nj26-top" data-nj26="top" data-slug="${esc(slug)}" aria-label="Dirige NIJIN Academy en tu país">
<img class="nj26-photo" src="/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg" alt="Una clase en el campus del metaverso de NIJIN Academy" width="768" height="576" loading="lazy">
<div class="nj26-main"><p class="nj26-eyebrow">NIJIN Academy · Buscamos Director/a de País</p>
<p class="nj26-h" data-nj26-h>Funda NIJIN Academy en tu país.</p>
<p class="nj26-t" data-nj26-t>Una escuela alternativa de Japón con campus en el metaverso. Buscamos a la persona que la dirija como responsable de negocio y directora. No hace falta haber sido docente.</p>
<ul class="nj26-chips"><li>No es una franquicia</li><li>20 % de las acciones</li><li>10 % de los ingresos (guía)</li><li>Sin experiencia docente</li></ul>
<div class="nj26-btns"><a class="nj26-btn" data-nj26-apply href="${applyUrl('es', slug, 'article_top', `${slug}|top-A`, 'nijin-academy-country-head')}">Postúlate como Director/a de País</a><a class="nj26-sub" href="${page}">Conoce el puesto →</a></div>
<p class="nj26-note">El formulario se completa en unos 10 a 15 minutos.</p></div>
</aside><!-- nj-cta2612e:top:end -->`;
}

function midBlock(lang, slug) {
  const ppl = PEOPLE[lang].filter(p => p.slug !== slug).slice(0, 3);
  const base = lang === 'en' ? '/en/' : '/es/';
  const cards = ppl.map(p => `<li class="nj26-card"><a href="${base}${p.slug}/" data-nj26-iv="${p.slug}"><img src="${esc(p.img)}" alt="${esc(p.nick)} (${esc(p.name)})" width="72" height="72" loading="lazy"><span class="nj26-card-b"><span class="nj26-card-q">“${esc(p.quote)}”</span><span class="nj26-card-n">${esc(p.nick)}<small>${esc(p.name)}</small></span><span class="nj26-card-m">${lang === 'en' ? 'Before' : 'Antes'}: ${esc(p.before)}<br>${lang === 'en' ? 'Now' : 'Ahora'}: ${esc(p.now)}</span><span class="nj26-card-l">${lang === 'en' ? 'Read the interview →' : 'Leer la entrevista →'}</span></span></a></li>`).join('');
  if (lang === 'en') return `<!-- nj-cta2612e:mid:start --><aside class="nj26 nj26-mid" data-nj26="mid" data-slug="${esc(slug)}" aria-label="Teachers at NIJIN Academy">
<p class="nj26-eyebrow">Teachers’ next step</p>
<p class="nj26-h">They left the classroom. Now they teach at NIJIN Academy.</p>
<ul class="nj26-cards">${cards}</ul>
<div class="nj26-btns"><a class="nj26-btn nj26-btn-o" href="${applyUrl('en', slug, 'article_middle', `${slug}|mid`, 'overseas-team-teacher')}">Apply to teach like them</a><a class="nj26-sub" href="/en/staff/">More staff stories →</a></div>
</aside><!-- nj-cta2612e:mid:end -->`;
  return `<!-- nj-cta2612e:mid:start --><aside class="nj26 nj26-mid" data-nj26="mid" data-slug="${esc(slug)}" aria-label="Docentes de NIJIN Academy">
<p class="nj26-eyebrow">El siguiente paso de unos docentes</p>
<p class="nj26-h">Dejaron el aula tradicional. Hoy enseñan en NIJIN Academy.</p>
<ul class="nj26-cards">${cards}</ul>
<div class="nj26-btns"><a class="nj26-btn nj26-btn-o" href="${applyUrl('es', slug, 'article_middle', `${slug}|mid`, 'nijin-academy-country-head')}">Quiero construir algo así</a><a class="nj26-sub" href="/es/staff/">Más entrevistas →</a></div>
</aside><!-- nj-cta2612e:mid:end -->`;
}

function bottomBlock(lang, slug, c, hid) {
  const idAttr = hid ? ` id="${esc(hid)}"` : '';
  if (lang === 'en') {
    const ch = c && exists(`nijin-academy-${c}-country-head`) ? `/nijin-academy-${c}-country-head/` : '/nijin-academy-country-head/';
    const chText = c && exists(`nijin-academy-${c}-country-head`) ? `Lead NIJIN Academy ${esc(short(c))} as Country Head →` : 'Lead NIJIN Academy in your country →';
    return `<!-- nj-cta2612e:bottom:start --><aside class="nj26 nj26-bottom" data-nj26="bottom" data-slug="${esc(slug)}" data-hid="${esc(hid || '')}" aria-label="Careers at NIJIN">
<p class="nj26-eyebrow">NIJIN Inc. · Careers</p>
<h2 class="nj26-h"${idAttr}>We solve education’s problems by building systems.</h2>
<p class="nj26-t">Children who stop going to school, unequal access, teachers who burn out. NIJIN is an education company from Japan that tackles what schools alone cannot, by building new systems instead of blaming people. Now we are taking NIJIN Academy abroad.</p>
<ul class="nj26-points"><li><b>Built in Japan</b>1,000+ children have joined NIJIN Academy since 2023, online and in 60+ classrooms.</li><li><b>From anywhere</b>A metaverse campus and live online classes, so you can work from your own country.</li><li><b>Lead, not only teach</b>Country Heads hold 20% of the local company and earn 10% of revenue as a guide.</li></ul>
<div class="nj26-btns"><a class="nj26-btn" href="${applyUrl('en', slug, 'article_bottom', `${slug}|bottom`, '')}">Apply to join NIJIN</a><a class="nj26-sub" href="/en/">See all open roles →</a></div>
<span class="nj26-local"><a href="${ch}">${chText}</a></span>
</aside><!-- nj-cta2612e:bottom:end -->`;
  }
  const ch = c && exists(`nijin-academy-${c}-director-de-pais`) ? `/nijin-academy-${c}-director-de-pais/` : '/nijin-academy-director-de-pais/';
  const chText = c && exists(`nijin-academy-${c}-director-de-pais`) ? `Dirige NIJIN Academy ${esc(NAME[c])} →` : 'Dirige NIJIN Academy en tu país →';
  return `<!-- nj-cta2612e:bottom:start --><aside class="nj26 nj26-bottom" data-nj26="bottom" data-slug="${esc(slug)}" data-hid="${esc(hid || '')}" aria-label="Trabaja con NIJIN">
<p class="nj26-eyebrow">NIJIN Inc. · Empleo</p>
<h2 class="nj26-h"${idAttr}>Resolvemos los problemas de la educación con sistemas.</h2>
<p class="nj26-t">Niños que dejan de ir a la escuela, desigualdad de acceso, docentes agotados. NIJIN es una empresa educativa de Japón que aborda lo que la escuela sola no puede resolver, creando sistemas en lugar de culpar a las personas. Ahora llevamos NIJIN Academy a otros países.</p>
<ul class="nj26-points"><li><b>Probado en Japón</b>Más de 1.000 niños y niñas desde 2023, en línea y en más de 60 aulas.</li><li><b>Desde cualquier lugar</b>Campus en el metaverso y clases en vivo en línea.</li><li><b>Dirigir, no solo enseñar</b>Quien dirige el país tiene el 20 % de la empresa local y, como guía, el 10 % de los ingresos.</li></ul>
<div class="nj26-btns"><a class="nj26-btn" href="${applyUrl('es', slug, 'article_bottom', `${slug}|bottom`, 'nijin-academy-country-head')}">Postúlate en NIJIN</a><a class="nj26-sub" href="/es/">Ver los puestos →</a></div>
<span class="nj26-local"><a href="${ch}">${chText}</a></span>
</aside><!-- nj-cta2612e:bottom:end -->`;
}

// ---- まわり（メニュー・横の列・フッター） ----
const li = (href, label, sub) => sub
  ? `<li class="menu-item menu-item-has-children"><a href="${href}"><span class="ttl">${label}</span></a>\n<ul class="sub-menu">\n${sub.map(([h, l]) => `<li class="menu-item"><a href="${h}"><span class="ttl">${l}</span></a></li>`).join('\n')}\n</ul>\n</li>`
  : `<li class="menu-item"><a href="${href}"><span class="ttl">${label}</span></a></li>`;
const globe = label => `<span style="display:inline-flex;align-items:center;gap:7px;padding:9px 14px 9px 12px;border:1.5px solid #f32e35;border-radius:999px;background:#fff;color:#f32e35;font-weight:700;font-size:13px;line-height:1;letter-spacing:.02em;white-space:nowrap"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/></svg>${label}<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg></span>`;
const LANGS = [['/en/', 'English'], ['/es/', 'Español'], ['/', '日本語']];
const TEAMS = [...TEAM].map(c => [`/nijin-academy-${c}/`, short(c) || NAME[c]]);
const ES_CH = ['argentina', 'colombia', 'espana', 'mexico'].map(c => [`/nijin-academy-${c}-director-de-pais/`, NAME[c]]);
function menuItems(lang) {
  if (lang === 'en') return [
    li('/en/', 'Careers at NIJIN', [['/en/', 'Careers at NIJIN'], ['/en/staff/', 'Staff stories'], ['https://nijin.co.jp/company/', 'About NIJIN Inc. (Japanese)']]),
    li('/nijin-academy-remote-teacher/', 'Teach remotely', [['/nijin-academy-remote-teacher/', 'Remote teacher'], ['/nijin-academy-remote-dual-career-teacher/', 'Dual-career teacher'], ['/nijin-academy-remote-business-team/', 'Business team']]),
    li('/nijin-academy-country-head/', 'Country Head'),
    li('/nijin-academy-remote-teacher/', 'Founding teams', TEAMS),
    li('/category/en-column/', 'Articles'),
  ];
  return [
    li('/es/', 'Trabaja con NIJIN', [['/es/', 'Trabaja con NIJIN'], ['/es/staff/', 'Entrevistas al equipo']]),
    li('/nijin-academy-director-de-pais/', 'Director/a de País', [['/nijin-academy-director-de-pais/', 'Todos los países'], ...ES_CH]),
    li('/category/es-columna/', 'Artículos'),
  ];
}
function gnav(lang) {
  const entry = `<li class="nijin-header-entry menu-item"><a href="${APPLY}?lang=${lang}&amp;utm_source=recruit&amp;utm_medium=header&amp;utm_campaign=global_header_${lang}&amp;utm_content=header"><span class="ttl">${lang === 'en' ? 'Apply' : 'Postúlate'}</span></a></li>`;
  const sw = `<li class="menu-item menu-item-has-children"><a href="#"><span class="ttl">${globe(T[lang].langLabel)}</span></a>\n<ul class="sub-menu">\n${LANGS.map(([h, l]) => `<li class="menu-item"><a href="${h}"><span class="ttl">${l}</span></a></li>`).join('\n')}\n</ul>\n</li>`;
  return `<ul class="c-gnav">\n${menuItems(lang).join('\n')}\n${entry}\n${sw}\n</ul>`;
}
function spnav(lang) {
  const entry = li(`${APPLY}?lang=${lang}&amp;utm_source=recruit&amp;utm_medium=spmenu&amp;utm_campaign=global_header_${lang}&amp;utm_content=spmenu`, lang === 'en' ? 'Apply' : 'Postúlate');
  return `<ul class="c-spnav c-listMenu">\n${menuItems(lang).join('\n')}\n${entry}\n${li('#', T[lang].langLabel, LANGS)}\n</ul>`;
}

// 一覧（最新の記事）：記事の公開日から
let LATEST = null;
function latest(lang) {
  if (!LATEST) {
    LATEST = { en: [], es: [] };
    for (const d of fs.readdirSync(ROOT)) {
      const f = path.join(ROOT, d, 'index.html'); if (!fs.existsSync(f)) continue;
      const h = fs.readFileSync(f, 'utf8');
      const m = h.slice(0, 400).match(/<html[^>]*lang="(en|es)/); if (!m || !h.includes('post_type":"post"')) continue;
      const t = (h.match(/<h1 class="c-postTitle__ttl">([^<]*)<\/h1>/) || [])[1]; if (!t) continue;
      const dt = (h.match(/article:published_time" content="([^"]*)"/) || [])[1] || '';
      LATEST[m[1]].push({ slug: d, t: t.trim(), dt });
    }
    for (const k of Object.keys(LATEST)) LATEST[k].sort((a, b) => b.dt.localeCompare(a.dt) || a.slug.localeCompare(b.slug));
  }
  return LATEST[lang];
}
function sidebar(lang, slug) {
  const list = latest(lang).filter(x => x.slug !== slug).slice(0, 7).map(x => `<li><a href="/${x.slug}/">${x.t}</a></li>`).join('');
  if (lang === 'en') return `<aside id="sidebar" class="l-sidebar"><div class="c-widget nje-side">
<div class="nje-sc"><img src="/wp-content/uploads/2026/11/nj-team-role-teacher.jpg" alt="A teacher teaching a live online class with a headset" width="1280" height="715" loading="lazy"><div class="nje-sc__b"><p class="nje-sc__ey">NIJIN Academy · Remote</p><p class="nje-sc__h">Teach children who found school hard. From home.</p><p class="nje-sc__t">Live online classes on a metaverse campus. Founding teams in 14 countries and regions.</p><a class="nje-btn" href="${applyUrl('en', slug, 'sidebar', `${slug}|side`, 'overseas-team-teacher')}">Apply to teach</a></div></div>
<div class="nje-sc"><div class="nje-sc__b"><p class="nje-sc__ey">Start a school in your country</p><p class="nje-sc__h">NIJIN Academy Country Head</p><p class="nje-sc__t">Found and lead NIJIN Academy in your country as business head and principal. Not a franchise: you hold 20% of the shares.</p><a class="nje-btn nje-btn-o" href="/nijin-academy-country-head/">See the role</a></div></div>
<p class="nje-side__ttl">Latest articles</p><ul class="nje-list">${list}</ul><a class="nje-more" href="/category/en-column/">All articles in English →</a>
<p class="nje-side__ttl">Founding teams</p><div class="nje-chips">${TEAMS.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</div>
<p class="nje-side__ttl">Read in</p><div class="nje-chips">${LANGS.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</div>
</div></aside>`;
  return `<aside id="sidebar" class="l-sidebar"><div class="c-widget nje-side">
<div class="nje-sc"><img src="/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg" alt="Una clase en el campus del metaverso de NIJIN Academy" width="768" height="576" loading="lazy"><div class="nje-sc__b"><p class="nje-sc__ey">Funda una escuela en tu país</p><p class="nje-sc__h">Director/a de País de NIJIN Academy</p><p class="nje-sc__t">Dirige NIJIN Academy en tu país como responsable de negocio y directora. No es una franquicia: tienes el 20 % de las acciones.</p><a class="nje-btn" href="/nijin-academy-director-de-pais/">Conoce el puesto</a></div></div>
<p class="nje-side__ttl">Artículos recientes</p><ul class="nje-list">${list}</ul><a class="nje-more" href="/category/es-columna/">Todos los artículos en español →</a>
<p class="nje-side__ttl">Países</p><div class="nje-chips">${ES_CH.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</div>
<p class="nje-side__ttl">Leer en</p><div class="nje-chips">${LANGS.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</div>
</div></aside>`;
}
function footer(lang) {
  if (lang === 'en') return `<div id="custom_html-2" class="widget_text c-widget widget_custom_html"><footer class="nje-foot"><div class="nje-foot__in">
<div class="nje-foot__brand"><p class="nje-foot__h">Education that lights up the world.</p><p>NIJIN solves education’s problems by building systems, not by blaming people, and works toward world peace through education.</p></div>
<div><h3>Work with us</h3><ul><li><a href="/en/">Careers at NIJIN</a></li><li><a href="/nijin-academy-remote-teacher/">Remote teacher</a></li><li><a href="/nijin-academy-remote-dual-career-teacher/">Dual-career teacher</a></li><li><a href="/nijin-academy-remote-business-team/">Business team</a></li><li><a href="/nijin-academy-country-head/">Country Head</a></li></ul></div>
<div><h3>Read</h3><ul><li><a href="/category/en-column/">Articles in English</a></li><li><a href="/en/staff/">Staff stories</a></li><li><a href="/es/">Español</a></li><li><a href="/">日本語</a></li></ul></div>
<div><h3>NIJIN Inc.</h3><ul><li><a href="https://academy.nijin.co.jp/" target="_blank" rel="noopener">NIJIN Academy (Japanese)</a></li><li><a href="https://nijin.co.jp/company/" target="_blank" rel="noopener">Company profile (Japanese)</a></li><li><a href="https://nijin.co.jp/privacy-policy/" target="_blank" rel="noopener">Privacy policy (Japanese)</a></li><li><a href="https://nijin.co.jp/contact/" target="_blank" rel="noopener">Contact</a></li></ul></div>
</div></footer></div>`;
  return `<div id="custom_html-2" class="widget_text c-widget widget_custom_html"><footer class="nje-foot"><div class="nje-foot__in">
<div class="nje-foot__brand"><p class="nje-foot__h">Educación que ilumina el mundo.</p><p>NIJIN resuelve los problemas de la educación creando sistemas, sin culpar a las personas, y trabaja por la paz mundial a través de la educación.</p></div>
<div><h3>Trabaja con nosotros</h3><ul><li><a href="/es/">Empleo en NIJIN</a></li><li><a href="/nijin-academy-director-de-pais/">Director/a de País</a></li><li><a href="/es/staff/">Entrevistas al equipo</a></li></ul></div>
<div><h3>Leer</h3><ul><li><a href="/category/es-columna/">Artículos en español</a></li><li><a href="/en/">English</a></li><li><a href="/">日本語</a></li></ul></div>
<div><h3>NIJIN Inc.</h3><ul><li><a href="https://academy.nijin.co.jp/" target="_blank" rel="noopener">NIJIN Academy (en japonés)</a></li><li><a href="https://nijin.co.jp/company/" target="_blank" rel="noopener">Empresa (en japonés)</a></li><li><a href="https://nijin.co.jp/privacy-policy/" target="_blank" rel="noopener">Privacidad (en japonés)</a></li><li><a href="https://nijin.co.jp/contact/" target="_blank" rel="noopener">Contacto</a></li></ul></div>
</div></footer></div>`;
}

// ---- HTML の1つの要素の終わり（同じ名前のタグの入れ子を数える） ----
function elementEnd(h, start, tag) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi'); re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(h))) { if (m[1]) { depth--; if (depth === 0) return re.lastIndex; } else if (!m[0].endsWith('/>')) depth++; }
  return -1;
}
function replaceEl(h, marker, tag, make) {
  let from = 0, i;
  while ((i = h.indexOf(marker, from)) >= 0) {
    const e = elementEnd(h, i, tag); if (e < 0) break;
    const rep = make(h.slice(i, e));
    h = h.slice(0, i) + rep + h.slice(e); from = i + rep.length;
  }
  return h;
}

function chrome(h, lang, slug) {
  const t = T[lang];
  h = h.replace(/<!--nje-l-->[\s\S]*?<!--\/nje-l-->/g, '').replace('</head>', HEAD + '</head>');
  h = replaceEl(h, '<ul class="c-gnav">', 'ul', () => gnav(lang));
  h = replaceEl(h, '<ul class="c-spnav c-listMenu">', 'ul', () => spnav(lang));
  h = replaceEl(h, '<aside id="sidebar"', 'aside', () => sidebar(lang, slug));
  h = replaceEl(h, '<div id="custom_html-2"', 'div', () => footer(lang));
  h = replaceEl(h, '<div class="w-singleBottom">', 'div', () => '<div class="w-singleBottom"></div>');
  h = h.replace(/(title|alt)="NIJINの採用情報｜教育スタートアップ"/g, `$1="${t.siteName}"`)
    .replace(/aria-label="メニューボタン"/g, `aria-label="${t.menu}"`).replace(/aria-label="メニューを閉じる"/g, `aria-label="${t.closeMenu}"`)
    .replace(/<span class="__home icon-home">\s*[^<]*<\/span>/g, `<span class="__home icon-home"> ${t.home}</span>`)
    .replace(/この記事をシェアする/g, t.share).replace(/URLをコピーしました！/g, t.copied)
    .replace(/aria-label="公開日"/g, `aria-label="${t.published}"`).replace(/aria-label="更新日"/g, `aria-label="${t.updated}"`)
    .replace(/(<button[^>]*c-modal__close[^>]*>[\s\S]*?)閉じる/g, `$1${t.close}`)
    .replace(/(<time class="c-postTimes__[a-z]+[^>]*datetime="(\d{4}-\d\d-\d\d)"[^>]*>)[^<]*/g, (s, a, d) => a + t.date(d));
  for (const [a, b] of t.attrs) h = h.split(a).join(b);
  // フッターの下の行
  h = h.replace(/(<ul class="l-footer__nav">[\s\S]*?<\/ul>)/, (s) => s.replace('>会社概要<', lang === 'en' ? '>About NIJIN<' : '>Empresa<').replace('>プライバシーポリシー<', lang === 'en' ? '>Privacy policy<' : '>Privacidad<').replace('>採用情報<', lang === 'en' ? '>Careers<' : '>Empleo<').replace('href="/">', `href="/${lang}/">`).replace('>お問い合わせ<', lang === 'en' ? '>Contact<' : '>Contacto<'));
  return h;
}

// ---- 記事：ヒーローに要約と書き手の行・CTA ----
function words(html) { return html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length; }
function article(h, lang, slug) {
  const t = T[lang];
  const ps = h.indexOf('<div class="post_content">'); if (ps < 0) return h;
  // 本文の終わり（post_content の閉じ）
  const pe = elementEnd(h, ps, 'div');
  let body = h.slice(ps, pe);

  // 国：前の njg-mid・njg-cta・自分の CTA の印から
  let c = (body.match(/data-country="([a-z-]+)"/) || [])[1] || '';
  if (!c) { const m = body.match(/\/nijin-academy-([a-z-]+?)-(?:country-head|director-de-pais)\//) || body.match(/href="\/nijin-academy-([a-z-]+?)\/"/); if (m && NAME[m[1]]) c = m[1]; }

  // 前に入れた自分の CTA → 印
  let hid = '';
  body = body.replace(/<!-- nj-cta2612e:(top|mid|bottom):start -->[\s\S]*?<!-- nj-cta2612e:\1:end -->/g, (s, w) => {
    if (w === 'bottom') hid = (s.match(/data-hid="([^"]*)"/) || [])[1] || '';
    return `\u0001E:${w}\u0001`;
  });
  // 前からある njg-mid・njg-cta → 印
  if (!body.includes('\u0001E:mid\u0001')) body = replaceEl(body, '<div class="njg-mid">', 'div', () => '\u0001E:mid\u0001');
  else body = replaceEl(body, '<div class="njg-mid">', 'div', () => '');
  body = replaceEl(body, '<div class="njg-cta">', 'div', (s) => {
    if (!hid) hid = (s.match(/<h2[^>]*\sid="([^"]+)"/) || [])[1] || '';
    return body.includes('\u0001E:bottom\u0001') ? '' : '\u0001E:bottom\u0001';
  });
  // 1つの記事に同じ印が2つ以上あれば、最初の1つだけ残す
  for (const w of ['top', 'mid', 'bottom']) { const ph = `\u0001E:${w}\u0001`; let seen = false; body = body.split(ph).map((x, i) => i === 0 ? x : (seen ? '' : (seen = true, ph)) + x).join(''); }

  // 上：目次の前（無ければ最初の h2 の前）
  if (!body.includes('\u0001E:top\u0001')) {
    let i = body.indexOf('<div class="njg-toc">'); if (i < 0) i = body.indexOf('<h2');
    if (i < 0) i = body.length - 6;
    body = body.slice(0, i) + '\u0001E:top\u0001\n' + body.slice(i);
  }
  // 下：無ければ「Where to go next」などの前、それも無ければ本文の終わりの前
  if (!body.includes('\u0001E:bottom\u0001')) {
    let i = body.search(/<h2[^>]*id="(?:where-to-go-next|sources|references|faq|questions-and-answers|preguntas-frecuentes|fuentes)"/);
    if (i < 0) i = body.lastIndexOf('</div>', body.lastIndexOf('</div>') - 1);
    body = body.slice(0, i) + '\u0001E:bottom\u0001\n' + body.slice(i);
  }
  // 中：無ければ、上と下の間のまんなかに近い h2 の前
  if (!body.includes('\u0001E:mid\u0001')) {
    const a = body.indexOf('\u0001E:top\u0001'), z = body.indexOf('\u0001E:bottom\u0001');
    const hs = [...body.matchAll(/<h2\b/g)].map(m => m.index).filter(i => i > a + 400 && i < z - 400);
    if (hs.length) { const midp = (a + z) / 2; const i = hs.reduce((p, q) => Math.abs(q - midp) < Math.abs(p - midp) ? q : p); body = body.slice(0, i) + '\u0001E:mid\u0001\n' + body.slice(i); }
  }
  body = body.replace('\u0001E:top\u0001', topBlock(lang, slug, c)).replace('\u0001E:mid\u0001', midBlock(lang, slug)).replace('\u0001E:bottom\u0001', bottomBlock(lang, slug, c, hid));
  body = body.replace(/data-nj26="top" data-slug="([^"]*)"/, (s) => s + (c ? ` data-country="${c}"` : ''));
  // 目次：下の CTA の見出しへのリンクの文字
  if (hid) body = body.replace(new RegExp(`(<a href="#${hid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">)[^<]*(</a>)`), `$1${t.tocBottom}$2`);
  h = h.slice(0, ps) + body + h.slice(pe);

  // ヒーロー：要約・書き手の行
  h = h.replace(/<!--nje-d-->[\s\S]*?<!--\/nje-d-->/g, '');
  const desc = unent((h.match(/<meta name="description" content="([^"]*)"/) || h.match(/<meta property="og:description" content="([^"]*)"/) || [])[1] || '');
  const mins = Math.max(3, Math.round(words(body) / 230));
  const by = `<!--nje-d-->${desc ? `<p class="nje-dek">${esc(desc)}</p>` : ''}<div class="nje-by"><span class="nje-by__av" aria-hidden="true"><span>N</span></span><span class="nje-by__who"><b>${t.byTeam}</b>${t.byNote}</span><span class="nje-by__tag">${t.checked}</span><span class="nje-by__read">${t.read(mins)}</span></div><!--/nje-d-->`;
  const mk = h.indexOf('<!--njh-b-->');
  if (mk >= 0) h = h.slice(0, mk) + by + h.slice(mk);
  else { const f = h.indexOf('<figure class="p-articleThumb">'); if (f >= 0) h = h.slice(0, f) + by + h.slice(f); }
  return h;
}

function walk(d, o = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!['wp-content', 'wp-includes', 'assets', 'images', 'data'].includes(f.name)) walk(p, o); }
    else if (f.name === 'index.html') o.push(p);
  }
  return o;
}
const only = process.argv[2];
const files = only ? [path.join(ROOT, only, 'index.html')] : walk(ROOT);
const count = { en: 0, es: 0, post: 0, changed: 0 };
for (const f of files) {
  if (!fs.existsSync(f)) { console.error('ありません: ' + f); process.exitCode = 1; continue; }
  const h0 = fs.readFileSync(f, 'utf8');
  const m = h0.slice(0, 400).match(/<html[^>]*\slang="(en|es)/); if (!m) continue;
  const lang = m[1], slug = path.relative(ROOT, path.dirname(f)).split(path.sep).join('/');
  count[lang]++;
  let h = chrome(h0, lang, slug);
  if (h.includes('post_type":"post"') && h.includes('<div class="post_content">')) { h = article(h, lang, slug); count.post++; }
  if (h !== h0) { fs.writeFileSync(f, h); count.changed++; }
}
console.log(count);

// 2026-12-28（ぞの）：どの記事から応募が来たか数えられるように、応募リンクの article_id の付け忘れを必ず直す（tools/applyid-2612.cjs）。
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'applyid-2612.cjs'), ...process.argv.slice(2)], { stdio: 'inherit' });
