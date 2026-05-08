const SITE_NAMES = {
  'github.com': 'GitHub', 'gitlab.com': 'GitLab',
  'developer.mozilla.org': 'MDN', 'stackoverflow.com': 'Stack Overflow',
  'youtube.com': 'YouTube', 'bilibili.com': 'Bilibili',
  'google.com': 'Google', 'docs.google.com': 'Google Docs',
  'notion.so': 'Notion', 'figma.com': 'Figma',
  'slack.com': 'Slack', 'trello.com': 'Trello',
  'medium.com': 'Medium', 'reddit.com': 'Reddit',
  'twitter.com': 'Twitter', 'x.com': 'X',
  'instagram.com': 'Instagram', 'facebook.com': 'Facebook',
  'netflix.com': 'Netflix', 'wikipedia.org': 'Wikipedia',
  'npmjs.com': 'npm', 'chatgpt.com': 'ChatGPT',
  'openai.com': 'OpenAI', 'translate.google.com': 'Google Translate',
  'coursera.org': 'Coursera', 'udemy.com': 'Udemy',
  'dev.to': 'DEV', 'linear.app': 'Linear',
  'linkedin.com': 'LinkedIn', 'amazon.com': 'Amazon',
  'spotify.com': 'Spotify', 'discord.com': 'Discord',
  'zoom.us': 'Zoom', 'v2ex.com': 'V2EX', 'juejin.cn': '掘金',
  'zhihu.com': '知乎', 'baidu.com': '百度',
  'taobao.com': '淘宝', 'jd.com': '京东',
};

export function formatSiteTitle(hostname) {
  const clean = hostname.replace(/^www\./, '');
  if (SITE_NAMES[clean]) return SITE_NAMES[clean];
  const name = clean.split('.')[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const COLORS = [
  '#6c63ff', '#e91e63', '#2196f3', '#4caf50', '#ff9800',
  '#9c27b0', '#00bcd4', '#ff5722', '#607d8b', '#795548',
  '#f44336', '#3f51b5', '#009688', '#cddc39', '#8bc34a',
];

export function getColorForDomain(domain) {
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = domain.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

export function getInitial(domain) {
  return (domain.replace(/^www\./, '')[0] || '?').toUpperCase();
}

export function getDomainFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function setFavicon(container, url, domain, size) {
  const isExtension = !!globalThis.chrome?.runtime?.id;

  if (!isExtension) {
    const fb = document.createElement('div');
    fb.className = 'fallback';
    fb.style.background = getColorForDomain(domain);
    fb.textContent = getInitial(domain);
    container.appendChild(fb);
    return;
  }

  const dpr = Math.ceil(window.devicePixelRatio || 1);
  const img = document.createElement('img');
  img.src = `chrome-extension://${chrome.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(url)}&size=${size * dpr}`;
  img.width = size;
  img.height = size;
  img.onerror = () => {
    img.style.display = 'none';
    const fb = document.createElement('div');
    fb.className = 'fallback';
    fb.style.background = getColorForDomain(domain);
    fb.textContent = getInitial(domain);
    container.appendChild(fb);
  };
  container.appendChild(img);
}
