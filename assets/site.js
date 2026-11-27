// Progressive enhancement only: the page reads and links correctly without this file.
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = window.matchMedia('(max-width: 900px)');

  /* Top bar turns solid once the page moves */
  const bar = document.querySelector('.topbar');
  const paintBar = () => bar.classList.toggle('is-solid', window.scrollY > 16);
  paintBar();
  window.addEventListener('scroll', paintBar, { passive: true });

  /* Videos: fetched when they come near the screen, playing only while visible */
  const videos = [...document.querySelectorAll('video')];
  const visible = new Set();
  const toggle = document.querySelector('.motion-toggle');
  let motion = !reduced.matches && !(navigator.connection && navigator.connection.saveData);

  const source = (video) => {
    if (video.dataset.src) return video.dataset.src;
    return narrow.matches ? video.dataset.tall : video.dataset.wide;
  };

  const sync = (video) => {
    if (!motion || !visible.has(video)) {
      video.pause();
      return;
    }
    const src = source(video);
    if (video.getAttribute('src') !== src) video.src = src;
    // Autoplay can be refused (battery saver, for one); the poster stays in that case.
    video.play().catch(() => {});
  };

  const ICONS = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.500 5H17v14h-3.5z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>',
  };

  const paintToggle = () => {
    const label = motion ? 'Pause motion' : 'Play motion';
    toggle.innerHTML = motion ? ICONS.pause : ICONS.play;
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  };

  if ('IntersectionObserver' in window) {
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        visible[isIntersecting ? 'add' : 'delete'](target);
        sync(target);
      });
    }, { rootMargin: '120px 0px' });
    videos.forEach((video) => watcher.observe(video));

    toggle.hidden = false;
    paintToggle();
    toggle.addEventListener('click', () => {
      motion = !motion;
      paintToggle();
      videos.forEach(sync);
    });
    narrow.addEventListener('change', () => videos.forEach(sync));
    reduced.addEventListener('change', () => {
      motion = !reduced.matches;
      paintToggle();
      videos.forEach(sync);
    });
  }

  /* Entrances for content that starts below the screen */
  if ('IntersectionObserver' in window && !reduced.matches) {
    const revealer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting, boundingClientRect }) => {
        // Also release anything already scrolled past, e.g. after jumping to an anchor.
        if (!isIntersecting && boundingClientRect.top > 0) return;
        target.classList.add('reveal-run');
        target.classList.remove('reveal-wait');
        revealer.unobserve(target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });

    document.querySelectorAll('[data-reveal]').forEach((element) => {
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      element.classList.add('reveal-wait');
      revealer.observe(element);
    });
  }

  /* Game switcher follows the scene on screen */
  const tabs = new Map([...document.querySelectorAll('[data-tab]')].map((a) => [a.dataset.tab, a]));
  if ('IntersectionObserver' in window && tabs.size) {
    const marker = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        const tab = tabs.get(target.dataset.game);
        if (!isIntersecting) {
          tab.removeAttribute('aria-current');
          return;
        }
        tabs.forEach((other) => other.removeAttribute('aria-current'));
        tab.setAttribute('aria-current', 'true');
        // Scroll the row itself, never the page.
        const row = tab.closest('ul');
        const offset = tab.getBoundingClientRect().left - row.getBoundingClientRect().left;
        row.scrollBy({ left: offset - (row.clientWidth - tab.offsetWidth) / 2, behavior: reduced.matches ? 'auto' : 'smooth' });
      });
    }, { rootMargin: '-50% 0px -49% 0px' });
    document.querySelectorAll('[data-game]').forEach((scene) => marker.observe(scene));
  }

  /* Films lean gently toward the pointer */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.film').forEach((film) => {
      film.addEventListener('pointermove', (event) => {
        if (reduced.matches) return;
        const box = film.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        film.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
        film.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
      });
      film.addEventListener('pointerleave', () => {
        film.style.removeProperty('--rx');
        film.style.removeProperty('--ry');
      });
    });
  }

  /* Copy the contact address */
  const copy = document.querySelector('[data-copy]');
  const status = document.querySelector('.copy-status');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', () => {
      navigator.clipboard.writeText(copy.dataset.copy).then(
        () => { status.textContent = 'Address copied.'; },
        () => { status.textContent = 'Could not copy. Select the address above instead.'; },
      );
    });
  }

  root.classList.add('enhanced');
})();
