/* ==========================================================================
   EN / RU language switch.
   English lives in the HTML; Russian comes from i18n-ru.js (window.I18N_RU),
   keyed by the English text of each element.
   ========================================================================== */
(() => {
    const SELECTORS = [
        'title',
        '.split-line > span', '.section-head h2', '.section-head p', '.label', '.hero-sub', '.page-hero > .container > p',
        '.reveal-text', '.facts span', '.facts strong', '.stat > span', '.badge-float',
        '.feature h3', '.feature p', '.feature li',
        '.work-info .label', '.work-info p', '.more',
        '.tl-date', '.tl-item h3', '.tl-item p',
        '.mosaic figcaption', '.stack-item span',
        '.plan h3', '.plan-desc', '.plan li', '.badge', '.pricing-note', '.toggle button',
        '.contact p.lead', '.contact-handle .copy', '.contact-socials a',
        '.project-info p', '.checks li', '.spec-list li span', '.proj-index a',
        '.btn', '.nav-cta', '.nav-links a span',
        '.filters button', '.shot-cat',
        '.live-pill .status', '.typing-pre', '.core-stats span', '.satellite figcaption',
        '.cta-band h2', '.split .panel p', '.split .panel h3',
        '.footer h4', '.footer ul a', '.footer-brand p', '.digest p:not(.digest-note)', '.to-top', '.footer-bottom > span',
        '.nf p', '.window-bar em', '.lb-caption-static'
    ].join(',');

    const STRINGS = {
        en: { copied: 'Copied ✓', sent: 'Message copied — paste it in Telegram ✦', placeholder: 'Your message...', clock: 'UZ' },
        ru: { copied: 'Скопировано ✓', sent: 'Сообщение скопировано — вставьте его в Telegram ✦', placeholder: 'Ваше сообщение...', clock: 'UZ' }
    };

    const norm = html => html.replace(/\s+/g, ' ').trim();
    const originals = new Map();   // element -> English html
    const missing = new Set();

    const collect = () => {
        document.querySelectorAll(SELECTORS).forEach(el => {
            if (!originals.has(el)) originals.set(el, el.innerHTML);
        });
    };

    const detect = () => {
        const saved = localStorage.getItem('lang');
        if (saved === 'en' || saved === 'ru') return saved;
        const nav = (navigator.languages || [navigator.language || 'en']).join(',').toLowerCase();
        return /(^|,)(ru|uz|kk|ky|tg|be|uk)/.test(nav) ? 'ru' : 'en';
    };

    let lang = 'en';

    const apply = (next) => {
        lang = next;
        const dict = window.I18N_RU || {};
        document.documentElement.lang = lang;
        originals.forEach((en, el) => {
            let html = en;
            if (lang === 'ru') {
                const key = norm(en);
                if (dict[key] !== undefined) html = dict[key];
                else if (/[A-Za-z]{3}/.test(el.textContent)) missing.add(key);
            }
            if (el.innerHTML !== html) el.innerHTML = html;
            if (el.matches('.nav-links a span')) el.dataset.text = el.textContent;
        });
        document.querySelectorAll('.digest-form input').forEach(i => { i.placeholder = STRINGS[lang].placeholder; });
        document.querySelectorAll('.lang-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
        document.querySelectorAll('[data-words]').forEach(el => {
            if (!el.dataset.wordsEn) el.dataset.wordsEn = el.dataset.words;
            el.dataset.words = lang === 'ru' && el.dataset.wordsRu ? el.dataset.wordsRu : el.dataset.wordsEn;
        });
    };

    collect();
    apply(detect());

    window.I18N = {
        get lang() { return lang; },
        t: key => (STRINGS[lang] || STRINGS.en)[key],
        missing: () => [...missing],
        originals: () => [...new Set([...originals.values()].map(norm))],
        set(next) {
            if (next === lang) return;
            localStorage.setItem('lang', next);
            apply(next);
            document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: next } }));
        }
    };

    document.querySelectorAll('.lang-switch button').forEach(b => b.addEventListener('click', () => window.I18N.set(b.dataset.lang)));
})();
