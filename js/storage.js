export async function get(key, defaultValue = null) {
  try {
    const result = await chrome.storage.local.get(key);
    return result[key] ?? defaultValue;
  } catch (e) {
    console.error('Storage get error:', e);
    return defaultValue;
  }
}

export async function set(key, value) {
  try {
    await chrome.storage.local.set({ [key]: value });
  } catch (e) {
    console.error('Storage set error:', e);
  }
}
