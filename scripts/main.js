const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
document.documentElement.classList.add('js');

// --- Barra de navegación: vidrio al hacer scroll ---
const nav = document.querySelector('.site-nav');
const onScroll = () => nav && nav.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// --- Títulos: cada palabra sube desde una máscara ---
document.querySelectorAll('[data-split]').forEach((h) => {
  // shortcut: splits plain-text headings only; a heading with inner markup is left whole
  if (h.children.length) return;
  const text = h.textContent.trim();
  h.setAttribute('aria-label', text);
  h.innerHTML = text.split(/\s+/).map((w, i) =>
    `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
  requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add('is-split')));
});

// --- Revelado escalonado al entrar en pantalla ---
const targets = document.querySelectorAll(
  'main .lead, main .actions, main .panel, main .section-head, main .prose p, main .skill-group > h3, main .h-sub');
const io = new IntersectionObserver((entries) => {
  let n = 0;
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.style.setProperty('--i', n++);
    e.target.classList.add('is-in');
    io.unobserve(e.target);
    // the stagger delay must not lag later hover and tilt motion
    setTimeout(() => { e.target.style.transitionDelay = '0s'; }, 1500);
  });
}, { rootMargin: '0px 0px -6% 0px' });
targets.forEach((el) => { el.setAttribute('data-reveal', ''); io.observe(el); });

// --- Borde de luz que sigue al puntero ---
if (finePointer) {
  document.querySelectorAll('.spot').forEach((group) => {
    const panels = group.querySelectorAll('.panel');
    group.addEventListener('pointermove', (e) => {
      panels.forEach((p) => {
        const r = p.getBoundingClientRect();
        p.style.setProperty('--sx', `${e.clientX - r.left}px`);
        p.style.setProperty('--sy', `${e.clientY - r.top}px`);
      });
    });
  });
}

// --- Tarjeta de perfil en 3D ---
const profile = document.querySelector('.profile');
const hero = document.querySelector('.hero');
if (profile && hero && finePointer && !reduced) {
  hero.addEventListener('pointermove', (e) => {
    const r = profile.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / innerWidth;
    const y = (e.clientY - (r.top + r.height / 2)) / innerHeight;
    profile.style.setProperty('--ry', `${(x * 22).toFixed(2)}deg`);
    profile.style.setProperty('--rx', `${(-y * 16).toFixed(2)}deg`);
  });
  hero.addEventListener('pointerleave', () => {
    profile.style.removeProperty('--rx');
    profile.style.removeProperty('--ry');
  });
}

// --- Botones magnéticos ---
if (finePointer && !reduced) {
  document.querySelectorAll('.btn-accent, .btn-ghost').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', `${((e.clientX - r.left - r.width / 2) * 0.3).toFixed(1)}px`);
      btn.style.setProperty('--my', `${((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1)}px`);
    });
    btn.addEventListener('pointerleave', () => { btn.style.removeProperty('--mx'); btn.style.removeProperty('--my'); });
  });
}

// --- Luz tenue que sigue al puntero ---
if (finePointer && !reduced) {
  let raf = 0;
  addEventListener('pointermove', (e) => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      document.body.style.setProperty('--cx', `${e.clientX}px`);
      document.body.style.setProperty('--cy', `${e.clientY}px`);
    });
  }, { passive: true });
}

// --- Visor de certificados (sin JS o sin Bootstrap, el enlace abre el archivo) ---
const certModalEl = document.getElementById('cert-modal');
if (certModalEl && window.bootstrap) {
  const modal = bootstrap.Modal.getOrCreateInstance(certModalEl);
  const frame = document.getElementById('cert-frame');
  const $ = (id) => document.getElementById(id);
  document.querySelectorAll('a[data-cert]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const card = link.closest('.tl-card');
      const title = card.querySelector('h2').textContent;
      const href = link.getAttribute('href');
      $('cert-title').textContent = title;
      $('cert-year').textContent = card.querySelector('.tl-year').textContent;
      $('cert-inst').textContent = card.querySelector('.muted').textContent;
      $('cert-open').href = href;
      $('cert-download').href = href;
      frame.setAttribute('aria-busy', 'true');
      frame.classList.toggle('is-image', !/\.pdf$/i.test(href));
      const media = /\.pdf$/i.test(href) ? document.createElement('iframe') : new Image();
      if (media.tagName === 'IFRAME') { media.src = `${href}#view=FitH`; media.title = `Certificado: ${title}`; }
      else { media.src = href; media.alt = `Certificado: ${title}`; }
      media.addEventListener('load', () => frame.setAttribute('aria-busy', 'false'), { once: true });
      frame.replaceChildren(media);
      modal.show(link);
    });
  });
  // vacía el visor al cerrar para no seguir cargando el archivo
  certModalEl.addEventListener('hidden.bs.modal', () => frame.replaceChildren());
}
