import { CATEGORIES, classifyDomain } from './groups.js';

const CACHE_TTL = 2 * 60 * 1000; // 2 minutes
const statsCache = {};

const USAGE_RANGES = {
  today: { label: '今天', days: 1, fromStartOfDay: true },
  '7d': { label: '7天', days: 7 },
  '30d': { label: '30天', days: 30 },
};

export function getUsageRange(rangeKey) {
  const now = Date.now();
  const config = USAGE_RANGES[rangeKey] || USAGE_RANGES.today;
  let start;

  if (config.fromStartOfDay) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    start = today.getTime();
  } else {
    start = now - config.days * 24 * 60 * 60 * 1000;
  }

  return { start, end: now };
}

export function getPreviousUsageRange(range, rangeKey) {
  const duration = range.end - range.start;
  if (rangeKey === 'today') {
    const previousStart = range.start - 24 * 60 * 60 * 1000;
    return { start: previousStart, end: previousStart + duration };
  }
  return { start: range.start - duration, end: range.start };
}

export async function collectUsageStats(startTime, endTime, cacheKey) {
  if (cacheKey && statsCache[cacheKey] && Date.now() - statsCache[cacheKey].ts < CACHE_TTL) {
    return statsCache[cacheKey].data;
  }

  const historyItems = await new Promise((resolve) => {
    chrome.history.search(
      { text: '', startTime, endTime, maxResults: 2000 },
      (results) => resolve(results || [])
    );
  });

  // Group by domain, keeping the representative URL for later getVisits
  const domainMap = new Map();
  for (const item of historyItems) {
    let parsed;
    try { parsed = new URL(item.url); } catch { continue; }
    const domain = parsed.hostname.replace(/^www\./, '');
    const existing = domainMap.get(domain);
    if (!existing || (item.lastVisitTime && item.lastVisitTime > existing.lastVisitTime)) {
      domainMap.set(domain, {
        domain,
        title: item.title || domain,
        url: `${parsed.protocol}//${parsed.hostname}/`,
        representativeUrl: item.url,
      });
    }
  }

  // Fetch visit counts — one call per domain instead of per URL
  const domains = [];
  const CONCURRENCY = 8;
  const entries = [...domainMap.values()];

  for (let i = 0; i < entries.length; i += CONCURRENCY) {
    const batch = entries.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(async (entry) => {
      const visits = await getVisitsForUrl(entry.representativeUrl);
      const count = visits.filter((v) =>
        v.visitTime >= startTime && v.visitTime < endTime
      ).length;
      if (count > 0) {
        domains.push({ ...entry, count });
      }
    }));
  }

  domains.sort((a, b) => b.count - a.count);
  const totalVisits = domains.reduce((sum, item) => sum + item.count, 0);
  const categoryTotals = buildCategoryTotals(domains);

  const stats = {
    totalVisits,
    activeDomains: domains.length,
    topDomain: domains[0] || null,
    domains,
    categoryTotals,
  };

  if (cacheKey) {
    statsCache[cacheKey] = { data: stats, ts: Date.now() };
  }

  return stats;
}

function getVisitsForUrl(url) {
  return new Promise((resolve) => {
    chrome.history.getVisits({ url }, (visits) => resolve(visits || []));
  });
}

function buildCategoryTotals(domains) {
  const totals = new Map(CATEGORIES.map((category) => [category.key, { ...category, count: 0 }]));

  for (const item of domains) {
    const category = classifyDomain(item.domain);
    totals.get(category.key).count += item.count;
  }

  return [...totals.values()].filter((category) => category.count > 0);
}
