import { get, set } from './storage.js';

const GROUPS_KEY = 'ntab_site_groups';

export const CATEGORIES = [
  { key: 'work', label: '工作', color: '#1a73e8', domains: ['github.com', 'gitlab.com', 'docs.google.com', 'notion.so', 'figma.com', 'linear.app', 'slack.com', 'trello.com'] },
  { key: 'study', label: '学习', color: '#0f9d58', domains: ['developer.mozilla.org', 'stackoverflow.com', 'wikipedia.org', 'medium.com', 'dev.to', 'coursera.org', 'udemy.com'] },
  { key: 'fun', label: '娱乐', color: '#db4437', domains: ['youtube.com', 'bilibili.com', 'netflix.com', 'reddit.com', 'twitter.com', 'x.com', 'instagram.com'] },
  { key: 'tool', label: '工具', color: '#f4b400', domains: ['google.com', 'bing.com', 'baidu.com', 'chatgpt.com', 'openai.com', 'translate.google.com', 'npmjs.com'] },
  { key: 'other', label: '其他', color: '#9aa0a6', domains: [] },
];

export const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.key, c]));
export const SITE_GROUP_KEYS = ['work', 'study', 'tool', 'other'];

export async function loadSiteGroups() {
  if (!globalThis.chrome?.runtime?.id) return {};
  try {
    const groups = await get(GROUPS_KEY, {});
    normalizeSiteGroups(groups);
    return groups;
  } catch (_) {
    return {};
  }
}

export async function saveSiteGroups(groups) {
  if (!globalThis.chrome?.runtime?.id) return;
  normalizeSiteGroups(groups);
  await set(GROUPS_KEY, groups);
}

function normalizeSiteGroups(groups) {
  for (const [url, group] of Object.entries(groups)) {
    if (!url || !CATEGORY_MAP.has(group)) {
      delete groups[url];
    }
  }
}

export function classifyDomain(domain) {
  for (const category of CATEGORIES) {
    if (category.key === 'other') continue;
    if (category.domains.some((known) => domain === known || domain.endsWith('.' + known))) {
      return category;
    }
  }
  return CATEGORIES[CATEGORIES.length - 1];
}

export function getEffectiveGroup(site, overrides) {
  if (site.group && CATEGORY_MAP.has(site.group)) return site.group;
  const manualGroup = overrides[site.url];
  if (manualGroup) return manualGroup;
  return classifyDomain(site.domain || '').key;
}
