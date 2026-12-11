import { h, s, link, domainOf, clear } from './dom.js';

export function render(el, vm) {
  clear(el);

  // --- News Section ---
  const newsHead = h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'Cyber news'));
  el.append(newsHead);

  if (vm.news.length === 0) {
    const emptyNews = h('p', { class: 'empty' }, 'No news this week yet.');
    el.append(emptyNews);
  } else {
    const newsGrid = h('div', { class: 'news-grid' });

    vm.news.forEach((newsItem) => {
      const card = h('article', { class: 'news-card' },
        h('span', { class: 'pill' }, newsItem.attackType),
        h('span', { class: 'news-card__date' }, newsItem.date),
        h('h3', { class: 'news-card__title' }, link(newsItem.title, newsItem.sourceUrl)),
        h('p', { class: 'news-card__org' }, newsItem.org),
        h('span', { class: 'news-card__src' }, domainOf(newsItem.sourceUrl))
      );
      newsGrid.append(card);
    });

    el.append(newsGrid);
  }

  // --- Trends Section ---
  const trendsHead = h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'AI trends'));
  el.append(trendsHead);

  const trendList = h('ul', { class: 'trend-list' });

  vm.trends.forEach((trendItem) => {
    const li = h('li', { class: 'trend', ...(trendItem.status === 'Done' ? { class: 'is-done' } : {}) },
      link(trendItem.title, trendItem.link),
      h('span', { class: 'trend__status' }, trendItem.status)
    );
    trendList.append(li);
  });

  el.append(trendList);
}
