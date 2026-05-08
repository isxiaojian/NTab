import { get, set } from './storage.js';

const THEME_KEY = 'ntab_theme';
const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
let themeStored = null;

function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
}

export async function loadTheme() {
  try {
    themeStored = await get(THEME_KEY, null);
  } catch (_) {
    themeStored = null;
  }
  applyTheme(themeStored !== null ? themeStored === 'dark' : darkMq.matches);
}

export async function toggleTheme() {
  const currentDark = document.documentElement.classList.contains('dark');
  const nextDark = !currentDark;
  themeStored = nextDark ? 'dark' : 'light';
  await set(THEME_KEY, themeStored);
  applyTheme(nextDark);
}

darkMq.addEventListener('change', (e) => {
  if (themeStored === null) {
    applyTheme(e.matches);
  }
});
