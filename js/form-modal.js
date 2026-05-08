import { formatSiteTitle } from './favicon.js';

let cleanupFn = null;

export function showFormModal(titleText, urlValue, nameValue, onConfirm) {
  const form = document.getElementById('addForm');
  const urlInput = document.getElementById('addUrl');
  const nameInput = document.getElementById('addName');
  const titleEl = document.getElementById('addFormTitle');
  const cancelBtn = document.getElementById('addCancel');
  const confirmBtn = document.getElementById('addConfirm');

  if (cleanupFn) cleanupFn();

  titleEl.textContent = titleText;
  urlInput.value = urlValue;
  nameInput.value = nameValue;
  form.classList.add('show');
  urlInput.focus();

  function hide() {
    form.classList.remove('show');
    if (cleanupFn) { cleanupFn(); cleanupFn = null; }
  }

  function onCancel() { hide(); }

  async function onConfirmClick() {
    let url = urlInput.value.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

    let name = nameInput.value.trim();
    if (!name) {
      try { name = formatSiteTitle(new URL(url).hostname); } catch { name = url; }
    }

    await onConfirm(url, name);
    hide();
  }

  cancelBtn.addEventListener('click', onCancel);
  confirmBtn.addEventListener('click', onConfirmClick);

  cleanupFn = () => {
    cancelBtn.removeEventListener('click', onCancel);
    confirmBtn.removeEventListener('click', onConfirmClick);
  };
}
