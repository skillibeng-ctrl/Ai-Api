(function () {
  'use strict';

  // ------------------------------------------------------------------
  // 0. Tiny helpers
  // ------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------
  // Scroll-lock manager (fixes #4 & #5)
  // ------------------------------------------------------------------
  let scrollLocks = 0;
  function lockScroll() {
    scrollLocks++;
    document.body.style.overflow = 'hidden';
  }
  function unlockScroll() {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (scrollLocks === 0) document.body.style.overflow = '';
  }

  // ------------------------------------------------------------------
  // 1. STARFIELD  (fixes #2 — redraw after resize even with reduced motion)
  // ------------------------------------------------------------------
  function initStarfield() {
    const canvas = $('starfield');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let animationId = null;
    let resizeTimer = null;
    let stars = [];

    function starCount() {
      // Scale with viewport but cap it (fixes #19)
      const n = Math.round((window.innerWidth * window.innerHeight) / 12000);
      return Math.min(400, Math.max(120, n));
    }

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    function createStars() {
      const n = starCount();
      stars = new Array(n);
      for (let i = 0; i < n; i++) {
        stars[i] = {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 1.5 + 0.5,
          speed: Math.random() * 0.02 + 0.005,
          brightness: Math.random() * 0.7 + 0.3,
        };
      }
    }

    function paintFrame(now) {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const twinkle = reduceMotion
          ? 1
          : 0.7 + 0.3 * Math.sin(now * star.speed * 2);
        const alpha = star.brightness * twinkle;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.fill();
      }
    }

    function loop() {
      paintFrame(Date.now());
      animationId = requestAnimationFrame(loop);
    }

    function start() {
      resize();
      createStars();
      if (animationId) cancelAnimationFrame(animationId);
      if (reduceMotion) {
        paintFrame(Date.now()); // draw one static frame (fixes #2)
        animationId = null;
      } else {
        loop();
      }
    }

    window.addEventListener(
      'resize',
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          resize();
          createStars();
          if (reduceMotion) paintFrame(Date.now()); // redraw static stars
        }, 80); // snappier (fixes #20)
      },
      { passive: true }
    );

    start();

    window.addEventListener('beforeunload', () => {
      if (animationId) cancelAnimationFrame(animationId);
    });
  }

  // ------------------------------------------------------------------
  // 2. TOAST
  // ------------------------------------------------------------------
  let toastEl = $('toast');
  let toastTimeout = null;

  function ensureToastEl() {
    if (toastEl && document.body.contains(toastEl)) return toastEl;
    toastEl = document.createElement('div');
    toastEl.id = 'toast';
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
    return toastEl;
  }

  function showToast(message, type = 'success') {
    const el = ensureToastEl();
    if (toastTimeout) {
      clearTimeout(toastTimeout);
      toastTimeout = null;
    }

    // Reset state, then set new content, then force reflow, then animate in
    el.classList.remove('show', 'error');
    el.textContent = message;
    if (type === 'error') el.classList.add('error');
    void el.offsetWidth; // reflow → restart CSS transition
    el.classList.add('show');

    toastTimeout = setTimeout(() => {
      el.classList.remove('show');
      toastTimeout = null;
    }, 3000);
  }

  window.addEventListener('beforeunload', () => {
    if (toastTimeout) clearTimeout(toastTimeout);
  });

  // ------------------------------------------------------------------
  // 3. MOBILE MENU  (fixes #3 — accepts both id spellings)
  // ------------------------------------------------------------------
  const navLinks = $('navLinks');
  const hamburger = $('hamburgerBtn') || $('hamburger');

  let menuOpen = false;

  function setMenu(open) {
    if (!navLinks || !hamburger) return;
    if (open === menuOpen) return;          // no-op if already in state
    menuOpen = open;

    navLinks.classList.toggle('open', open);
    navLinks.classList.toggle('active', open); // some CSS uses .active
    hamburger.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));

    if (open) lockScroll();
    else unlockScroll();
  }

  function toggleMenu() { setMenu(!menuOpen); }
  function closeMenu() { setMenu(false); }

  if (hamburger) {
    hamburger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMenu();
    });
  }

  if (navLinks) {
    navLinks.querySelectorAll('a:not(#getStartedBtn)').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  // Click outside to close
  document.addEventListener('click', (e) => {
    if (!menuOpen) return;
    if (navLinks && navLinks.contains(e.target)) return;
    if (hamburger && hamburger.contains(e.target)) return;
    closeMenu();
  });

  // ------------------------------------------------------------------
  // 4. MODAL  (fixes #4 & #5 via lock counter, #10 via reportValidity)
  // ------------------------------------------------------------------
  const modal = $('signupModal');
  const getStartedBtn = $('getStartedBtn');
  const closeModalBtn = $('closeModalBtn');
  const signupForm = $('signupForm');
  const usernameInput = $('username');
  const emailInput = $('email');
  const passwordInput = $('password');
  const usernameError = $('usernameError');
  const emailError = $('emailError');
  const passwordError = $('passwordError');

  let modalOpen = false;

  function openModal() {
    if (!modal || modalOpen) return;
    closeMenu();
    if (!modal.open) modal.showModal();
    modalOpen = true;
    lockScroll();
    setTimeout(() => usernameInput && usernameInput.focus(), 50);
  }

  function closeModal() {
    if (!modal || !modalOpen) return;
    if (modal.open) modal.close();
    modalOpen = false;
    unlockScroll();
  }

  if (getStartedBtn) {
    getStartedBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  }

  if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);

  if (modal) {
    // Click on the backdrop (outside .modal-inner) closes
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    // Native <dialog> can be closed by ESC → sync our state
    modal.addEventListener('close', () => {
      if (modalOpen) {
        modalOpen = false;
        unlockScroll();
      }
    });
  }

  // ------------------------------------------------------------------
  // 5. FORM VALIDATION
  // ------------------------------------------------------------------
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateField(input, errorEl, valid, message) {
    if (!input) return true;
    if (!valid) {
      if (errorEl) errorEl.style.display = 'block';
      input.setCustomValidity(message);
      input.setAttribute('aria-invalid', 'true');
      return false;
    }
    if (errorEl) errorEl.style.display = 'none';
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    return true;
  }

  function resetValidation() {
    [[usernameInput, usernameError], [emailInput, emailError], [passwordInput, passwordError]]
      .forEach(([i, e]) => {
        if (i) {
          i.setCustomValidity('');
          i.removeAttribute('aria-invalid');
        }
        if (e) e.style.display = 'none';
      });
  }

  if (usernameInput) {
    usernameInput.addEventListener('input', function () {
      validateField(this, usernameError, this.value.trim().length > 0, 'Username is required');
    });
  }
  if (emailInput) {
    emailInput.addEventListener('input', function () {
      validateField(this, emailError, emailRe.test(this.value.trim()), 'Enter a valid email');
    });
  }
  if (passwordInput) {
    passwordInput.addEventListener('input', function () {
      validateField(this, passwordError, this.value.length >= 8, 'Password must be at least 8 characters');
    });
  }

  if (signupForm) {
    signupForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const okUser = validateField(
        usernameInput, usernameError,
        !!(usernameInput && usernameInput.value.trim().length > 0),
        'Username is required'
      );
      const okEmail = validateField(
        emailInput, emailError,
        !!(emailInput && emailRe.test(emailInput.value.trim())),
        'Enter a valid email'
      );
      const okPass = validateField(
        passwordInput, passwordError,
        !!(passwordInput && passwordInput.value.length >= 8),
        'Password must be at least 8 characters'
      );

      if (!okUser || !okEmail || !okPass) {
        // Surface the browser's native validation bubble too
        if (typeof signupForm.reportValidity === 'function') signupForm.reportValidity();
        showToast('Please fix the errors above.', 'error');
        (usernameInput && usernameInput.getAttribute('aria-invalid') === 'true'
          ? usernameInput
          : emailInput && emailInput.getAttribute('aria-invalid') === 'true'
            ? emailInput
            : passwordInput
        )?.focus();
        return;
      }

      const submitBtn = this.querySelector('button[type="submit"]');
      const originalLabel = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating…';
      }

      // Simulated API call
      setTimeout(() => {
        showToast(`Welcome, ${usernameInput.value.trim()}! Account created.`, 'success');
        closeModal();
        signupForm.reset();
        resetValidation();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel || 'Create Account';
        }
      }, 1500);
    });
  }

  // ------------------------------------------------------------------
  // 6. PRICING TABS  (fixes #13 & #14)
  // ------------------------------------------------------------------
  const pricingTabs = document.querySelectorAll('[data-pricing-tab]');
  const pricingPanels = document.querySelectorAll('.pricing-wrapper');

  if (pricingTabs.length) {
    // Initialize: mark the first tab + matching panel active
    const firstId = pricingTabs[0].getAttribute('data-pricing-tab');
    pricingTabs.forEach((t, i) => {
      const active = i === 0;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('role', 'tab');
    });
    pricingPanels.forEach((p) => {
      const isActive = p.getAttribute('data-tab') === firstId;
      p.classList.toggle('is-active', isActive);
      p.setAttribute('role', 'tabpanel');
      p.hidden = !isActive;
    });

    pricingTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const id = tab.getAttribute('data-pricing-tab');
        if (!id) return;
        pricingTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        pricingPanels.forEach((p) => {
          const isActive = p.getAttribute('data-tab') === id;
          p.classList.toggle('is-active', isActive);
          p.hidden = !isActive;
        });
        // Scroll the tab into view on mobile
        tab.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
      });
    });
  }

  // ------------------------------------------------------------------
  // 7. BACK-TO-TOP
  // ------------------------------------------------------------------
  const backToTopBtn = $('backToTopBtn');
  if (backToTopBtn) {
    const THRESHOLD = Math.max(400, window.innerHeight * 0.6);
    const onScroll = () => {
      backToTopBtn.classList.toggle('show', window.scrollY > THRESHOLD);
      backToTopBtn.hidden = window.scrollY <= THRESHOLD; // a11y
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  // ------------------------------------------------------------------
  // 8. GLOBAL KEYBOARD
  // ------------------------------------------------------------------
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) closeMenu();
    // Native <dialog> handles ESC for the modal; we sync in 'close' listener.
  });

  // ------------------------------------------------------------------
  // 9. INIT
  // ------------------------------------------------------------------
  initStarfield();

  // Public API
  window.DataFlow = { openModal, closeModal, showToast, closeMenu, toggleMenu };
})();