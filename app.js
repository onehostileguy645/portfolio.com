document.addEventListener('DOMContentLoaded', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------------- Navbar ---------------- */
    const navbar = document.querySelector('.navbar');
    const onScroll = () => navbar && navbar.classList.toggle('scrolled', window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const navToggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => {
            const open = navLinks.classList.toggle('open');
            navToggle.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
        });
        navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
            navLinks.classList.remove('open');
            navToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
        }));
    }

    /* ---------------- Typing text ---------------- */
    const typing = document.querySelector('.typing span');
    if (typing) {
        const words = (typing.dataset.words || '').split('|').filter(Boolean);
        let w = 0, c = 0, deleting = false;
        const tick = () => {
            const word = words[w];
            c += deleting ? -1 : 1;
            typing.textContent = word.slice(0, c);
            let delay = deleting ? 40 : 90;
            if (!deleting && c === word.length) { deleting = true; delay = 1600; }
            else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 300; }
            setTimeout(tick, delay);
        };
        if (words.length) {
            if (reduceMotion) typing.textContent = words[0];
            else tick();
        }
    }

    /* ---------------- Neural connection lines ---------------- */
    const stage = document.querySelector('.stage');
    const svg = stage && stage.querySelector('.node-svg');
    const core = stage && stage.querySelector('.core');
    const sats = stage ? [...stage.querySelectorAll('[data-node]')] : [];
    const NS = 'http://www.w3.org/2000/svg';
    const paths = [];

    if (stage && svg && core && sats.length) {
        const defs = document.createElementNS(NS, 'defs');
        defs.innerHTML = `
            <linearGradient id="nodeGradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#c9b8a0" stop-opacity="0.9"/>
                <stop offset="100%" stop-color="#a78b71" stop-opacity="0.1"/>
            </linearGradient>`;
        svg.appendChild(defs);

        sats.forEach((sat, i) => {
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
            svg.appendChild(line);
            svg.appendChild(flow);
            paths.push({ sat, line, flow, grad });
        });

        const anchor = (rect, s, toward) => {
            // point on the edge of rect closest to "toward"
            const cx = rect.left + rect.width / 2 - s.left;
            const cy = rect.top + rect.height / 2 - s.top;
            const dx = toward.x - cx, dy = toward.y - cy;
            const sx = Math.abs(dx) / (rect.width / 2 || 1);
            const sy = Math.abs(dy) / (rect.height / 2 || 1);
            const k = 1 / Math.max(sx, sy, 1e-6);
            return { x: cx + dx * k, y: cy + dy * k };
        };

        const draw = () => {
            const s = stage.getBoundingClientRect();
            const cr = core.getBoundingClientRect();
            const center = { x: cr.left + cr.width / 2 - s.left, y: cr.top + cr.height / 2 - s.top };
            paths.forEach(({ sat, line, flow, grad }) => {
                const r = sat.getBoundingClientRect();
                const satCenter = { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
                const a = anchor(r, s, center);           // start: satellite edge
                const b = anchor(cr, s, satCenter);       // end: core edge
                const mx = (a.x + b.x) / 2;
                const d = `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
                line.setAttribute('d', d);
                flow.setAttribute('d', d);
                grad.setAttribute('x1', a.x); grad.setAttribute('y1', a.y);
                grad.setAttribute('x2', b.x); grad.setAttribute('y2', b.y);
            });
        };

        // Mouse parallax: satellites drift, lines follow
        let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
        const loop = () => {
            cx += (tx - cx) * 0.08;
            cy += (ty - cy) * 0.08;
            sats.forEach(sat => {
                const depth = parseFloat(sat.dataset.depth || 1);
                sat.style.translate = `${cx * 24 * depth}px ${cy * 24 * depth}px`;
            });
            core.style.translate = `${cx * -6}px ${cy * -6}px`;
            draw();
            if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(loop);
            else raf = null;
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
            // hover scale changes rects — keep lines glued during the transition
            sats.forEach(sat => ['mouseenter', 'mouseleave'].forEach(ev => sat.addEventListener(ev, () => {
                const end = performance.now() + 500;
                const follow = () => { draw(); if (performance.now() < end) requestAnimationFrame(follow); };
                follow();
            })));
        }

        window.addEventListener('resize', draw);
        window.addEventListener('load', draw);
        draw();
        stage._drawLines = draw;
    }

    /* ---------------- Pricing toggle ---------------- */
    const toggle = document.querySelector('[data-toggle]');
    if (toggle) {
        const buttons = toggle.querySelectorAll('button');
        buttons.forEach(btn => btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.toggle('active', b === btn));
            const mode = btn.dataset.mode;
            document.querySelectorAll('.price-swap').forEach(el => {
                el.classList.add('swapping');
                setTimeout(() => {
                    el.querySelector('strong').textContent = el.dataset[mode];
                    el.querySelector('span').textContent = el.dataset[mode + 'Unit'] || '';
                    el.classList.remove('swapping');
                }, 200);
            });
        }));
    }

    /* ---------------- Project screenshot switcher ---------------- */
    document.querySelectorAll('.showcase').forEach(sc => {
        const main = sc.querySelector('.main-shot');
        const thumbs = sc.querySelectorAll('.thumb');
        thumbs.forEach(t => t.addEventListener('click', () => {
            if (t.classList.contains('active')) return;
            thumbs.forEach(x => x.classList.toggle('active', x === t));
            main.classList.add('swapping');
            const img = new Image();
            img.onload = () => { main.src = t.dataset.src; main.alt = t.dataset.alt; main.classList.remove('swapping'); };
            img.src = t.dataset.src;
        }));
    });

    /* ---------------- Lightbox ---------------- */
    const lightbox = document.querySelector('.lightbox');
    if (lightbox) {
        const img = lightbox.querySelector('img');
        document.querySelectorAll('.shot, .window-view').forEach(el => el.addEventListener('click', () => {
            const src = el.querySelector('img');
            img.src = src.src;
            img.alt = src.alt;
            lightbox.classList.add('open');
        }));
        const close = () => lightbox.classList.remove('open');
        lightbox.addEventListener('click', close);
        document.addEventListener('keydown', e => e.key === 'Escape' && close());
    }

    /* ---------------- Footer "say hi" form ---------------- */
    document.querySelectorAll('.digest-form').forEach(form => {
        form.addEventListener('submit', async e => {
            e.preventDefault();
            const input = form.querySelector('input');
            const note = form.parentElement.querySelector('.digest-note');
            const text = input.value.trim();
            if (!text) { input.focus(); return; }
            try { await navigator.clipboard.writeText(text); } catch (_) { /* ignore */ }
            if (note) note.textContent = 'Message copied — paste it in Telegram ✦';
            input.value = '';
            window.open(form.dataset.target, '_blank', 'noopener');
        });
    });

    /* ---------------- Year ---------------- */
    document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

    /* ---------------- Entrance reveals (power4.out) ---------------- */
    const reveals = document.querySelectorAll('.reveal');
    if (reduceMotion || typeof window.gsap === 'undefined') {
        document.documentElement.classList.add('no-gsap');
        if (stage && stage._drawLines) stage._drawLines();
        return;
    }

    const gsap = window.gsap;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

    const done = el => { el.classList.add('is-in'); gsap.set(el, { clearProps: 'transform,opacity' }); };

    // Hero: staggered on load
    const heroItems = document.querySelectorAll('.hero .reveal, .page-hero .reveal');
    gsap.to(heroItems, {
        opacity: 1,
        y: 0,
        duration: 1.4,
        ease: 'power4.out',
        stagger: 0.12,
        onUpdate: () => stage && stage._drawLines && stage._drawLines(),
        onComplete: () => {
            heroItems.forEach(done);
            if (stage && stage._drawLines) stage._drawLines();
        }
    });

    // Draw the neural lines in
    if (svg) {
        gsap.from(svg, { opacity: 0, duration: 1.6, delay: 0.6, ease: 'power4.out' });
    }

    // Everything else on scroll
    reveals.forEach(el => {
        if (el.closest('.hero, .page-hero')) return;
        gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: 1.2,
            ease: 'power4.out',
            delay: parseFloat(el.dataset.delay || 0),
            onComplete: () => done(el),
            scrollTrigger: window.ScrollTrigger ? { trigger: el, start: 'top 88%' } : undefined
        });
    });
});
