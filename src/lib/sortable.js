// A Svelte action that makes a list reorderable by dragging a handle (mouse, pen
// or touch) or with the keyboard (arrow keys, Home and End on a focused handle).
// It doesn't move anything itself: it reports moves through `onMove(from, to)`,
// where `to` is an insertion point (0..length) in the list before the move.
//
// Usage: <div use:sortable={{ enabled, onMove }}> … items with [data-sort-item],
// each containing a [data-sort-handle] button … </div>
//
// While dragging, the item gets the class "is-dragged", and the item where the
// layer would land gets "drop-before" (or "drop-after" for the end of the list).

const ITEM = '[data-sort-item]';
const HANDLE = '[data-sort-handle]';

export function sortable(node, options) {
  let { enabled = true, onMove } = options;
  let from = -1;
  let dropAt = -1;

  const items = () => [...node.querySelectorAll(ITEM)];

  function insertionPoint(clientY) {
    const i = items().findIndex((item) => {
      const box = item.getBoundingClientRect();
      return clientY < box.top + box.height / 2;
    });
    return i === -1 ? items().length : i;
  }

  function showDrop() {
    const list = items();
    list.forEach((item) => item.classList.remove('drop-before', 'drop-after'));
    // Only show a drop line where dropping would actually move the item.
    if (dropAt === from || dropAt === from + 1) return;
    if (dropAt < list.length) list[dropAt].classList.add('drop-before');
    else list[list.length - 1].classList.add('drop-after');
  }

  function onPointerDown(event) {
    const handle = event.target.closest(HANDLE);
    if (!enabled || !handle || event.button > 0) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    from = items().indexOf(handle.closest(ITEM));
    dropAt = from;
    items()[from]?.classList.add('is-dragged');
    node.classList.add('is-dragging');
  }

  function onPointerMove(event) {
    if (from < 0) return;
    dropAt = insertionPoint(event.clientY);
    showDrop();
  }

  function finish(event) {
    if (from < 0) return;
    items().forEach((item) => item.classList.remove('is-dragged', 'drop-before', 'drop-after'));
    node.classList.remove('is-dragging');
    const [f, t] = [from, dropAt];
    from = dropAt = -1;
    if (event.type === 'pointerup' && t !== f && t !== f + 1) onMove(f, t);
  }

  function onKeyDown(event) {
    const handle = event.target.closest(HANDLE);
    if (!enabled || !handle) return;
    const index = items().indexOf(handle.closest(ITEM));
    const count = items().length;
    const moves = { ArrowUp: index - 1, ArrowDown: index + 2, Home: 0, End: count };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const to = moves[event.key];
    if (to < 0 || to > count || to === index || to === index + 1) return;
    onMove(index, to);
    // Moving an element in the DOM can drop its focus; put it back.
    requestAnimationFrame(() => handle.focus());
  }

  node.addEventListener('pointerdown', onPointerDown);
  node.addEventListener('pointermove', onPointerMove);
  node.addEventListener('pointerup', finish);
  node.addEventListener('pointercancel', finish);
  node.addEventListener('keydown', onKeyDown);

  return {
    update(next) {
      ({ enabled = true, onMove } = next);
    },
    destroy() {
      node.removeEventListener('pointerdown', onPointerDown);
      node.removeEventListener('pointermove', onPointerMove);
      node.removeEventListener('pointerup', finish);
      node.removeEventListener('pointercancel', finish);
      node.removeEventListener('keydown', onKeyDown);
    },
  };
}
