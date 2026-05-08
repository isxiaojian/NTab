import { hasPermission } from './permissions.js';
import { formatSiteTitle } from './favicon.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DECAY_DAYS = 7;

export async function getTopSitesFromHistory() {
  const historyItems = await getCachedHistoryItems();
  const now = Date.now();

  const urlMap = new Map();
  for (const item of historyItems) {
    try {
      const u = new URL(item.url);
      const key = u.hostname;
      const existing = urlMap.get(key);
      if (existing) {
        existing.count += item.visitCount || 1;
        if (item.lastVisitTime && item.lastVisitTime > existing.lastVisitTime) {
          existing.lastVisitTime = item.lastVisitTime;
        }
      } else {
        urlMap.set(key, {
          title: formatSiteTitle(key),
          url: `${u.protocol}//${u.hostname}/`,
          count: item.visitCount || 1,
          lastVisitTime: item.lastVisitTime || 0,
        });
      }
    } catch (_) {}
  }

  return [...urlMap.values()]
    .map((item) => {
      const daysAgo = Math.max(0, (now - item.lastVisitTime) / DAY_MS);
      item.score = item.count * Math.exp(-daysAgo / DECAY_DAYS);
      return item;
    })
    .sort((a, b) => b.score - a.score);
}

async function getCachedHistoryItems() {
  return new Promise((resolve) => {
    chrome.history.search(
      { text: '', startTime: Date.now() - 90 * DAY_MS, maxResults: 5000 },
      (results) => resolve(results || [])
    );
  });
}

export async function fetchDynamicSites() {
  let sites = [];

  if (!globalThis.chrome?.runtime?.id) {
    return DEMO_SITES;
  }

  if (chrome.topSites) {
    sites = await new Promise((resolve) => {
      chrome.topSites.get((r) => resolve(r || []));
    });
  }

  if (sites.length < 40 && chrome.history && await hasPermission('history')) {
    const historySites = await getTopSitesFromHistory();
    const existingUrls = new Set(sites.map((s) => s.url));
    for (const hs of historySites) {
      if (!existingUrls.has(hs.url)) {
        existingUrls.add(hs.url);
        sites.push(hs);
        if (sites.length >= 40) break;
      }
    }
  }

  return sites;
}

const DEMO_SITES = [
  { title: 'GitHub', url: 'https://github.com/' },
  { title: 'MDN', url: 'https://developer.mozilla.org/' },
  { title: 'YouTube', url: 'https://youtube.com/' },
  { title: 'Google', url: 'https://google.com/' },
  { title: 'Notion', url: 'https://notion.so/' },
  { title: 'Stack Overflow', url: 'https://stackoverflow.com/' },
  { title: 'ChatGPT', url: 'https://chatgpt.com/' },
  { title: 'Bilibili', url: 'https://bilibili.com/' },
];
