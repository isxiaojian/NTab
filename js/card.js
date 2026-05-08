import { createElement } from './dom.js';
import { setFavicon, getDomainFromUrl, getColorForDomain, getInitial } from './favicon.js';
import { CATEGORY_MAP } from './groups.js';

export function createSiteCard(site, position, pinned) {
  const domain = site.domain || getDomainFromUrl(site.url);

  const card = createElement('div', {
    className: `site-card${site.pinned ? ' is-pinned' : ''}${site.locked ? ' is-locked' : ''}`,
    title: site.title || domain,
    dataset: {
      position: position.toString(),
      url: site.url,
      group: site.group || 'other',
    },
  });

  // Icon
  const icon = createElement('div', { className: 'site-icon' });
  setFavicon(icon, site.url, domain, 24);
  card.appendChild(icon);

  // Name
  const name = createElement('div', {
    className: 'site-name',
    textContent: site.title || domain,
  });
  card.appendChild(name);

  // Manual group label
  if (site.manualGroup) {
    const cat = CATEGORY_MAP.get(site.manualGroup);
    if (cat) {
      const groupLabel = createElement('div', {
        className: 'site-group-label',
        textContent: cat.label,
      });
      groupLabel.style.borderColor = cat.color;
      groupLabel.style.color = cat.color;
      card.appendChild(groupLabel);
    }
  }

  // Locked indicator
  const dot = createElement('div', {
    className: 'pinned-dot',
    title: '已锁定',
    html: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  });
  card.appendChild(dot);

  // Kebab menu button
  const kebab = createElement('button', {
    className: 'kebab-btn',
    html: '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><circle cx="8" cy="3" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="8" cy="13" r="1.5"/></svg>',
  });
  card.appendChild(kebab);

  return { card, kebab, name };
}
