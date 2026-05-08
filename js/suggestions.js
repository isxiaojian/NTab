import { SEARCH_ENGINES } from './search.js';

let suggestController = null;
let searchRequestSeq = 0;

export async function fetchSuggestions(query, engine) {
  const eng = SEARCH_ENGINES[engine];
  if (!eng.getSuggestUrl) return [];

  try {
    if (suggestController) suggestController.abort();
    suggestController = new AbortController();
    const resp = await fetch(eng.getSuggestUrl(query), { signal: suggestController.signal });
    const data = await resp.json();
    return eng.parseSuggestions(data);
  } catch (e) {
    if (e.name !== 'AbortError') return [];
    return [];
  }
}

export function createSearchManager(input, resultsEl, resultsInnerEl) {
  let activeIndex = -1;
  let currentResults = [];
  let filledFromDropdown = false;
  let debounceTimer = null;

  function collectSelectableItems() {
    return resultsInnerEl.querySelectorAll('.search-result-item, .search-suggestion-item');
  }

  function show() {
    resultsEl.classList.add('show');
  }

  function hide() {
    resultsEl.classList.remove('show');
    activeIndex = -1;
  }

  function updateActive() {
    const items = collectSelectableItems();
    items.forEach((el, i) => {
      el.classList.toggle('active', i === activeIndex);
      if (i === activeIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function handleInput(query, getSuggestions, renderSuggestions, renderResults) {
    filledFromDropdown = false;
    const queryLower = query.trim().toLowerCase();
    const requestSeq = ++searchRequestSeq;

    clearTimeout(debounceTimer);
    if (!query.trim()) {
      hide();
      return;
    }

    debounceTimer = setTimeout(async () => {
      if (requestSeq !== searchRequestSeq || query !== input.value.trim()) return;

      resultsInnerEl.innerHTML = '';

      const suggestions = await getSuggestions(query.trim());
      if (requestSeq !== searchRequestSeq || query !== input.value.trim()) return;

      if (suggestions.length) {
        renderSuggestions(suggestions.slice(0, 6));
      }

      const results = renderResults(queryLower);
      if (results.length) {
        renderResults(results);
      }

      if (!suggestions.length && !results.length) {
        resultsInnerEl.innerHTML = '<div class="search-results-empty">无匹配结果</div>';
      }

      show();
    }, 150);
  }

  function handleKeydown(e, onSearch) {
    const query = input.value.trim();

    if (e.key === 'ArrowDown') {
      if (!resultsEl.classList.contains('show')) return;
      e.preventDefault();
      const items = collectSelectableItems();
      if (activeIndex < items.length - 1) {
        activeIndex++;
        updateActive();
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      if (!resultsEl.classList.contains('show')) return;
      e.preventDefault();
      if (activeIndex > 0) {
        activeIndex--;
        updateActive();
      }
      return;
    }

    if (e.key === 'Escape') {
      if (resultsEl.classList.contains('show')) {
        e.preventDefault();
        hide();
      }
      return;
    }

    if (e.key !== 'Enter') return;
    if (!query && !filledFromDropdown) return;

    if (resultsEl.classList.contains('show')) {
      const items = collectSelectableItems();
      if (items.length > 0) {
        const idx = activeIndex >= 0 ? activeIndex : 0;
        const item = items[idx];
        if (item) {
          const type = item.dataset.type;
          if (type === 'suggestion') {
            const text = item.querySelector('.search-suggestion-text')?.textContent || '';
            if (text) {
              input.value = text;
              filledFromDropdown = true;
              hide();
              return;
            }
          } else {
            const resultIdx = parseInt(item.dataset.index, 10);
            const result = currentResults[resultIdx];
            if (result?.url) {
              input.value = result.url;
              filledFromDropdown = true;
              hide();
              return;
            }
          }
        }
      }
    }

    filledFromDropdown = false;
    if (query) onSearch(query);
  }

  return {
    handleInput,
    handleKeydown,
    hide,
    get filledFromDropdown() { return filledFromDropdown; },
    set filledFromDropdown(v) { filledFromDropdown = v; },
    get currentResults() { return currentResults; },
    set currentResults(v) { currentResults = v; },
  };
}
