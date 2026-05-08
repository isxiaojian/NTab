import { loadPinned, savePinned, loadHidden, saveHidden, findFirstFreePosition } from './dragdrop.js';
import { loadSiteGroups, saveSiteGroups } from './groups.js';
import { fetchDynamicSites } from './frecency.js';
import { buildMergedGrid, renderGrid } from './grid.js';
import { showFormModal } from './form-modal.js';

export async function loadTopSites(state, sitesGrid, dragState) {
  sitesGrid.innerHTML = '<div class="loading">加载中...</div>';

  try {
    const [pinned, sites, hiddenSet, groups] = await Promise.all([
      loadPinned(),
      fetchDynamicSites(),
      loadHidden(),
      loadSiteGroups(),
    ]);

    state.siteGroupOverrides = groups;
    state.cachedDynamicSites = sites.filter((s) => !hiddenSet.has(s.url));
    buildAndRender(pinned, state, sitesGrid, dragState);
  } catch {
    sitesGrid.innerHTML = '<div class="loading">无法加载常用网站</div>';
  }
}

export function buildAndRender(pinned, state, sitesGrid, dragState) {
  const slots = buildMergedGrid(pinned, state.cachedDynamicSites, state.siteGroupOverrides);
  renderGrid(sitesGrid, slots, pinned, {
    onDrop: async (srcPos, dstPos, p) => handleDrop(srcPos, dstPos, p, state, sitesGrid, dragState),
    onMenu: (card, position, site, p, kebab) => context.onMenu(card, position, site, p, kebab),
    onRename: (nameEl, position, p) => context.onRename(nameEl, position, p),
  }, dragState);
  state.currentSlots = slots;
  if (context.onAfterRender) context.onAfterRender();
}

export function applySiteFilters(activeSiteGroup, queryLower = '') {
  const cards = document.querySelectorAll('.site-card');
  cards.forEach((card) => {
    const name = (card.querySelector('.site-name')?.textContent || '').toLowerCase();
    const title = (card.title || '').toLowerCase();
    const group = card.dataset.group || 'other';
    const matchesQuery = !queryLower || name.includes(queryLower) || title.includes(queryLower);
    const matchesGroup = activeSiteGroup === 'all' || group === activeSiteGroup;
    card.classList.toggle('filtered-out', !matchesQuery || !matchesGroup);
  });
}

export async function handleDrop(srcPos, dstPos, pinned, state, sitesGrid, dragState) {
  const srcSite = state.currentSlots[srcPos];
  const dstSite = state.currentSlots[dstPos];
  if (!srcSite) return;
  if (dstSite && dstSite.locked) return;

  if (!srcSite.pinned && dstSite && !dstSite.pinned) {
    const srcIdx = state.cachedDynamicSites.findIndex(s => s.url === srcSite.url);
    const dstIdx = state.cachedDynamicSites.findIndex(s => s.url === dstSite.url);
    if (srcIdx >= 0 && dstIdx >= 0) {
      [state.cachedDynamicSites[srcIdx], state.cachedDynamicSites[dstIdx]] =
        [state.cachedDynamicSites[dstIdx], state.cachedDynamicSites[srcIdx]];
    }
    buildAndRender(pinned, state, sitesGrid, dragState);
    return;
  }

  const newPinned = {};
  for (const [pos, site] of Object.entries(pinned)) {
    const oldPos = parseInt(pos, 10);
    let newPos = oldPos;
    if (oldPos === srcPos) newPos = dstPos;
    else if (dstSite && oldPos === dstPos) newPos = srcPos;
    newPinned[newPos] = site;
  }

  if (!srcSite.pinned) {
    newPinned[dstPos] = { url: srcSite.url, title: srcSite.title, locked: false };
  }

  await savePinned(newPinned);
  buildAndRender(newPinned, state, sitesGrid, dragState);
}

export async function applyManualGroup(site, group, state, sitesGrid, dragState) {
  if (!site?.url) return;
  if (!group) {
    delete state.siteGroupOverrides[site.url];
  } else {
    state.siteGroupOverrides[site.url] = group;
  }
  await saveSiteGroups(state.siteGroupOverrides);
  buildAndRender(await loadPinned(), state, sitesGrid, dragState);
}

export async function togglePin(position, site, pinned, state, sitesGrid, dragState) {
  for (const [pos, s] of Object.entries(pinned)) {
    if (s.url === site.url) delete pinned[pos];
  }
  pinned[position] = { url: site.url, title: site.title, locked: true };
  await savePinned(pinned);
  buildAndRender(pinned, state, sitesGrid, dragState);
}

export async function removeCard(position, site, pinned, state, sitesGrid, dragState) {
  if (!site.pinned) return;
  delete pinned[position];
  const hiddenSet = await loadHidden();
  hiddenSet.add(site.url);
  await saveHidden(hiddenSet);
  state.cachedDynamicSites = state.cachedDynamicSites.filter((s) => s.url !== site.url);
  await savePinned(pinned);
  buildAndRender(pinned, state, sitesGrid, dragState);
}

export async function removeDynamicSite(site, pinned, state, sitesGrid, dragState) {
  const hiddenSet = await loadHidden();
  hiddenSet.add(site.url);
  await saveHidden(hiddenSet);
  state.cachedDynamicSites = state.cachedDynamicSites.filter((s) => s.url !== site.url);
  buildAndRender(pinned, state, sitesGrid, dragState);
}

export function startRename(nameEl, position, pinned, state, sitesGrid, dragState) {
  const currentName = nameEl.textContent;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'rename-input';
  input.value = currentName;
  input.maxLength = 30;

  nameEl.classList.add('editing');
  nameEl.parentNode.insertBefore(input, nameEl.nextSibling);
  input.focus();
  input.select();

  const finish = async () => {
    const newName = input.value.trim() || currentName;
    input.remove();
    nameEl.classList.remove('editing');
    nameEl.textContent = newName;

    if (pinned[position]) {
      pinned[position].title = newName;
      await savePinned(pinned);
    } else {
      const site = state.currentSlots[position];
      if (site) {
        pinned[position] = { url: site.url, title: newName, locked: false };
        await savePinned(pinned);
        buildAndRender(pinned, state, sitesGrid, dragState);
      }
    }
  };

  input.addEventListener('blur', finish);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish();
    if (e.key === 'Escape') { input.value = currentName; finish(); }
  });
}

export async function showEditUrlModal(position, site, pinned, state, sitesGrid, dragState) {
  const titleValue = (pinned[position] && pinned[position].title) || site.title || '';
  showFormModal('编辑网站', site.url, titleValue, async (url, name) => {
    if (pinned[position]) {
      pinned[position].url = url;
      pinned[position].title = name;
    } else {
      pinned[position] = { url, title: name, locked: false };
    }
    await savePinned(pinned);
    buildAndRender(pinned, state, sitesGrid, dragState);
  });
}

export async function showAddForm(pinned, state, sitesGrid, dragState) {
  showFormModal('添加网站', '', '', async (url, name) => {
    for (const [pos, s] of Object.entries(pinned)) {
      if (s.url === url) delete pinned[pos];
    }

    const targetPos = findFirstFreePosition(pinned);
    if (targetPos < 0) return;

    const hiddenSet = await loadHidden();
    hiddenSet.delete(url);
    await saveHidden(hiddenSet);

    state.cachedDynamicSites = state.cachedDynamicSites.filter((s) => s.url !== url);
    pinned[targetPos] = { url, title: name, locked: false };
    await savePinned(pinned);
    buildAndRender(pinned, state, sitesGrid, dragState);
  });
}

// Context passed through to card menu and grid callbacks
export const context = {
  groupMap: null,
  groupKeys: null,
  onMenu: null,
  onRename: null,
  onEditUrl: null,
  onSetGroup: null,
  onPin: null,
  onUnpin: null,
  onRemove: null,
  onRemoveDynamic: null,
  onAfterRender: null,
};
