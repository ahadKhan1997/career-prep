# Task 7: src/ui/news.js

`render(el, vm)` where `vm = {news: [{date, title, org, attackType, sourceUrl}], trends: [{title, link, status}]}`.

Structure (class names exact):
- `div.section-head` → `h2.section-title` `'Cyber news'`.
- `div.news-grid` with one `article.news-card` per news item:
  - `span.pill` (attackType), `span.news-card__date` (date),
  - `h3.news-card__title` containing `link(title, sourceUrl)` (so non-https URLs stay plain text),
  - `p.news-card__org` (org), `span.news-card__src` (`domainOf(sourceUrl)`).
- If `news` is empty: `p.empty` `'No news this week yet.'`.
- `div.section-head` → `h2.section-title` `'AI trends'`.
- `ul.trend-list` with one `li.trend` per trend (add class `is-done` when status is `'Done'`): `link(title, link)` then `span.trend__status` (status). Note the parameter named `link` shadows the helper: destructure it as `{title, link: url, status}`.
