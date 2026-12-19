(() => {
    const video = document.querySelector('.home-choice-film');
    const card = video?.closest('.home-choice');
    const button = document.querySelector('.home-choice-motion-toggle');
    if (!video || !card || !button || !video.canPlayType('video/mp4')) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 680px)');
    const network = navigator.connection;
    const stillKey = 'us-still-hero';
    let visible = false;
    let blocked = false;
    let still = false;
    try { still = localStorage.getItem(stillKey) === '1'; } catch {}
    const constrained = () => network?.saveData || /(^|-)2g$/.test(network?.effectiveType || '') || network?.effectiveType === '3g';
    const allowed = () => !reduced.matches && !constrained() && !blocked;
    const paint = () => {
        button.parentElement.hidden = !allowed();
        button.setAttribute('aria-pressed', String(still));
    };
    const sync = () => {
        paint();
        if (!allowed() || still) {
            video.pause();
            card.classList.remove('is-filming');
            return;
        }
        if (!visible || document.hidden) { video.pause(); return; }
        if (!video.getAttribute('src')) {
            video.defaultMuted = true;
            video.muted = true;
            video.src = mobile.matches ? video.dataset.mobile : video.dataset.wide;
        }
        video.play().catch(error => {
            if (error.name === 'AbortError') return;
            blocked = true;
            card.classList.remove('is-filming');
            paint();
        });
    };
    video.addEventListener('playing', () => {
        if (allowed() && !still) card.classList.add('is-filming');
    });
    video.addEventListener('error', () => {
        blocked = true;
        card.classList.remove('is-filming');
        paint();
    });
    button.addEventListener('click', () => {
        still = !still;
        try { localStorage.setItem(stillKey, still ? '1' : '0'); } catch {}
        sync();
    });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener?.('change', sync);
    network?.addEventListener?.('change', sync);
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
        }, { threshold: .12 }).observe(card);
    } else { visible = true; sync(); }
})();
