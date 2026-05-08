let menuCloseHandler = null;

export function hideCardMenu() {
  if (menuCloseHandler) {
    document.removeEventListener('click', menuCloseHandler);
    menuCloseHandler = null;
  }
  const existing = document.querySelector('.card-menu');
  if (existing) existing.remove();
  const btn = document.querySelector('.kebab-btn.open');
  if (btn) btn.classList.remove('open');
}

export function showCardMenu(card, position, site, pinned, kebab, context) {
  if (card.querySelector('.card-menu.show')) {
    hideCardMenu();
    return;
  }

  hideCardMenu();

  if (kebab) kebab.classList.add('open');

  const menu = document.createElement('div');
  menu.className = 'card-menu show';

  const addItem = (label, cls, action) => {
    const item = document.createElement('button');
    item.className = `card-menu-item ${cls}`;
    item.textContent = label;
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideCardMenu();
      action();
    });
    menu.appendChild(item);
  };

  addItem('重命名', '', () => context.onRename(card.querySelector('.site-name'), position, pinned));
  addItem('编辑网址', '', () => context.onEditUrl(position, site, pinned));

  for (const key of context.groupKeys) {
    const cat = context.groupMap.get(key);
    addItem(`设为${cat.label}`, '', () => context.onSetGroup(site, key));
  }
  addItem('恢复自动', '', () => context.onSetGroup(site, null));

  if (site.pinned) {
    addItem('取消固定', '', () => context.onUnpin(position, pinned));
    addItem('移除', 'danger', () => context.onRemove(position, site, pinned));
  } else {
    addItem('固定到此位置', '', () => context.onPin(position, site, pinned));
    addItem('移除', 'danger', () => context.onRemoveDynamic(site, pinned));
  }

  card.appendChild(menu);
  menuCloseHandler = (e) => {
    if (!menu.contains(e.target)) hideCardMenu();
  };
  setTimeout(() => document.addEventListener('click', menuCloseHandler), 0);
}
