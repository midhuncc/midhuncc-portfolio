const menu = document.querySelector('.hamburger');
const nav = document.querySelector('.nav');

if (menu && nav) {
  menu.setAttribute('aria-label', 'Open navigation menu');
  menu.setAttribute('aria-expanded', 'false');

  menu.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(isOpen));
    menu.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  });

  document.querySelectorAll('.nav a').forEach((a) => {
    a.addEventListener('click', () => {
      nav.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
      menu.setAttribute('aria-label', 'Open navigation menu');
    });
  });

  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) {
      nav.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      nav.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
    }
  });
}

document.getElementById('contactForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(e.currentTarget);
  const subject = encodeURIComponent('Portfolio message from ' + d.get('name'));
  const body = encodeURIComponent(
    'Name: ' + d.get('name') +
    '\nEmail: ' + d.get('email') +
    '\n\n' + d.get('message')
  );
  document.getElementById('formStatus').textContent = 'Opening your email app…';
