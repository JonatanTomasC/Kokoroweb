/* CEO 2.0 · Kokoro Sushi Tenerife · «Carlos Merino 2.0», el chat flotante de la web
   Se instala con una línea:
     <script src="ceo20/widget.js" defer data-endpoint="./" data-foto="img/carlos-merino-320.webp"></script>

   Habla con el asistente que ya tiene la web, sin tocar el servidor: envía el mismo formulario
   de siempre (csrf + action=ask + q) a data-endpoint y lee la respuesta del bloque .result.
   El testigo csrf lo toma del formulario de la página; si no lo hay o ha caducado, lo pide al servidor.

   - ?ceo20 en la URL (o #ceo20) abre el chat al entrar.
   - Cualquier elemento con data-ceo-open lo abre; con data-ceo-ask="pregunta" además la envía.
   - ?demo responde sin servidor, solo en el ordenador de pruebas (localhost). */
(function () {
  'use strict';
  if (window.__ceo20) { return; }
  window.__ceo20 = true;

  var script = document.currentScript;
  function dato(nombre, defecto) { return (script && script.getAttribute('data-' + nombre)) || defecto; }
  var BASE = script ? script.src.replace(/[^\/]*(\?.*)?$/, '') : 'ceo20/';
  var ENDPOINT = dato('endpoint', './');
  var FOTO = dato('foto', 'img/carlos-merino-320.webp');
  var CORREO = 'mailto:kokorotenerife@gmail.com?subject=' + encodeURIComponent('Consulta de catering Kokoro');
  var TELEFONO = 'tel:+34640826890';
  var MAX = 350;                                           // lo que admite el servidor por pregunta
  var params = new URLSearchParams(location.search);
  var DEMO_LOCAL = params.has('demo') && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var ABRIR = params.has('ceo20') || params.has('ceo') || location.hash === '#ceo20' || dato('abrir', '') === '1';

  var SALUDO = '¡Hola! 👋 Soy **Carlos Merino 2.0**, el asistente de Kokoro Sushi.\n' +
    'Pregúntame por el catering para hoteles y eventos, los pedidos, la formación o la franquicia.';
  var CHIPS = [
    ['Sushi para mi hotel', '¿Ofrecéis sushi para el buffet de un hotel?'],
    ['Catering para un evento', '¿Qué incluye el catering para eventos?'],
    ['Hacer un pedido', '¿Cómo puedo hacer un pedido de sushi?'],
    ['Formación', '¿Ofrecéis formación o algún taller de sushi?'],
    ['Franquicia', '¿Cómo funciona la franquicia Kokoro?']
  ];

  /* ---------- Memoria de la pestaña (sin ella, todo funciona igual) ---------- */
  function leer(k) { try { return sessionStorage.getItem('ceo20_' + k); } catch (e) { return null; } }
  function guardar(k, v) { try { sessionStorage.setItem('ceo20_' + k, v); } catch (e) { /* sin memoria */ } }
  var historial = [];
  try { historial = JSON.parse(leer('hist') || '[]') || []; } catch (e) { historial = []; }

  /* ---------- Estilos (por si la página no los enlaza ya) ---------- */
  if (!document.querySelector('link[href*="ceo20/widget.css"]')) {
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = BASE + 'widget.css';
    document.head.appendChild(css);
  }

  /* ---------- Piezas ---------- */
  function el(tag, cls, attrs) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (attrs) { for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { n.setAttribute(k, attrs[k]); } } }
    return n;
  }
  function texto(tag, cls, t) { var n = el(tag, cls); n.textContent = t; return n; }

  var raiz = el('div', 'c20', { id: 'ceo20' });

  // Botón flotante: la cara de Carlos, su nombre y la etiqueta CEO 2.0
  var lanzador = el('button', 'c20-launch', { type: 'button', 'aria-label': 'Abrir el chat con Carlos Merino 2.0, el asistente de Kokoro', 'aria-expanded': 'false', 'aria-controls': 'ceo20-panel' });
  var cara = el('span', 'c20-face');
  cara.appendChild(el('img', '', { src: FOTO, alt: '', width: '76', height: '76' }));
  cara.appendChild(el('span', 'c20-dot'));
  cara.appendChild(texto('span', 'c20-tag', 'CEO 2.0'));
  var rotulo = el('span', 'c20-label');
  rotulo.appendChild(texto('strong', '', 'Carlos Merino 2.0'));
  rotulo.appendChild(texto('small', '', 'Pregúntame lo que quieras'));
  lanzador.appendChild(rotulo);
  lanzador.appendChild(cara);

  var teaser = el('div', 'c20-teaser', { role: 'status', hidden: '' });
  teaser.appendChild(texto('strong', '', '¿Hablamos? 👋'));
  teaser.appendChild(texto('span', 'c20-teaser-largo', 'Soy Carlos Merino 2.0. Te cuento qué podemos preparar para tu hotel o tu evento.'));
  teaser.appendChild(texto('span', 'c20-teaser-corto', 'Soy Carlos Merino 2.0'));   // en el móvil, una línea: no tapa los botones de la portada
  var teaserX = el('button', 'c20-teaser-x', { type: 'button', 'aria-label': 'Cerrar el saludo' });
  teaserX.textContent = '×';
  teaser.appendChild(teaserX);

  var panel = el('section', 'c20-panel', { id: 'ceo20-panel', role: 'dialog', 'aria-label': 'Chat con Carlos Merino 2.0, el asistente de Kokoro Sushi', hidden: '' });
  var cab = el('header', 'c20-head');
  var cabFoto = el('span', 'c20-head-face');
  cabFoto.appendChild(el('img', '', { src: FOTO, alt: 'Carlos Merino', width: '52', height: '52' }));
  cab.appendChild(cabFoto);
  var cabTxt = el('div', 'c20-head-txt');
  var nombre = el('p', 'c20-nombre');
  nombre.appendChild(document.createTextNode('Carlos Merino '));
  nombre.appendChild(texto('span', '', 'CEO 2.0'));
  cabTxt.appendChild(nombre);
  cabTxt.appendChild(texto('p', 'c20-sub', 'Asistente de Kokoro · en línea'));
  cab.appendChild(cabTxt);
  var nueva = el('button', 'c20-x c20-nueva', { type: 'button', 'aria-label': 'Empezar una conversación nueva', title: 'Conversación nueva', hidden: '' });
  nueva.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>';
  cab.appendChild(nueva);
  var cerrar = el('button', 'c20-x', { type: 'button', 'aria-label': 'Cerrar el chat' });
  cerrar.textContent = '×';
  cab.appendChild(cerrar);

  var lista = el('div', 'c20-msgs', { role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversación' });
  var chips = el('div', 'c20-chips');
  CHIPS.forEach(function (c) {
    var b = texto('button', 'c20-chip', c[0]);
    b.type = 'button';
    b.addEventListener('click', function () { enviar(c[1]); });
    chips.appendChild(b);
  });

  var form = el('form', 'c20-form');
  var caja = el('textarea', '', { rows: '1', maxlength: String(MAX), placeholder: 'Escribe tu pregunta…', 'aria-label': 'Tu pregunta' });
  var boton = el('button', 'c20-enviar', { type: 'submit', 'aria-label': 'Enviar' });
  boton.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg>';
  form.appendChild(caja); form.appendChild(boton);

  var legal = el('p', 'c20-legal');
  legal.appendChild(document.createTextNode('Asistente automático: no confirma reservas, disponibilidad ni alérgenos. No incluyas datos personales · '));
  var aCorreo = texto('a', '', 'Pedir propuesta'); aCorreo.href = CORREO;
  var aTel = texto('a', '', 'Llamar'); aTel.href = TELEFONO;
  legal.appendChild(aCorreo); legal.appendChild(document.createTextNode(' · ')); legal.appendChild(aTel);

  panel.appendChild(cab); panel.appendChild(lista); panel.appendChild(chips); panel.appendChild(form); panel.appendChild(legal);
  raiz.appendChild(panel); raiz.appendChild(teaser); raiz.appendChild(lanzador);

  /* ---------- Texto seguro: se escapa todo y solo se crean enlaces y negritas ---------- */
  function escapar(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function formato(t) {
    var s = escapar(t);
    s = s.replace(/(https?:\/\/[^\s<*«»“”]+[^\s<.,;:!?)\]'"*«»“”])/g, '<a href="$1" target="_blank" rel="noopener nofollow">$1</a>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    return s.replace(/\n/g, '<br>');
  }
  function urlSegura(u) { return /^(https?:\/\/|mailto:|tel:)/i.test(u || '') ? u : ''; }

  // h = { r: 'u' | 'a', t: texto, nota: rótulo pequeño, src: enlace a la fuente, srcT: texto del enlace }
  function burbuja(h, desdeArriba) {
    var m = el('div', 'c20-m ' + (h.r === 'u' ? 'c20-m--u' : 'c20-m--a'));
    if (h.nota) { m.appendChild(texto('small', 'c20-nota', h.nota)); }
    var cuerpo = el('div', '');
    cuerpo.innerHTML = formato(h.t);
    m.appendChild(cuerpo);
    var src = urlSegura(h.src);
    if (src) {
      var a = texto('a', 'c20-fuente', (h.srcT || 'Ver fuente') + ' →');
      a.href = src; a.target = '_blank'; a.rel = 'noopener';
      m.appendChild(a);
    }
    lista.appendChild(m);
    if (desdeArriba && m.offsetHeight > lista.clientHeight - 24) {
      lista.scrollTop += m.getBoundingClientRect().top - lista.getBoundingClientRect().top - 12;   // respuesta larga: se lee desde su primera línea
    } else {
      lista.scrollTop = lista.scrollHeight;
    }
  }

  /* ---------- Móvil: que el teclado nunca tape la cabecera ---------- */
  var TACTIL = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (TACTIL) { panel.setAttribute('tabindex', '-1'); }
  var MOVIL = window.matchMedia ? window.matchMedia('(max-width: 520px), (pointer: coarse) and (max-height: 500px)') : null;   // la misma consulta que widget.css
  function pantallaCompleta() { return !!(MOVIL && MOVIL.matches); }
  function enfocar() {
    if (!TACTIL) { caja.focus(); return; }
    var a = document.activeElement;
    if (!a || !panel.contains(a) || !a.getClientRects().length) {
      try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
    }
  }
  var vv = window.visualViewport;
  function encajar() {
    if (!vv || !abierto || !pantallaCompleta()) { panel.style.top = ''; panel.style.height = ''; return; }
    var abajo = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 40;
    panel.style.top = Math.max(0, vv.offsetTop) + 'px';
    panel.style.height = vv.height + 'px';
    if (abajo) { lista.style.scrollBehavior = 'auto'; lista.scrollTop = lista.scrollHeight; lista.style.scrollBehavior = ''; }
  }
  if (vv) { vv.addEventListener('resize', encajar); vv.addEventListener('scroll', encajar); }

  var escribiendo = null;
  var sinLeer = false;
  function puntos(si) {
    if (si && !escribiendo) {
      escribiendo = el('div', 'c20-escribe', { 'aria-label': 'Escribiendo' });
      escribiendo.innerHTML = '<span></span><span></span><span></span>';
      lista.appendChild(escribiendo);
      lista.scrollTop = lista.scrollHeight;
    } else if (!si && escribiendo) {
      escribiendo.remove();
      escribiendo = null;
    }
  }

  function pintarHistorial() {
    lista.innerHTML = '';
    burbuja({ r: 'a', t: SALUDO });
    historial.forEach(function (h, i) { burbuja(h, sinLeer && i === historial.length - 1); });
    sinLeer = false;
    if (escribiendo) { lista.appendChild(escribiendo); lista.scrollTop = lista.scrollHeight; }
    chips.hidden = historial.length > 0;
    nueva.hidden = historial.length === 0;
  }

  nueva.addEventListener('click', function () {
    if (ocupado) { return; }
    historial = [];
    guardar('hist', '[]');
    pintarHistorial();
    enfocar();
  });

  /* ---------- Abrir y cerrar ---------- */
  var abierto = false;
  function abrir() {
    if (abierto) { return; }
    abierto = true;
    teaser.hidden = true;
    guardar('teaser', '1');
    panel.hidden = false;
    lanzador.setAttribute('aria-expanded', 'true');
    document.body.classList.add('c20-abierto');
    pintarHistorial();
    encajar();
    setTimeout(enfocar, 60);
  }
  function cerrarPanel() {
    if (!abierto) { return; }
    abierto = false;
    panel.hidden = true;
    panel.style.top = ''; panel.style.height = '';
    lanzador.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('c20-abierto');
    lanzador.focus();
  }
  lanzador.addEventListener('click', function () { if (abierto) { cerrarPanel(); } else { abrir(); } });
  cerrar.addEventListener('click', cerrarPanel);
  teaser.addEventListener('click', function (e) { if (e.target !== teaserX) { abrir(); } });
  teaserX.addEventListener('click', function () { teaser.hidden = true; guardar('teaser', '1'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto) { cerrarPanel(); } });

  // Botones de la página: data-ceo-open abre el chat; data-ceo-ask="…" además envía esa pregunta
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-ceo-open], [data-ceo-ask]') : null;
    if (!t || raiz.contains(t)) { return; }
    e.preventDefault();
    var pregunta = t.getAttribute('data-ceo-ask');
    abrir();
    if (pregunta) { enviar(pregunta); }
  });

  // El botón se recoge (solo la cara) al bajar por la página y se despliega arriba del todo
  function recoger() { raiz.classList.toggle('c20-mini', (window.scrollY || 0) > 320); }
  window.addEventListener('scroll', recoger, { passive: true });

  /* ---------- Hablar con el servidor: el mismo formulario de la web ---------- */
  // El testigo csrf va ligado a la sesión (cookie de /web-v2/). Si caduca, el servidor contesta 403:
  // entonces se pide una página nueva (testigo y sesión frescos) y se repite la pregunta una sola vez.
  var csrf = '';
  function csrfDe(d) { var i = d && d.querySelector('input[name="csrf"]'); return i ? i.value : ''; }
  function parsear(html) { return new DOMParser().parseFromString(html, 'text/html'); }
  function pedirCsrf(nuevo) {
    if (!nuevo) {
      if (!csrf) { csrf = csrfDe(document); }
      if (csrf) { return Promise.resolve(csrf); }
    }
    return fetch(ENDPOINT, { credentials: 'same-origin', cache: 'no-store', headers: { 'Accept': 'text/html' } })
      .then(function (r) { return r.text(); })
      .then(function (h) { csrf = csrfDe(parsear(h)); return csrf; });
  }
  function preguntar(q, reintento) {
    return pedirCsrf(reintento).then(function (token) {
      var cuerpo = new URLSearchParams();
      cuerpo.set('csrf', token); cuerpo.set('action', 'ask'); cuerpo.set('q', q);
      return fetch(ENDPOINT, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'text/html' }, body: cuerpo.toString() });
    }).then(function (r) { return r.text(); }).then(function (h) {
      var d = parsear(h);
      var fresco = csrfDe(d);
      if (fresco) { csrf = fresco; }                       // el servidor renueva el testigo en cada página
      var res = d.querySelector('.result');
      if (!res) {
        if (!reintento) { csrf = ''; return preguntar(q, true); }   // sesión caducada (403): otra vez con testigo nuevo
        throw new Error('sin respuesta');
      }
      var nota = res.querySelector('small');
      var enlace = res.querySelector('a[href]');
      var partes = Array.prototype.slice.call(res.querySelectorAll('p')).map(function (p) { return p.textContent.trim(); }).filter(Boolean);
      var cuerpoTxt = partes.join('\n\n');
      if (!cuerpoTxt) {
        var copia = res.cloneNode(true);
        Array.prototype.slice.call(copia.querySelectorAll('small, a')).forEach(function (n) { n.remove(); });
        cuerpoTxt = copia.textContent.trim();
      }
      if (!cuerpoTxt) { throw new Error('respuesta vacía'); }
      return { t: cuerpoTxt, nota: nota ? nota.textContent.trim() : '', src: enlace ? enlace.getAttribute('href') : '', srcT: enlace ? enlace.textContent.trim() : '' };
    });
  }

  function demoLocal(t) {
    t = t.toLowerCase();
    var pie = '\n\n(Demostración local: sin servidor.)';
    if (/hotel|buffet/.test(t)) { return { t: 'Kokoro ofrece sushi artesanal para buffets de hotel: se prepara el mismo día, se entrega presentado y viaja en transporte isotermo.' + pie, nota: 'Respuesta de la base de conocimiento', src: 'https://kokorosushitenerife.es/catering-para-hoteles/' }; }
    if (/boda|evento|fiesta/.test(t)) { return { t: 'Para eventos se diseña un menú a medida: bodas, eventos corporativos y fiestas privadas, con showcooking en vivo si lo quieres.' + pie, nota: 'Respuesta de la base de conocimiento', src: 'https://kokorosushitenerife.es/catering-para-eventos/' }; }
    return { t: 'Puedo contarte cómo trabajamos el catering para hoteles y eventos, los pedidos, la formación y la franquicia.' + pie };
  }

  /* ---------- Conversación ---------- */
  var ocupado = false;
  function anotar(h) {
    historial.push(h);
    if (historial.length > 40) { historial = historial.slice(-40); }
    guardar('hist', JSON.stringify(historial));
  }
  function enviar(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, MAX);
    if (!q || ocupado) { return; }
    if (!abierto) { abrir(); }
    ocupado = true;
    boton.disabled = true;
    chips.hidden = true;
    nueva.hidden = false;
    var mia = { r: 'u', t: q };
    burbuja(mia); anotar(mia);
    caja.value = '';
    ajustar();
    if (TACTIL) { if (pantallaCompleta()) { caja.blur(); } enfocar(); }
    puntos(true);

    var terminar = function (h) {
      h.r = 'a';
      sinLeer = !abierto;
      puntos(false);
      anotar(h);
      if (abierto) { burbuja(h, true); }
      ocupado = false;
      boton.disabled = false;
      if (abierto) { enfocar(); }
    };
    var espera = new Promise(function (ok) { setTimeout(ok, 650); });    // que los puntos se lleguen a ver
    var respuesta = DEMO_LOCAL ? Promise.resolve(demoLocal(q)) : preguntar(q);
    Promise.all([respuesta, espera]).then(function (v) { terminar(v[0]); }).catch(function () {
      terminar({ t: 'Uy, ahora mismo no me llega la respuesta 🙈 Prueba otra vez en un momento, o escribe al equipo y te contestan en persona.', src: CORREO, srcT: 'Escribir a Kokoro' });
    });
  }

  function ajustar() {
    caja.style.height = 'auto';
    caja.style.height = Math.min(caja.scrollHeight, 110) + 'px';
  }
  caja.addEventListener('input', ajustar);
  caja.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); enviar(caja.value); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); enviar(caja.value); });

  /* ---------- Arranque ---------- */
  function montar() {
    document.body.appendChild(raiz);
    document.body.classList.add('c20-on');
    recoger();
    if (ABRIR) {
      abrir();
    } else if (!leer('teaser')) {
      setTimeout(function () { if (!abierto) { teaser.hidden = false; } }, 5000);
    }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', montar); } else { montar(); }
})();
