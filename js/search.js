import { get, set } from './storage.js';

const ENGINE_KEY = 'ntab_search_engine';

export const SEARCH_ENGINES = {
  google: {
    name: 'Google',
    searchUrl: 'https://www.google.com/search?q=',
    getSuggestUrl: (q) => `https://suggestqueries.google.com/complete/search?client=chrome&q=${encodeURIComponent(q)}`,
    parseSuggestions: (data) => (data && Array.isArray(data[1])) ? data[1] : [],
  },
  bing: {
    name: 'Bing',
    searchUrl: 'https://www.bing.com/search?q=',
    getSuggestUrl: (q) => `https://api.bing.com/osjson.aspx?query=${encodeURIComponent(q)}`,
    parseSuggestions: (data) => (data && Array.isArray(data[1])) ? data[1] : [],
  },
  baidu: {
    name: '百度',
    searchUrl: 'https://www.baidu.com/s?wd=',
    getSuggestUrl: null,
    parseSuggestions: null,
  },
};

export async function loadEngine() {
  const saved = await get(ENGINE_KEY, 'google');
  return SEARCH_ENGINES[saved] ? saved : 'google';
}

export async function saveEngine(engine) {
  await set(ENGINE_KEY, engine);
}

export function doSearch(query, engine) {
  const urlPattern = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+[/#?]?.*$/i;
  const hasDot = /\./.test(query) && !/\s/.test(query);

  if (hasDot && urlPattern.test(query)) {
    const url = query.startsWith('http') ? query : `https://${query}`;
    chrome.tabs.update({ url });
  } else {
    const eng = SEARCH_ENGINES[engine];
    chrome.tabs.update({ url: eng.searchUrl + encodeURIComponent(query) });
  }
}
