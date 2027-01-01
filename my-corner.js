// My Corner case study pages: full-screen openings, films and animations

function start(root) {
  const stages = [...root.querySelectorAll('.st')];
  const fit = (el) => {
    if (el.closest('.zoom.on:not(.zh), .pin.on')) return;
    const w = el.clientWidth;
    let base = +el.dataset.w;
    if (el.classList.contains('big') && window.matchMedia('(max-width: 900px)').matches) base = 480;
    if (el.classList.contains('car') && w < 560) base = 610;
    let s = w / base;
    if (base === 1440) s = Math.min(s, 1.2);
    if (base === 480) s = Math.min(s, 1.15);
    if (el.classList.contains('car')) s = Math.min(s, 1);
    el.style.setProperty('--s', s.toFixed(4));
    el.style.setProperty('--dx', (w - (+el.dataset.w === 1440 && base === 480 ? 480 : +el.dataset.w) * s) / 2 + 'px');
  };
  const sizes = new ResizeObserver((list) => list.forEach((x) => fit(x.target)));
  stages.forEach((el) => { fit(el); sizes.observe(el); });
  // Films and animations play only while they are on screen, and each group has a pause button
  const groups = [...root.querySelectorAll('.hs, .film, .has')];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = new Map(groups.map((g) => [g, { on: !calm, seen: false }]));
  const show = (g) => {
    const s = state.get(g), b = g.querySelector('.pz');
    g.classList.toggle('play', s.on && s.seen);
    b.classList.toggle('off', !s.on);
    b.setAttribute('aria-label', s.on ? 'Pause animation' : 'Play animation');
  };
  const watch = new IntersectionObserver((list) => list.forEach((x) => { state.get(x.target).seen = x.isIntersecting; show(x.target); }), { threshold: 0.08 });
  const press = (ev) => { const g = ev.currentTarget.closest('.hs, .film, .has'); const s = state.get(g); s.on = !s.on; show(g); };
  groups.forEach((g) => { show(g); watch.observe(g); g.querySelector('.pz').addEventListener('click', press); });
  // Product hero: the film opens full screen, then zooms out into its card as you scroll
  const zoom = root.querySelector('.zoom:not(.zh)');
  let off = () => {};
  if (zoom && !calm) {
    const hold = zoom.firstElementChild, film = hold.firstElementChild, st = film.querySelector('.st'), sg = st.firstElementChild;
    const mix = (a, b, k) => a + (b - a) * k;
    const small = window.matchMedia('(max-width: 900px)');
    let on = false, track = 1, rest = 0, w = 0, lastW = 0, lastH = 0, now = -1, frame = 0;
    const goal = () => Math.min(1, Math.max(0, window.scrollY / track));
    const draw = () => {
      const k = now * now * (3 - 2 * now), vw = document.documentElement.clientWidth, vh = window.innerHeight, r = hold.getBoundingClientRect();
      const bw = small.matches ? 480 : 1440, bh = small.matches ? 1120 : 900;
      const fw = mix(vw, w, k), fh = mix(vh, rest, k);
      const s = mix(Math.min(vw / bw, vh / bh), Math.min(w / bw, rest / bh), k);
      film.style.left = -r.left * (1 - k) + 'px';
      film.style.top = -r.top * (1 - k) + 'px';
      film.style.width = fw + 'px';
      film.style.height = fh + 'px';
      film.style.borderRadius = `calc(var(--r) * ${k})`;
      sg.style.transform = `translate(${(fw - bw * s) / 2}px, ${(fh - bh * s) / 2}px) scale(${s})`;
      zoom.classList.toggle('over', now < 1);
    };
    const step = () => {
      frame = 0;
      if (!on) return;
      const to = goal();
      now = Math.abs(to - now) < 0.002 ? to : now + (to - now) * 0.22;
      draw();
      if (now !== to) frame = requestAnimationFrame(step);
    };
    const scroll = () => { if (on && !frame && (now !== goal() || now < 1)) frame = requestAnimationFrame(step); };
    const size = () => {
      const vw = document.documentElement.clientWidth, vh = window.innerHeight, g = vw > 620 ? 24 : 12;
      on = vh >= 500 && vh <= 2400;
      zoom.classList.toggle('on', on);
      if (!on) { zoom.classList.remove('over'); ['left', 'top', 'width', 'height', 'borderRadius'].forEach((n) => { film.style[n] = ''; }); sg.style.transform = ''; fit(st); return; }
      // A phone's address bar sliding away must not change the layout mid-scroll
      if (vw !== lastW || Math.abs(vh - lastH) > 120) {
        lastW = vw; lastH = vh; w = zoom.clientWidth;
        rest = Math.max(420, Math.min(vh - 84 - 2 * g, small.matches ? w * 1120 / 480 : w * 900 / 1440));
        track = vh * 0.7;
        zoom.style.setProperty('--rh', rest + 'px');
        zoom.style.setProperty('--t', track * 1.2 + 'px');
      }
      now = goal();
      draw();
    };
    size();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', size);
    off = () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', scroll); window.removeEventListener('resize', size); };
  }
  // Overview hero: opens full screen with only the title and description, which then move up to the corner while the card zooms out and the rest fades in
  const first = root.querySelector('.zh');
  if (first && !calm) {
    const hold = first.firstElementChild, hero = hold.firstElementChild, text = hero.firstElementChild, lead = text.querySelector('.lead'), rest = [...text.children].slice(1).concat([...hero.children].slice(1));
    const mix = (a, b, k) => a + (b - a) * k;
    const stacked = window.matchMedia('(max-width: 1240px)');
    let on = false, track = 1, w = 0, h = 0, from = 1, to = 1, lastW = 0, lastH = 0, now = -1, frame = 0;
    let words = [], leadX = 0, leadY = 0, wide = 1, high = 1, titleUp = 0, reflow = false;
    const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
    // At the start the title sits on one line across the page; each word remembers how far it is from its place in the design
    const measure = () => {
      const [title, desc] = lead.children, rows = (el) => {
        const list = [...el.children].map((n) => ({ n, x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth })), lines = [];
        list.forEach((d) => { const l = lines[lines.length - 1]; if (l && Math.abs(l.y - d.y) < 4) { l.list.push(d); l.end = d.x + d.w; } else lines.push({ y: d.y, x: d.x, end: d.x + d.w, list: [d] }); });
        return lines;
      };
      const pack = (el, room) => {
        const lines = rows(el), lh = el.offsetHeight / lines.length, one = el.children, gap = one[1].offsetLeft - one[0].offsetLeft - one[0].offsetWidth;
        let row = 0, x = 0, most = 0;
        lines.forEach((l, i) => {
          const width = l.end - l.x;
          if (i && x + gap + width > room) { row += 1; x = 0; } else if (i) x += gap;
          l.list.forEach((d) => words.push({ n: d.n, dx: x, dy: (row - i) * lh, desc: el === desc }));
          x += width; most = Math.max(most, x);
        });
        return { most, up: (lines.length - 1 - row) * lh };
      };
      words = []; lead.style.transform = '';
      const a = lead.getBoundingClientRect(), b = hero.getBoundingClientRect();
      leadX = a.left - b.left; leadY = a.top - b.top;
      const room = stacked.matches ? 0 : Infinity, t = pack(title, room), d = pack(desc, room && t.most * 1.02);
      titleUp = t.up; reflow = d.up > 0; wide = Math.max(t.most, d.most); high = lead.offsetHeight - t.up - d.up;
    };
    const place = (s, vw, vh) => {
      const pad = vw > 900 ? 72 : vw > 620 ? 48 : 24, big = Math.max(1, Math.min(1.6, (vw - 2 * pad) / wide, vh * 0.8 / high));
      const k = ease(now / 0.74), done = now >= 0.74;
      const q = mix(big, s, k), x = mix((vw - wide * big) / 2, leadX * s, k), y = mix((vh - high * big) / 2, leadY * s, k);
      lead.style.transform = done ? '' : `translate(${x / s - leadX}px, ${y / s - leadY}px) scale(${q / s})`;
      // Title lines drop into place first, then slide back to the left edge. The description fades, takes its new shape and fades back in
      const drop = 1 - ease(now / 0.42), slide = 1 - ease((now - 0.2) / 0.54), early = now < 0.36 ? 1 : 0;
      words.forEach((d) => { d.n.style.transform = done ? '' : d.desc ? `translate(${d.dx * early}px, ${d.dy * early - titleUp * drop}px)` : `translate(${d.dx * slide}px, ${d.dy * drop}px)`; });
      lead.children[1].style.opacity = reflow && !done ? Math.min(1, Math.max(0, now < 0.36 ? (0.36 - now) / 0.2 : (now - 0.42) / 0.24)) : '';
      const show = ease((now - 0.7) / 0.3);
      rest.forEach((n) => { n.style.opacity = show === 1 ? '' : show; n.style.visibility = show ? '' : 'hidden'; });
    };
    const goal = () => Math.min(1, Math.max(0, window.scrollY / track));
    const clear = () => { first.classList.remove('on', 'over'); ['left', 'top', 'width', 'height', 'borderRadius', 'transform'].forEach((n) => { hero.style[n] = ''; }); text.style.flex = ''; lead.style.transform = ''; lead.children[1].style.opacity = ''; words.forEach((d) => { d.n.style.transform = ''; }); rest.forEach((n) => { n.style.opacity = ''; n.style.visibility = ''; }); };
    const draw = () => {
      const k = now * now * (3 - 2 * now), vw = document.documentElement.clientWidth, vh = window.innerHeight, r = hold.getBoundingClientRect();
      const s = mix(from, to, k), fh = mix(stacked.matches ? Math.max(vh, h * from) : vh, h * to, k);
      hero.style.left = -r.left * (1 - k) + 'px';
      hero.style.top = -r.top * (1 - k) + 'px';
      hero.style.width = mix(vw, w, k) / s + 'px';
      hero.style.height = fh / s + 'px';
      hero.style.setProperty('border-radius', `calc(var(--r) * ${k / s})`, 'important');
      hero.style.transform = s === 1 ? '' : `scale(${s})`;
      place(s, vw, vh);
      first.classList.toggle('over', now < 1);
    };
    const step = () => {
      frame = 0;
      if (!on) return;
      const aim = goal();
      now = Math.abs(aim - now) < 0.002 ? aim : now + (aim - now) * 0.22;
      draw();
      if (now !== aim) frame = requestAnimationFrame(step);
    };
    const scroll = () => { if (on && !frame && (now !== goal() || now < 1)) frame = requestAnimationFrame(step); };
    const size = (fresh) => {
      const vw = document.documentElement.clientWidth, vh = window.innerHeight, g = vw > 620 ? 24 : 12;
      on = vh >= 500 && vh <= 2400;
      if (!on) { clear(); lastW = 0; return; }
      if (fresh === true || vw !== lastW || Math.abs(vh - lastH) > 120) {
        lastW = vw; lastH = vh;
        clear();
        w = first.clientWidth; h = hero.offsetHeight;
        const col = text.getBoundingClientRect().width;
        if (stacked.matches) { to = 1; from = vw / w; }
        else { text.style.flex = `0 0 ${col}px`; to = Math.max(0.78, Math.min(1, (vh - 84 - 2 * g) / h)); from = Math.max(to, Math.min(vw / w, vh / h)); }
        measure();
        track = vh * 0.9;
        first.style.setProperty('--rh', h * to + 'px');
        first.style.setProperty('--t', track * 1.2 + 'px');
        first.classList.add('on');
      }
      now = goal();
      draw();
    };
    size();
    document.fonts.ready.then(() => { if (on) size(true); });
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', size);
    const before = off;
    off = () => { before(); on = false; cancelAnimationFrame(frame); window.removeEventListener('scroll', scroll); window.removeEventListener('resize', size); };
  }
  // The match day film and the dark safety section do the same further down: full screen first, then out to their own size
  const pins = [];
  if (!calm) {
    const mix = (a, b, k) => a + (b - a) * k;
    const small = window.matchMedia('(max-width: 900px)');
    let g = 24, top = 108, lastW = 0, lastH = 0, frame = 0, on = false;
    root.querySelectorAll('.pin').forEach((el) => {
      const hold = el.firstElementChild, film = hold.querySelector('.film');
      pins.push({ el, hold, film, sg: film && film.querySelector('.sg'), box: hold.querySelector('.zb'), sec: hold.querySelector('.sec'), now: -1 });
    });
    const goal = (x) => Math.min(1, Math.max(0, -x.el.getBoundingClientRect().top / (lastH * 0.7)));
    const draw = (x) => {
      const k = x.now * x.now * (3 - 2 * x.now), vw = x.el.clientWidth, vh = window.innerHeight, w = Math.min(vw - 2 * g, 1632), side = (vw - w) / 2;
      if (x.film) {
        const bw = small.matches ? 480 : 1440, bh = small.matches ? 1120 : 900, rest = lastH - top - g;
        const fw = mix(vw, w, k), fh = mix(vh, rest, k), s = mix(Math.min(vw / bw, vh / bh), Math.min(w / bw, rest / bh), k);
        Object.assign(x.film.style, { left: side * k + 'px', top: top * k + 'px', width: fw + 'px', height: fh + 'px', borderRadius: `calc(var(--r) * ${k})` });
        x.sg.style.transform = `translate(${(fw - bw * s) / 2}px, ${(fh - bh * s) / 2}px) scale(${s})`;
      } else {
        Object.assign(x.box.style, { left: side * k + 'px', right: side * k + 'px', top: top * k + 'px', borderRadius: `calc(var(--r) * ${k})` });
        const pad = vw > 900 ? 72 : vw > 620 ? 48 : 24, big = Math.max(1, Math.min(1.5, (vw - 2 * pad) / x.textW));
        const s = mix(big, 1, k);
        x.head.style.transform = k === 1 ? '' : `translate(${mix(pad - x.headX, 0, k)}px, ${mix((vh - x.headH * big) / 2 - x.headY, 0, k)}px) scale(${s})`;
        const show = Math.min(1, Math.max(0, (k - 0.6) / 0.4));
        x.others.forEach((o) => { o.style.opacity = show === 1 ? '' : show; });
      }
      x.el.classList.toggle('over', x.now < 1);
    };
    const step = () => {
      frame = 0;
      if (!on) return;
      let more = false;
      pins.forEach((x) => {
        const to = goal(x);
        if (x.now === to) return;
        x.now = Math.abs(to - x.now) < 0.002 ? to : x.now + (to - x.now) * 0.22;
        draw(x);
        if (x.now !== to) more = true;
      });
      if (more) frame = requestAnimationFrame(step);
    };
    const scroll = () => { if (on && !frame) frame = requestAnimationFrame(step); };
    const size = () => {
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      on = vh >= 500 && vh <= 2400;
      pins.forEach((x) => x.el.classList.toggle('on', on));
      if (!on) {
        pins.forEach((x) => {
          x.el.classList.remove('over');
          [x.film, x.sg, x.box, x.sec && x.sec.firstElementChild, ...(x.others || [])].forEach((n) => { if (n) ['left', 'right', 'top', 'width', 'height', 'borderRadius', 'transform', 'opacity'].forEach((q) => { if (!(n === x.sg && (q === 'width' || q === 'height'))) n.style[q] = ''; }); });
          if (x.film) fit(x.film.querySelector('.st'));
        });
        return;
      }
      if (vw !== lastW || Math.abs(vh - lastH) > 120) {
        lastW = vw; lastH = vh; g = vw > 620 ? 24 : 12; top = 84 + g;
        pins.forEach((x) => {
          x.el.style.setProperty('--vh', vh + 'px');
          x.el.style.setProperty('--top', top + 'px');
          x.el.style.setProperty('--t', vh * 0.84 + 'px');
        });
      }
      pins.forEach((x) => {
        if (x.sec) {
          x.head = x.sec.firstElementChild;
          x.others = [...x.sec.children].slice(1);
          x.head.style.transform = '';
          const h = x.head.getBoundingClientRect(), o = x.hold.getBoundingClientRect(), range = document.createRange();
          x.headX = h.left - o.left; x.headY = h.top - o.top; x.headH = h.height; x.textW = 1;
          [...x.head.children].forEach((c) => { range.selectNodeContents(c); x.textW = Math.max(x.textW, range.getBoundingClientRect().width); });
        }
        x.now = goal(x);
        draw(x);
      });
    };
    size();
    document.fonts.ready.then(() => { if (on) size(); });
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', size);
    const before = off;
    off = () => { before(); on = false; cancelAnimationFrame(frame); window.removeEventListener('scroll', scroll); window.removeEventListener('resize', size); };
  }
  return () => { off(); sizes.disconnect(); watch.disconnect(); };
}

start(document.getElementById('cs'));
