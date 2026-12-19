(() => {
  const box = document.querySelector('.us-story-preview');
  const rail = box?.querySelector('#us-story-rail');
  const toggle = box?.querySelector('.us-story-motion');
  if (!rail || !toggle) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [...rail.children];
  if (!cards.length) return;
  const clones = cards.map(card => {
    const copy = card.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  });
  const idle = 1150;
  let visible = !('IntersectionObserver' in window);
  let frame = 0, last = 0, carry = 0, until = 0, period = 0;
  let held = false, keyboard = false, paused = false, manual = false, drag = null;

  function setLabel() {
    toggle.toggleAttribute('data-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Automatisch schuiven hervatten' : 'Automatisch schuiven pauzeren');
  }
  function measure() {
    period = clones[0].isConnected
      ? clones[0].getBoundingClientRect().left - cards[0].getBoundingClientRect().left
      : 0;
  }
  function stopFrame() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0; last = 0; carry = 0;
  }
  function schedule() {
    if (!frame && visible && !document.hidden && !reduced.matches && !paused) {
      frame = window.requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || reduced.matches || paused) return;
    if (period > 0 && !held && !keyboard && now >= until) {
      if (manual) {
        manual = false;
        last = 0;
      }
      if (!last) last = now;
      const pos = rail.scrollLeft;
      carry += Math.min(42, now - last) * .021;
      const delta = Math.floor(carry);
      if (delta || pos >= period) rail.scrollLeft = (pos + delta) % period;
      carry -= delta;
      last = now;
    } else {
      last = 0; carry = 0;
    }
    schedule();
  }
  function rest() {
    manual = true;
    until = performance.now() + idle;
  }
  function syncMotion() {
    stopFrame();
    if (reduced.matches) {
      if (period) rail.scrollLeft %= period;
      clones.forEach(copy => copy.remove());
      toggle.hidden = true;
    } else {
      if (!clones[0].isConnected) rail.append(...clones);
      toggle.hidden = false;
    }
    measure();
    schedule();
  }
  rail.addEventListener('touchstart', () => { held = true; rest(); }, {passive:true});
  for (const event of ['touchend', 'touchcancel']) {
    rail.addEventListener(event, e => {
      if (e.touches?.length) return;
      held = false; rest();
    }, {passive:true});
  }
  rail.addEventListener('wheel', rest, {passive:true});
  rail.addEventListener('scroll', () => { if (manual) rest(); }, {passive:true});
  rail.addEventListener('focus', () => { keyboard = rail.matches(':focus-visible'); });
  rail.addEventListener('keydown', () => { keyboard = true; rest(); });
  rail.addEventListener('blur', () => { keyboard = false; rest(); });
  rail.addEventListener('dragstart', e => e.preventDefault());
  rail.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    held = true; rest();
    if (!e.target.closest?.('.us-story-card')) return;
    drag = {id:e.pointerId, x:e.clientX, left:rail.scrollLeft};
    rail.setPointerCapture?.(e.pointerId);
    rail.setAttribute('data-dragging', '');
  });
  rail.addEventListener('pointermove', e => {
    if (drag?.id === e.pointerId) rail.scrollLeft = drag.left + drag.x - e.clientX;
  });
  function release(e) {
    if (e.pointerType !== 'mouse' || !held) return;
    held = false; drag = null;
    rail.removeAttribute('data-dragging');
    rest();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(event, release);
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    setLabel();
    if (paused) stopFrame(); else { rest(); schedule(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame(); else schedule();
  });
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(rail);
  else window.addEventListener('resize',measure);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule(); else stopFrame();
  }, {threshold:.2}).observe(rail);
  reduced.addEventListener?.('change', syncMotion);
  syncMotion();
})();
