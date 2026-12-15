(() => {
  // Helpers (patterns/engine.md)
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const easeOutCubic = (t) => 1 - (1 - t) ** 3;

  function pinProgress(el) {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    return { p: clamp(-rect.top / Math.max(1, rect.height - vh)), rect, vh };
  }

  // Single rAF loop + Lenis
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const subscribers = new Set();
  let lenis = null;

  if (!reduced && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });
  }

  function onFrame(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
  }

  function drive(section, render) {
    if (!section) return () => {};
    let last = -1;
    // Initial paint at current scroll
    const init = pinProgress(section);
    last = init.p;
    render(init.p, init.rect, init.vh);

    return onFrame(() => {
      const { p, rect, vh } = pinProgress(section);
      if (rect.bottom < 0 || rect.top > vh) return;
      if (Math.abs(p - last) < 0.00005) return;
      last = p;
      render(p, rect, vh);
    });
  }

  function scrollToTarget(hashOrY) {
    const target = typeof hashOrY === 'number' ? hashOrY : document.querySelector(hashOrY);
    if (target == null) return;
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.4 });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'auto' });
    } else {
      target.scrollIntoView({ behavior: 'auto' });
    }
  }

  const loop = (time) => {
    if (lenis) lenis.raf(time);
    subscribers.forEach((fn) => fn(time));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // Global scroll progress readout in top nav
  const navPct = document.getElementById('nav-progress-pct');
  if (navPct) {
    let lastPct = -1;
    onFrame(() => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.round(clamp(window.scrollY / maxScroll) * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        navPct.textContent = `${String(pct).padStart(3, '0')}%`;
      }
    });
  }

  // Scroll Moment 1: Drawn Career Trajectory (patterns/drawn.md)
  const STEPS = [
    {
      year: '2018',
      company: 'Arman Rayan Sharif',
      role: 'Frontend Developer',
      date: 'January 2018 – January 2019',
      html: '<p>Created a management dashboard for a code camp that our company was doing in different universities.</p>',
    },
    {
      year: '2019',
      company: 'Hamsaa',
      role: 'Android Developer',
      date: 'January 2019 – July 2020',
      html: '<p>Hamsaa is an enterprise communication platform. I initiated migrating the android app codebase to Kotlin and Jetpack libraries. Developing a full-feature instant messaging module using the latest and the best of technologies of the time was my most important task. I also reduced the package size of the android app by 60% after multiple phases of refactoring.</p>',
    },
    {
      year: '2020',
      company: 'Parsly Labs',
      role: 'Software Engineer',
      date: 'July 2020 – July 2021',
      html: '<p>Parsly is a data-focused start-up concerning the food industry based in Stockholm. I provide the RESTful APIs in the Quarkus/Java application and generate different types of reports from the PostgreSQL database. Also for our new cross-platform mobile application, I picked flutter, since it delivers better performance than other cross-platform technologies and Dart is a better tool for UI development compared to Javascript.</p>',
    },
    {
      year: '2021',
      company: 'Yelp',
      role: 'Software Engineer',
      date: 'September 2021 – September 2022',
      html: '<ul><li>Creating and maintaining new and current types of ads on Yelp home page</li><li>Refactoring, testing and extending the functionalities of the Yelp server driven UI framework</li><li>Initiating Native Component Preview Framework and automated screenshot checks for android views.</li></ul>',
    },
    {
      year: '2026',
      company: 'Google',
      role: 'Software Engineer',
      date: 'October 2022 – Present',
      html: '<p>Google play</p>',
    },
  ];

  const trajStage = document.querySelector('#experience');
  if (trajStage) {
    const legs = [...trajStage.querySelectorAll('.legs path')];
    const rider = trajStage.querySelector('.rider');
    const yearEl = trajStage.querySelector('.traj-year');
    const companyEl = trajStage.querySelector('.trajectory__company');
    const roleEl = trajStage.querySelector('.trajectory__role');
    const dateEl = trajStage.querySelector('.trajectory__date');
    const bodyEl = trajStage.querySelector('.trajectory__body');
    const stepBtns = [...trajStage.querySelectorAll('.trajectory__step-btn')];
    const WINDOW = [0.06, 0.92];
    let currentStep = -1;

    drive(trajStage, (p) => {
      const u = range(p, WINDOW[0], WINDOW[1]) * legs.length;
      const active = clamp(Math.floor(u), 0, legs.length - 1);

      legs.forEach((path, i) => {
        const k = easeOutCubic(clamp(u - i));
        path.style.strokeDashoffset = String(1 - k);
        if (i === active && rider) {
          const pt = path.getPointAtLength(path.getTotalLength() * k);
          rider.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
        }
      });

      const yearStart = 2018;
      const yearEnd = 2026;
      const yearProgress = easeOutCubic(clamp(u / legs.length));
      if (yearEl) {
        yearEl.textContent = String(Math.round(yearStart + (yearEnd - yearStart) * yearProgress));
      }

      if (active !== currentStep) {
        currentStep = active;
        const step = STEPS[active];
        if (companyEl) companyEl.textContent = step.company;
        if (roleEl) roleEl.textContent = step.role;
        if (dateEl) dateEl.textContent = step.date;
        if (bodyEl) bodyEl.innerHTML = step.html;
        stepBtns.forEach((btn, idx) => {
          btn.classList.toggle('is-active', idx === active);
          btn.classList.toggle('is-passed', idx < active);
        });
      }
    });

    stepBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const stageTop = trajStage.getBoundingClientRect().top + window.scrollY;
        const travel = Math.max(1, trajStage.offsetHeight - window.innerHeight);
        const targetProgress = WINDOW[0] + ((idx + 0.5) / legs.length) * (WINDOW[1] - WINDOW[0]);
        scrollToTarget(stageTop + targetProgress * travel);
      });
    });
  }

  // Scroll Moment 2: Sideways Project Reel (patterns/reel.md)
  const reelStage = document.querySelector('#projects');
  if (reelStage) {
    const viewport = reelStage.querySelector('.reel__viewport');
    const track = reelStage.querySelector('.reel__track');
    const cards = [...reelStage.querySelectorAll('.reel__card')];
    const bar = reelStage.querySelector('.bar > span');
    const now = reelStage.querySelector('.now');
    const FOCUS = 0.58;

    drive(reelStage, (p) => {
      const vw = window.innerWidth;
      const vpWidth = viewport ? viewport.clientWidth : vw;
      const k = range(p, 0.04, 0.96);
      const travel = Math.max(0, track.scrollWidth - vpWidth);
      track.style.transform = `translate3d(${-k * travel}px, 0, 0)`;

      // Read all rects before writing
      const rects = cards.map((c) => c.getBoundingClientRect());
      let nearest = 0;
      let best = Infinity;
      const focusX = vw <= 767 ? vw * 0.5 : (viewport ? viewport.getBoundingClientRect().left + vpWidth * 0.35 : vw * FOCUS);

      rects.forEach((r, i) => {
        const off = (r.left + r.width / 2 - focusX) / vw;
        const a = clamp(Math.abs(off) * 1.25);
        cards[i].style.opacity = String(1 - a * 0.42);
        cards[i].style.transform = reduced ? 'none' : `scale(${1 - a * 0.04})`;
        if (Math.abs(off) < best) {
          best = Math.abs(off);
          nearest = i;
        }
      });

      if (bar) bar.style.transform = `scaleX(${k})`;
      if (now) now.textContent = String(nearest + 1).padStart(2, '0');
    });
  }

  // Reveals (patterns/reveals.md)
  function watchReveals(root = document) {
    if (!('IntersectionObserver' in window)) {
      root.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    root.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

    // Safety fallback so nothing ever stays hidden
    setTimeout(() => {
      root.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => el.classList.add('is-in'));
    }, 2000);
  }
  watchReveals();

  // Fitted edge-to-edge wordmark (patterns/type.md)
  function fitText(el) {
    if (!el || !el.parentElement) return;
    const parent = el.parentElement;
    const PROBE = 100;
    const fit = () => {
      el.style.fontSize = `${PROBE}px`;
      const cs = getComputedStyle(parent);
      const available = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const natural = el.offsetWidth;
      if (natural > 0) {
        el.style.fontSize = `${(PROBE * available) / natural}px`;
      }
    };
    fit();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fit);
    }
    const ro = new ResizeObserver(fit);
    ro.observe(parent);
  }
  fitText(document.querySelector('.wordmark'));

  // Navigation, mobile menu & back to top
  const menuBtn = document.getElementById('mobile-menu-open');
  const navMenu = document.querySelector('.nav__menu');

  const closeMenu = () => {
    if (!menuBtn || !navMenu) return;
    navMenu.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  };

  if (menuBtn && navMenu) {
    menuBtn.addEventListener('click', () => {
      const open = navMenu.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('is-open')) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      if (document.querySelector(href)) {
        e.preventDefault();
        closeMenu();
        scrollToTarget(href);
      }
    });
  });

  const toTopBtn = document.getElementById('to-top');
  if (toTopBtn) {
    toTopBtn.addEventListener('click', () => scrollToTarget(0));
  }

  const yearSpan = document.getElementById('year');
  if (yearSpan) {
    yearSpan.textContent = String(new Date().getFullYear());
  }
})();
