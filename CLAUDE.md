# 採用サイト（recruit.nijin.co.jp）を AI で直すときの決まり

このリポジトリは NIJIN の採用サイトです。2026-12-07 に WordPress（nijin.co.jp/recruit/）から移しました。
ページはすべて `site/` の中の HTML ファイルです。サーバーはそのファイルを返すだけです（ログイン画面・データベース・PHP はありません）。

## 返事
- 採用チームのメンバーは、エンジニアではありません。返事は日本語で、やさしい言葉で書いてください。
- 直したら、確認用のページのアドレスを必ず伝えてください。

## ファイルの場所
- ページ：`site/<スラッグ>/index.html`（例：`site/interview-issa/index.html` → https://recruit.nijin.co.jp/interview-issa/）
- トップ：`site/index.html`
- 英語・スペイン語：`site/en/…`・`site/es/…`
- カテゴリの一覧：`site/category/<名前>/index.html`（2ページ目以降は `page/2/` など）
- 画像：`site/wp-content/uploads/年/月/…`。新しい画像は `site/images/年-月/` に入れてください。
- 古い住所からの転送：`nginx/redirects.conf`
- 見た目（テーマ）：`site/wp-content/themes/swell/`・`swell_child/`。全ページに効くので、ここは原則さわらない。

## 直すときの決まり
1. **1つの変更 = 1つの PR**。main に直接 push しない（main への反映は、採用のリーダーが PR を確かめてから）。
2. 公開の前に必ず `node tools/check-site.cjs` を通す。「だめ 0件」になるまで直す。
3. 応募ボタンは `https://studio.nijin.app/recruit/apply?…` に向ける。`utm_source`・`utm_medium`・`utm_campaign`・`utm_content` は消さない（どのページから応募があったかの記録に使っています）。
4. Google アナリティクスのタグ（`googletagmanager.com/gtag/js` と `gtag('config', …)`）は消さない。
5. ページを新しく作るとき・題名を変えるときは、`<title>`・`<meta name="description">`・`<link rel="canonical">`・OGP（`og:title`・`og:description`・`og:url`・`og:image`）・構造化データ（`application/ld+json`）を、そのページに合わせて全部そろえる。canonical と og:url は `https://recruit.nijin.co.jp/<スラッグ>/`。
6. 新しい記事を足したら、`site/sitemap.xml` と、その記事が出るべき一覧（トップの新着・カテゴリの一覧）にも足す。
7. スラッグ（住所）を変えたり、ページを消したりしたら、`nginx/redirects.conf` に「古い住所 → 新しい住所」を足す（検索から来る人が迷子にならないように）。
8. 子ども・保護者・応募者の名前やメールアドレス、写真の使用許可が取れていない写真は載せない。
9. パスワード・APIキー・トークンは、このリポジトリに絶対に入れない（このリポジトリは公開されています）。
10. 下書き（まだ出さない記事）は、このリポジトリに入れない（公開リポジトリなので、だれでも読めてしまいます）。下書きは Google ドライブで作り、出すときに PR にする。
11. 記事の応募への案内（CTA）は、どの記事も同じ3つにそろえる（2026-12-08 校長）：上＝NIJINアカデミーの先生に応募、真ん中＝社員インタビュー3人、下＝株式会社NIJIN「教育問題を、仕組みから解決する。」。新しい記事を足したら、必ず `node tools/cta-2612.cjs <スラッグ>` を動かす（何度動かしても同じ結果）。本文に別の応募ボタンや CTA の囲みを手で書かない。上の見出しの案（A〜D）は `site/assets/nj-cta-2612.js`。
    2026-12-16（せれてぃー「記事を読んで『もっと知りたい』と思ったときに、職種の詳細ページに飛びづらい」）：真ん中のインタビューのすぐ前に、4つめの囲み「仕事の中身」が入る。在宅・子育ての文脈の記事は `/nijinacademy-teacher/`、転職・ビジネス・正社員・スタートアップの文脈の記事は `/employment/` へ。どちらでもない記事には入らない。どちらになるかは題名・説明文・スラッグの言葉で `tools/cta-2612.cjs` が決める（応募ボタンではなく「仕事の中身を見る」ボタン）。
12. 検索順位を上げるリライト（毎朝4本・B→A を2本、C→B を2本）は `tools/rewrite-guide.md` のとおりに。記事は `node tools/rewrite-pick.cjs` で選ぶ。1本＝1つの PR で、変えるのはその記事・`site/sitemap.xml`・記録ファイルだけ。ほかのページに出る題名は、週に1回 `node tools/sync-titles.cjs` でまとめて直す。
13. ページの最初の画面（ヒーロー）は、スマホで画面いっぱいの縦長にそろえる（2026-12-08 校長）。見た目は `site/assets/nj-hero-2612.css`。新しい記事・ページを足したら、必ず `node tools/hero-2612.cjs <スラッグ>` を動かす（何度動かしても同じ結果）。記事は題名・カテゴリ・アイキャッチが1つのヒーローになる（スタッフインタビューは写真を大きく、ほかの記事は写真をカードに）。

14. 英語・スペイン語のページ（<html lang="en|es">）は、その言語のサイトとして整える（2026-12-09 校長「英語なのに下の方に日本語」「ヒーロービューが全然ダメ。いい記事を真似て」「表が多いけど図解が少ない」「CTA を上部・中部・下部にちゃんと」）。新しい英語・スペイン語の記事を足したら、hero-2612 のあとに必ず `node tools/en-2612.cjs <スラッグ>` を動かす（何度動かしても同じ結果）。メニュー・横の列・フッター・パンくず・シェア・日付がその言語になり、記事はヒーローに要約・書き手・読む時間の行、CTA が上（英語＝NIJINアカデミーの先生／スペイン語＝Director de País）・中（先生のインタビュー3人）・下（株式会社NIJIN＋その国の Country Head）に入る。本文に njg-mid・njg-cta などの応募の囲みを手で書かない（書いても道具が入れかえる）。見た目は `site/assets/nj-en-2612.css`、見出しの案は `site/assets/nj-cta-2612.js`。
15. 図解：英語・スペイン語の記事は、新しく書くとき3つ以上、リライトのとき2つ以上、`site/assets/nj-en-2612.css` の図解の部品（njd-flow 流れ・njd-ladder 段・njd-bars 横棒・njd-vs 比べる・njd-map 地域）か SVG で入れる。表は図解に数えない。数字は記事の中の出典のものだけ、<figure class="njd"> の figcaption に出典と年。

## 公開の流れ
1. AI がブランチを作って直し、PR を出す
2. PR ごとに確認用のページ（Cloud Run のタグ付きの住所）ができる
3. 採用のリーダーが確認用のページを見て、PR を承認してマージ
4. main に入ると、自動で recruit.nijin.co.jp に出る
