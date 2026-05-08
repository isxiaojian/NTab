let clockTimer = null;

export function initClock(element) {
  function update() {
    const now = new Date();
    const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const w = weekDays[now.getDay()];
    const h = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    element.textContent = `${y}年${m}月${d}日 ${w} ${h}:${min}:${s}`;
    scheduleNextTick();
  }

  function scheduleNextTick() {
    const ms = 1000 - (Date.now() % 1000);
    clockTimer = setTimeout(update, ms);
  }

  function start() {
    stop();
    update();
  }

  function stop() {
    if (clockTimer !== null) {
      clearTimeout(clockTimer);
      clockTimer = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    document.hidden ? stop() : start();
  });

  start();

  return { start, stop };
}
