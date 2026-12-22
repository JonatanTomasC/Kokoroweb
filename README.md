# Kokoro Sushi Tenerife · web v2

Rediseño de la vista previa que hoy se sirve en `https://kokoroos.es/web-v2/`.
Tinta sumi, papel washi y bermellón (los colores del logotipo), tipografía Shippori Mincho,
fotos propias de Kokoro y el **CEO 2.0 flotante abajo a la derecha: «Carlos Merino 2.0»**.

## Qué hay

```
web-v2/
  index.html          Maqueta de la página (la plantilla que debe pintar el PHP)
  style.css           Estilos de la página
  app.js              Cabecera, menú del móvil, apariciones y galería en movimiento
  favicon.svg
  ceo20/widget.js     Chat flotante «Carlos Merino 2.0»
  ceo20/widget.css
  fonts/              Shippori Mincho y Zen Kaku Gothic New (SIL Open Font License 1.1)
  img/                Fotos de kokorosushitenerife.es optimizadas (WebP) y el avatar de Carlos
dev/preview.py        Vista previa local con la misma CSP que el servidor
```

Todo respeta la `Content-Security-Policy` actual del servidor
(`default-src 'self'; img-src 'self' https://kokorosushitenerife.es; …`): no hay estilos ni
scripts en línea, ni fuentes o recursos de terceros.

## Verlo en local

```
python3 dev/preview.py                # http://localhost:8080/web-v2/  (asistente de imitación)
python3 dev/preview.py 8080 --real    # las preguntas van al asistente real de kokoroos.es
```

## Cómo habla el chat con el servidor (no hay que tocar el asistente)

`ceo20/widget.js` usa el asistente que ya funciona, con el mismo formulario de siempre:

1. Lee el testigo `csrf` del formulario de la página (`input[name="csrf"]`).
2. Envía `POST` a `data-endpoint` (por defecto `./`) con `csrf`, `action=ask` y `q` (máx. 350 caracteres).
3. Lee la respuesta del bloque `<div class="result">` (`<small>` rótulo, `<p>` texto, `<a>` fuente).
4. El testigo va ligado a la cookie de sesión `KOKOROV2SESSID`. Si caduca (el servidor contesta
   `403 La sesión ha caducado`), pide una página nueva y repite la pregunta una vez.

Probado contra `https://kokoroos.es/web-v2/` el 22-12-2026.

## Integrarlo en el PHP actual

El código PHP de la v2 no está en este repositorio. Para publicar el rediseño, el `index.php`
debe pintar el HTML de `web-v2/index.html` manteniendo tres cosas que ya hace hoy:

| Dónde (en `index.html`) | Qué pone el servidor |
| --- | --- |
| `<input type="hidden" name="csrf" value="">` | el testigo csrf de la sesión |
| `<input id="q" name="q" … value="">` | la última pregunta (solo se ve sin JavaScript) |
| justo después de `</form>` en `.ceo-form` | el bloque `<div class="result" role="status">…</div>` cuando hay respuesta |

El resto de archivos (`style.css`, `app.js`, `favicon.svg`, `ceo20/`, `fonts/`, `img/`) se copian tal cual
a la carpeta `web-v2/` del servidor. `style.css` también da estilo a la página `?panel=1` con su
marcado actual.

Sin JavaScript la página sigue funcionando: se muestra el formulario clásico y su respuesta.

## Abrir el chat desde cualquier sitio

- `?ceo20` (o `#ceo20`) en la URL lo abre al entrar.
- Cualquier elemento con `data-ceo-open` lo abre; con `data-ceo-ask="pregunta"` además la envía.
- La foto del botón se cambia con `data-foto` en la etiqueta `<script>` del widget.
