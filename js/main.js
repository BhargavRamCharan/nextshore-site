// ----- Mobile menu -----
const toggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
const setMenu = open => {
  document.body.classList.toggle('menu-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
};
toggle.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));

// ----- FAQ: one open at a time -----
const faqs = document.querySelectorAll('.faq details');
faqs.forEach(d => d.addEventListener('toggle', () => {
  if (d.open) faqs.forEach(o => { if (o !== d) o.open = false; });
}));

// ----- Forms: enquiries go to the "Next Shore Website Enquiries" Google Form (and its linked Sheet) -----
const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeF2ot49EKXPlv2FulgDHEGreO-nxt10zJPAoXMgZpiFrqKyQ/formResponse';
const FIELDS = {
  name: 'entry.734490932',
  phone: 'entry.284745056',
  email: 'entry.482474068',
  service: 'entry.2054399070',
  country: 'entry.719590528',
  qualification: 'entry.859315600',
  message: 'entry.556441259',
};
const SOURCE_FIELD = 'entry.1788870096';

// Mobile: Indian numbers must be 10 digits starting 6-9 (with or without +91 / 0); other countries need a + code and 8-15 digits.
function normalisePhone(raw) {
  const s = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(s)) return '';
  let d = s.replace(/\D/g, '');
  if (s.startsWith('+') && !d.startsWith('91')) return d.length >= 8 && d.length <= 15 && !/^(\d)\1+$/.test(d) ? '+' + d : '';
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (!/^[6-9]\d{9}$/.test(d) || /^(\d)\1{9}$/.test(d)) return '';
  return '+91 ' + d.slice(0, 5) + ' ' + d.slice(5);
}
function isEmail(v) {
  return v.length <= 254 && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v) && !v.includes('..') && !/^[.]|[.]@/.test(v);
}

document.querySelectorAll('#heroForm, #contactForm').forEach(form => {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = form.querySelector('.form-msg');
    const btn = form.querySelector('button[type=submit]');
    // ---- validation: nothing is sent unless every check passes ----
    const errors = [];
    const mark = (field, bad, text) => {
      field.classList.toggle('invalid', bad);
      field.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && text) errors.push(text);
    };
    const name = form.elements.name, phone = form.elements.phone, email = form.elements.email, service = form.elements.service;

    mark(name, !/^[\p{L}][\p{L} .'-]{1,59}$/u.test(name.value.trim()), 'Enter your full name (letters only).');

    const cleanPhone = normalisePhone(phone.value);
    mark(phone, !cleanPhone, 'Enter a valid mobile number, e.g. 98765 43210.');

    if (email) {
      const v = email.value.trim();
      mark(email, v !== '' && !isEmail(v), 'Enter a valid email address, e.g. name@example.com.');
    }
    mark(service, !service.value, 'Choose the service you are interested in.');

    if (errors.length) {
      msg.className = 'form-msg err';
      msg.textContent = errors.length === 1 ? errors[0] : 'Please correct the highlighted fields. ' + errors[0];
      form.querySelector('.invalid').focus();
      return;
    }
    phone.value = cleanPhone;

    const body = new URLSearchParams();
    Object.entries(FIELDS).forEach(([name, entry]) => {
      const field = form.elements[name];
      if (field && field.value.trim()) body.append(entry, field.value.trim());
    });
    body.append(SOURCE_FIELD, form.id === 'heroForm' ? 'Call-back form (top of page)' : 'Enquiry form (contact section)');

    btn.disabled = true;
    msg.className = 'form-msg'; msg.textContent = 'Sending…';
    try {
      // Google Forms does not allow reading the reply from another site, so a completed request counts as sent.
      await fetch(FORM_URL, { method: 'POST', mode: 'no-cors', body });
      msg.className = 'form-msg ok';
      msg.textContent = 'Thank you. A counsellor will call you within 24 hours.';
      form.reset();
    } catch (err) {
      msg.className = 'form-msg err';
      msg.textContent = 'Could not send just now. Please call or WhatsApp us on +91 86392 22433.';
    } finally {
      btn.disabled = false;
    }
  });
});

document.querySelectorAll('#heroForm, #contactForm').forEach(form => form.addEventListener('input', e => {
  e.target.classList.remove('invalid');
  e.target.removeAttribute('aria-invalid');
}));

// ----- One screen per section (desktop): if a section is still taller than the space under the bar
// (short laptop screens), shrink its content slightly so it fits without scrolling -----
const fitMode = matchMedia('(min-width: 1101px) and (min-height: 600px)');
function fitSections() {
  const wraps = document.querySelectorAll('.section > .wrap');
  const heroInner = document.querySelector('.hero-inner');
  const heroFigures = document.querySelector('.hero .figures');
  const footer = document.querySelector('.footer');
  [...wraps, heroInner, footer].forEach(el => { el.style.zoom = ''; });
  if (!fitMode.matches) return;
  const avail = innerHeight - document.getElementById('header').offsetHeight;

  // first screen: banner content must leave room for the figures strip
  const hcs = getComputedStyle(heroInner);
  const heroNatural = Math.max(...[...heroInner.children].map(c => c.offsetHeight)) + parseFloat(hcs.paddingTop) + parseFloat(hcs.paddingBottom);
  const heroRoom = avail - heroFigures.offsetHeight;
  if (heroNatural > heroRoom) heroInner.style.zoom = Math.max(0.7, heroRoom / heroNatural).toFixed(3);

  // footer: never taller than one screen
  if (footer.offsetHeight > avail) footer.style.zoom = Math.max(0.7, avail / footer.offsetHeight).toFixed(3);

  wraps.forEach(w => {
    const cs = getComputedStyle(w.parentElement);
    const room = avail - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const z = room / w.offsetHeight;
    if (z < 1) w.style.zoom = Math.max(0.7, z).toFixed(3);
  });
}
addEventListener('load', fitSections);
addEventListener('resize', fitSections);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSections);
fitSections();

document.getElementById('year').textContent = new Date().getFullYear();
