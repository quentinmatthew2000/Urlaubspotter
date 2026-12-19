(() => {
  const box = document.querySelector('.us-story-preview');
  const rail = document.getElementById('us-story-rail');
  if (!box || !rail) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let stopped = false;
  function cancel() { stopped = true; }
  for(const name of ['pointerdown','wheel','touchstart','focusin','keydown']) {
    rail.addEventListener(name, cancel, {passive:true});
  }
  if(reduced.addEventListener) reduced.addEventListener('change',cancel);
  function nudge() {
    if(reduced.matches || stopped || rail.scrollWidth <= rail.clientWidth || rail.scrollLeft) return;
    const dist = Math.min(rail.scrollWidth - rail.clientWidth,rail.clientWidth * .19,108);
    const length = 2680;
    let start;
    function frame(ts) {
      if(stopped || document.visibilityState === 'hidden') return;
      if(start === undefined) start = ts;
      const t = Math.min((ts - start)/length,1);
      rail.scrollLeft = dist * ((1 - Math.cos(Math.PI*t))/2);
      if(t<1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }
  if(!reduced.matches && 'IntersectionObserver' in window) {
    const watcher = new IntersectionObserver(([entry]) => {
      if(entry.isIntersecting) {
        watcher.disconnect();
        window.setTimeout(nudge,260);
      }
    },{threshold:.32});
    watcher.observe(rail);
  }
})();
