/* ==========================================================================
   Shohjahon — portfolio interactions
   Works without GSAP / Lenis (CDN down) and respects reduced motion.
   ========================================================================== */
(() => {
    const doc = document.documentElement;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const gsap = window.gsap;
    const ST = window.ScrollTrigger;
    const hasGSAP = !!gsap && !reduceMotion;
    if (!hasGSAP) doc.classList.add('no-gsap');
    if (hasGSAP && ST) gsap.registerPlugin(ST);

    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const lerp = (a, b, t) => a + (b - a) * t;
    const t = key => (window.I18N ? window.I18N.t(key) : ({ copied: 'Copied ✓', sent: 'Message copied — paste it in Telegram ✦' })[key]);
    const lang = () => (window.I18N ? window.I18N.lang : 'en');

    /* ---------------- Smooth scroll (Lenis) ---------------- */
    let lenis = null;
    if (window.Lenis && !reduceMotion && finePointer) {
        lenis = new window.Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
        if (hasGSAP && ST) {
            lenis.on('scroll', ST.update);
            gsap.ticker.add(t => lenis.raf(t * 1000));
            gsap.ticker.lagSmoothing(0);
        } else {
            const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
            requestAnimationFrame(raf);
        }
    }
    const scrollToTarget = (target) => {
        if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -70, duration: 1.4 });
        else if (target === 0) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    // Same-page anchor links (#id or page.html#id on this page)
    document.addEventListener('click', e => {
        const a = e.target.closest('a[href*="#"]');
        if (!a) return;
        const url = new URL(a.href, location.href);
        if (url.pathname !== location.pathname || !url.hash) return;
        const target = url.hash === '#' ? 0 : document.getElementById(url.hash.slice(1));
        if (target === null) return;
        e.preventDefault();
        closeMenu();
        scrollToTarget(target);
        if (url.hash !== '#') history.replaceState(null, '', url.hash);
    });
    $$('[data-top]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); scrollToTarget(0); }));

    /* ---------------- Navbar, progress, mobile menu ---------------- */
    const navbar = $('.navbar');
    const progress = $('.scroll-progress');
    const navLinks = $('.nav-links');
    const navToggle = $('.nav-toggle');
    let lastY = window.scrollY;

    const onScroll = () => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - innerHeight;
        if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        if (navbar) {
            navbar.classList.toggle('scrolled', y > 20);
            const menuOpen = navLinks && navLinks.classList.contains('open');
            navbar.classList.toggle('hidden', !menuOpen && y > lastY && y > 400);
        }
        lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    function closeMenu() {
        if (!navLinks || !navToggle) return;
        navLinks.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        if (lenis) lenis.start();
    }
    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => {
            const open = !navLinks.classList.contains('open');
            navLinks.classList.toggle('open', open);
            navToggle.classList.toggle('open', open);
            navToggle.setAttribute('aria-expanded', String(open));
            if (lenis) open ? lenis.stop() : lenis.start();
        });
        $$('a', navLinks).forEach(a => a.addEventListener('click', closeMenu));
        document.addEventListener('keydown', e => e.key === 'Escape' && closeMenu());
    }

    /* ---------------- Local clock (Uzbekistan) ---------------- */
    const clocks = $$('[data-clock]');
    if (clocks.length) {
        const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' });
        const tick = () => clocks.forEach(c => { c.textContent = `UZ ${fmt.format(new Date())}`; });
        tick();
        setInterval(tick, 15000);
    }

    /* ---------------- Custom cursor ---------------- */
    const dot = $('.cursor');
    const ring = $('.cursor-ring');
    if (dot && ring && finePointer && !reduceMotion) {
        doc.classList.add('has-cursor');
        const label = $('span', ring);
        let mx = -100, my = -100, rx = -100, ry = -100;
        window.addEventListener('mousemove', e => {
            mx = e.clientX; my = e.clientY;
            dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
        }, { passive: true });
        const loop = () => {
            rx = lerp(rx, mx, 0.18); ry = lerp(ry, my, 0.18);
            ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
            requestAnimationFrame(loop);
        };
        loop();
        document.addEventListener('mouseover', e => {
            const labelled = e.target.closest('[data-cursor]');
            const interactive = e.target.closest('a, button, input, label, .thumb, .shot');
            ring.classList.toggle('label', !!labelled);
            ring.classList.toggle('hover', !labelled && !!interactive);
            if (labelled) label.textContent = labelled.dataset.cursor;
        });
        document.addEventListener('mouseleave', () => { dot.classList.add('hide'); ring.classList.add('hide'); });
        document.addEventListener('mouseenter', () => { dot.classList.remove('hide'); ring.classList.remove('hide'); });
    }

    /* ---------------- Magnetic buttons ---------------- */
    if (finePointer && !reduceMotion) {
        $$('.magnetic').forEach(el => {
            el.addEventListener('mousemove', e => {
                const r = el.getBoundingClientRect();
                const x = (e.clientX - r.left - r.width / 2) * 0.3;
                const y = (e.clientY - r.top - r.height / 2) * 0.4;
                el.style.transform = `translate(${x}px, ${y}px)`;
            });
            el.addEventListener('mouseleave', () => {
                el.style.transition = 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
                el.style.transform = '';
                setTimeout(() => { el.style.transition = ''; }, 600);
            });
        });
    }

    /* ---------------- Card spotlight ---------------- */
    $$('.spotlight').forEach(card => card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));

    /* ---------------- Typing text ---------------- */
    const typing = $('.typing span[data-words]');
    if (typing) {
        let words = (typing.dataset.words || '').split('|').filter(Boolean);
        let w = 0, c = 0, deleting = false;
        document.addEventListener('langchange', () => {
            words = (typing.dataset.words || '').split('|').filter(Boolean);
            w = 0; c = 0; deleting = false;
            if (reduceMotion) typing.textContent = words[0];
        });
        const tick = () => {
            const word = words[w % words.length];
            c += deleting ? -1 : 1;
            typing.textContent = word.slice(0, c);
            let delay = deleting ? 40 : 90;
            if (!deleting && c === word.length) { deleting = true; delay = 1600; }
            else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 300; }
            setTimeout(tick, delay);
        };
        if (words.length) reduceMotion ? (typing.textContent = words[0]) : tick();
    }

    /* ---------------- Neural particle field (hero background) ---------------- */
    const canvas = $('.neural-canvas');
    if (canvas && !reduceMotion) {
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0, dpr = 1, pts = [], visible = true;
        const mouse = { x: -9999, y: -9999 };
        const resize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = canvas.clientWidth; h = canvas.clientHeight;
            canvas.width = w * dpr; canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = Math.min(90, Math.floor((w * h) / 16000));
            pts = Array.from({ length: n }, () => ({
                x: Math.random() * w, y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
                r: Math.random() * 1.4 + 0.4
            }));
        };
        resize();
        window.addEventListener('resize', resize);
        canvas.parentElement.addEventListener('mousemove', e => {
            const r = canvas.getBoundingClientRect();
            mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
        });
        canvas.parentElement.addEventListener('mouseleave', () => { mouse.x = mouse.y = -9999; });
        new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);

        const LINK = 140, MOUSE = 190;
        const draw = () => {
            requestAnimationFrame(draw);
            if (!visible || document.hidden) return;
            ctx.clearRect(0, 0, w, h);
            for (const p of pts) {
                const dxm = mouse.x - p.x, dym = mouse.y - p.y;
                const dm = Math.hypot(dxm, dym);
                if (dm < MOUSE) { p.vx += dxm / dm * 0.006; p.vy += dym / dm * 0.006; }
                p.vx *= 0.995; p.vy *= 0.995;
                const sp = Math.hypot(p.vx, p.vy);
                if (sp < 0.08) { p.vx += (Math.random() - 0.5) * 0.04; p.vy += (Math.random() - 0.5) * 0.04; }
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0 || p.x > w) p.vx *= -1;
                if (p.y < 0 || p.y > h) p.vy *= -1;
            }
            for (let i = 0; i < pts.length; i++) {
                const a = pts[i];
                for (let j = i + 1; j < pts.length; j++) {
                    const b = pts[j];
                    const d = Math.hypot(a.x - b.x, a.y - b.y);
                    if (d < LINK) {
                        ctx.strokeStyle = `rgba(201, 184, 160, ${(1 - d / LINK) * 0.22})`;
                        ctx.lineWidth = 0.8;
                        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    }
                }
                const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
                if (dm < MOUSE) {
                    ctx.strokeStyle = `rgba(232, 213, 183, ${(1 - dm / MOUSE) * 0.5})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
                }
                ctx.fillStyle = 'rgba(232, 213, 183, 0.7)';
                ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
            }
        };
        draw();
    }

    /* ---------------- Neural connection lines (stage) ---------------- */
    const stage = $('.stage');
    const svg = stage && $('.node-svg', stage);
    const core = stage && $('.core', stage);
    const sats = stage ? $$('[data-node]', stage) : [];
    let drawLines = () => {};
    if (stage && svg && core && sats.length) {
        const NS = 'http://www.w3.org/2000/svg';
        const defs = document.createElementNS(NS, 'defs');
        svg.appendChild(defs);
        const paths = sats.map((sat, i) => {
            const grad = document.createElementNS(NS, 'linearGradient');
            grad.id = `ng-${i}`;
            grad.setAttribute('gradientUnits', 'userSpaceOnUse');
            grad.innerHTML = '<stop offset="0%" stop-color="#c9b8a0" stop-opacity="0.9"/><stop offset="100%" stop-color="#a78b71" stop-opacity="0.1"/>';
            defs.appendChild(grad);
            const line = document.createElementNS(NS, 'path');
            line.setAttribute('class', 'node-line');
            line.setAttribute('stroke', `url(#ng-${i})`);
            const flow = document.createElementNS(NS, 'path');
            flow.setAttribute('class', 'node-flow');
            svg.append(line, flow);
            return { sat, line, flow, grad };
        });
        const anchor = (rect, s, toward) => {
            const cx = rect.left + rect.width / 2 - s.left;
            const cy = rect.top + rect.height / 2 - s.top;
            const dx = toward.x - cx, dy = toward.y - cy;
            const k = 1 / Math.max(Math.abs(dx) / (rect.width / 2 || 1), Math.abs(dy) / (rect.height / 2 || 1), 1e-6);
            return { x: cx + dx * k, y: cy + dy * k };
        };
        drawLines = () => {
            if (getComputedStyle(svg).display === 'none') return;
            const s = stage.getBoundingClientRect();
            const cr = core.getBoundingClientRect();
            const center = { x: cr.left + cr.width / 2 - s.left, y: cr.top + cr.height / 2 - s.top };
            paths.forEach(({ sat, line, flow, grad }) => {
                const r = sat.getBoundingClientRect();
                const sc = { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
                const a = anchor(r, s, center);
                const b = anchor(cr, s, sc);
                const mx = (a.x + b.x) / 2;
                const d = `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
                line.setAttribute('d', d);
                flow.setAttribute('d', d);
                grad.setAttribute('x1', a.x); grad.setAttribute('y1', a.y);
                grad.setAttribute('x2', b.x); grad.setAttribute('y2', b.y);
            });
        };
        let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
        const loop = () => {
            cx = lerp(cx, tx, 0.08); cy = lerp(cy, ty, 0.08);
            sats.forEach(sat => {
                const depth = parseFloat(sat.dataset.depth || 1);
                sat.style.translate = `${cx * 24 * depth}px ${cy * 24 * depth}px`;
            });
            core.style.translate = `${cx * -6}px ${cy * -6}px`;
            drawLines();
            raf = (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(loop) : null;
        };
        const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
        if (!reduceMotion) {
            stage.addEventListener('mousemove', e => {
                const s = stage.getBoundingClientRect();
                tx = (e.clientX - s.left) / s.width - 0.5;
                ty = (e.clientY - s.top) / s.height - 0.5;
                kick();
            });
            stage.addEventListener('mouseleave', () => { tx = 0; ty = 0; kick(); });
            sats.forEach(sat => ['mouseenter', 'mouseleave'].forEach(ev => sat.addEventListener(ev, () => {
                const end = performance.now() + 500;
                const follow = () => { drawLines(); if (performance.now() < end) requestAnimationFrame(follow); };
                follow();
            })));
        }
        window.addEventListener('resize', drawLines);
        window.addEventListener('load', drawLines);
        drawLines();
    }

    /* ---------------- Marquee (scroll-velocity aware) ---------------- */
    const marquee = $('.marquee-track');
    if (marquee) {
        const group = $('.marquee-group', marquee);
        for (let i = 0; i < 3; i++) marquee.appendChild(group.cloneNode(true));
        if (!reduceMotion) {
            let x = 0, dir = -1, boost = 0, prevY = window.scrollY, visible = true;
            new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(marquee);
            window.addEventListener('scroll', () => {
                const dy = window.scrollY - prevY;
                prevY = window.scrollY;
                if (dy !== 0) dir = dy > 0 ? -1 : 1;
                boost = Math.min(Math.abs(dy) * 0.4, 14);
            }, { passive: true });
            const step = () => {
                requestAnimationFrame(step);
                if (!visible) return;
                const gw = group.offsetWidth;
                x += dir * (0.6 + boost);
                boost *= 0.92;
                if (x <= -gw) x += gw;
                if (x > 0) x -= gw;
                marquee.style.transform = `translate3d(${x}px, 0, 0)`;
            };
            step();
        }
    }

    /* ---------------- Pricing toggle ---------------- */
    const toggle = $('[data-toggle]');
    if (toggle) {
        const buttons = $$('button', toggle);
        let mode = 'single';
        const render = (animate) => $$('.price-swap').forEach(el => {
            const set = () => {
                $('strong', el).textContent = el.dataset[mode];
                const ru = lang() === 'ru' ? el.dataset[mode + 'UnitRu'] : null;
                $('span', el).textContent = ru || el.dataset[mode + 'Unit'] || '';
                el.classList.remove('swapping');
            };
            if (!animate) return set();
            el.classList.add('swapping');
            setTimeout(set, 200);
        });
        buttons.forEach(btn => btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.toggle('active', b === btn));
            mode = btn.dataset.mode;
            render(true);
        }));
        render(false);
        document.addEventListener('langchange', () => render(false));
    }

    /* ---------------- Project screenshot switcher ---------------- */
    $$('.showcase').forEach(sc => {
        const main = $('.main-shot', sc);
        const thumbs = $$('.thumb', sc);
        if (!main) return;
        thumbs.forEach(t => t.addEventListener('click', () => {
            if (t.classList.contains('active')) return;
            thumbs.forEach(x => x.classList.toggle('active', x === t));
            main.classList.add('swapping');
            const img = new Image();
            img.onload = () => { main.src = t.dataset.src; main.alt = t.dataset.alt; main.classList.remove('swapping'); };
            img.src = t.dataset.src;
        }));
    });

    /* ---------------- Gallery filters ---------------- */
    const filters = $('.filters');
    if (filters) {
        const buttons = $$('button', filters);
        const shots = $$('.shot');
        buttons.forEach(btn => btn.addEventListener('click', () => {
            const f = btn.dataset.filter;
            buttons.forEach(b => b.classList.toggle('active', b === btn));
            shots.forEach(s => {
                const show = f === 'all' || s.dataset.cat === f;
                s.classList.toggle('is-hidden', !show);
                if (show && hasGSAP) gsap.fromTo(s, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power4.out', clearProps: 'transform' });
            });
            if (ST) ST.refresh();
        }));
    }

    /* ---------------- Lightbox (with prev / next) ---------------- */
    const lightbox = $('.lightbox');
    if (lightbox) {
        const img = $('img', lightbox);
        const caption = $('.lb-caption', lightbox);
        let items = [], index = 0;
        const show = (i, instant) => {
            index = (i + items.length) % items.length;
            const it = items[index];
            const apply = () => {
                img.src = it.src; img.alt = it.alt;
                if (caption) caption.innerHTML = `<b>${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}</b>${it.alt}`;
                img.classList.remove('swapping');
            };
            if (instant) return apply();
            img.classList.add('swapping');
            setTimeout(apply, 180);
        };
        const open = (list, i) => {
            items = list; show(i, true);
            lightbox.classList.add('open');
            lightbox.setAttribute('aria-hidden', 'false');
            if (lenis) lenis.stop();
        };
        const close = () => {
            lightbox.classList.remove('open');
            lightbox.setAttribute('aria-hidden', 'true');
            if (lenis) lenis.start();
        };
        $$('.shot').forEach(shot => shot.addEventListener('click', () => {
            const visible = $$('.shot:not(.is-hidden)');
            const list = visible.map(s => { const im = $('img', s); return { src: im.src, alt: im.alt }; });
            open(list, visible.indexOf(shot));
        }));
        $$('.showcase').forEach(sc => {
            const view = $('.window-view', sc);
            if (!view || !$('.main-shot', sc)) return;
            view.addEventListener('click', () => {
                const thumbs = $$('.thumb', sc);
                const list = thumbs.map(t => ({ src: t.dataset.src, alt: t.dataset.alt }));
                open(list, Math.max(0, thumbs.findIndex(t => t.classList.contains('active'))));
            });
        });
        lightbox.addEventListener('click', e => { if (e.target === lightbox || e.target.closest('.lb-close')) close(); });
        $('.lb-prev', lightbox)?.addEventListener('click', e => { e.stopPropagation(); show(index - 1); });
        $('.lb-next', lightbox)?.addEventListener('click', e => { e.stopPropagation(); show(index + 1); });
        document.addEventListener('keydown', e => {
            if (!lightbox.classList.contains('open')) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') show(index - 1);
            if (e.key === 'ArrowRight') show(index + 1);
        });
        let sx = null;
        lightbox.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
        lightbox.addEventListener('touchend', e => {
            if (sx === null) return;
            const dx = e.changedTouches[0].clientX - sx;
            if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
            sx = null;
        });
    }

    /* ---------------- Copy handle / footer form / year ---------------- */
    $$('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(btn.dataset.copy); } catch (_) { /* ignore */ }
        const old = btn.innerHTML;
        btn.textContent = t('copied');
        btn.classList.add('done');
        setTimeout(() => { btn.innerHTML = old; btn.classList.remove('done'); }, 1800);
    }));
    $$('.digest-form').forEach(form => form.addEventListener('submit', async e => {
        e.preventDefault();
        const input = $('input', form);
        const note = $('.digest-note', form.parentElement);
        const text = input.value.trim();
        if (!text) { input.focus(); return; }
        try { await navigator.clipboard.writeText(text); } catch (_) { /* ignore */ }
        if (note) note.textContent = t('sent');
        input.value = '';
        window.open(form.dataset.target, '_blank', 'noopener');
    }));
    /* ---- pcdoctor version: data/pcdoctor.json is refreshed from the app's update feed on every deploy ---- */
    let pcdVersion = null;
    const fillPcd = () => {
        if (!pcdVersion) return;
        $$('[data-pcd-version]').forEach(el => { el.textContent = pcdVersion; });
        const [major, minor = '0'] = pcdVersion.split('.');
        $$('[data-pcd-count]').forEach(el => {
            el.dataset.count = `${major}.${minor}`;
            el.dataset.decimals = String(minor.length);
            if (!el._counting) el.textContent = el.dataset.count;
        });
    };
    if (location.protocol !== 'file:') fetch('data/pcdoctor.json', { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
            if (d && /^\d+(\.\d+){0,3}$/.test(d.version || '')) { pcdVersion = d.version; fillPcd(); }
        })
        .catch(() => { /* keep the version written in the page */ });
    document.addEventListener('langchange', fillPcd);

    const fillYear = () => $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
    fillYear();
    document.addEventListener('langchange', () => {
        fillYear();
        $$('.digest-note').forEach(n => { n.textContent = ''; });
        drawLines();
    });

    /* ==========================================================================
       Motion (GSAP)
       ========================================================================== */
    const preloader = $('.preloader');
    if (!hasGSAP) {
        if (preloader) preloader.remove();
        drawLines();
        return;
    }

    const done = el => { el.classList.add('is-in'); gsap.set(el, { clearProps: 'transform,opacity' }); };
    const splitLines = (root) => $$('.split-line > span', root);

    // Initial hidden state for split titles (covered by the preloader / fast enough without it)
    gsap.set(splitLines(document), { yPercent: 115 });

    /* ---- Intro ---- */
    const heroItems = $$('.hero .reveal, .page-hero .reveal');
    const heroLines = splitLines($('.hero, .page-hero') || document.createElement('div'));
    const intro = () => {
        const tl = gsap.timeline();
        tl.to(heroLines, { yPercent: 0, duration: 1.4, ease: 'power4.out', stagger: 0.12 }, 0)
          .to(heroItems, {
              opacity: 1, y: 0, duration: 1.4, ease: 'power4.out', stagger: 0.1,
              onUpdate: drawLines,
              onComplete: () => { heroItems.forEach(done); drawLines(); }
          }, 0.15);
        if (svg) tl.from(svg, { opacity: 0, duration: 1.6, ease: 'power4.out' }, 0.7);
        if (navbar) tl.from(navbar, { yPercent: -100, opacity: 0, duration: 1.2, ease: 'power4.out', clearProps: 'transform,opacity' }, 0.1);
    };

    const seen = sessionStorage.getItem('intro-seen');
    if (preloader && !seen) {
        sessionStorage.setItem('intro-seen', '1');
        if (lenis) lenis.stop();
        preloader.style.animation = 'none';
        const count = $('.preloader-count', preloader);
        const bar = $('.preloader-bar i', preloader);
        const name = $$('.preloader-name span', preloader);
        const counter = { v: 0 };
        gsap.timeline({ onComplete: () => { preloader.remove(); if (lenis) lenis.start(); } })
            .from(name, { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.08 })
            .to(counter, { v: 100, duration: 1.3, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(counter.v)).padStart(3, '0'); } }, 0)
            .to(bar, { scaleX: 1, duration: 1.3, ease: 'power2.inOut' }, 0)
            .to(name, { yPercent: -110, duration: 0.7, ease: 'power4.in', stagger: 0.05 }, 1.35)
            .to([bar.parentElement, count], { opacity: 0, duration: 0.4 }, 1.35)
            .to(preloader, { yPercent: -100, duration: 1, ease: 'power4.inOut' }, 1.7)
            .add(intro, 2.0);
    } else {
        if (preloader) preloader.remove();
        intro();
    }

    if (!ST) return;

    /* ---- Generic reveals ---- */
    $$('.reveal').forEach(el => {
        if (el.closest('.hero, .page-hero')) return;
        gsap.to(el, {
            opacity: 1, y: 0, duration: 1.2, ease: 'power4.out',
            delay: parseFloat(el.dataset.delay || 0),
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
            onComplete: () => done(el)
        });
    });

    /* ---- Split titles outside the hero ---- */
    $$('.split-title').forEach(title => {
        if (title.closest('.hero, .page-hero')) return;
        gsap.to(splitLines(title), { yPercent: 0, duration: 1.4, ease: 'power4.out', stagger: 0.12, scrollTrigger: { trigger: title, start: 'top 85%', once: true } });
    });

    /* ---- Word-by-word text reveal ---- */
    const splitWords = p => {
        const walk = node => {
            [...node.childNodes].forEach(n => {
                if (n.nodeType === 3) {
                    const frag = document.createDocumentFragment();
                    n.textContent.split(/(\s+)/).forEach(part => {
                        if (!part) return;
                        if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
                        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
                    });
                    n.replaceWith(frag);
                } else if (n.nodeType === 1) walk(n);
            });
        };
        walk(p);
    };
    const wordTween = p => gsap.to($$('.w', p), { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    $$('.reveal-text').forEach(p => { splitWords(p); p._st = wordTween(p); });
    document.addEventListener('langchange', () => {
        $$('.reveal-text').forEach(p => {
            if (p._st) { if (p._st.scrollTrigger) p._st.scrollTrigger.kill(); p._st.kill(); }
            splitWords(p);
            if (p.getBoundingClientRect().top < innerHeight * 0.8) gsap.set($$('.w', p), { opacity: 1 });
            else p._st = wordTween(p);
        });
        ST.refresh();
    });

    /* ---- Counters ---- */
    $$('[data-count]').forEach(el => {
        const dec = () => parseInt(el.dataset.decimals || '0', 10);
        const o = { v: 0 };
        el._counting = true;
        el.textContent = (0).toFixed(dec());
        gsap.to(o, {
            v: () => parseFloat(el.dataset.count), duration: 2, ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
            onUpdate: () => { el.textContent = o.v.toFixed(dec()); },
            onComplete: () => { el._counting = false; el.textContent = parseFloat(el.dataset.count).toFixed(dec()); }
        });
    });

    /* ---- Timeline line ---- */
    const tlLine = $('.timeline-line i');
    if (tlLine) gsap.to(tlLine, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: true } });

    /* ---- Mosaic parallax ---- */
    $$('.mosaic-col').forEach(col => {
        const speed = parseFloat(col.dataset.speed || 0);
        gsap.fromTo(col, { y: -speed }, { y: speed, ease: 'none', scrollTrigger: { trigger: '.mosaic', start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* ---- Footer giant name ---- */
    const giant = $('.footer-giant');
    if (giant) gsap.fromTo(giant, { yPercent: 60 }, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    /* ---- Horizontal work scroller (desktop) ---- */
    const work = $('.work');
    const track = $('.work-track');
    if (work && track) {
        const current = $('[data-work-current]');
        const panels = $$('.work-panel', track);
        gsap.matchMedia().add('(min-width: 1001px)', () => {
            const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
            const tween = gsap.to(track, {
                x: () => -distance(),
                ease: 'none',
                scrollTrigger: {
                    trigger: work,
                    start: 'top top',
                    end: () => '+=' + distance(),
                    pin: true,
                    scrub: 1,
                    invalidateOnRefresh: true,
                    onUpdate: self => {
                        if (!current) return;
                        const i = Math.min(panels.length - 1, Math.round(self.progress * (panels.length - 1)));
                        current.textContent = String(i + 1).padStart(2, '0');
                    }
                }
            });
            return () => tween.kill();
        });
    }

    window.addEventListener('load', () => ST.refresh());
})();
