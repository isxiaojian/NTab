export async function requestPermissions(permissions) {
  try {
    return await chrome.permissions.request({ permissions });
  } catch (_) {
    return false;
  }
}

export async function hasPermission(permission) {
  try {
    return await chrome.permissions.contains({ permissions: [permission] });
  } catch (_) {
    return false;
  }
}
