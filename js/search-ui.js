import { setFavicon } from './favicon.js';

export function renderSuggestions(container, suggestions, onSelect) {
  const header = document.createElement('div');
  header.className = 'search-section-header';
  header.textContent = '搜索建议';
  container.appendChild(header);

  suggestions.forEach((text, i) => {
    const row = document.createElement('div');
    row.className = 'search-suggestion-item';
    row.dataset.searchIndex = i;
    row.dataset.type = 'suggestion';

    const icon = document.createElement('div');
    icon.className = 'search-suggestion-icon';
    icon.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>';

    const span = document.createElement('span');
    span.className = 'search-suggestion-text';
    span.textContent = text;

    row.append(icon, span);
    row.addEventListener('click', () => onSelect(text));
    container.appendChild(row);
  });
}

export function renderLocalResults(container, results, onSelect) {
  const header = document.createElement('div');
  header.className = 'search-section-header';
  header.textContent = '书签和历史';
  container.appendChild(header);

  results.forEach((item, i) => {
    const row = document.createElement('div');
    row.className = 'search-result-item';
    row.dataset.index = i;

    let domain;
    try {
      domain = new URL(item.url).hostname.replace(/^www\./, '');
    } catch {
      domain = item.url;
    }

    const icon = document.createElement('div');
    icon.className = 'search-result-icon';
    setFavicon(icon, item.url, domain, 14);

    const info = document.createElement('div');
    info.className = 'search-result-info';

    const title = document.createElement('div');
    title.className = 'search-result-title';
    title.textContent = item.title || domain;

    const url = document.createElement('div');
    url.className = 'search-result-url';
    url.textContent = item.url;

    info.append(title, url);

    const badge = document.createElement('span');
    badge.className = `search-result-badge ${item.source}`;
    badge.textContent = item.source === 'bookmark' ? '书签' : '历史';

    row.append(icon, info, badge);
    row.addEventListener('click', () => onSelect(item.url));
    container.appendChild(row);
  });
}
