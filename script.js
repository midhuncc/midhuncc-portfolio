(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (!hasGsap) root.classList.remove('motion');
  const motion = root.classList.contains('motion');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || navigator.connection?.saveData;

  /* ---------- navigation ---------- */
  const header = $('.header');
  const nav = $('.nav');
  const menu = $('.menu');
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    header.classList.toggle('solid', open || scrollY > 20);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  const links = $$('a', nav);
  const sections = links.map((a) => $(a.getAttribute('href')));
  const ink = $('.nav-ink');
  const progress = $('.progress');
  const ambient = $('.ambient');
  const moods = {
    home: ['#2b1475', '#0b2b6e'], about: ['#3a1670', '#6b2a3a'], experience: ['#2e0f6e', '#0c2458'],
    education: ['#0c2f78', '#4a2048'], skills: ['#1b1066', '#35106a'], projects: ['#0a2a6e', '#3c0f75'],
    leadership: ['#42107a', '#081c52'], achievements: ['#52213f', '#14208a'], contact: ['#3b138a', '#0a3a8c']
  };
  let current = -1;
  const moveInk = () => {
    const a = links[current];
    if (!a) return;
    ink.style.width = a.offsetWidth + 'px';
    ink.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const onScroll = () => {
    header.classList.toggle('solid', scrollY > 20 || nav.classList.contains('open'));
    const max = root.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    let index = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.45) index = i; });
    if (max - scrollY < 4) index = sections.length - 1;
    if (index === current) return;
    current = index;
    links.forEach((a, i) => i === index ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    moveInk();
    const [a, b] = moods[sections[index].id];
    ambient.style.setProperty('--a', a);
    ambient.style.setProperty('--b', b);
  };
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; onScroll(); });
  }, { passive: true });
  addEventListener('resize', () => { moveInk(); onScroll(); });
  document.fonts?.ready.then(moveInk);
  onScroll();

  /* ---------- timeline details ---------- */
  $$('.more').forEach((btn) => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Show less' : 'What I do there';
    const detail = document.getElementById(btn.getAttribute('aria-controls'));
    detail.classList.toggle('open', open);
    if (hasGsap) setTimeout(() => ScrollTrigger.refresh(), 550);
  }));

  /* ---------- education track: place "today" on the real date ---------- */
  const START = 2021, YEARS = 9;
  const pos = (year, month) => ((year - START + month / 12) / YEARS) * 100;
  const now = new Date();
  const today = Math.min(100, Math.max(0, pos(now.getFullYear(), now.getMonth() + now.getDate() / 31)));
  $$('.span').forEach((el) => {
    const [fy, fm] = el.dataset.from.split('-').map(Number);
    const [ty, tm] = el.dataset.to.split('-').map(Number);
    const from = pos(fy, fm - 1), to = pos(ty, tm);
    el.style.left = from + '%';
    el.style.width = (to - from) + '%';
    const fill = $('i', el);
    if (fill) fill.style.width = Math.min(100, Math.max(0, ((today - from) / (to - from)) * 100)) + '%';
  });
  $('.today').style.left = today + '%';

  /* ---------- skills constellation ---------- */
  const stage = $('.constellation');
  const svg = $('.links');
  const clusters = $$('.cluster');
  const drawLinks = () => {
    svg.replaceChildren();
    if (!matchMedia('(min-width: 1000px)').matches) return;
    const colors = { tech: 'var(--blue)', biz: 'var(--violet)', people: 'var(--warm)' };
    const line = (x1, y1, x2, y2, color, group) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => el.setAttribute(k, v));
      el.style.stroke = color;
      el.dataset.group = group;
      svg.append(el);
    };
    const hubs = clusters.map((c) => ({ x: c.offsetLeft + c.offsetWidth / 2, y: c.offsetTop + c.offsetHeight / 2 }));
    clusters.forEach((c, i) => {
      $$('li', c).forEach((li) => line(hubs[i].x, hubs[i].y, c.offsetLeft + li.offsetLeft, c.offsetTop + li.offsetTop, colors[c.dataset.group], c.dataset.group));
    });
    line(hubs[0].x, hubs[0].y, hubs[1].x, hubs[1].y, '#8d7cff', 'bridge');
    line(hubs[1].x, hubs[1].y, hubs[2].x, hubs[2].y, '#d18ad0', 'bridge');
    highlight(active);
  };
  let active = 'all';
  const highlight = (group) => {
    clusters.forEach((c) => c.classList.toggle('dim', group !== 'all' && c.dataset.group !== group));
    $$('line', svg).forEach((l) => l.classList.toggle('dim', group !== 'all' && l.dataset.group !== group));
  };
  $$('.filters button').forEach((btn) => btn.addEventListener('click', () => {
    active = btn.dataset.filter;
    $$('.filters button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    highlight(active);
  }));
  if (finePointer) clusters.forEach((c) => {
    $$('.hub, li', c).forEach((el) => {
      el.addEventListener('pointerenter', () => highlight(c.dataset.group));
      el.addEventListener('pointerleave', () => highlight(active));
    });
  });
  new ResizeObserver(drawLinks).observe(stage);
  document.fonts?.ready.then(drawLinks);

  /* ---------- contact form: opens a draft, never claims to send ---------- */
  const form = $('#contactForm');
  const status = $('#formStatus');
  const compose = () => {
    const d = new FormData(form);
    return {
      subject: 'Portfolio message from ' + d.get('name'),
      body: `Name: ${d.get('name')}\nEmail: ${d.get('email')}\n\n${d.get('message')}`
    };
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { subject, body } = compose();
    status.textContent = 'Asking your email app to open a draft. If nothing opens, use “Copy message” and email midhuncc715@gmail.com.';
    location.href = `mailto:midhuncc715@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  $('#copyMessage').addEventListener('click', async () => {
    if (!form.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(compose().body);
      status.textContent = 'Message copied. Paste it into an email to midhuncc715@gmail.com.';
    } catch {
      status.textContent = 'Copying is blocked in this browser. Select your message and copy it by hand.';
    }
  });

  /* ---------- project artwork (abstract, deliberately not data) ---------- */
  const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const painters = {
    insights(ctx, w, h, t) {
      const cols = 34;
      for (let i = 0; i < cols; i++) {
        const x = w * 0.06 + (i / (cols - 1)) * w * 0.88;
        const wave = Math.sin(i * 0.34 + t * 0.8) * 0.5 + Math.sin(i * 0.13 - t * 0.5) * 0.5;
        const rows = Math.round(9 + wave * 7);
        for (let j = 0; j < rows; j++) {
          ctx.fillStyle = `hsla(${215 + (i / cols) * 70},100%,${58 + j * 1.8}%,${0.25 + (j / rows) * 0.75})`;
          ctx.beginPath();
          ctx.arc(x, h * 0.84 - j * h * 0.041, Math.max(1.4, w * 0.0052), 0, 7);
          ctx.fill();
        }
      }
    },
    sandbox(ctx, w, h, t) {
      const rand = seeded(11);
      const tilt = Math.sin(t * 0.5) * 0.22;
      const edge = (x) => h * 0.5 - (x - w / 2) * (0.42 + tilt) + Math.sin(x / w * 7 + t) * h * 0.05;
      for (let i = 0; i < 170; i++) {
        const x = w * (0.07 + rand() * 0.86) + Math.sin(t + i) * 3;
        const y = h * (0.08 + rand() * 0.82) + Math.cos(t * 0.8 + i) * 3;
        ctx.fillStyle = ctx.strokeStyle = y < edge(x) ? '#4f93ff' : '#b476ff';
        ctx.beginPath();
        ctx.arc(x, y, 2 + rand() * 3, 0, 7);
        y < edge(x) ? ctx.fill() : ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, edge(x));
      ctx.stroke();
    },
    paths(ctx, w, h, t) {
      const rand = seeded(5);
      let n = 0;
      const branch = (x, y, depth, spread) => {
        if (depth > 3) return;
        [-1, 1].forEach((dir) => {
          const nx = x + w * 0.205;
          const ny = y + dir * spread * h + (rand() - 0.5) * h * 0.04;
          const curve = [x, y, x + w * 0.11, y, nx - w * 0.11, ny, nx, ny];
          ctx.strokeStyle = 'rgba(190,150,255,.32)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(...curve.slice(2));
          ctx.stroke();
          const u = (t * 0.22 + (n++) * 0.137) % 1, v = 1 - u;
          const at = (i) => v * v * v * curve[i] + 3 * v * v * u * curve[i + 2] + 3 * v * u * u * curve[i + 4] + u * u * u * curve[i + 6];
          ctx.fillStyle = n % 3 ? '#ffb094' : '#7fb0ff';
          ctx.beginPath();
          ctx.arc(at(0), at(1), 2.4, 0, 7);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(nx, ny, 5 - depth, 0, 7);
          ctx.fill();
          branch(nx, ny, depth + 1, spread * 0.52);
        });
      };
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(w * 0.09, h / 2, 8, 0, 7);
      ctx.fill();
      branch(w * 0.09, h / 2, 1, 0.23);
    }
  };
  const arts = $$('.project').map((el) => ({ canvas: $('canvas', el), paint: painters[el.dataset.art], visible: false }));
  const paintArt = (art, t) => {
    const { canvas } = art;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    art.paint(ctx, w, h, t);
  };
  const artWatch = new IntersectionObserver((entries) => entries.forEach((e) => {
    const art = arts.find((a) => a.canvas === e.target);
    art.visible = e.isIntersecting;
    if (e.isIntersecting) paintArt(art, 2);
  }));
  arts.forEach((a) => artWatch.observe(a.canvas));
  addEventListener('resize', () => arts.forEach((a) => paintArt(a, 2)));

  if (!motion) return;

  /* ---------- ambient dust + artwork loop ---------- */
  const dust = $('.dust');
  const dctx = dust.getContext('2d');
  let motes = [], dw = 0, dh = 0;
  const sizeDust = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    dw = innerWidth; dh = innerHeight;
    dust.width = dw * dpr; dust.height = dh * dpr;
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = lowPower ? 22 : Math.min(90, Math.round(dw / 16));
    const colors = ['#78a9ff', '#b38cff', '#ffc0aa'];
    motes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * dw, y: Math.random() * dh, z: 0.25 + Math.random() * 0.75,
      vx: (Math.random() - 0.5) * 0.12, vy: -0.05 - Math.random() * 0.14, c: colors[i % 3]
    }));
  };
  sizeDust();
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; sizeDust(); } });
  let last = 0;
  const tick = (ms) => {
    requestAnimationFrame(tick);
    if (ms - last < (lowPower ? 40 : 15)) return;
    last = ms;
    dctx.clearRect(0, 0, dw, dh);
    const sy = scrollY;
    motes.forEach((m) => {
      m.x = (m.x + m.vx + dw) % dw;
      m.y = (m.y + m.vy + dh) % dh;
      const y = (((m.y - sy * m.z * 0.12) % dh) + dh) % dh;
      dctx.globalAlpha = 0.18 + m.z * 0.5;
      dctx.fillStyle = m.c;
      dctx.beginPath();
      dctx.arc(m.x, y, m.z * 1.7, 0, 7);
      dctx.fill();
    });
    arts.forEach((a) => a.visible && paintArt(a, ms / 1000));
  };
  requestAnimationFrame(tick);

  /* ---------- pointer: hero depth, cursor, magnets, tilt ---------- */
  if (finePointer) {
    root.classList.add('has-cursor');
    const cursor = $('.cursor');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.25, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.25, ease: 'power3' });
    addEventListener('pointermove', (e) => {
      cursor.classList.add('on');
      cx(e.clientX); cy(e.clientY);
      cursor.classList.toggle('big', !!e.target.closest?.('a, button, .project-art'));
    }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.remove('on'));

    const hero = $('.hero');
    const layers = $$('[data-depth]', hero);
    hero.addEventListener('pointermove', (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => gsap.to(l, { '--mx': `${x * l.dataset.depth}px`, '--my': `${y * l.dataset.depth * 0.5}px`, duration: 0.9, ease: 'power3', overwrite: 'auto' }));
      gsap.to('.hero-portrait img', { rotationY: x * 7, rotationX: -y * 4, transformPerspective: 900, duration: 0.9, overwrite: 'auto' });
    });

    $$('.magnet').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.22, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.35 });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,0.4)' }));
    });

    $$('.tilt').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { rotationY: ((e.clientX - r.left) / r.width - 0.5) * 11, rotationX: -((e.clientY - r.top) / r.height - 0.5) * 9, transformPerspective: 1100, duration: 0.5 });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { rotationX: 0, rotationY: 0, duration: 0.8 }));
    });
  }

  /* ---------- scroll scenes ---------- */
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  // hero: camera pushes in, layers separate
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero-portrait', { yPercent: 9, scale: 1.08, ease: 'none' }, 0)
    .to('.hero-ghost span', { display: 'inline-block', xPercent: -14, ease: 'none' }, 0)
    .to('.hero-orbits', { scale: 1.35, opacity: 0.2, ease: 'none' }, 0)
    .to('.hero-name', { yPercent: -22, ease: 'none' }, 0)
    .to('.scroll-cue', { opacity: 0, ease: 'none', duration: 0.15 }, 0);

  // about: words light up as you read
  const scrub = $('.scrub');
  const words = scrub.textContent.trim().split(/\s+/);
  scrub.replaceChildren(...words.flatMap((w) => {
    const s = document.createElement('span');
    s.textContent = w;
    return [s, ' '];
  }));
  gsap.fromTo($$('span', scrub), { opacity: 0.14 }, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: scrub, start: 'top 82%', end: 'bottom 48%', scrub: true }
  });

  const converge = $('.converge');
  const chapters = $$('.chapter');
  mm.add('(min-width: 900px)', () => {
    const show = (i) => {
      chapters.forEach((c, n) => c.classList.toggle('active', n === i));
      converge.dataset.step = i;
    };
    show(0);
    ScrollTrigger.create({
      trigger: '.story', start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => show(Math.min(chapters.length - 1, Math.floor(self.progress * chapters.length)))
    });
    gsap.fromTo(converge, { rotate: -8, scale: 0.9 }, { rotate: 0, scale: 1.04, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    return () => { converge.dataset.step = 3; };
  });
  mm.add('(max-width: 899px)', () => {
    gsap.from('.disc', { xPercent: (i) => [-30, 30, 0][i], yPercent: (i) => [-20, -20, 30][i], ease: 'none', scrollTrigger: { trigger: converge, start: 'top 95%', end: 'center 50%', scrub: true } });
    chapters.forEach((c) => gsap.from(c, { clipPath: 'inset(0 0 100% 0)', y: 30, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 85%' } }));
  });

  // headings: unmask from below while the type widens
  $$('.reveal-title').forEach((t) => gsap.fromTo(t,
    { clipPath: 'inset(0 0 100% 0)', y: 40, fontStretch: '75%' },
    { clipPath: 'inset(0 0 -10% 0)', y: 0, fontStretch: '118%', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: t, start: 'top 90%' } }));

  // experience: line draws, years drift, panels swing in
  gsap.fromTo('.rail span', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 65%', end: 'bottom 65%', scrub: true } });
  $$('.job').forEach((job) => {
    ScrollTrigger.create({ trigger: job, start: 'top 65%', onEnter: () => job.classList.add('lit'), onLeaveBack: () => job.classList.remove('lit') });
    const drift = matchMedia('(min-width: 900px)').matches ? 55 : 8;
    gsap.fromTo($('.year', job), { y: drift }, { y: -drift, ease: 'none', scrollTrigger: { trigger: job, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from($('.job-body', job), { opacity: 0, rotationY: -14, x: 50, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: job, start: 'top 78%' } });
  });

  // education: the track fills in time order
  gsap.timeline({ scrollTrigger: { trigger: '.education', start: 'top 70%' } })
    .from('.span-school', { scaleX: 0, duration: 0.7, ease: 'power2.inOut' })
    .from('.span-degree', { scaleX: 0, duration: 0.8, ease: 'power2.inOut' })
    .from('.today', { scaleY: 0, transformOrigin: 'bottom', duration: 0.4 });

  // skills: nodes burst out of their hubs
  clusters.forEach((c, i) => {
    gsap.from($$('li', c), { opacity: 0, scale: 0.3, duration: 0.7, stagger: 0.08, delay: i * 0.15, ease: 'back.out(1.7)', clearProps: 'opacity,scale,transform', scrollTrigger: { trigger: stage, start: 'top 75%' } });
  });

  // projects: vertical scroll drives a horizontal reel
  mm.add('(min-width: 1000px) and (min-height: 620px)', () => {
    const reel = $('.reel');
    const panels = $$('.project');
    const slide = gsap.to(reel, {
      x: () => -(reel.offsetWidth - root.clientWidth), ease: 'none',
      scrollTrigger: {
        trigger: '.projects', start: 'top top', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true,
        onUpdate: (self) => { $('.reel-bar span').style.transform = `scaleX(${self.progress})`; }
      }
    });
    panels.slice(1).forEach((p) => {
      gsap.from($('h3', p), { x: 140, opacity: 0, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: slide, start: 'left 85%', end: 'left 20%', scrub: true } });
      gsap.from($('.project-art', p), { scale: 0.82, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: slide, start: 'left 100%', end: 'left 10%', scrub: true } });
    });
    // keyboard users: bring a focused panel into view
    const onFocus = (e) => {
      const i = panels.indexOf(e.target.closest('.project'));
      if (i < 0) return;
      const s = $('.projects');
      scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * (i / (panels.length - 1)));
    };
    reel.addEventListener('focusin', onFocus);
    return () => reel.removeEventListener('focusin', onFocus);
  });
  mm.add('(max-width: 999px), (max-height: 619px)', () => {
    $$('.project').forEach((p) => gsap.from($('.project-art', p), { rotationX: 18, scale: 0.9, opacity: 0.2, transformPerspective: 900, ease: 'none', scrollTrigger: { trigger: p, start: 'top 95%', end: 'top 45%', scrub: true } }));
  });

  // leadership: light sweeps across planning, execution, delivery
  $$('.flow li').forEach((li) => gsap.fromTo(li, { backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', ease: 'none', scrollTrigger: { trigger: li, start: 'top 88%', end: 'top 42%', scrub: true } }));

  // achievements: numbers count and settle into place
  $$('[data-count]').forEach((el) => {
    const goal = Number(el.dataset.count);
    const state = { v: 0 };
    gsap.to(state, { v: goal, duration: goal > 10 ? 1.6 : 1, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(state.v); }, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('.feat strong').forEach((n) => gsap.from(n, { scale: 0.7, transformOrigin: 'left bottom', ease: 'none', scrollTrigger: { trigger: n, start: 'top 100%', end: 'top 55%', scrub: true } }));
  gsap.fromTo('.grow', { fontStretch: '62%' }, { fontStretch: '125%', ease: 'none', scrollTrigger: { trigger: '.grow', start: 'top 95%', end: 'top 45%', scrub: true } });

  // contact: final title card
  gsap.from('.finale b', { yPercent: 110, duration: 1.2, stagger: 0.14, ease: 'expo.out', scrollTrigger: { trigger: '.finale', start: 'top 85%' } });
  gsap.fromTo('.horizon', { y: 160 }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 20%', scrub: true } });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
