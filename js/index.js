import { loadTheme, toggleTheme } from './theme.js';
import { initClock } from './clock.js';
import { loadEngine, saveEngine, doSearch } from './search.js';
import { fetchSuggestions, createSearchManager } from './suggestions.js';
import { loadBookmarks, loadHistoryCache, performSearch } from './bookmarks.js';
import { renderSuggestions, renderLocalResults } from './search-ui.js';
import { showCardMenu } from './card-menu.js';
import { CATEGORY_MAP, SITE_GROUP_KEYS } from './groups.js';
import { hasPermission, requestPermissions } from './permissions.js';
import { collectUsageStats, getUsageRange, getPreviousUsageRange } from './collector.js';
import { renderUsageStats, renderHistoryPermissionPrompt } from './renderer.js';
import {
  loadTopSites, buildAndRender, applySiteFilters, handleDrop,
  applyManualGroup, togglePin, removeCard, removeDynamicSite,
  startRename, showEditUrlModal, showAddForm, context,
} from './sites-controller.js';

// Theme
loadTheme();
document.getElementById('themeToggle').addEventListener('click', toggleTheme);

// Clock
initClock(document.getElementById('clock'));

// State
const state = {
  currentEngine: 'google',
  activeSiteGroup: 'all',
  currentSlots: [],
  siteGroupOverrides: {},
  cachedDynamicSites: [],
  currentUsageRange: 'today',
};
const dragState = { pos: null };

// DOM
const searchInput = document.getElementById('search');
const searchClear = document.getElementById('searchClear');
const searchResults = document.getElementById('searchResults');
const searchResultsInner = document.getElementById('searchResultsInner');
const engineBtn = document.getElementById('engineBtn');
const engineDropdown = document.getElementById('engineDropdown');
const sitesGrid = document.getElementById('sitesGrid');
const siteGroupTabsEl = document.getElementById('siteGroupTabs');
const rankPanel = document.getElementById('rankPanel');
const usageContent = document.getElementById('usageContent');
const usageTabs = document.getElementById('usageTabs');

// Wire context for card-menu callbacks
context.groupMap = CATEGORY_MAP;
context.groupKeys = SITE_GROUP_KEYS;
context.onMenu = (card, pos, site, pinned, kebab) => showCardMenu(card, pos, site, pinned, kebab, context);
context.onRename = (nameEl, pos, pinned) => startRename(nameEl, pos, pinned, state, sitesGrid, dragState);
context.onEditUrl = (pos, site, pinned) => showEditUrlModal(pos, site, pinned, state, sitesGrid, dragState);
context.onSetGroup = (site, key) => applyManualGroup(site, key, state, sitesGrid, dragState);
context.onPin = (pos, site, pinned) => togglePin(pos, site, pinned, state, sitesGrid, dragState);
context.onUnpin = async (pos, pinned) => {
  delete pinned[pos];
  await (await import('./dragdrop.js')).savePinned(pinned);
  buildAndRender(pinned, state, sitesGrid, dragState);
};
context.onRemove = (pos, site, pinned) => removeCard(pos, site, pinned, state, sitesGrid, dragState);
context.onRemoveDynamic = (site, pinned) => removeDynamicSite(site, pinned, state, sitesGrid, dragState);
context.onAfterRender = () => applySiteFilters(state.activeSiteGroup);

// Search
const searchManager = createSearchManager(searchInput, searchResults, searchResultsInner);

// Engine UI
function updateEngineUI() {
  const icon = document.getElementById('engineBtnIcon');
  if (icon) {
    const engines = {
      google: { letter: 'G', color: '#4285F4', fontSize: 13 },
      bing: { letter: 'BI', color: '#00809D', fontSize: 10 },
      baidu: { letter: '百', color: '#2932E1', fontSize: 10 },
    };
    const e = engines[state.currentEngine] || engines.google;
    icon.innerHTML = `<circle cx="12" cy="12" r="12" fill="${e.color}"/><text x="12" y="16" text-anchor="middle" font-size="${e.fontSize}" font-weight="700" fill="#fff">${e.letter}</text>`;
  }
  document.querySelectorAll('.engine-option').forEach((opt) => {
    opt.classList.toggle('active', opt.dataset.engine === state.currentEngine);
  });
}

engineBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  engineDropdown.classList.toggle('show');
});

engineDropdown.addEventListener('click', (e) => {
  const opt = e.target.closest('.engine-option');
  if (opt) {
    state.currentEngine = opt.dataset.engine;
    saveEngine(state.currentEngine);
    updateEngineUI();
    engineDropdown.classList.remove('show');
  }
});

document.addEventListener('click', (e) => {
  if (!engineDropdown.contains(e.target) && e.target !== engineBtn) {
    engineDropdown.classList.remove('show');
  }
});

// Search input
searchClear.addEventListener('click', () => {
  searchInput.value = '';
  searchClear.classList.remove('visible');
  searchManager.hide();
  applySiteFilters(state.activeSiteGroup);
  searchInput.focus();
});

searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim();
  searchClear.classList.toggle('visible', query.length > 0);
  applySiteFilters(state.activeSiteGroup, query.toLowerCase());

  searchManager.handleInput(
    query,
    (q) => fetchSuggestions(q, state.currentEngine),
    (suggestions) => {
      if (suggestions.length) {
        renderSuggestions(searchResultsInner, suggestions.slice(0, 6), (text) => {
          searchInput.value = text;
          searchManager.hide();
          doSearch(text, state.currentEngine);
        });
      }
    },
    (queryOrResults) => {
      // handleInput expects this callback to both search (when given a string)
      // and render (when given an array). We detect which case by type.
      if (typeof queryOrResults === 'string') {
        return performSearch(queryOrResults);
      }
      searchManager.currentResults = queryOrResults;
      if (queryOrResults.length) {
        renderLocalResults(searchResultsInner, queryOrResults, (url) => {
          chrome.tabs.update({ url });
          searchManager.hide();
        });
      }
    }
  );
});

searchInput.addEventListener('keydown', (e) => {
  searchManager.handleKeydown(e, (query) => {
    searchManager.hide();
    doSearch(query, state.currentEngine);
  });
});

document.addEventListener('click', (e) => {
  if (!searchResults.contains(e.target) && e.target !== searchInput) {
    searchManager.hide();
  }
});

// Group tabs
siteGroupTabsEl.addEventListener('click', (e) => {
  const tab = e.target.closest('.site-group-tab');
  if (!tab) return;
  state.activeSiteGroup = tab.dataset.group;
  document.querySelectorAll('.site-group-tab').forEach((item) => {
    item.classList.toggle('active', item.dataset.group === state.activeSiteGroup);
  });
  applySiteFilters(state.activeSiteGroup);
});

siteGroupTabsEl.addEventListener('dragover', (e) => {
  const tab = e.target.closest('.site-group-tab');
  if (tab) { e.preventDefault(); tab.classList.add('drag-over'); }
});

siteGroupTabsEl.addEventListener('dragleave', (e) => {
  const tab = e.target.closest('.site-group-tab');
  if (tab) tab.classList.remove('drag-over');
});

siteGroupTabsEl.addEventListener('drop', async (e) => {
  const tab = e.target.closest('.site-group-tab');
  if (!tab || dragState.pos === null) return;
  e.preventDefault();
  e.stopPropagation();
  tab.classList.remove('drag-over');

  const site = state.currentSlots[dragState.pos];
  if (site) {
    await applyManualGroup(site, tab.dataset.group, state, sitesGrid, dragState);
    state.activeSiteGroup = tab.dataset.group;
    document.querySelectorAll('.site-group-tab').forEach((item) => {
      item.classList.toggle('active', item.dataset.group === state.activeSiteGroup);
    });
  }
});

// Refresh
document.getElementById('refreshBtn').addEventListener('click', async () => {
  const btn = document.getElementById('refreshBtn');
  const svg = btn.querySelector('svg');
  if (btn.classList.contains('spinning')) return;
  btn.classList.add('spinning');
  svg.style.animation = 'spin 0.8s linear infinite';

  try {
    await loadTopSites(state, sitesGrid, dragState);
  } catch {}

  setTimeout(() => { svg.style.animation = ''; btn.classList.remove('spinning'); }, 300);
});

// Add site
document.getElementById('addSiteBtn').addEventListener('click', async () => {
  const { loadPinned } = await import('./dragdrop.js');
  showAddForm(await loadPinned(), state, sitesGrid, dragState);
});

// Rank panel
document.getElementById('rankToggle').addEventListener('click', () => {
  const isOpen = rankPanel.classList.toggle('open');
  const btn = document.getElementById('rankToggle');
  btn.classList.toggle('active', isOpen);
  btn.textContent = isOpen ? '收起统计' : '统计';
  if (isOpen) loadRanking();
});

usageTabs.addEventListener('click', (e) => {
  const tab = e.target.closest('.usage-tab');
  if (!tab) return;
  state.currentUsageRange = tab.dataset.range;
  document.querySelectorAll('.usage-tab').forEach((item) => {
    item.classList.toggle('active', item === tab);
  });
  loadRanking();
});

async function loadRanking() {
  usageContent.innerHTML = '<div class="usage-loading">加载中...</div>';

  try {
    if (!(await hasPermission('history'))) {
      renderHistoryPermissionPrompt(usageContent, async () => {
        const granted = await requestPermissions(['history']);
        if (!granted) return;
        await loadTopSites(state, sitesGrid, dragState);
        await loadRanking();
      });
      return;
    }

    const range = getUsageRange(state.currentUsageRange);
    const previousRange = getPreviousUsageRange(range, state.currentUsageRange);
    const [currentStats, previousStats] = await Promise.all([
      collectUsageStats(range.start, range.end, state.currentUsageRange),
      collectUsageStats(previousRange.start, previousRange.end, state.currentUsageRange + '_prev'),
    ]);

    renderUsageStats(usageContent, currentStats, previousStats, state.currentUsageRange);
  } catch {
    usageContent.innerHTML = '<div class="usage-empty">无法加载使用统计</div>';
  }
}

// Init
(async () => {
  state.currentEngine = await loadEngine();
  updateEngineUI();
  await Promise.all([loadBookmarks(), loadHistoryCache()]);
  await loadTopSites(state, sitesGrid, dragState);
})();
