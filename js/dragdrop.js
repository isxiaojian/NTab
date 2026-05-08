import { get, set } from './storage.js';

const PINNED_KEY = 'ntab_pinned';
const MAX_SLOTS = 40;

export function initDragDrop(grid, currentSlots, pinned, onDrop, dragState) {

  function handleDragStart(e, position) {
    dragState.pos = position;
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
  }

  function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.site-card.drag-over').forEach(c => c.classList.remove('drag-over'));
    dragState.pos = null;
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragState.pos !== null) {
      e.currentTarget.classList.add('drag-over');
    }
  }

  function handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove('drag-over');
    if (dragState.pos !== null && dragState.pos !== parseInt(e.currentTarget.dataset.position, 10)) {
      onDrop(dragState.pos, parseInt(e.currentTarget.dataset.position, 10), pinned);
    }
  }

  return {
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}

export async function loadPinned() {
  if (!globalThis.chrome?.runtime?.id) return {};
  const pinned = await get(PINNED_KEY, {});
  normalizePinned(pinned);
  return pinned;
}

export async function savePinned(pinned) {
  if (!globalThis.chrome?.runtime?.id) return;
  normalizePinned(pinned);
  await set(PINNED_KEY, pinned);
}

function normalizePinned(pinned) {
  for (const key of Object.keys(pinned)) {
    const pos = Number(key);
    if (!Number.isInteger(pos) || pos < 0 || pos >= 40 || !pinned[key]?.url) {
      delete pinned[key];
    }
  }
}

export function findFirstFreePosition(pinned) {
  const occupied = new Set(Object.keys(pinned).map(Number));
  for (let i = 0; i < 40; i++) {
    if (!occupied.has(i)) return i;
  }
  return -1;
}

export async function loadHidden() {
  if (!globalThis.chrome?.runtime?.id) return new Set();
  const result = await get('ntab_hidden', []);
  return new Set(result);
}

export async function saveHidden(hiddenSet) {
  if (!globalThis.chrome?.runtime?.id) return;
  await set('ntab_hidden', [...hiddenSet]);
}
