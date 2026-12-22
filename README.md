# Kokoro Sushi Tenerife · web v2

La web que se sirve en `https://kokoroos.es/web-v2/`: tinta sumi, papel washi y bermellón (los colores
del logotipo), tipografía Shippori Mincho, fotos propias de Kokoro y el **CEO 2.0 flotante abajo a la
derecha: «Carlos Merino 2.0»**. El diseño nuevo ya está integrado en el PHP del asistente.

## Qué hay

```
web-v2/                Lo que va en la carpeta /web-v2/ del servidor (en la copia local, la carpeta public/)
  index.php            La página, el asistente CEO 2.0 y el panel (?panel=1)
  style.css            Estilos de la página y del panel
  app.js               Cabecera, menú del móvil, apariciones y galería en movimiento
  favicon.svg
  ceo20/widget.js      Chat flotante «Carlos Merino 2.0»
  ceo20/widget.css
  fonts/               Shippori Mincho y Zen Kaku Gothic New (SIL Open Font License 1.1)
  img/                 Fotos de kokorosushitenerife.es optimizadas (WebP) y el avatar de Carlos
seed.json              Textos de portada, servicios y fichas de conocimiento del asistente
storage/               Aquí guarda el panel sus cambios (site.json). No se sube al repositorio
```

`seed.json` y `storage/` van **una carpeta por encima** de `index.php`, fuera de la parte pública.

Todo respeta la `Content-Security-Policy` que envía el propio `index.php`
(`default-src 'self'; img-src 'self' https://kokorosushitenerife.es; …`): no hay estilos ni scripts en
línea, ni fuentes o recursos de terceros.

## Verlo en local

Hace falta PHP 8. Desde la carpeta del repositorio:

```
php -S 127.0.0.1:8764 -t web-v2
```

- Web: `http://127.0.0.1:8764/` · Panel: `http://127.0.0.1:8764/?panel=1` · Chat abierto: `http://127.0.0.1:8764/?ceo20`
- Ese puerto y esa dirección activan el **modo de revisión local**: panel activo (el primer arranque pide
  crear una contraseña) y pie «Versión de revisión local».

Para ver exactamente lo que verá el servidor (rutas `/web-v2/…`, panel pendiente de activación):

```
php -S 127.0.0.1:8080 -t .
```

y abrir `http://127.0.0.1:8080/web-v2/`. Solo para pruebas: así `seed.json` queda a la vista.

## Un solo `index.php` para local y servidor

`index.php` calcula su ruta pública a partir de dónde está instalado y decide el modo:

| | Revisión local | Publicado |
| --- | --- | --- |
| Cuándo | en la raíz de `127.0.0.1:8764` y desde el propio ordenador | en cualquier otro caso (`/web-v2/` en kokoroos.es) |
| Rutas | `/style.css`, `/?panel=1` | `/web-v2/style.css`, `/web-v2/?panel=1` |
| Panel | activo, con contraseña | «pendiente de activación»; rechaza cualquier operación |
| Pie | Versión de revisión local | Vista previa · pendiente de aprobación |
| Cookie `KOKOROV2SESSID` | `path=/` | `path=/web-v2/; secure` |

En los dos modos: `noindex,nofollow`, la misma CSP, el mismo asistente y la misma base de conocimiento.

## Cómo habla el chat con el servidor

`ceo20/widget.js` usa el asistente de siempre, con el mismo formulario:

1. Lee el testigo `csrf` del formulario de la página (`input[name="csrf"]`).
2. Envía `POST` a `data-endpoint` con `csrf`, `action=ask` y `q` (máx. 350 caracteres).
3. Lee la respuesta del bloque `<div class="result">` (`<small>` rótulo, `<p>` texto, `<a>` fuente),
   que `index.php` pinta justo después de `</form>` dentro de `.ceo-form`.
4. El testigo va ligado a la cookie de sesión `KOKOROV2SESSID`. Si caduca (el servidor contesta
   `403 La sesión ha caducado`), pide una página nueva y repite la pregunta una vez.
5. Si se pregunta dos veces en menos de dos segundos, el servidor contesta «Espera un momento antes
   de la siguiente pregunta.» y el chat lo muestra tal cual.

Sin JavaScript la página sigue funcionando: se muestra el formulario clásico y su respuesta.

- `?ceo20` (o `#ceo20`) en la URL abre el chat al entrar.
- Cualquier elemento con `data-ceo-open` lo abre; con `data-ceo-ask="pregunta"` además la envía.

## Qué sale de los datos y qué es fijo

De `seed.json` (o de lo guardado desde el panel): titular, entradilla, correo, teléfonos, dirección,
las tarjetas de «Experiencias» (nombre, descripción y enlace; las seis primeras ocupan, por orden, las
seis tarjetas con foto) y las fichas de conocimiento del asistente. El resto de textos y las fotos son
parte del diseño. La imagen de portada ya no se toma de una URL: se usa `img/hero-*.webp`.

## Publicar en kokoroos.es

El `index.php` que hay hoy en el servidor es una variante adaptada a mano de la copia local y **no está
en este repositorio**. Desde fuera se han comprobado y reproducido aquí sus diferencias: rutas
`/web-v2/…`, cookie `KOKOROV2SESSID`, panel pendiente de activación, pie «Vista previa · pendiente de
aprobación», `X-Robots-Tag: noindex, nofollow, noarchive` y el enlace de pedidos a portalrest.com.

Antes de sustituirlo:

1. **Copia de seguridad** de la carpeta `web-v2/` del servidor tal como está (y de `seed.json` y
   `storage/` si existen).
2. **Compara el `index.php` del servidor con el de este repositorio**, sobre todo dónde busca
   `seed.json` y `storage/site.json` (`$root`, `$db`, `$seed`). Este `index.php` los espera una carpeta
   por encima de la suya. Si el servidor los tiene en otro sitio, ajusta esas tres líneas antes de subir.
3. Sube el contenido de `web-v2/` (sin borrar los datos del servidor). **No subas un `index.html`**:
   el servidor podría servirlo en lugar de `index.php`.
4. Comprueba `https://kokoroos.es/web-v2/`: sin errores de consola, el chat responde, `?panel=1`
   muestra «pendiente de activación».

No hay contraseñas ni claves en el repositorio. La conexión opcional con Claude se activa en el
servidor con las variables de entorno `ANTHROPIC_API_KEY` y `ANTHROPIC_MODEL`; sin ellas el asistente
responde con las fichas de conocimiento.
