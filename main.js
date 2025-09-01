'use strict';
// -------------------------- Helpers --------------------------------------
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);

// --------------------------- Year ----------------------------------------
(() => {
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();

// ----------------------- Scroll reveal -----------------------------------
(() => {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('in', e.isIntersecting));
  }, { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));
})();

// ---------------------- Back to top --------------------------------------
(() => {
  const back = $('#backToTop');
  if (!back) return;
  const toggle = () => back.classList.toggle('show', window.scrollY > 400);
  on(window, 'scroll', toggle);
  on(back, 'click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  toggle();
})();

// ---------------------- Lightbox (accessible) ----------------------------
(() => {
  const overlay = $('#lbOverlay');
  const lbImg   = $('#lbImage');
  if (!overlay || !lbImg) return;

  let lastTrigger = null;

  $$('.lightbox').forEach((a) => on(a, 'click', (e) => {
    e.preventDefault();
    lastTrigger = a;
    lbImg.src = a.href;
    overlay.classList.remove('d-none');
    overlay.setAttribute('aria-hidden', 'false');
    overlay.focus();
  }));

  const close = () => {
    overlay.classList.add('d-none');
    overlay.setAttribute('aria-hidden', 'true');
    lbImg.removeAttribute('src');
    if (lastTrigger) lastTrigger.focus();
  };

  on(overlay, 'click', (e) => {
    if (e.target === overlay || e.target.hasAttribute('data-close')) close();
  });
  on(document, 'keydown', (e) => { if (e.key === 'Escape') close(); });
})();

// ---------------------- Research filters ---------------------------------
(() => {
  const form = $('#filters');
  const grid = $('#researchGrid');
  if (!form || !grid) return;

  const apply = () => {
    const area = $('#f-area')?.value || '';
    const year = $('#f-year')?.value || '';
    const tag  = ($('#f-tag')?.value || '').trim();

    // Persist in URL (so sharing keeps filters)
    const params = new URLSearchParams(location.search);
    area ? params.set('area', area) : params.delete('area');
    year ? params.set('year', year) : params.delete('year');
    tag  ? params.set('tag',  tag ) : params.delete('tag');
    const newUrl = `${location.pathname}?${params.toString()}`;
    window.history.replaceState({}, '', newUrl);

    $$('#researchGrid .card').forEach((card) => {
      const okArea = !area || card.dataset.area === area;
      const okYear = !year || card.dataset.year === year;
      const okTag  = !tag  || (card.dataset.tags || '').includes(tag);
      card.parentElement.classList.toggle('d-none', !(okArea && okYear && okTag));
    });
  };

  ['change', 'keyup', 'reset'].forEach((evt) => on(form, evt, apply));
  // Apply initial state from URL
  const q = new URLSearchParams(location.search);
  if (q.has('area')) $('#f-area').value = q.get('area');
  if (q.has('year')) $('#f-year').value = q.get('year');
  if (q.has('tag'))  $('#f-tag').value  = q.get('tag');
  apply();
})();

// ---------------------- Language toggle ----------------------------------
(() => {
  const btn = $('#toggleLang');
  if (!btn) return;
  on(btn, 'click', (ev) => {
    const html = document.documentElement;
    const nextDir = html.dir === 'rtl' ? 'ltr' : 'rtl';
    html.dir  = nextDir;
    html.lang = nextDir === 'rtl' ? 'ar' : 'en';
    ev.currentTarget.textContent = nextDir === 'rtl' ? 'AR' : 'EN';
  });
})();

// ---------------------- Theme toggle (no CSS injection) ------------------
(() => {
  const THEME_KEY = 'pttsa-theme';
  const root = document.documentElement;

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const stored = localStorage.getItem(THEME_KEY);
  const initial = stored || (prefersDark ? 'dark' : 'light');

  const applyTheme = (t) => {
    root.dataset.theme = t;
    localStorage.setItem(THEME_KEY, t);
  };

  applyTheme(initial);

  const btn = $('#toggleTheme');
  on(btn, 'click', () => {
    const next = (root.dataset.theme === 'dark') ? 'light' : 'dark';
    applyTheme(next);
  });
})();

// ---------------------- Newsletter toast (one-time) ----------------------
(() => {
  const KEY = 'pttsa-nl-shown';
  if (localStorage.getItem(KEY)) return;
  setTimeout(() => {
    const toast = document.createElement('div');
    toast.className = 'toast align-items-center text-bg-success position-fixed bottom-0 start-50 translate-middle-x mb-3';
    toast.role = 'alert';
    toast.setAttribute('aria-live', 'assertive');
    toast.setAttribute('aria-atomic', 'true');
    toast.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">اشترك في نشرتنا لتصلك أحدث الأبحاث.</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close" data-close="true"></button>
      </div>`;
    document.body.appendChild(toast);
    try { new bootstrap.Toast(toast).show(); } catch {}
    localStorage.setItem(KEY, '1');
  }, 3500);
})();

// ---------------------- Forms -------------------------------------------
(() => {
  const nlForm = $('#newsletterForm');
  if (nlForm) {
    on(nlForm, 'submit', (e) => {
      e.preventDefault();
      const email = $('#nlEmail')?.value.trim() || '';
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!ok) { alert('أدخل بريدًا صالحًا'); return; }
      alert('تم الاشتراك بنجاح، شكرًا لك!');
      e.target.reset();
    });
  }

  const contactForm = $('#contactForm');
  if (contactForm) {
    on(contactForm, 'submit', (e) => {
      e.preventDefault();
      const form = e.target;
      let ok = true;
      ['name','email','subject','message'].forEach((id) => {
        const el = $('#'+id);
        const valid = el && el.value.trim() && (id !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
        if (!valid) {
          ok = false;
          el?.classList.add('is-invalid');
          el?.setAttribute('aria-invalid', 'true');
        } else {
          el?.classList.remove('is-invalid');
          el?.removeAttribute('aria-invalid');
        }
      });
      if (!ok) return;
      const al = document.createElement('div');
      al.className = 'alert alert-success mt-3';
      al.textContent = 'شكرًا لتواصلكم! تم استلام رسالتكم.';
      form.appendChild(al);
      form.reset();
      setTimeout(() => al.remove(), 4000);
    });
  }
})();
