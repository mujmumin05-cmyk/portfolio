// Muj Mumin portfolio, home page interactions

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

/* Phone menu -------------------------------------------------------------- */

const nav = $('.site-nav');
const menuButton = $('.menu-button');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', () => setMenu(false));

/* Highlight the section you are in ---------------------------------------- */

const navLinks = $$('.site-nav__link');

function updateActiveLink() {
  let active = '';
  navLinks.forEach((link) => {
    const section = $(link.getAttribute('href'));
    if (section.getBoundingClientRect().top < window.innerHeight * 0.45) active = link.hash;
  });
  if (window.scrollY < 200) active = '';
  navLinks.forEach((link) => link.classList.toggle('is-active', link.hash === active));
}

window.addEventListener('scroll', updateActiveLink, { passive: true });
updateActiveLink();

/* Links that still need a destination: remove data-todo once href is set --- */

const notice = $('.notice');
let noticeTimer;

function showNotice(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => (notice.textContent = ''), 4000);
}

$$('[data-todo]').forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    showNotice(link.dataset.todo);
  });
});

/* Service cards: flash yellow, select, then jump to the contact form ------- */

const cards = $$('.service-card');
const helpOptions = $$('input[name="help[]"]');
let flashTimer;
let jumpTimer;

function selectCard(card) {
  clearTimeout(flashTimer);
  clearTimeout(jumpTimer);

  cards.forEach((item) => {
    item.classList.remove('is-pressed', 'is-popping');
    item.classList.toggle('is-selected', item === card);
    item.setAttribute('aria-pressed', String(item === card));
  });
  helpOptions.forEach((option) => (option.checked = option.value === card.dataset.service));
  resetForm();

  card.classList.add('is-pressed');
  flashTimer = setTimeout(() => {
    card.classList.remove('is-pressed');
    card.classList.add('is-popping');
  }, 260);
  jumpTimer = setTimeout(() => $('#contact').scrollIntoView(), 1000);
}

cards.forEach((card) => card.addEventListener('click', () => selectCard(card)));

// Keep the cards in step when someone changes the options in the form
helpOptions.forEach((option) => {
  option.addEventListener('change', () => {
    const card = cards.find((item) => item.dataset.service === option.value);
    card.classList.remove('is-popping');
    card.classList.toggle('is-selected', option.checked);
    card.setAttribute('aria-pressed', String(option.checked));
  });
});

/* Contact form ------------------------------------------------------------ */

const form = $('.contact-form');
const success = $('.form-success');
const submitButton = form.querySelector('[type="submit"]');
const fields = [...form.querySelectorAll('[required]')];

function checkField(field) {
  const value = field.value.trim();
  const valid = field.type === 'email' ? /^\S+@\S+\.\S+$/.test(value) : value !== '';
  const error = document.getElementById(field.id + '-error');
  field.setAttribute('aria-invalid', String(!valid));
  error.textContent = valid ? '' : field.dataset.error;
  error.hidden = valid;
  return valid;
}

function resetForm() {
  form.hidden = false;
  success.hidden = true;
}

// Once a field has an error, recheck it as the person types
fields.forEach((field) => {
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') checkField(field);
  });
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const invalid = fields.filter((field) => !checkField(field));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }

  // No action on the <form> yet means there is nowhere to send the message
  const endpoint = form.getAttribute('action');
  if (!endpoint) {
    showNotice("The form isn't connected yet, so nothing was sent.");
    return;
  }

  submitButton.disabled = true;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Form service answered ' + response.status);

    $('[data-first-name]').textContent = form.elements.name.value.trim().split(' ')[0];
    form.elements.message.value = '';
    form.hidden = true;
    success.hidden = false;
    success.focus({ preventScroll: true });
    success.scrollIntoView({ block: 'center' });
  } catch {
    showNotice("Your message didn't send. Please try again in a moment.");
  } finally {
    submitButton.disabled = false;
  }
});

$('[data-send-another]').addEventListener('click', () => {
  resetForm();
  form.elements.message.focus();
});

/* Work cards: an endless row. Drag, swipe or click a side card to move along */

(function () {
  const row = $('.work-row');
  if (!row) return;

  // The cards are repeated on both sides; once the row rests, it steps back to the middle set unseen
  const originals = [...row.children];
  const copies = () => originals.map((card) => {
    const copy = card.cloneNode(true);
    copy.tabIndex = -1;
    copy.setAttribute('aria-hidden', 'true');
    return copy;
  });
  row.prepend(...copies(), ...copies());
  row.append(...copies(), ...copies());

  const cards = [...row.querySelectorAll('.work-card')];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SETS = 5, each = cards.length / SETS;
  const spot = (c) => c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2;
  const home = () => {
    const set = Math.floor(cards.indexOf(nearest()) / each), by = (2 - set) * (spot(cards[each]) - spot(cards[0]));
    if (by) row.scrollLeft += by;
    return by;
  };
  const nearest = () => cards.reduce((a, c) => Math.abs(spot(c) - row.scrollLeft) < Math.abs(spot(a) - row.scrollLeft) ? c : a);
  const go = (c, smooth) => row.scrollTo({ left: spot(c), behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
  let mid = cards[Math.floor(cards.length / 2)], from = null, moved = false, wide = 0, settle = 0, rest = 0;
  const mark = () => {
    mid = nearest();
    cards.forEach((c) => c.classList.toggle('is-middle', c === mid));
    clearTimeout(rest);
    if (!from) rest = setTimeout(() => { if (!from) home(); }, 160);
  };
  const down = (e) => { if (e.pointerType !== 'mouse' || e.button) return; clearTimeout(settle); moved = false; from = { x: e.clientX, left: row.scrollLeft, start: row.scrollLeft }; };
  const move = (e) => {
    if (!from) return;
    const dx = (e.clientX - from.x) * row.clientWidth / row.getBoundingClientRect().width;
    if (!moved && Math.abs(dx) < 6) return;
    moved = true;
    row.classList.add('is-dragging');
    row.scrollLeft = from.left - dx;
    const by = home();
    from.left += by;
    from.start += by;
  };
  const up = (e) => {
    if (!from) return;
    const dx = e.clientX - from.x, start = from.start;
    from = null;
    if (!moved) return;
    let to = nearest();
    const was = cards.reduce((a, c) => Math.abs(spot(c) - start) < Math.abs(spot(a) - start) ? c : a);
    if (to === was && Math.abs(dx) > 60) to = cards[cards.indexOf(was) + (dx < 0 ? 1 : -1)] || was;
    go(to, true);
    settle = setTimeout(() => row.classList.remove('is-dragging'), 500);
  };
  const click = (e) => {
    const c = e.target.closest('.work-card');
    if (!c) return;
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
    // A mouse or finger on a side card brings it to the middle; Enter always opens it
    if (e.detail && c !== nearest()) { e.preventDefault(); e.stopPropagation(); go(c, true); }
  };
  const size = new ResizeObserver(() => { if (row.clientWidth !== wide) { wide = row.clientWidth; go(mid, false); mark(); } });
  row.addEventListener('scroll', mark, { passive: true });
  row.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  row.addEventListener('click', click, true);
  size.observe(row);
})();
