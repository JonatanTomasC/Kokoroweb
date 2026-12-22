#!/usr/bin/env python3
"""Vista previa local de la web v2 de Kokoro.

    python3 dev/preview.py            ->  http://localhost:8080/web-v2/
    python3 dev/preview.py 8080 --real    (las preguntas van al asistente real de kokoroos.es)

Sirve la carpeta web-v2 con la MISMA Content-Security-Policy que kokoroos.es e imita al
asistente del servidor (formulario csrf + action=ask + q que devuelve un bloque .result),
para poder probar el chat flotante sin tocar el servidor real.
"""
import html, http.cookiejar, os, re, secrets, sys, time, urllib.error, urllib.parse, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web-v2')
CSP = ("default-src 'self'; img-src 'self' https://kokorosushitenerife.es; "
       "form-action 'self'; base-uri 'none'; frame-ancestors 'none'")
RESPUESTAS = [
    (('hotel', 'buffet'), 'Kokoro ofrece sushi artesanal para buffets de hotel. Según su web, lo prepara el mismo día, lo entrega presentado y utiliza transporte isotermo. Para cotizar, indica hotel, municipio, fecha, comensales y frecuencia.', 'https://kokorosushitenerife.es/catering-para-hoteles/'),
    (('boda', 'evento', 'fiesta'), 'Para eventos, Kokoro diseña un menú a medida: bodas, eventos corporativos y fiestas privadas, con opción de showcooking en vivo.', 'https://kokorosushitenerife.es/catering-para-eventos/'),
    (('pedido', 'pedir'), 'Los pedidos se hacen en el canal oficial de pedidos, donde aparecen la oferta y la disponibilidad.', 'https://kokorosushitenerife.es/'),
    (('franquicia',), 'La franquicia incluye licencia de marca con exclusividad territorial, manuales operativos y recetas, capacitación y asesoría continua.', 'https://kokorosushitenerife.es/franquicia/'),
]


REAL = 'https://kokoroos.es/web-v2/'
# El asistente real liga el testigo csrf a una cookie de sesión: se guarda aquí, como haría el navegador
ABRIR = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))


class Caducada(Exception):
    pass


def real(cuerpo=None):
    """Pide la página al servidor real y devuelve (csrf, bloque .result o '')."""
    pet = urllib.request.Request(REAL, data=cuerpo, headers={'User-Agent': 'kokoro-preview'})
    try:
        with ABRIR.open(pet, timeout=30) as r:
            pag = r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:            # p. ej. 403 «La sesión ha caducado»
        raise Caducada(e.code, e.read().decode('utf-8', 'replace'))
    csrf = re.search(r'name="csrf" value="([0-9a-f]+)"', pag)
    res = re.search(r'<div class="result".*?</div>', pag, re.S)
    return (csrf.group(1) if csrf else ''), (res.group(0) if res else '')


class Vista(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=RAIZ, **k)

    def translate_path(self, path):
        limpio = path.split('?', 1)[0].split('#', 1)[0]
        if limpio.startswith('/web-v2'):
            limpio = limpio[len('/web-v2'):] or '/'
        return super().translate_path(limpio)

    def end_headers(self):
        self.send_header('Content-Security-Policy', CSP)
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def enviar_pagina(self, pag):
        datos = pag.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=UTF-8')
        self.send_header('Content-Length', str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def texto(self, codigo, mensaje):
        datos = mensaje.encode('utf-8')
        self.send_response(codigo)
        self.send_header('Content-Type', 'text/html; charset=UTF-8')
        self.send_header('Content-Length', str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def pagina_real(self, cuerpo=None):
        with open(os.path.join(RAIZ, 'index.html'), encoding='utf-8') as f:
            pag = f.read()
        try:
            csrf, bloque = real(cuerpo)
        except Caducada as e:
            return self.texto(e.args[0], e.args[1])
        pag = pag.replace('name="csrf" value=""', 'name="csrf" value="%s"' % csrf)
        if bloque:
            pag = pag.replace('</form>', '</form>' + bloque, 1)
        self.enviar_pagina(pag)

    def pagina(self, pregunta=None):
        with open(os.path.join(RAIZ, 'index.html'), encoding='utf-8') as f:
            pag = f.read()
        pag = pag.replace('name="csrf" value=""', 'name="csrf" value="%s"' % secrets.token_hex(32))
        if pregunta is not None:
            texto, fuente = ('No tengo esa información en la base de conocimiento. Escribe al equipo y te responden.', 'https://kokorosushitenerife.es/contacto/')
            for claves, t, u in RESPUESTAS:
                if any(c in pregunta.lower() for c in claves):
                    texto, fuente = t, u
                    break
            bloque = ('</form><div class="result" role="status"><small>Respuesta de la base de conocimiento</small>'
                      '<p>%s</p><a href="%s">Ver fuente</a></div>' % (html.escape(texto), html.escape(fuente)))
            pag = pag.replace('</form>', bloque, 1)
            pag = pag.replace('name="q" maxlength="350" value=""', 'name="q" maxlength="350" value="%s"' % html.escape(pregunta))
        self.enviar_pagina(pag)

    def do_GET(self):
        ruta = self.path.split('?', 1)[0]
        if ruta == '/':
            self.send_response(302); self.send_header('Location', '/web-v2/'); self.end_headers(); return
        if ruta in ('/web-v2', '/web-v2/', '/web-v2/index.html'):
            return self.pagina_real() if MODO_REAL else self.pagina()
        return super().do_GET()

    def do_POST(self):
        largo = int(self.headers.get('Content-Length') or 0)
        cuerpo = self.rfile.read(largo)
        if MODO_REAL:
            return self.pagina_real(cuerpo)
        campos = urllib.parse.parse_qs(cuerpo.decode('utf-8'))
        time.sleep(0.4)
        if not re.fullmatch(r'[0-9a-f]{64}', campos.get('csrf', [''])[0]):
            return self.texto(403, 'La sesión ha caducado. Recarga la página.')   # igual que el servidor real
        return self.pagina(campos.get('q', [''])[0][:350])

    def log_message(self, *a):
        pass


MODO_REAL = '--real' in sys.argv

if __name__ == '__main__':
    numeros = [a for a in sys.argv[1:] if a.isdigit()]
    puerto = int(numeros[0]) if numeros else 8080
    print('Vista previa en http://localhost:%d/web-v2/%s' % (puerto, '  (asistente real)' if MODO_REAL else ''))
    ThreadingHTTPServer(('127.0.0.1', puerto), Vista).serve_forever()
