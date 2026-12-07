// GA4 の数字を WordPress のころと続けて見るための1回きりの書きかえ（2026-12-07）。
// recruit.nijin.co.jp で見られたページも、GA4 には今までと同じ「nijin.co.jp/recruit/…」として送る。
// Studio の「数字」（lib/recruiting-ga4.ts）はこの住所で数えているので、引っ越しの前後で数字が切れない。
const fs = require('fs'), path = require('path');
const FROM = 'gtag("set","linker",{"domains":["nijin.co.jp"]});';
const TO = 'gtag("set","linker",{"domains":["nijin.co.jp","recruit.nijin.co.jp"]});if(location.hostname==="recruit.nijin.co.jp"){gtag("set",{page_location:"https://nijin.co.jp/recruit"+location.pathname+location.search+location.hash});}';
let files = 0, changed = 0, missing = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name);
  if (e.isDirectory()) { if (e.name !== 'wp-content' && e.name !== 'wp-includes') walk(p); continue; }
  if (!e.name.endsWith('.html')) continue; files++;
  const s = fs.readFileSync(p, 'utf8'); if (s.includes(TO)) continue;
  if (!s.includes(FROM)) { if (s.includes('googletagmanager')) missing.push(p); continue; }
  fs.writeFileSync(p, s.split(FROM).join(TO)); changed++; } })('site');
console.log({ files, changed, missingWithGa: missing.length, sample: missing.slice(0, 5) });
