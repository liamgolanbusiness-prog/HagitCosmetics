/* ============================================
   חגית דדון | Interactive layer
   ============================================ */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ---------- Year ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Scroll progress + nav state ---------- */
  const scrollBar = document.getElementById('scrollBar');
  const nav = document.getElementById('nav');
  const onScroll = () => {
    const h = document.documentElement;
    const scrolled = h.scrollTop;
    const max = h.scrollHeight - h.clientHeight;
    if (scrollBar && max > 0) {
      scrollBar.style.width = ((scrolled / max) * 100) + '%';
    }
    if (nav) nav.classList.toggle('is-scrolled', scrolled > 30);
  };
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const navToggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  if (navToggle && mobileMenu) {
    const closeMenu = () => {
      mobileMenu.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    const openMenu = () => {
      mobileMenu.classList.add('is-open');
      navToggle.setAttribute('aria-expanded', 'true');
      mobileMenu.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };
    navToggle.addEventListener('click', () => {
      const open = navToggle.getAttribute('aria-expanded') === 'true';
      open ? closeMenu() : openMenu();
    });
    mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          // small stagger when multiple in view
          setTimeout(() => entry.target.classList.add('is-visible'), i * 60);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- Counters ---------- */
  const counters = document.querySelectorAll('[data-counter]');
  const animateCounter = (el) => {
    const target = parseInt(el.dataset.counter, 10);
    if (isNaN(target)) return;
    const duration = 1800;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(eased * target);
      const suffix = target >= 1000 ? '+' : '';
      el.textContent = val.toLocaleString('he-IL') + suffix;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = target.toLocaleString('he-IL') + suffix;
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window && counters.length && !reduceMotion) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(c => cio.observe(c));
  } else {
    counters.forEach(c => {
      const t = parseInt(c.dataset.counter, 10);
      c.textContent = t.toLocaleString('he-IL') + (t >= 1000 ? '+' : (t === 98 ? '%' : ''));
    });
  }

  /* ---------- 3D tilt on cards ---------- */
  if (!isTouch && !reduceMotion) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      let raf = null;
      const onMove = (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const rotY = (x - 0.5) * 14;   // RTL: keep direction natural
        const rotX = -(y - 0.5) * 10;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(0)`;
        });
      };
      const onLeave = () => {
        if (raf) cancelAnimationFrame(raf);
        card.style.transform = '';
      };
      card.addEventListener('mousemove', onMove);
      card.addEventListener('mouseleave', onLeave);
    });
  }

  /* ---------- Hero parallax scene ---------- */
  const tiltScene = document.querySelector('[data-tilt-scene]');
  if (tiltScene && !isTouch && !reduceMotion) {
    const depthEls = tiltScene.querySelectorAll('[data-depth]');
    const onMove = (e) => {
      const rect = tiltScene.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      depthEls.forEach((el) => {
        const d = parseFloat(el.dataset.depth) || 0.1;
        const tx = -x * d * 60;
        const ty = -y * d * 60;
        el.style.transform = `translate(${tx}px, ${ty}px)`;
      });
      const sceneEl = tiltScene.querySelector('.scene');
      if (sceneEl) sceneEl.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 6}deg)`;
    };
    const onLeave = () => {
      depthEls.forEach(el => { el.style.transform = ''; });
      const sceneEl = tiltScene.querySelector('.scene');
      if (sceneEl) sceneEl.style.transform = '';
    };
    tiltScene.addEventListener('mousemove', onMove);
    tiltScene.addEventListener('mouseleave', onLeave);
  }

  /* ---------- Subtle scroll parallax on hero blobs ---------- */
  if (!reduceMotion) {
    const blobs = document.querySelectorAll('.blob');
    if (blobs.length) {
      const heroSection = document.getElementById('hero');
      let ticking = false;
      const onScrollParallax = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const y = window.scrollY;
          if (heroSection && y < heroSection.offsetHeight) {
            blobs.forEach((b, i) => {
              const speed = (i + 1) * 0.08;
              b.style.translate = `0 ${y * speed}px`;
            });
          }
          ticking = false;
        });
      };
      document.addEventListener('scroll', onScrollParallax, { passive: true });
    }
  }

  /* ---------- Smooth scroll w/ nav offset ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (id.length > 1) {
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          const navH = nav ? nav.offsetHeight : 0;
          const top = target.getBoundingClientRect().top + window.scrollY - navH - 8;
          window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      }
    });
  });

  /* ---------- Form ---------- */
  const form = document.getElementById('contactForm');
  const formNote = document.getElementById('formNote');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = (data.get('name') || '').toString().trim();
      const phone = (data.get('phone') || '').toString().trim();
      if (!name || !phone) {
        if (formNote) {
          formNote.style.color = '#a8506b';
          formNote.textContent = 'יש למלא לפחות שם וטלפון.';
        }
        return;
      }
      // Build a WhatsApp deep link as a graceful fallback
      const service = (data.get('service') || '').toString();
      const email = (data.get('email') || '').toString();
      const message = (data.get('message') || '').toString();
      const text =
        `היי, שמי ${name}.\nטלפון: ${phone}` +
        (email ? `\nאימייל: ${email}` : '') +
        (service ? `\nטיפול: ${service}` : '') +
        (message ? `\nהודעה: ${message}` : '');
      const wa = 'https://wa.me/972500000000?text=' + encodeURIComponent(text);

      if (formNote) {
        formNote.style.color = '#5b2a3a';
        formNote.textContent = 'תודה! פותחים עבורך וואטסאפ לשליחה מהירה...';
      }
      setTimeout(() => window.open(wa, '_blank', 'noopener'), 600);
      form.reset();
    });
  }

  /* ---------- Hide WA float when contact form is in view (less clutter) ---------- */
  const waFloat = document.querySelector('.wa-float');
  const contact = document.getElementById('contact');
  if (waFloat && contact && 'IntersectionObserver' in window) {
    const fio = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        waFloat.style.opacity = entry.isIntersecting ? '0' : '1';
        waFloat.style.pointerEvents = entry.isIntersecting ? 'none' : 'auto';
        waFloat.style.transform = entry.isIntersecting ? 'translateY(20px)' : '';
      });
    }, { threshold: 0.4 });
    fio.observe(contact);
    waFloat.style.transition = 'opacity 0.4s, transform 0.4s';
  }
})();
