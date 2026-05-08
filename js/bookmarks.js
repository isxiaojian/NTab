import { hasPermission } from './permissions.js';

let cachedBookmarks = [];
let cachedHistoryItems = null;

export async function loadBookmarks() {
  try {
    if (!(await hasPermission('bookmarks'))) {
      cachedBookmarks = [];
      return;
    }
    const tree = await chrome.bookmarks.getTree();
    cachedBookmarks = flattenBookmarks(tree);
  } catch (_) {
    cachedBookmarks = [];
  }
}

function flattenBookmarks(nodes) {
  let result = [];
  for (const node of nodes) {
    if (node.url) {
      result.push({ title: node.title, url: node.url });
    }
    if (node.children) {
      result = result.concat(flattenBookmarks(node.children));
    }
  }
  return result;
}

export async function loadHistoryCache() {
  if (!(await hasPermission('history'))) return;
  cachedHistoryItems = await new Promise((resolve) => {
    chrome.history.search(
      { text: '', startTime: Date.now() - 365 * 24 * 60 * 60 * 1000, maxResults: 10000 },
      (results) => resolve(results || [])
    );
  });
}

export function performSearch(query) {
  const q = query.toLowerCase();
  const results = [];
  const seenUrls = new Set();

  for (const bm of cachedBookmarks) {
    if (results.length >= 15) break;
    if (
      (bm.title && bm.title.toLowerCase().includes(q)) ||
      (bm.url && bm.url.toLowerCase().includes(q))
    ) {
      if (!seenUrls.has(bm.url)) {
        seenUrls.add(bm.url);
        results.push({ title: bm.title, url: bm.url, source: 'bookmark' });
      }
    }
  }

  if (cachedHistoryItems) {
    for (const item of cachedHistoryItems) {
      if (results.length >= 15) break;
      if (
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.url && item.url.toLowerCase().includes(q))
      ) {
        if (!seenUrls.has(item.url)) {
          seenUrls.add(item.url);
          results.push({ title: item.title, url: item.url, source: 'history' });
        }
      }
    }
  }

  return results;
}
