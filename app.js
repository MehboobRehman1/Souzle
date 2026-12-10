/**
 * SAUZLE — Interactive Takeaway Website Logic
 * Drives:
 *  - Single-source menu rendering from SAUZLE_PRODUCTS (data.js)
 *  - Desktop pinned horizontal scroll stage + parallax watermark
 *  - Mobile/tablet swipeable scroll-snap carousel
 *  - Keyboard-accessible 01 Pasta / 02 Wraps / 03 Wings category sync
 *  - Persistent localStorage Bag, Checkout validation, and Demo Confirmation
 */
(function () {
  'use strict';

  const CONFIG = window.SAUZLE_CONFIG;
  const PRODUCTS = window.SAUZLE_PRODUCTS || [];
  const STORAGE_KEY = 'sauzle_bag_v1';
  const DESKTOP_BP = 1024;

  if (!CONFIG || PRODUCTS.length === 0) {
    console.error('SAUZLE: Missing data.js configuration or product catalog.');
    return;
  }

  // Helpers
  function formatPKR(amount) {
    return CONFIG.currency + ' ' + Number(amount || 0).toLocaleString('en-US');
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function announceSR(message) {
    const region = document.getElementById('sr-live-region');
    if (!region) return;
    region.textContent = '';
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  // =========================================================
  // 1. POPULATE FOOTER BUSINESS PLACEHOLDERS FROM CONFIG
  // =========================================================
  function populateFooter() {
    const b = CONFIG.business;
    const map = {
      'footer-phone': b.phone,
      'footer-email': b.email,
      'footer-address': b.address,
      'footer-instagram': b.instagram,
      'footer-tiktok': b.tiktok,
      'footer-hours-weekday': b.hoursWeekday,
      'footer-hours-weekend': b.hoursWeekend,
      'footer-copyright': b.copyright,
    };
    Object.keys(map).forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });
  }

  // =========================================================
  // 2. OUR STORY & OUR FAVES — ONE-TIME SCROLL-TRIGGERED REVEALS
  // =========================================================
  function initSectionReveal(sectionId, threshold) {
    const section = document.getElementById(sectionId);
    if (!section) return;

    if (reducedMotionQuery.matches || typeof IntersectionObserver === 'undefined') {
      section.classList.add('is-revealed');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            section.classList.add('is-revealed');
            observer.disconnect();
          }
        });
      },
      { threshold: threshold, rootMargin: '0px 0px -8% 0px' }
    );

    observer.observe(section);
  }

  function initReviewsReveal() {
    const reviewsSection = document.getElementById('reviews');
    const headerArtwork = document.getElementById('reviews-header-artwork');
    const cardsRow = document.getElementById('reviews-cards-row');
    if (!reviewsSection || !headerArtwork || !cardsRow) return;
    const cards = Array.from(reviewsSection.querySelectorAll('.review-card'));

    if (reducedMotionQuery.matches || typeof IntersectionObserver === 'undefined') {
      reviewsSection.classList.add('is-revealed');
      cards.forEach((c) => c.classList.add('is-revealed'));
      return;
    }

    let headingStarted = false;
    let headingStartedAt = 0;
    let desktopRowVisible = false;
    let desktopCardsTriggered = false;

    function maybeTriggerDesktopCards() {
      if (desktopCardsTriggered || !headingStarted || !desktopRowVisible) return;
      desktopCardsTriggered = true;

      // Ensure the heading sequence has visibly started before the card row begins
      const elapsed = performance.now() - headingStartedAt;
      const waitMs = Math.max(0, 420 - elapsed);
      const activateCards = () => cards.forEach((c) => c.classList.add('is-revealed'));
      if (waitMs === 0) activateCards();
      else setTimeout(activateCards, waitMs);
    }

    // 1. Observe the actual heading artwork (wrap doodle + "Good food. Good words.")
    // Start only when ~50% of the artwork is inside the real viewport (rootMargin: '0px')
    const headerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            headingStarted = true;
            headingStartedAt = performance.now();
            reviewsSection.classList.add('is-revealed');
            headerObserver.disconnect();
            maybeTriggerDesktopCards();
          }
        });
      },
      { threshold: [0.5, 0.75, 1.0], rootMargin: '0px' }
    );
    headerObserver.observe(headerArtwork);

    // 2. Desktop (>=768px): Observe the actual card row; start Wrap -> Pasta -> Wings
    // only after heading reveal has started AND the card row is visibly inside the viewport
    const rowObserver = new IntersectionObserver(
      (entries) => {
        if (window.innerWidth < 768) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
            desktopRowVisible = true;
            rowObserver.disconnect();
            maybeTriggerDesktopCards();
          }
        });
      },
      { threshold: [0.25, 0.5, 0.75], rootMargin: '0px' }
    );
    rowObserver.observe(cardsRow);

    // 3. Narrow phones (<768px): reveal each stacked card individually as it enters view
    const cardObserver = new IntersectionObserver(
      (entries) => {
        if (window.innerWidth >= 768) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            cardObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px' }
    );

    cards.forEach((card) => cardObserver.observe(card));
  }

  function initOurFavesReveal() {
    initSectionReveal('our-story', 0.25);
    initSectionReveal('menu', 0.25);
    initReviewsReveal();
  }

  // =========================================================
  // 3A. HEADER HAND-DRAWN OVAL (CLICK + SCROLL SPY)
  // =========================================================
  const primaryNav = document.getElementById('primary-nav');
  const navOval = document.getElementById('nav-active-oval');
  const navLinks = Array.from(document.querySelectorAll('#primary-nav .nav-link'));
  const mobileNavLinks = Array.from(document.querySelectorAll('.mobile-nav-link'));
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeNavKey = 'top';
  let navClickLockUntil = 0;

  function positionNavOval(targetLink, animateStroke) {
    if (!primaryNav || !navOval || !targetLink) return;
    if (primaryNav.offsetParent === null) return; // Hidden on mobile

    const padX = 16;
    const padY = 9;
    const x = targetLink.offsetLeft - padX;
    const y = targetLink.offsetTop - padY;
    const w = targetLink.offsetWidth + padX * 2;
    const h = targetLink.offsetHeight + padY * 2;

    navOval.style.width = Math.round(w) + 'px';
    navOval.style.height = Math.round(h) + 'px';
    navOval.style.transform = 'translate3d(' + Math.round(x) + 'px, ' + Math.round(y) + 'px, 0)';
    navOval.classList.add('is-ready');

    if (animateStroke && !reducedMotionQuery.matches) {
      navOval.classList.remove('is-drawing');
      void navOval.offsetWidth; // restart stroke animation cleanly
      navOval.classList.add('is-drawing');
    }
  }

  function setActiveNav(key, animateStroke) {
    const changed = key !== activeNavKey;
    activeNavKey = key;

    const activeLink = navLinks.find((l) => l.getAttribute('data-nav-target') === key) || navLinks[0];
    navLinks.forEach((link) => {
      const isCurrent = link === activeLink;
      if (isCurrent) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    mobileNavLinks.forEach((link) => {
      const isCurrent = link.getAttribute('data-mobile-nav') === key;
      link.classList.toggle('border-forest', isCurrent);
      link.classList.toggle('bg-mango/60', isCurrent);
      link.classList.toggle('border-transparent', !isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (activeLink) {
      positionNavOval(activeLink, animateStroke || changed);
    }
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.getAttribute('data-nav-target');
      if (!target) return;
      navClickLockUntil = Date.now() + 900;
      setActiveNav(target, true);
    });
  });

  mobileNavLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.getAttribute('data-mobile-nav');
      if (!target) return;
      navClickLockUntil = Date.now() + 900;
      setActiveNav(target, false);
    });
  });

  function updateNavScrollSpy() {
    if (Date.now() < navClickLockUntil) return;
    const headerH = document.querySelector('header') ? document.querySelector('header').offsetHeight : 80;
    const scrollPos = window.scrollY + headerH + 120;
    const menuEl = document.getElementById('menu');
    const howEl = document.getElementById('how-to-order');

    let nextKey = 'top';
    if (howEl && scrollPos >= howEl.offsetTop) {
      nextKey = 'how-to-order';
    } else if (menuEl && scrollPos >= menuEl.offsetTop) {
      nextKey = 'menu';
    }

    if (nextKey !== activeNavKey) {
      setActiveNav(nextKey, true);
    }
  }

  window.addEventListener('scroll', updateNavScrollSpy, { passive: true });
  window.addEventListener('resize', () => {
    const activeLink = navLinks.find((l) => l.getAttribute('data-nav-target') === activeNavKey) || navLinks[0];
    if (activeLink) positionNavOval(activeLink, false);
  });

  // =========================================================
  // 3B. HERO LINE-BY-LINE TYPING (ONCE ON LOAD)
  // =========================================================
  function runHeroHeadlineTyping() {
    const liveSpans = Array.from(document.querySelectorAll('.hero-type-live'));
    if (!liveSpans.length) return;

    if (reducedMotionQuery.matches) {
      liveSpans.forEach((span) => {
        span.textContent = span.getAttribute('data-line-text') || span.textContent;
      });
      return;
    }

    const lines = liveSpans.map((span) => ({
      el: span,
      full: span.getAttribute('data-line-text') || span.textContent,
    }));

    lines.forEach((line) => {
      line.el.textContent = '';
    });

    let lineIdx = 0;
    let charIdx = 0;

    function typeNext() {
      if (lineIdx >= lines.length) return;
      const current = lines[lineIdx];
      charIdx += 1;
      current.el.textContent = current.full.slice(0, charIdx);

      if (charIdx < current.full.length) {
        setTimeout(typeNext, 58);
      } else {
        lineIdx += 1;
        charIdx = 0;
        if (lineIdx < lines.length) {
          setTimeout(typeNext, 160);
        }
      }
    }

    setTimeout(typeNext, 140);
  }

  // =========================================================
  // 3C. HERO FOOD ROTATION (WRAP -> SODA CAN -> PASTA FORK)
  // =========================================================
  const heroSlides = Array.from(document.querySelectorAll('.hero-food-slide'));
  const heroDots = Array.from(document.querySelectorAll('.hero-slide-dot'));
  const heroPauseBtn = document.getElementById('hero-rotation-pause-btn');
  const heroPauseIcon = document.getElementById('hero-pause-icon');
  const heroPauseLabel = document.getElementById('hero-pause-label');
  let activeSlideIdx = 0;
  let heroRotationPaused = reducedMotionQuery.matches;
  let heroRotationTimer = null;

  function showHeroSlide(nextIdx) {
    if (!heroSlides.length || nextIdx === activeSlideIdx) return;
    const prevSlide = heroSlides[activeSlideIdx];
    const nextSlide = heroSlides[nextIdx];

    if (prevSlide) {
      prevSlide.classList.remove('is-active');
      prevSlide.classList.add('is-exiting');
      setTimeout(() => {
        prevSlide.classList.remove('is-exiting');
      }, 650);
    }

    if (nextSlide) {
      nextSlide.classList.remove('is-exiting');
      nextSlide.classList.add('is-active');
    }

    activeSlideIdx = nextIdx;
    heroDots.forEach((dot, idx) => {
      const isCurrent = idx === activeSlideIdx;
      dot.classList.toggle('is-active', isCurrent);
      dot.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
    });
  }

  function updateHeroPauseUI() {
    if (!heroPauseBtn) return;
    heroPauseBtn.setAttribute('aria-pressed', heroRotationPaused ? 'true' : 'false');
    heroPauseBtn.setAttribute(
      'aria-label',
      heroRotationPaused ? 'Play hero image rotation' : 'Pause hero image rotation'
    );
    if (heroPauseIcon) heroPauseIcon.textContent = heroRotationPaused ? 'play_arrow' : 'pause';
    if (heroPauseLabel) heroPauseLabel.textContent = heroRotationPaused ? 'Play' : 'Pause';
  }

  function startHeroRotation() {
    clearInterval(heroRotationTimer);
    if (heroRotationPaused || heroSlides.length < 2) return;
    heroRotationTimer = setInterval(() => {
      const nextIdx = (activeSlideIdx + 1) % heroSlides.length;
      showHeroSlide(nextIdx);
    }, 6000);
  }

  if (heroPauseBtn) {
    heroPauseBtn.addEventListener('click', () => {
      heroRotationPaused = !heroRotationPaused;
      updateHeroPauseUI();
      if (heroRotationPaused) {
        clearInterval(heroRotationTimer);
      } else {
        startHeroRotation();
      }
      announceSR(heroRotationPaused ? 'Hero image rotation paused' : 'Hero image rotation resumed');
    });
  }

  heroDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const targetIdx = parseInt(dot.getAttribute('data-goto-slide'), 10);
      if (!Number.isFinite(targetIdx)) return;
      showHeroSlide(targetIdx);
      if (!heroRotationPaused) startHeroRotation();
    });
  });

  // =========================================================
  // 3D. YELLOW/BLACK TICKER PAUSE / RESUME
  // =========================================================
  const ticker = document.getElementById('food-ticker');
  if (ticker) {
    const togglePause = () => {
      const paused = ticker.getAttribute('data-paused') === 'true';
      ticker.setAttribute('data-paused', paused ? 'false' : 'true');
      announceSR(paused ? 'Ticker resumed' : 'Ticker paused');
    };
    ticker.addEventListener('click', togglePause);
    ticker.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        togglePause();
      }
    });
  }

  // Old horizontal pinned menu listeners & reserved scroll tracking removed.
  // #menu now uses natural page scroll with one-time IntersectionObserver reveal in initOurFavesReveal().

  // =========================================================
  // 5. PERSISTENT BAG, CHECKOUT & DEMO CONFIRMATION
  // =========================================================
  let bag = loadBag();
  let activeFulfillment = CONFIG.fulfillment.delivery && CONFIG.fulfillment.delivery.enabled ? 'delivery' : 'pickup';
  let lastTriggerEl = null;

  function loadBag() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      // Validate against single product data source so prices & names stay synced
      return parsed
        .map((entry) => {
          const prod = PRODUCTS.find((p) => p.id === entry.id);
          const qty = parseInt(entry.qty, 10);
          if (!prod || !Number.isFinite(qty) || qty < 1) return null;
          return { id: prod.id, name: prod.name, price: prod.price, qty: Math.min(qty, 99) };
        })
        .filter(Boolean);
    } catch (_err) {
      return [];
    }
  }

  function saveBag() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bag.map((i) => ({ id: i.id, qty: i.qty }))));
    } catch (_err) {
      // Ignore storage quota / private mode errors
    }
  }

  function getBagCount() {
    return bag.reduce((sum, item) => sum + item.qty, 0);
  }

  function getBagSubtotal() {
    return bag.reduce((sum, item) => sum + item.qty * item.price, 0);
  }

  // DOM References
  const headerBagBtn = document.getElementById('header-bag-btn');
  const headerBagCount = document.getElementById('header-bag-count');
  const countPill = document.getElementById('bag-count-pill');
  const summaryText = document.getElementById('bag-summary-text');
  const subtotalEl = document.getElementById('bag-subtotal');
  const menuReviewBagBtn = document.getElementById('menu-review-bag-btn');

  const mobileStickyBar = document.getElementById('mobile-sticky-bag-bar');
  const mobileViewBagBtn = document.getElementById('mobile-view-bag-btn');
  const mobileStickyCount = document.getElementById('mobile-sticky-count');
  const mobileStickySubtotal = document.getElementById('mobile-sticky-subtotal');

  const backdrop = document.getElementById('bag-drawer-backdrop');
  const drawer = document.getElementById('bag-drawer');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerTitle = document.getElementById('drawer-title');
  const drawerBody = document.getElementById('drawer-body');

  const viewEmpty = document.getElementById('drawer-empty');
  const viewBag = document.getElementById('drawer-bag-view');
  const viewCheckout = document.getElementById('drawer-checkout-view');
  const viewConfirm = document.getElementById('drawer-confirmation-view');

  const drawerItemsList = document.getElementById('drawer-items-list');
  const drawerSubtotal = document.getElementById('drawer-subtotal');

  const areaSelect = document.getElementById('checkout-area');
  const paymentSelect = document.getElementById('checkout-payment');
  const nameInput = document.getElementById('checkout-name');
  const phoneInput = document.getElementById('checkout-phone');
  const addrInput = document.getElementById('checkout-address');
  const notesInput = document.getElementById('checkout-notes');

  // Populate configurable checkout selects & notices
  function initCheckoutConfig() {
    const noticeEl = document.getElementById('demo-mode-notice');
    if (noticeEl) noticeEl.textContent = CONFIG.demoModeNotice;

    const pickupText = document.getElementById('pickup-address-text');
    if (pickupText && CONFIG.fulfillment.pickup) {
      pickupText.textContent = CONFIG.fulfillment.pickup.address;
    }

    if (areaSelect) {
      areaSelect.innerHTML = '';
      (CONFIG.serviceAreas || []).forEach((area) => {
        const opt = document.createElement('option');
        opt.value = area;
        opt.textContent = area;
        areaSelect.appendChild(opt);
      });
    }

    if (paymentSelect) {
      paymentSelect.innerHTML = '';
      (CONFIG.paymentMethods || []).forEach((pm) => {
        const opt = document.createElement('option');
        opt.value = pm;
        opt.textContent = pm;
        paymentSelect.appendChild(opt);
      });
    }
  }

  function renderFulfillmentOptions() {
    const container = document.getElementById('fulfillment-options');
    const group = document.getElementById('fulfillment-group');
    if (!container) return;
    container.innerHTML = '';

    const enabledModes = ['delivery', 'pickup'].filter(
      (mode) => CONFIG.fulfillment[mode] && CONFIG.fulfillment[mode].enabled
    );

    if (enabledModes.length === 0) {
      if (group) group.classList.add('hidden');
      return;
    }
    if (!enabledModes.includes(activeFulfillment)) {
      activeFulfillment = enabledModes[0];
    }

    container.className = enabledModes.length === 1 ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2';

    enabledModes.forEach((mode) => {
      const cfg = CONFIG.fulfillment[mode];
      const isSelected = activeFulfillment === mode;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      btn.className =
        'min-h-[44px] rounded-full px-4 py-2 font-brand font-bold text-sm border-2 border-forest transition-colors ' +
        (isSelected
          ? 'bg-forest text-cream'
          : 'bg-cream-container text-forest hover:bg-cream-high');
      btn.textContent = cfg.label;
      btn.addEventListener('click', () => {
        activeFulfillment = mode;
        renderFulfillmentOptions();
        updateCheckoutTotals();
      });
      container.appendChild(btn);
    });

    const isDelivery = activeFulfillment === 'delivery' && CONFIG.fulfillment.delivery.enabled;
    document.getElementById('delivery-fields').classList.toggle('hidden', !isDelivery);
    document.getElementById('pickup-info-box').classList.toggle('hidden', isDelivery);
    document.getElementById('checkout-fee-row').classList.toggle('hidden', !isDelivery);
    if (!isDelivery) {
      document.getElementById('err-address').classList.add('hidden');
      addrInput.removeAttribute('aria-invalid');
    }
  }

  function updateCheckoutTotals() {
    const sub = getBagSubtotal();
    const isDelivery = activeFulfillment === 'delivery' && CONFIG.fulfillment.delivery.enabled;
    const fee = isDelivery ? CONFIG.fulfillment.delivery.fee : 0;
    const total = sub + fee;

    document.getElementById('checkout-subtotal').textContent = formatPKR(sub);
    document.getElementById('checkout-fee').textContent = formatPKR(fee);
    document.getElementById('checkout-total').textContent = formatPKR(total);

    const summaryItems = document.getElementById('checkout-summary-items');
    summaryItems.innerHTML = '';
    bag.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'flex justify-between gap-2';
      row.innerHTML =
        '<span>' + item.qty + '× ' + escapeHTML(item.name) + '</span>' +
        '<span class="tabular-nums shrink-0">' + escapeHTML(formatPKR(item.qty * item.price)) + '</span>';
      summaryItems.appendChild(row);
    });
  }

  function renderDrawerBag() {
    drawerItemsList.innerHTML = '';
    bag.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'rounded-2xl bg-cream-container border-2 border-forest p-4 flex flex-col gap-3';
      card.innerHTML =
        '<div class="flex items-start justify-between gap-2">' +
          '<div>' +
            '<h4 class="font-brand font-bold text-lg text-forest leading-snug">' + escapeHTML(item.name) + '</h4>' +
            '<span class="font-body text-xs sm:text-sm text-forest-muted tabular-nums">' + escapeHTML(formatPKR(item.price)) + ' each</span>' +
          '</div>' +
          '<button type="button" class="remove-item min-h-[36px] font-body font-semibold text-xs text-error hover:underline px-2 py-1" data-index="' + idx + '" aria-label="Remove ' + escapeHTML(item.name) + '">Remove</button>' +
        '</div>' +
        '<div class="flex items-center justify-between gap-2">' +
          '<div class="inline-flex items-center gap-2 rounded-full bg-cream border-2 border-forest p-1">' +
            '<button type="button" class="qty-dec w-9 h-9 rounded-full bg-cream-container text-forest font-brand font-extrabold text-base flex items-center justify-center hover:bg-mango" aria-label="Decrease quantity of ' + escapeHTML(item.name) + '" data-index="' + idx + '">−</button>' +
            '<span class="font-body font-bold text-base text-forest tabular-nums px-2" aria-label="Quantity">' + item.qty + '</span>' +
            '<button type="button" class="qty-inc w-9 h-9 rounded-full bg-forest text-cream font-brand font-extrabold text-base flex items-center justify-center hover:bg-forest-hover" aria-label="Increase quantity of ' + escapeHTML(item.name) + '" data-index="' + idx + '">+</button>' +
          '</div>' +
          '<span class="font-brand font-extrabold text-lg text-forest tabular-nums">' + escapeHTML(formatPKR(item.qty * item.price)) + '</span>' +
        '</div>';
      drawerItemsList.appendChild(card);
    });

    drawerItemsList.querySelectorAll('.qty-inc').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.getAttribute('data-index'), 10);
        if (!bag[i]) return;
        bag[i].qty = Math.min(99, bag[i].qty + 1);
        syncAll();
        announceSR(bag[i].name + ' quantity updated to ' + bag[i].qty);
      });
    });

    drawerItemsList.querySelectorAll('.qty-dec').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.getAttribute('data-index'), 10);
        if (!bag[i]) return;
        const removedName = bag[i].name;
        if (bag[i].qty > 1) {
          bag[i].qty -= 1;
          announceSR(removedName + ' quantity updated to ' + bag[i].qty);
        } else {
          bag.splice(i, 1);
          announceSR(removedName + ' removed from bag');
        }
        syncAll();
      });
    });

    drawerItemsList.querySelectorAll('.remove-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.getAttribute('data-index'), 10);
        if (!bag[i]) return;
        const removedName = bag[i].name;
        bag.splice(i, 1);
        syncAll();
        announceSR(removedName + ' removed from bag');
      });
    });

    drawerSubtotal.textContent = formatPKR(getBagSubtotal());
  }

  function showDrawerView(which) {
    viewEmpty.classList.add('hidden');
    viewBag.classList.add('hidden');
    viewCheckout.classList.add('hidden');
    viewConfirm.classList.add('hidden');

    if (which === 'empty') {
      drawerTitle.textContent = 'Your Bag';
      viewEmpty.classList.remove('hidden');
    } else if (which === 'bag') {
      drawerTitle.textContent = 'Review Bag';
      viewBag.classList.remove('hidden');
    } else if (which === 'checkout') {
      drawerTitle.textContent = 'Checkout';
      renderFulfillmentOptions();
      updateCheckoutTotals();
      viewCheckout.classList.remove('hidden');
    } else if (which === 'confirm') {
      drawerTitle.textContent = 'Demo Confirmation';
      viewConfirm.classList.remove('hidden');
    }

    if (drawerBody) drawerBody.scrollTop = 0;
  }

  function getFocusableInDrawer() {
    return Array.from(
      drawer.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
  }

  function openDrawer(startView, triggerEl) {
    lastTriggerEl = triggerEl || document.activeElement;
    backdrop.classList.remove('hidden');
    drawer.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    if (startView) {
      showDrawerView(startView);
    } else {
      showDrawerView(bag.length === 0 ? 'empty' : 'bag');
    }

    // Move keyboard focus into dialog
    requestAnimationFrame(() => {
      drawerCloseBtn.focus();
    });
  }

  function closeDrawer() {
    backdrop.classList.add('hidden');
    drawer.classList.add('hidden');
    document.body.style.overflow = '';
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  // Focus trap & Escape handling inside dialog
  document.addEventListener('keydown', (e) => {
    if (drawer.classList.contains('hidden')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrawer();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = getFocusableInDrawer();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  function syncAll() {
    saveBag();

    const totalItems = getBagCount();
    const totalCost = getBagSubtotal();
    const formattedSubtotal = formatPKR(totalCost);

    headerBagCount.textContent = String(totalItems);
    headerBagBtn.setAttribute(
      'aria-label',
      'Open takeaway bag, ' + totalItems + (totalItems === 1 ? ' item' : ' items')
    );

    if (countPill) countPill.textContent = totalItems === 1 ? '1 item' : totalItems + ' items';
    if (subtotalEl) subtotalEl.textContent = formattedSubtotal;

    if (summaryText) {
      if (totalItems > 0) {
        summaryText.textContent = bag.map((i) => i.qty + '× ' + i.name).join(', ');
      } else {
        summaryText.textContent = 'Tap "Order" on any dish above to start your order.';
      }
    }

    // Mobile sticky bag bar
    if (mobileStickyBar) {
      mobileStickyBar.classList.toggle('hidden', totalItems === 0);
      mobileStickyCount.textContent = String(totalItems);
      mobileStickySubtotal.textContent = formattedSubtotal;
    }

    renderDrawerBag();
    updateCheckoutTotals();

    if (!drawer.classList.contains('hidden') && !viewConfirm.classList.contains('hidden')) {
      return;
    }
    if (!drawer.classList.contains('hidden')) {
      if (bag.length === 0) {
        showDrawerView('empty');
      } else if (!viewCheckout.classList.contains('hidden')) {
        showDrawerView('checkout');
      } else {
        showDrawerView('bag');
      }
    }
  }

  function bindAddButtons() {
    document.querySelectorAll('.add-to-order').forEach((btn) => {
      let feedbackTimer = null;
      btn.addEventListener('click', () => {
        const prodId = btn.getAttribute('data-product-id');
        const product = PRODUCTS.find((p) => p.id === prodId);
        if (!product) return;

        const existing = bag.find((i) => i.id === product.id);
        if (existing) {
          existing.qty = Math.min(99, existing.qty + 1);
        } else {
          bag.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
        }

        syncAll();

        const itemInBag = bag.find((i) => i.id === product.id);
        const labelSpan = btn.querySelector('span');
        const defaultLabel = btn.getAttribute('data-default-label') || 'Add to Bag';
        if (labelSpan && itemInBag) {
          labelSpan.textContent = 'Added (' + itemInBag.qty + ' in bag)';
          clearTimeout(feedbackTimer);
          feedbackTimer = setTimeout(() => {
            labelSpan.textContent = defaultLabel;
          }, 1300);
        }
        announceSR('Added ' + product.name + ' to bag. ' + getBagCount() + ' items in bag.');
      });
    });
  }

  // Clear field errors as the user types
  [
    { input: nameInput, errId: 'err-name' },
    { input: phoneInput, errId: 'err-phone' },
    { input: addrInput, errId: 'err-address' },
  ].forEach(({ input, errId }) => {
    if (!input) return;
    input.addEventListener('input', () => {
      document.getElementById(errId).classList.add('hidden');
      input.removeAttribute('aria-invalid');
    });
  });

  // Checkout Validation & Demo Confirmation
  viewCheckout.addEventListener('submit', (e) => {
    e.preventDefault();
    if (bag.length === 0) {
      showDrawerView('empty');
      return;
    }

    const nameVal = nameInput.value.trim();
    const phoneVal = phoneInput.value.trim();
    const phoneDigits = phoneVal.replace(/\D/g, '');
    const addrVal = addrInput.value.trim();
    const notesVal = notesInput.value.trim();
    const isDelivery = activeFulfillment === 'delivery' && CONFIG.fulfillment.delivery.enabled;

    const nameInvalid = !nameVal;
    const phoneInvalid = phoneDigits.length < 7;
    const addrInvalid = isDelivery && !addrVal;

    document.getElementById('err-name').classList.toggle('hidden', !nameInvalid);
    document.getElementById('err-phone').classList.toggle('hidden', !phoneInvalid);
    document.getElementById('err-address').classList.toggle('hidden', !addrInvalid);

    nameInput.setAttribute('aria-invalid', nameInvalid ? 'true' : 'false');
    phoneInput.setAttribute('aria-invalid', phoneInvalid ? 'true' : 'false');
    if (isDelivery) {
      addrInput.setAttribute('aria-invalid', addrInvalid ? 'true' : 'false');
    }

    if (nameInvalid) {
      nameInput.focus();
      return;
    }
    if (phoneInvalid) {
      phoneInput.focus();
      return;
    }
    if (addrInvalid) {
      addrInput.focus();
      return;
    }

    const sub = getBagSubtotal();
    const fee = isDelivery ? CONFIG.fulfillment.delivery.fee : 0;
    const total = sub + fee;
    const orderNum = '#SZ-DEMO-' + Math.floor(1000 + Math.random() * 9000);

    document.getElementById('confirm-order-number').textContent = orderNum;
    document.getElementById('confirm-eta').textContent =
      (isDelivery ? 'Demo delivery' : 'Demo pickup') +
      ' · Est. ' +
      CONFIG.fulfillment[activeFulfillment].eta +
      '.';

    const custDetails = document.getElementById('confirm-customer-details');
    custDetails.innerHTML =
      '<div><strong class="text-forest">' + escapeHTML(nameVal) + '</strong> · ' + escapeHTML(phoneVal) + '</div>' +
      (isDelivery
        ? '<div>' + escapeHTML(addrVal) + ' (' + escapeHTML(areaSelect.value) + ')</div>'
        : '<div>Pickup: ' + escapeHTML(CONFIG.fulfillment.pickup.address) + '</div>') +
      '<div>Payment: ' + escapeHTML(paymentSelect.value) + '</div>' +
      (notesVal ? '<div>Notes: ' + escapeHTML(notesVal) + '</div>' : '');

    const confirmItems = document.getElementById('confirm-items-list');
    confirmItems.innerHTML = '';
    bag.forEach((item) => {
      const r = document.createElement('div');
      r.className = 'flex justify-between gap-2 font-body text-sm text-forest';
      r.innerHTML =
        '<span>' + item.qty + '× ' + escapeHTML(item.name) + '</span>' +
        '<span class="tabular-nums shrink-0">' + escapeHTML(formatPKR(item.qty * item.price)) + '</span>';
      confirmItems.appendChild(r);
    });

    if (isDelivery) {
      const fr = document.createElement('div');
      fr.className = 'flex justify-between gap-2 font-body text-sm text-forest-muted';
      fr.innerHTML =
        '<span>Delivery fee (Placeholder)</span>' +
        '<span class="tabular-nums shrink-0">' + escapeHTML(formatPKR(fee)) + '</span>';
      confirmItems.appendChild(fr);
    }

    document.getElementById('confirm-total').textContent = formatPKR(total);

    // Clear bag after demo order confirmation
    bag = [];
    viewCheckout.reset();
    syncAll();
    showDrawerView('confirm');
    announceSR('Demo order confirmation shown. Reference ' + orderNum + '. No real order was sent.');
  });

  // Wire Drawer & Navigation Controls
  headerBagBtn.addEventListener('click', () => openDrawer(null, headerBagBtn));
  if (menuReviewBagBtn) {
    menuReviewBagBtn.addEventListener('click', () => openDrawer(null, menuReviewBagBtn));
  }
  if (mobileViewBagBtn) {
    mobileViewBagBtn.addEventListener('click', () => openDrawer(null, mobileViewBagBtn));
  }

  drawerCloseBtn.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  document.getElementById('empty-back-btn').addEventListener('click', () => {
    closeDrawer();
    const menuEl = document.getElementById('menu');
    if (menuEl) menuEl.scrollIntoView({ behavior: reducedMotionQuery.matches ? 'auto' : 'smooth' });
  });
  document.getElementById('bag-continue-menu-btn').addEventListener('click', closeDrawer);
  document.getElementById('go-to-checkout-btn').addEventListener('click', () => showDrawerView('checkout'));
  document.getElementById('back-to-bag-btn').addEventListener('click', () => showDrawerView('bag'));
  document.getElementById('confirm-done-btn').addEventListener('click', () => {
    closeDrawer();
    const menuEl = document.getElementById('menu');
    if (menuEl) menuEl.scrollIntoView({ behavior: reducedMotionQuery.matches ? 'auto' : 'smooth' });
  });

  // =========================================================
  // 6. INITIALIZE
  // =========================================================
  populateFooter();
  initOurFavesReveal();
  initCheckoutConfig();
  bindAddButtons();
  syncAll();
  setActiveNav('top', true);
  requestAnimationFrame(() => {
    const activeLink = navLinks.find((l) => l.getAttribute('data-nav-target') === activeNavKey) || navLinks[0];
    if (activeLink) positionNavOval(activeLink, false);
  });
  runHeroHeadlineTyping();
  updateHeroPauseUI();
  startHeroRotation();
})();
