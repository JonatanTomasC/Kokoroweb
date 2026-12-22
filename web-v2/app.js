/* Kokoro Sushi Tenerife · web v2 · comportamiento de la página
   (cabecera, menú del móvil, apariciones al hacer scroll y galería en movimiento).
   El chat flotante vive aparte, en ceo20/widget.js. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');

  var calma = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- Cabecera: transparente sobre la portada, sólida al bajar ---------- */
  var top = document.querySelector('[data-top]');
  var parallax = document.querySelector('[data-parallax]');
  var reel = document.querySelector('[data-reel]');
  var pendiente = false;

  function pintar() {
    pendiente = false;
    var y = window.scrollY || 0;
    if (top) { top.classList.toggle('is-solid', y > 40); }
    if (calma) { return; }
    if (parallax && y < window.innerHeight * 1.2) {
      parallax.style.translate = '0 ' + Math.round(y * 0.12) + 'px';
    }
    if (reel) {
      // La tira de fotos se desliza según pasa por la pantalla
      var caja = reel.parentNode.getBoundingClientRect();
      var alto = window.innerHeight;
      if (caja.bottom > -50 && caja.top < alto + 50) {
        var avance = Math.min(1, Math.max(0, (alto - caja.top) / (alto + caja.height)));
        var sobra = Math.max(0, reel.scrollWidth - reel.parentNode.clientWidth);
        reel.style.transform = 'translate3d(' + Math.round(-sobra * avance) + 'px,0,0)';
      }
    }
  }
  function pedir() { if (!pendiente) { pendiente = true; window.requestAnimationFrame(pintar); } }
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  pintar();

  /* ---------- Menú del móvil ---------- */
  var boton = document.querySelector('[data-menu-btn]');
  var menu = document.querySelector('[data-menu]');
  function menuAbierto(si) {
    if (!boton || !menu) { return; }
    boton.setAttribute('aria-expanded', si ? 'true' : 'false');
    menu.classList.toggle('is-open', si);
    document.body.classList.toggle('menu-open', si);
  }
  if (boton && menu) {
    boton.addEventListener('click', function () { menuAbierto(boton.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menuAbierto(false); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menuAbierto(false); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) { menuAbierto(false); } });
  }

  /* ---------- Apariciones al hacer scroll ---------- */
  var piezas = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (calma || !('IntersectionObserver' in window)) {
    piezas.forEach(function (p) { p.classList.add('is-in'); });
  } else {
    var ojo = new IntersectionObserver(function (entradas) {
      var tanda = 0;
      entradas.forEach(function (e) {
        if (!e.isIntersecting) { return; }
        e.target.style.setProperty('--d', (tanda * 0.09) + 's');   // las que entran a la vez, en cascada
        tanda += 1;
        e.target.classList.add('is-in');
        ojo.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    piezas.forEach(function (p) { ojo.observe(p); });
  }
})();
