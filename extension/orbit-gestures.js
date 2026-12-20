// Mouse, keyboard and touch use the same hit test. Captured pointers can pass over several links.
function bindOrbitGestures(ui) {
  const { layer, tray, trace, choose, close, receive } = ui;
  const line = trace.querySelector('polyline');
  const edit = el => el.closest('input, textarea, select, [contenteditable="true"]');
  const active = () => !drag && !resize && !drawer.classList.contains('open') &&
    !document.querySelector('dialog[open]:not(#orbit)') && linkMenu.hidden;
  const point = e => ({ x: e.clientX, y: e.clientY });
  const targetAt = el => {
    if (!el || el.closest('#routeTray')) return null;
    if (layer.open) return el.closest('.orbit-item');
    return el.closest('a.pill[data-url]');
  };
  const itemAt = el => el ? (layer.open ? ui.items[el.dataset.index] : ui.bookmarkAt(el)) : null;
  const hit = pos => targetAt(document.elementFromPoint(pos.x, pos.y));
  let last, stroke, waiting, timer, suppress = false;
  function cancel() {
    clearTimeout(timer);
    waiting = null;
    const old = stroke;
    stroke = null;
    if (old?.capture?.hasPointerCapture(old.id)) old.capture.releasePointerCapture(old.id);
    trace.setAttribute('hidden', '');
    line.removeAttribute('points');
    document.body.classList.remove('orbit-tracing');
  }
  function begin(type, pos, event) {
    cancel();
    stroke = { type, prev: pos, origin: pos, points: [], seen: new Set(), id: event?.pointerId, wasOpen: layer.open };
    // Keep a drag alive when its source loses hover or the cursor leaves the viewport.
    if (event) {
      const capture = layer.open ? layer : document.body;
      try { capture.setPointerCapture(event.pointerId); stroke.capture = capture; } catch {}
    }
    document.body.classList.add('orbit-tracing');
  }
  function mark(el) {
    const item = itemAt(el);
    if (!item?.url || stroke.seen.has(item.url)) return;
    stroke.seen.add(item.url);
    const rect = el.getBoundingClientRect();
    stroke.points.push([rect.left + rect.width / 2, rect.top + rect.height / 2]);
    choose(item);
  }
  function move(pos) {
    if (!stroke) return;
    const prev = stroke.prev || pos;
    if (!stroke.origin) stroke.origin = pos;
    if (Math.hypot(pos.x - stroke.origin.x, pos.y - stroke.origin.y) < 5 && !stroke.moved) return;
    stroke.moved = true;
    const dx = pos.x - prev.x, dy = pos.y - prev.y;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
    for (let i = 1; i <= n; i++) mark(hit({ x: prev.x + dx * i / n, y: prev.y + dy * i / n }));
    stroke.prev = pos;
    const points = stroke.points.slice(0, 8);
    if (layer.open && ui.mode === 'links' && stroke.type !== 'draw') points.unshift([stroke.origin.x, stroke.origin.y]);
    points.push([pos.x, pos.y]);
    line.setAttribute('points', points.join(' '));
    trace.toggleAttribute('hidden', points.length < 2);
  }
  function finish(pos) {
    if (!stroke) return;
    const { type, wasOpen, moved } = stroke;
    const el = pos && hit(pos);
    const end = itemAt(el);
    cancel();
    if (type === 'draw' || type === 'shift') return;
    if (!moved && wasOpen) return;
    if (ui.selected.length > 1 || ui.active || ui.mode === 'tools') return;
    const child = pos && document.elementFromPoint(pos.x, pos.y)?.closest('.orbit-related');
    if (child && moved) { child.click(); return; }
    if (end?.url && moved && ui.selected[0]?.url === end.url) ui.launch([end]);
    else if (!wasOpen) close();
  }

  window.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229 || !active()) return;
    if (e.key === 'Escape' && (layer.open || stroke || !tray.hidden)) {
      e.preventDefault(); e.stopPropagation(); close(); return;
    }
    if (edit(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space' && !e.shiftKey && !e.target.closest('#routeTray, button, a, [role="button"]')) {
      if (!layer.open && !tray.hidden || layer.open && ui.mode === 'scenes') return;
      e.preventDefault();
      if (e.repeat || stroke) return;
      begin('space', last);
      if (!layer.open) ui.show('links', '', last);
    } else if (e.key === 'Shift' && !stroke && !e.repeat && !layer.open && tray.hidden) {
      begin('shift', last);
    }
  }, true);
  window.addEventListener('keyup', e => {
    if ((stroke?.type === 'space' && e.code === 'Space') || (stroke?.type === 'shift' && e.key === 'Shift')) finish(last);
  }, true);
  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !active()) return;
    suppress = false;
    last = point(e);
    const el = targetAt(e.target);
    if (stroke?.type === 'space' && layer.open) {
      e.preventDefault(); e.stopPropagation(); suppress = true;
      return;
    }
    if (el && !layer.open && (e.shiftKey || ui.active || !tray.hidden)) {
      e.preventDefault(); e.stopPropagation();
      begin('draw', last, e);
      const item = itemAt(el);
      if (!e.shiftKey && ui.selected.some(x => x.url === item?.url)) choose(item, true);
      else mark(el);
      suppress = true;
      return;
    }
    if (layer.open) {
      if (el && itemAt(el)?.url && !stroke) waiting = { event: e, pos: last, el };
      return;
    }
    if (stroke || !tray.hidden || e.target.closest('a, button, input, textarea, select, [contenteditable], .card-head, .sidebar, .topbar, #routeTray, .sub-head, .drawer')) return;
    if (!e.target.matches('body, main, #grid, .card, .card-pills, .sub-body, .layout-entry')) return;
    const pos = last;
    waiting = { pos, event: e };
    timer = setTimeout(() => {
      if (!waiting || !active() || window.getSelection()?.toString()) return;
      ui.show('links', '', pos);
      begin('hold', pos, e);
      stroke.wasOpen = false;
      suppress = true;
    }, 410);
  }, true);
  document.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    last = point(e);
    if (waiting && Math.hypot(last.x - waiting.pos.x, last.y - waiting.pos.y) > 6) {
      const { el, pos } = waiting;
      clearTimeout(timer); waiting = null;
      if (el && e.buttons === 1 && layer.open) {
        begin('draw', pos, e);
        mark(el);
        suppress = true;
      }
    }
    if (!stroke || stroke.id !== undefined && e.pointerId !== stroke.id) return;
    if (stroke.type === 'shift' && (e.buttons || e.ctrlKey || e.metaKey || !e.shiftKey)) { cancel(); return; }
    move(last);
  }, true);
  document.addEventListener('pointerup', e => {
    clearTimeout(timer); waiting = null;
    if (stroke?.id === e.pointerId) {
      const pos = point(e);
      move(pos); finish(pos);
    }
  }, true);
  document.addEventListener('click', e => {
    if (suppress && e.detail) {
      suppress = false; e.stopPropagation(); e.preventDefault();
    }
  }, true);
  document.addEventListener('dragstart', e => {
    if (stroke || ui.active) e.preventDefault();
  }, true);
  const abort = () => {
    const temporary = stroke && !stroke.wasOpen && stroke.type !== 'draw' && stroke.type !== 'shift';
    if (temporary) close(); else cancel();
  };
  window.addEventListener('blur', abort);
  document.addEventListener('pointercancel', abort);
  document.addEventListener('visibilitychange', () => { if (document.hidden) abort(); });
  document.addEventListener('paste', e => {
    if (!active() || !e.clipboardData) return;
    if (edit(e.target) && !(e.target.id === 'orbitText' && e.clipboardData.files.length)) return;
    e.preventDefault();
    cancel(); receive(e.clipboardData);
  });
  const canDrop = e => active() && (!edit(e.target) || e.target.id === 'orbitText') &&
    [...e.dataTransfer.types].some(type => ['text/plain', 'text/uri-list', 'Files'].includes(type));
  document.addEventListener('dragover', e => {
    if (!canDrop(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  document.addEventListener('drop', e => {
    if (!canDrop(e)) return;
    e.preventDefault();
    cancel(); receive(e.dataTransfer, e.target.closest('a[data-url]'));
  });
  return { cancel };
}
