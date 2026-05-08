import { setFavicon, getDomainFromUrl } from './favicon.js';
import { classifyDomain } from './groups.js';

export function renderUsageStats(container, stats, previousStats, rangeKey) {
  container.innerHTML = '';

  if (!stats.totalVisits) {
    container.innerHTML = '<div class="usage-empty">这个时间段暂无浏览记录</div>';
    return;
  }

  // Summary
  const summary = document.createElement('div');
  summary.className = 'usage-summary';
  summary.appendChild(createUsageMetric(formatCount(stats.totalVisits), '访问次数'));
  summary.appendChild(createUsageMetric(formatCount(stats.activeDomains), '活跃站点'));
  summary.appendChild(createUsageMetric(stats.topDomain ? stats.topDomain.domain : '-', '最常访问'));
  container.appendChild(summary);

  // Trend
  const trendData = formatTrend(stats.totalVisits, previousStats.totalVisits, rangeKey);
  const trend = document.createElement('div');
  trend.className = `usage-trend ${trendData.cls}`;
  trend.textContent = trendData.text;
  container.appendChild(trend);

  // Top sites
  renderTopList(container, stats.domains.slice(0, 10));

  // Categories
  renderCategoryBars(container, stats.categoryTotals, stats.totalVisits);
}

function createUsageMetric(value, label) {
  const metric = document.createElement('div');
  metric.className = 'usage-metric';

  const valueEl = document.createElement('div');
  valueEl.className = 'usage-metric-value';
  valueEl.textContent = value;

  const labelEl = document.createElement('div');
  labelEl.className = 'usage-metric-label';
  labelEl.textContent = label;

  metric.appendChild(valueEl);
  metric.appendChild(labelEl);
  return metric;
}

function renderTopList(container, domains) {
  const section = document.createElement('div');
  section.className = 'usage-section';

  const title = document.createElement('div');
  title.className = 'usage-section-title';
  title.textContent = 'TOP 网站';
  section.appendChild(title);

  const list = document.createElement('ol');
  list.className = 'rank-list';

  domains.forEach((item, i) => {
    const category = classifyDomain(item.domain);
    const li = document.createElement('li');
    li.className = 'rank-item';
    li.title = `${item.domain} - 访问 ${item.count} 次`;

    const num = document.createElement('span');
    num.className = 'rank-num';
    num.textContent = i + 1;

    const icon = document.createElement('span');
    icon.className = 'rank-favicon';
    setFavicon(icon, item.url, item.domain, 12);

    const domain = document.createElement('span');
    domain.className = 'rank-domain';
    domain.textContent = item.domain;

    li.style.borderLeftColor = category.color;

    const count = document.createElement('span');
    count.className = 'rank-count';
    count.textContent = formatCount(item.count);

    li.append(num, icon, domain, count);
    li.addEventListener('click', (e) => {
      if (e.button === 1 || e.ctrlKey || e.metaKey) {
        chrome.tabs.create({ url: item.url, active: false });
      } else {
        chrome.tabs.update({ url: item.url });
      }
    });

    list.appendChild(li);
  });

  section.appendChild(list);
  container.appendChild(section);
}

function renderCategoryBars(container, categories, totalVisits) {
  const section = document.createElement('div');
  section.className = 'usage-section';

  const title = document.createElement('div');
  title.className = 'usage-section-title';
  title.textContent = '分类占比';
  section.appendChild(title);

  const sorted = [...categories].sort((a, b) => b.count - a.count);
  sorted.forEach((category) => {
    const percent = totalVisits ? Math.round((category.count / totalVisits) * 100) : 0;

    const row = document.createElement('div');
    row.className = 'usage-category';

    const label = document.createElement('div');
    label.className = 'usage-category-label';
    const dot = document.createElement('span');
    dot.style.background = category.color;
    label.append(dot, document.createTextNode(category.label));

    const value = document.createElement('div');
    value.className = 'usage-category-value';
    value.textContent = `${percent}%`;

    const bar = document.createElement('div');
    bar.className = 'usage-category-bar';
    const fill = document.createElement('div');
    fill.style.width = `${percent}%`;
    fill.style.background = category.color;
    bar.appendChild(fill);

    row.append(label, value, bar);
    section.appendChild(row);
  });

  container.appendChild(section);
}

export function renderHistoryPermissionPrompt(container, onGrant) {
  container.innerHTML = '';

  const button = document.createElement('button');
  button.className = 'rank-permission-prompt';
  button.type = 'button';
  button.textContent = '启用使用统计';
  button.addEventListener('click', onGrant);

  const note = document.createElement('div');
  note.className = 'usage-permission-note';
  note.textContent = '统计仅在本地读取浏览历史生成。';

  container.append(button, note);
}

function formatTrend(current, previous, rangeKey) {
  const label = rangeKey === 'today' ? '较昨日同期' : '较上一周期';
  if (!previous && !current) return { text: `${label} 暂无变化`, cls: '' };
  if (!previous) return { text: `${label} 新增 ${formatCount(current)} 次`, cls: 'trend-up' };

  const diff = current - previous;
  const percent = Math.round((diff / previous) * 100);
  if (diff === 0) return { text: `${label} 持平`, cls: '' };
  const arrow = diff > 0 ? '↑' : '↓';
  return {
    text: `${label} ${arrow} ${Math.abs(percent)}%`,
    cls: diff > 0 ? 'trend-up' : 'trend-down',
  };
}

function formatCount(n) {
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}
