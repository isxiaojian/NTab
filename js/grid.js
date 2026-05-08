import { createSiteCard } from './card.js';
import { getDomainFromUrl } from './favicon.js';
import { getEffectiveGroup } from './groups.js';
import { initDragDrop } from './dragdrop.js';

const MAX_SLOTS = 40;

export function buildMergedGrid(pinned, dynamicSites, groupOverrides) {
  const slots = new Array(MAX_SLOTS).fill(null);
  const pinnedUrls = new Set();

  for (const [pos, site] of Object.entries(pinned)) {
    const idx = parseInt(pos, 10);
    if (idx < MAX_SLOTS) {
      const domain = getDomainFromUrl(site.url);
      slots[idx] = {
        ...site,
        domain,
        group: getEffectiveGroup({ ...site, domain }, groupOverrides),
        pinned: true,
        locked: !!site.locked,
        position: idx,
      };
      pinnedUrls.add(site.url);
    }
  }

  let di = 0;
  for (let i = 0; i < MAX_SLOTS; i++) {
    if (slots[i]) continue;
    while (di < dynamicSites.length && pinnedUrls.has(dynamicSites[di].url)) {
      di++;
    }
    if (di < dynamicSites.length) {
      const site = dynamicSites[di];
      const domain = getDomainFromUrl(site.url);
      slots[i] = {
        ...site,
        domain,
        group: getEffectiveGroup({ ...site, domain }, groupOverrides),
        pinned: false,
        position: i,
      };
      di++;
    }
  }

  return slots;
}

export function renderGrid(gridEl, slots, pinned, onCardAction, dragState) {
  gridEl.innerHTML = '';

  const dragHandlers = initDragDrop(gridEl, slots, pinned, onCardAction.onDrop, dragState);

  const hasContent = slots.some((s) => s !== null);
  if (!hasContent) {
    gridEl.innerHTML = '<div class="loading">暂无数据，继续浏览网页后将自动出现</div>';
    return;
  }

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < slots.length; i++) {
    const site = slots[i];
    if (!site) continue;

    const { card, kebab, name } = createSiteCard(site, i, pinned);

    // Navigation
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (e.button === 1 || e.ctrlKey || e.metaKey) {
        chrome.tabs.create({ url: site.url, active: false });
      } else {
        chrome.tabs.update({ url: site.url });
      }
    });

    // Kebab menu
    kebab.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onCardAction.onMenu?.(card, i, site, pinned, kebab);
    });

    // Drag & Drop
    card.draggable = true;
    card.addEventListener('dragstart', (e) => dragHandlers.handleDragStart(e, i));
    card.addEventListener('dragend', dragHandlers.handleDragEnd);
    card.addEventListener('dragover', dragHandlers.handleDragOver);
    card.addEventListener('dragleave', dragHandlers.handleDragLeave);
    card.addEventListener('drop', dragHandlers.handleDrop);

    // Context menu
    card.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      onCardAction.onMenu?.(card, i, site, pinned);
    });

    // Inline rename
    name.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onCardAction.onRename?.(name, i, pinned);
    });

    fragment.appendChild(card);
  }

  gridEl.appendChild(fragment);

  onCardAction.onRendered?.();
}
