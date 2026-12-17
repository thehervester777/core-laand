/* =========================================================
   Closing — demo form · footer
   ========================================================= */
(() => {
  'use strict';
  const CA = window.CA;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!CA) return;
  const { $, $$ } = CA;

  /* ---------- demo request delivery ----------
     Requests are emailed through Web3Forms (key in assets/js/config.js). The visitor can also
     continue on WhatsApp, and WhatsApp is the fallback whenever email can't be sent, so a lead is never lost. */
  const CFG = window.CA_CONFIG || {};
  const waNumber = String(CFG.whatsapp || '').replace(/\D/g, '');

  CA.whatsappLink = (data = {}) => {
    if (!waNumber) return '';
    const lines = [`Hi ${CFG.siteName || 'Core Agency'}, I'd like a demo.`];
    if (data.business) lines.push(`Business: ${data.business}`);
    if (data.name) lines.push(`Name: ${data.name}`);
    if (data.type) lines.push(`Type: ${data.type}`);
    if (data.outlets) lines.push(`Outlets: ${data.outlets}`);
    if (data.city) lines.push(`Area: ${data.city}`);
    if (data.phone) lines.push(`Phone: ${data.phone}`);
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  CA.submitDemo = async (data) => {
    if (!CFG.web3formsKey) throw new Error('no-email-key');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: CFG.web3formsKey,
          subject: `New demo request — ${data.business || 'website'}`,
          from_name: `${CFG.siteName || 'Core Agency'} website`,
          replyto: data.email || undefined,
          'Business name': data.business,
          'Contact name': data.name,
          Phone: data.phone,
          Email: data.email || '—',
          'Business type': data.type,
          Outlets: data.outlets,
          'City or area': data.city || '—',
          'Best time to call': data.time,
          Notes: data.notes || '—',
        }),
        signal: ctrl.signal,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || 'send-failed');
    } finally {
      clearTimeout(timer);
    }
  };

  const initForm = () => {
    const form = $('[data-form]');
    if (!form) return;
    const done = $('[data-done]', form);
    const submit = $('button[type="submit"]', form);
    const labels = $$('.roll__in > span', submit);
    const summary = $('[data-summary]', form);
    const summaryTitle = $('[data-summary-title]', form);
    const summaryList = $('[data-summary-list]', form);
    const failBox = $('[data-form-fail]', form);
    const waLinks = $$('[data-wa]', form);

    // Required fields, in page order. Radio groups share one name, so read values by name.
    const rules = {
      business: (v) => (v.trim() ? '' : 'Please tell us your business name.'),
      type: (v) => (v ? '' : 'Choose your business type.'),
      outlets: (v) => (v ? '' : 'Choose how many outlets you run.'),
      name: (v) => (v.trim() ? '' : 'Please tell us your name.'),
      phone: (v) => (v.replace(/\D/g, '').length >= 8 ? '' : 'Enter a phone number we can call, like 01712 345678.'),
      email: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Check the email address. It should look like name@company.com.'),
    };
    const names = Object.keys(rules);
    const first = (name) => form.querySelector(`[name="${name}"]`); // first control of the field (first radio of a group)
    const valueOf = (name) => form.elements.namedItem(name).value;
    const fieldOf = (name) => first(name).closest('.field');

    const check = (name) => {
      const msg = rules[name](valueOf(name));
      const field = fieldOf(name);
      field.classList.toggle('is-invalid', Boolean(msg));
      $('.field__err', field).textContent = msg;
      (field.getAttribute('role') === 'radiogroup' ? field : first(name)).setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    };

    // Error summary: lists every invalid field with a link that moves focus into it.
    const renderSummary = () => {
      const bad = names.filter((n) => fieldOf(n).classList.contains('is-invalid'));
      if (!bad.length) { summary.hidden = true; return; }
      summaryTitle.textContent = bad.length === 1 ? 'Please fix 1 field to continue' : `Please fix ${bad.length} fields to continue`;
      summaryList.replaceChildren(...bad.map((n) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${first(n).id}`;
        a.textContent = $('.field__err', fieldOf(n)).textContent;
        li.appendChild(a);
        return li;
      }));
      summary.hidden = false;
    };
    summary.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      e.stopPropagation(); // keep the page-level anchor scroller out of it
      const target = document.getElementById(a.getAttribute('href').slice(1));
      if (target) target.focus();
    });

    // Validate when leaving a field (only if something was entered) and on submit.
    // While typing, only re-check a field that is already showing an error.
    const nameOf = (el) => (el.name && rules[el.name] ? el.name : '');
    form.addEventListener('input', (e) => {
      const n = nameOf(e.target);
      if (n && fieldOf(n).classList.contains('is-invalid')) { check(n); if (!summary.hidden) renderSummary(); }
    });
    form.addEventListener('focusout', (e) => {
      const n = nameOf(e.target);
      if (n && e.target.type !== 'radio' && e.target.value) { check(n); if (!summary.hidden) renderSummary(); }
    });
    form.addEventListener('change', (e) => {
      const n = nameOf(e.target);
      if (n) { check(n); if (!summary.hidden) renderSummary(); }
    });

    const setLabel = (text) => labels.forEach((l) => { l.textContent = text; });
    const setWhatsApp = (data) => {
      const href = CA.whatsappLink(data);
      waLinks.forEach((a) => { a.hidden = !href; if (href) a.href = href; });
    };
    setWhatsApp();

    const showDone = () => {
      done.hidden = false;
      if (!CA.reduced) {
        gsap.fromTo(done, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
        const inner = $('.form__done-in', done) || done;
        gsap.from(inner.children, { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, delay: 0.15, ease: 'expo.out' });
      }
      const h = $('h3', done);
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.elements.website && form.elements.website.value) return; // honeypot: bots fill it, people never see it

      const results = names.map(check);
      renderSummary();
      if (results.includes(false)) {
        summary.focus();
        if (!CA.reduced) gsap.fromTo(form, { x: -10 }, { x: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)', clearProps: 'transform' });
        return;
      }

      const data = Object.fromEntries(new FormData(form));
      delete data.website;
      setWhatsApp(data);
      if (failBox) failBox.hidden = true;
      const original = labels[0] ? labels[0].textContent : '';
      submit.disabled = true;
      form.setAttribute('aria-busy', 'true');
      setLabel('Sending…');
      try {
        await CA.submitDemo(data);
        const put = (key, text) => { const n = $(`[data-recap="${key}"]`, done); if (n) n.textContent = text; };
        put('business', (data.business || '').trim());
        put('contact', `${(data.name || '').trim()} · ${(data.phone || '').trim()}`);
        put('time', data.time || 'Any time');
        showDone();
      } catch (err) {
        if (err.message !== 'no-email-key') console.error('[Core Agency] demo request not emailed', err);
        if (failBox) { failBox.hidden = false; failBox.focus({ preventScroll: false }); }
      } finally {
        submit.disabled = false;
        form.removeAttribute('aria-busy');
        setLabel(original);
      }
    });

    const again = $('[data-again]', form);
    if (again) {
      again.addEventListener('click', () => {
        form.reset();
        $$('.field.is-invalid', form).forEach((f) => f.classList.remove('is-invalid'));
        $$('.field__err', form).forEach((n) => { n.textContent = ''; });
        $$('[aria-invalid]', form).forEach((n) => n.setAttribute('aria-invalid', 'false'));
        summary.hidden = true;
        done.hidden = true;
        if (failBox) failBox.hidden = true;
        setWhatsApp();
        const firstInput = $('input', form);
        if (firstInput) firstInput.focus({ preventScroll: true });
      });
    }
  };

  const initFooter = (mm) => {
    const word = $('[data-footer-word]');
    if (!word) return;
    const text = word.textContent.trim();
    word.textContent = '';
    const chars = Array.from(text).map((ch) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = ch === ' ' ? ' ' : ch;
      word.appendChild(s);
      return s;
    });

    // The wordmark is sized in vw for the Aleo face. A wider fallback face, used when the
    // web font can't load, would clip its last letter, so shrink it just enough to fit. No-op once the real font is in.
    const first = chars[0];
    const last = chars[chars.length - 1];
    const fitWord = () => {
      const before = word.style.fontSize;
      word.style.fontSize = '';
      for (let i = 0; i < 2; i++) {
        const room = word.clientWidth;
        const need = last.getBoundingClientRect().right - first.getBoundingClientRect().left;
        if (!room || !need || need <= room * 0.96) break;
        word.style.fontSize = `${(parseFloat(getComputedStyle(word).fontSize) * room * 0.96 / need).toFixed(2)}px`;
      }
      return word.style.fontSize !== before;
    };
    fitWord();
    let fitT;
    const refit = () => { clearTimeout(fitT); fitT = setTimeout(() => { if (fitWord()) ScrollTrigger.refresh(); }, 150); };
    window.addEventListener('resize', refit);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);

    // The page lifts off the footer like a curtain, on any screen where the whole footer fits.
    const footer = $('[data-footer]');
    if (footer) {
      mm.add(CA.mq.pinned, () => {
        const fit = () => footer.classList.toggle('is-reveal', footer.offsetHeight <= window.innerHeight - 24);
        fit();
        ScrollTrigger.addEventListener('refreshInit', fit);
        return () => { ScrollTrigger.removeEventListener('refreshInit', fit); footer.classList.remove('is-reveal'); };
      });
    }

    mm.add(CA.mq.motion, () => {
      gsap.set(chars, { yPercent: 108 });
      gsap.to(chars, {
        yPercent: 0, ease: 'none', stagger: 0.06,
        scrollTrigger: { trigger: '.chapter--last', start: 'bottom 98%', end: 'bottom 28%', scrub: CA.scrub },
      });
    });
  };

  /* ---------- floating chat button ---------- */
  const initFab = () => {
    const fab = $('[data-fab]');
    if (!fab) return;
    if (!waNumber) { fab.hidden = true; return; }
    const hello = `Hi ${CFG.siteName || 'Core Agency'}, I'd like to know more about your POS.`;
    fab.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(hello)}`;
    // step aside once the footer comes into view, where it would sit on top of "Back to top".
    // (Measured from the end of the page content: on desktop the footer sits fixed behind the page,
    // so the footer itself always counts as "on screen".)
    const last = $('.chapter--last');
    if (last) {
      ScrollTrigger.create({
        trigger: last, start: 'bottom bottom',
        // stay aside down to the very end of the page, even where the footer is taller than the screen (phones)
        end: () => ScrollTrigger.maxScroll(window) + 1,
        invalidateOnRefresh: true,
        onToggle: (self) => fab.classList.toggle('is-away', self.isActive),
      });
    }
  };

  CA.init.close = (mm) => {
    initFab();
    initForm();
    initFooter(mm);

    mm.add(CA.mq.motion, () => {
      const form = $('[data-form]');
      if (!form) return;
      gsap.set(form, { autoAlpha: 0, y: 70 });
      ScrollTrigger.create({
        trigger: form, start: 'top 85%', once: true,
        onEnter: () => {
          if (CA.isPast(form)) { gsap.set(form, { clearProps: 'transform,opacity,visibility' }); return; }
          gsap.to(form, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'expo.out', onComplete: () => gsap.set(form, { clearProps: 'transform,opacity,visibility' }) });
        },
      });
    });
  };
})();
