import { h, s, link, domainOf, clear } from './dom.js';

/**
 * Renders the progress view into the provided element.
 * @param {HTMLElement} el The element to render into.
 * @param {object} vm The view model containing data.
 * @param {object} actions An object containing action handlers (not used in this pure view, but required by signature).
 */
export function render(el, vm, actions) {
  clear(el);

  const { tracks, dsa, stats } = vm;

  // 1. Section Head
  const sectionHead = h('div', { class: 'section-head' }, h('h2', { class: 'section-title' }, 'Your statistics'));
  el.append(sectionHead);

  // 2. Stats
  const statsDiv = h('div', { class: 'stats' });

  // Ring visualization
  const C = 2 * Math.PI * 52;
  const ringSvg = s('svg', {
    attrs: { viewBox: '0 0 120 120', class: 'ring__svg', 'aria-hidden': 'true' }
  },
    s('circle', { attrs: { class: 'ring__track', cx: 60, cy: 60, r: 52 } }),
    s('circle', {
      attrs: {
        class: 'ring__value',
        cx: 60,
        cy: 60,
        r: 52,
        'stroke-dasharray': C,
        'stroke-dashoffset': C * (1 - (stats.planPct / 100)),
      }
    })
  );

  const ringLabel = h('div', { class: 'ring__label' },
    h('b', { class: 'ring__num' }, String(stats.hoursDone)),
    h('span', { class: 'ring__unit' }, 'hours studied')
  );

  const ringContainer = h('div', { class: 'ring' }, ringSvg, ringLabel);
  statsDiv.append(ringContainer);

  // Badges list
  const badges = h('ul', { class: 'badges' },
    h('li', { class: 'badge' }, h('b', null, String(stats.dsaSolved)), h('span', null, 'DSA solved')),
    h('li', { class: 'badge' }, h('b', null, String(stats.streak)), h('span', null, 'day streak')),
    h('li', { class: 'badge' }, h('b', null, `${stats.planPct}%`), h('span', null, 'of plan done'))
  );
  statsDiv.append(badges);

  el.append(statsDiv);

  // 3. Track List
  const trackList = h('ul', { class: 'track-list' },
    tracks.map(track =>
      h('li', { class: 'track' },
        h('span', { class: 'track__thumb', attrs: { 'data-track': track.tab } }, null),
        h('span', { class: 'track__name' }, track.tab),
        h('span', { class: 'track__pct' }, `${track.pct}%`),
        h('div', {
          class: 'bar',
          attrs: {
            role: 'progressbar',
            'aria-valuenow': track.pct,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-label': `${track.tab} progress`,
          }
        },
          h('span', { class: 'bar__fill', style: { width: `${track.pct}%` } })
        )
      )
    )
  );
  el.append(trackList);

  // 4. DSA section
  const dsaDiv = h('div', { class: 'dsa' },
    // DSA by Category
    h('h3', { class: 'subhead' }, 'DSA by pattern'),
    h('ul', { class: 'dsa-cats' },
      dsa.byCategory.map(cat =>
        h('li', { class: 'dsa-cat' },
          h('span', { class: 'dsa-cat__name' }, cat.category),
          h('span', { class: 'dsa-cat__count' }, `${cat.done}/${cat.total}`)
        )
      )
    ),

    // DSA by Difficulty
    h('h3', { class: 'subhead' }, 'By difficulty'),
    h('ul', { class: 'dsa-diff' },
      ['Easy', 'Medium', 'Hard'].map(name => {
        const difficultyData = dsa.byDifficulty[name];
        if (!difficultyData) return null;
        return h('li', { class: 'diff', attrs: { 'class': `diff--${name.toLowerCase()}` } },
          `${name} ${difficultyData.done}/${difficultyData.total}`
        );
      }).filter(Boolean)
    )
  );
  el.append(dsaDiv);
}
