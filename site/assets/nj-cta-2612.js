// 記事の上の CTA の見出しを4つの案（A〜D）から出し分け、どの案から応募が来たかを数えられるようにする（2026-12-08 校長
// 「キャッチコピーも練り上げて、いくつかパターンを作って、最終的に一番いいキャッチコピーにしていく」）。
// - 案は人ごとに1つ（ブラウザに覚えておく。同じ人には同じ案）。
// - 応募ボタンの utm_content を「スラッグ|top-案写真」（例 top-B3）にする → Studio の応募の記録（attribution.content）で案ごとに数えられる。
// - GA4 に nj_cta_view（見えた）・nj_cta_click（押した）を送る（位置・案・記事）。
// 勝った案が決まったら、tools/cta-2612.cjs の見出し（案A の場所）をその案にして、ここの VARIANTS をその1つにする。
(function () {
  var VARIANTS = {
    A: { h: '学校の外で、<wbr>もう一度「担任」に。', t: '不登校の小中学生が通うオンラインの学校「NIJINアカデミー」。8人のクラスを、自宅から受け持ちます。' },
    B: { h: '教員の経験は、<wbr>学校の外でこそ生きる。', t: '学校に行きづらい子が通う「NIJINアカデミー」で、8人のクラスの担任を。自宅からメタバースの校舎に入ります。' },
    C: { h: '8人のクラスを、<wbr>自宅から受け持つ。', t: 'NIJINアカデミーは、不登校の小中学生のためのメタバースの学校。一人ひとりに向き合える担任を募集しています。' },
    D: { h: '辞めるか、続けるか。<wbr>その間に、もう一つの道。', t: '教員を続けながら副業でも、辞めてからでも。NIJINアカデミーで、不登校の子の担任をしている先生がいます。' }
  };
  // 写真も見出しとは別に出し分ける（2026-12-08 校長「どの言葉・どの写真がいちばんクリック率がいいか、毎週追う」）。番号は utm_content の「top-A2」の 2。
  var PHOTOS = {
    1: { src: '/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg', alt: 'NIJINアカデミーのメタバースの授業', w: 768, h: 576, pos: '58% 8%' },
    2: { src: '/wp-content/uploads/2026/04/採用HP-職種-3-768x432.jpg', alt: '自宅からオンラインで授業をするNIJINアカデミーの先生', w: 768, h: 432, pos: '58% 6%' },
    3: { src: '/images/2026-12/nj26-children-600.jpg', alt: 'NIJINアカデミーの子どもたち', w: 600, h: 600, pos: '50% 58%' }
  };
  // 英語・スペイン語の記事（2026-12-09 校長「英語の記事も CTA を上・中・下に。NIJINアカデミーでやりたい・NIJINで働きたいと思ってもらえる記事に」）。
  // 中身は tools/en-2612.cjs。案は日本語と別に数える（ブラウザに覚えるキーも別）。utm_content の形は同じ（スラッグ|top-A1）。
  var LANG = (document.documentElement.getAttribute('lang') || 'ja').slice(0, 2);
  if (LANG === 'en') {
    VARIANTS = {
      A: { h: 'Teach the children school didn’t fit. From home.', t: 'NIJIN Academy is an alternative school from Japan with a metaverse campus. We are forming founding teacher teams in 14 countries and regions.' },
      B: { h: 'Your teaching experience matters even more outside school.', t: 'Be a homeroom teacher on NIJIN Academy’s metaverse campus: small live online classes, from home, for children who find school hard.' },
      C: { h: 'Small live classes. A metaverse campus. Your home.', t: 'NIJIN Academy has welcomed 1,000+ children in Japan since 2023. Now we are looking for founding teachers in 14 countries and regions.' },
      D: { h: 'Not quitting teaching. Teaching differently.', t: 'Keep your current job or start fresh. NIJIN Academy teachers work remotely, and dual-career roles let you teach and help build a school.' }
    };
    PHOTOS = {
      1: { src: '/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg', alt: 'A live class on the NIJIN Academy metaverse campus', w: 768, h: 576, pos: '58% 8%' },
      2: { src: '/wp-content/uploads/2026/11/nj-team-role-teacher.jpg', alt: 'A teacher teaching a live online class with a headset', w: 1280, h: 715, pos: '50% 30%' },
      3: { src: '/images/2026-12/nj26-children-600.jpg', alt: 'Children at NIJIN Academy in Japan', w: 600, h: 600, pos: '50% 58%' }
    };
  } else if (LANG === 'es') {
    VARIANTS = {
      A: { h: 'Funda NIJIN Academy en tu país.', t: 'Una escuela alternativa de Japón con campus en el metaverso. Buscamos a la persona que la dirija como responsable de negocio y directora. No hace falta haber sido docente.' },
      B: { h: 'Una escuela para quienes no encajan. Dirígela tú.', t: 'Más de 1.000 niños y niñas en Japón desde 2023. Ahora buscamos a quien funde y dirija NIJIN Academy en su país.' },
      C: { h: 'De dar clases a dirigir tu propia escuela.', t: 'Como Director/a de País, lideras el negocio y la escuela. Puedes empezar con un contrato de servicios, sin dejar tu trabajo actual.' },
      D: { h: 'No es una franquicia: es tu escuela.', t: 'Creamos juntos una empresa local y tú tienes el 20 % de las acciones. Como guía, el 10 % de los ingresos es para ti.' }
    };
    PHOTOS = {
      1: { src: '/wp-content/uploads/2026/06/NIJINアカデミー-メタバース授業-768x576.jpg', alt: 'Una clase en el campus del metaverso de NIJIN Academy', w: 768, h: 576, pos: '58% 8%' },
      2: { src: '/wp-content/uploads/2026/11/nj-team-remote.jpg', alt: 'Una docente en una videollamada con su equipo desde casa', w: 1280, h: 715, pos: '50% 30%' },
      3: { src: '/images/2026-12/nj26-children-600.jpg', alt: 'Niños y niñas de NIJIN Academy en Japón', w: 600, h: 600, pos: '50% 58%' }
    };
  }
  var KEY = LANG === 'en' ? '-en' : LANG === 'es' ? '-es' : '';
  function pick(key, table) {
    var ks = Object.keys(table), x;
    try { x = localStorage.getItem(key); } catch (e) { x = null; }
    if (!table[x]) { x = ks[Math.floor(Math.random() * ks.length)]; try { localStorage.setItem(key, x); } catch (e) { /* 覚えられなくても出す */ } }
    return x;
  }
  var v = pick('nj26v' + KEY, VARIANTS), ph = pick('nj26p' + KEY, PHOTOS);
  function send(name, params) { try { if (typeof window.gtag === 'function') window.gtag('event', name, params); } catch (e) { /* 送れなくても画面はそのまま */ } }
  // Studio の「採用サイトの CTA」が GA4 のカスタムディメンションなしで位置・案ごとに数えられるように、
  // 位置と案をイベント名に入れたもの（cta_view_top_B3・cta_click_mid など）も送る（2026-12-08 校長「CTAのクリック率をアナリティクスで見られるようにして」）。
  function sendNamed(kind, p) { send('cta_' + kind + '_' + p.cta_position + (p.cta_variant ? '_' + p.cta_variant + p.cta_photo : ''), p); }
  function run() {
    var blocks = document.querySelectorAll('[data-nj26]');
    for (var i = 0; i < blocks.length; i++) (function (el) {
      var pos = el.getAttribute('data-nj26'), slug = el.getAttribute('data-slug') || '';
      var variant = pos === 'top' ? v : '';
      if (pos === 'top') {
        var h = el.querySelector('[data-nj26-h]'), t = el.querySelector('[data-nj26-t]'), a = el.querySelector('[data-nj26-apply]');
        if (h) h.innerHTML = VARIANTS[v].h;
        if (t) t.textContent = VARIANTS[v].t;
        var img = el.querySelector('img.nj26-photo'), P = PHOTOS[ph];
        if (img && P) { img.src = P.src; img.alt = P.alt; img.width = P.w; img.height = P.h; img.style.objectPosition = P.pos; }
        if (a) a.href = a.href.replace(/(utm_content=[^&]*%7Ctop-)[A-Z][0-9]?/, '$1' + v + ph);
      }
      var photo = pos === 'top' ? ph : '';
      var p = { cta_position: pos, cta_variant: variant, cta_photo: photo, article: slug, cta_lang: LANG };
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { send('nj_cta_view', p); sendNamed('view', p); io.disconnect(); } }, { threshold: 0.5 });
        io.observe(el);
      }
      el.addEventListener('click', function (e) {
        var link = e.target.closest ? e.target.closest('a') : null; if (!link) return;
        var cp = { cta_position: pos, cta_variant: variant, cta_photo: photo, article: slug, cta_lang: LANG, link_url: link.getAttribute('href') || '', interview: link.getAttribute('data-nj26-iv') || '' };
        send('nj_cta_click', cp); sendNamed('click', cp);
      });
    })(blocks[i]);
    bar(blocks);
  }
  // スマホの下の小さな応募の帯（2026-12-10）。日本語の記事だけ・上の CTA を読み過ぎてから・どの CTA も見えていないときだけ出す。
  // 応募ボタンは上の CTA と同じ応募先で、utm_medium=article_sticky・utm_content=スラッグ|sticky にする（Studio の記録で帯からの応募を数えられる）。
  // ×で閉じたら、そのタブでは出さない。GA4 には nj_cta_view・nj_cta_click（cta_position: sticky）と cta_view_sticky・cta_click_sticky を送る。
  function bar(blocks) {
    if (LANG !== 'ja' || !('IntersectionObserver' in window)) return;
    var top = document.querySelector('[data-nj26=top]'), a = top && top.querySelector('[data-nj26-apply]');
    if (!a) return;
    try { if (sessionStorage.getItem('nj26bar') === 'x') return; } catch (e) { /* 覚えられなくても出す */ }
    var slug = top.getAttribute('data-slug') || '';
    var href = a.getAttribute('href').replace('utm_medium=article_top', 'utm_medium=article_sticky').replace(/(utm_content=[^&]*%7C)top-[A-Z][0-9]?/, '$1sticky');
    var el = document.createElement('div');
    el.className = 'nj26-bar'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'NIJINアカデミーの先生の募集');
    el.innerHTML = '<p class="nj26-bar-t"><b>NIJINアカデミーの先生を募集中</b>フルリモート・週3日から・副業OK</p><a class="nj26-bar-btn" href="">応募する</a><button type="button" class="nj26-bar-x" aria-label="閉じる">×</button>';
    el.querySelector('a').setAttribute('href', href);
    document.body.appendChild(el);
    var p = { cta_position: 'sticky', cta_variant: '', cta_photo: '', article: slug, cta_lang: LANG };
    var passedTop = false, seen = 0, shown = false, closed = false;
    function update() {
      var on = !closed && passedTop && seen === 0;
      el.classList.toggle('is-on', on); document.documentElement.classList.toggle('nj26-bar-on', on);
      if (on && !shown) { shown = true; send('nj_cta_view', p); sendNamed('view', p); }
    }
    var io = new IntersectionObserver(function (es) {
      for (var k = 0; k < es.length; k++) {
        var e = es[k], was = e.target.__nj26in;
        e.target.__nj26in = e.isIntersecting;
        if (e.isIntersecting !== !!was) seen += e.isIntersecting ? 1 : (was ? -1 : 0);
        if (e.target === top) passedTop = !e.isIntersecting && e.boundingClientRect.top < 0;
      }
      update();
    });
    for (var i = 0; i < blocks.length; i++) io.observe(blocks[i]);
    el.querySelector('a').addEventListener('click', function () { var cp = {}; for (var k in p) cp[k] = p[k]; cp.link_url = href; cp.interview = ''; send('nj_cta_click', cp); sendNamed('click', cp); });
    el.querySelector('.nj26-bar-x').addEventListener('click', function () { closed = true; try { sessionStorage.setItem('nj26bar', 'x'); } catch (e) { /* そのままで */ } update(); });
  }
  // 記事ごとに「エントリー」「募集要項」「募集ポジション」へのクリックを数える（2026-12-15 こっちゃん「ABCだけじゃなくて、エントリー・募集要項・募集ポジションにクリックした回数も追いたい」）。
  // 応募の囲みの中だけでなく、上のメニュー・横の列・本文・フッターのリンクも数える。nj_cta_click はそのまま（別のイベント）。
  // GA4 に nj_job_click（link_type: entry / youkou / positions、link_area: どこのリンクか、article: 記事のスラッグ）を送る。
  // カスタムディメンションなしでも数えられるように、job_click_entry・job_click_youkou・job_click_positions も送る（ページのパスで記事ごとに分けられる）。
  var JOBS = /^\/(?:(?:en|es)\/)?(?:nijinacademy-teacher|nijinacademy-real|nijinacademy-personal-support|nijin-high-school|nijin-academy-country-head|houkago-project|engineer|employment|volunteer|training|ranius-research-collaboration-pro-bono)\/?$/;
  function jobType(a) {
    var u;
    try { u = new URL(a.getAttribute('href') || '', location.href); } catch (e) { return ''; }
    if (u.hostname === 'studio.nijin.app' && u.pathname.indexOf('/recruit/apply') === 0) return 'entry';
    if (u.hostname !== location.hostname) return '';
    var p = u.pathname.replace(/^\/recruit(?=\/)/, '');
    if (/^\/(?:(?:en|es)\/)?positions\/?$/.test(p) || ((p === '/' || p === '') && u.hash === '#positions')) return 'positions';
    if (JOBS.test(p)) return 'youkou';
    return '';
  }
  function jobArea(a) {
    var b = a.closest('[data-nj26]');
    if (b) return 'cta_' + b.getAttribute('data-nj26');
    if (a.closest('.nj26-bar')) return 'cta_sticky';
    if (a.closest('#header, .l-header, .l-fixHeader, #sp_menu, .p-spMenu')) return 'header';
    if (a.closest('#sidebar, .l-sidebar')) return 'sidebar';
    if (a.closest('#footer, .l-footer, #breadcrumb')) return 'footer';
    if (a.closest('.c-postContent, .post_content, article, main')) return 'body';
    return 'other';
  }
  function jobSlug() {
    var t = document.querySelector('[data-nj26][data-slug]');
    if (t) return t.getAttribute('data-slug');
    var m = location.pathname.replace(/^\/recruit(?=\/)/, '').match(/^\/(?:(?:en|es)\/)?([^\/]+)\/?$/);
    return m ? decodeURIComponent(m[1]) : (location.pathname === '/' ? 'top' : '');
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var type = jobType(a); if (!type) return;
    var jp = { link_type: type, link_area: jobArea(a), article: jobSlug(), link_url: a.getAttribute('href') || '', cta_lang: LANG };
    send('nj_job_click', jp); send('job_click_' + type, jp);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
