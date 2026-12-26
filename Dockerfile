# 採用サイト（recruit.nijin.co.jp）。site/ の中身を nginx で配るだけ。
FROM node:22-alpine AS pages
WORKDIR /build
COPY tools/header-menu.cjs tools/check-site.cjs ./tools/
COPY nginx/redirects.conf ./nginx/redirects.conf
COPY site/ ./site/
RUN node tools/header-menu.cjs site && node tools/check-site.cjs

FROM nginx:1.27-alpine
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx/redirects.conf /etc/nginx/conf.d/redirects.inc
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=pages /build/site/ /usr/share/nginx/html/
RUN nginx -t
EXPOSE 8080
