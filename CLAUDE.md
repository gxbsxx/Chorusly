# Chorusly: reglas del proyecto

## Qué es
App local (Node.js, puerto 8787) para streamers: chat unificado de Twitch/TikTok/YouTube/Kick, alertas, metas y ranking para OBS.
- `server.js`: servidor HTTP + WebSocket, conexiones a plataformas, configuración (`clean()` acepta solo claves conocidas).
- `panel.html`: dock del chat de OBS. `widgets.html`: configuración de widgets (pestaña «Directo»: resumen del directo, chat en el directo, cuenta atrás y espectadores). `overlay.html`: alertas (`/alertas`), metas, ranking, espectadores y cuenta atrás (`/meta?t=likes|follows|diamonds|shares|top|viewers|timer`) y chat en el directo (`/chat`).
- Datos del usuario en `%APPDATA%\Chorusly` (fuera de la carpeta de la app).
- En el PC del dueño (`%LOCALAPPDATA%\Programs\Chorusly`) está instalada su versión privada, no esta: no instalar ahí archivos de este repositorio, porque le quitarían sus funciones.

## Estado actual (mantener al día)
- Esta sección es la memoria del proyecto: al terminar cualquier cambio, apuntar aquí lo importante (qué se añadió, qué está pendiente, qué decidió el dueño), para que una conversación nueva no tenga que preguntarle nada.
- Este repositorio es la versión pública de Chorusly: chat de todas las plataformas, editar el directo de Twitch, alertas con sus aspectos, metas y ranking. El dueño tiene además una versión privada propia, solo en su PC: nunca subir aquí archivos ni funciones de su PC sin que él lo pida expresamente para la versión pública.
- 2026-12-08 (1.1): primera versión de este repositorio público.
- 2026-12-08 (1.2): publicadas las funciones que cubren lo que da TikTok LIVE Studio: chat en el directo, cuenta atrás, contador de espectadores y resumen del directo (el dueño pidió publicarla ese mismo día, aunque no era lunes). Lo que TikTok no deja hacer desde fuera (cambiar título o tema de TikTok, moderar, encuestas con regalos) no se puede cubrir.
- 2026-12-21 (1.2.1): arreglado el chat de Kick (Kick apagó Pusher en octubre; ahora usa `web.kick.com/api/v1/realtime` con un permiso de invitado que se renueva con el mismo `client_id`) y actualizadas por seguridad ws 8.23.4 y follow-redirects 1.16.3.
- 2026-12-21 (1.3): si el chat está vacío porque no hay cuentas puestas, el panel dice dónde ponerlas (Ajustes → «Cuentas»).
- 2026-12-23 (1.3.1): las alertas ya no se retrasan con muchos regalos: si hay cola, cada una se ve menos rato (mínimo 1,5 s) y no se pierde ninguna hasta 50 en espera (`overlay.html`, función `stay`; prueba `tests/cola.js`).
- 2026-12-23 (1.3.2): actualizada por seguridad la pieza interna axios (1.20.0 → 1.22.0, aviso GHSA-6746-99mh-37fc), solo en `package-lock.json`.
- 2026-12-23 (1.3.3): repaso general de fallos: conexiones de Twitch, TikTok y Kick que se quedaban muertas tras un corte de internet (`vigilar`); mensajes, regalos y seguidores que TikTok y YouTube repiten al reconectar y se contaban dos veces (`repetido`); la cuenta anterior que seguía conectada al cambiarla mientras conectaba; el final de un directo de YouTube, que no se notaba; la sesión de Twitch que se daba por caducada por un simple corte de internet; contadores que no se guardaban con likes sin parar ni al cerrar; la duración del resumen, que se reiniciaba con cada corte; direcciones pegadas del navegador (`cuenta`); listas de palabras cortadas a 500 letras (ahora 5.000); el chat que saltaba abajo al guardar en Widgets; los botones de arriba cortados en un panel estrecho; números a medio escribir que se guardaban como 0; aviso si un archivo pesa más de 30 MB; aviso de «Sin conexión» que no se quitaba; emotes de FFZ, BTTV y 7TV en el chat en el directo; y subs regaladas en grupo de Twitch: una sola alerta con el total. Pruebas nuevas: `tests/ajustes.js` y `tests/reconexion.js` (plataformas simuladas en `tests/fixtures/simulado.js`).
- Decisión del dueño: sin efectos de partículas (`fx`) en alertas y metas, porque iban mal de rendimiento. No volver a añadirlos.

## Cómo trabajar aquí
- El dueño no es programador: explicaciones muy simples, paso a paso, sin abrumar con datos. Todo en español, bien escrito (sin abreviaturas coloquiales).
- Soluciones mínimas que funcionen (estilo Ponytail): reutilizar lo que ya existe, sin dependencias nuevas salvo que hagan falta de verdad.
- Antes de dar algo por terminado: `node server.js test` debe dar `ok`, y lo visual se comprueba con capturas.
- Seguridad: el servidor solo atiende a este PC (`trusted()`); nunca usar innerHTML con texto que venga de un chat.
- Versión: `VERSION` en `server.js` y `version` en `package.json` van a la par.
- Publicar: los arreglos de lo que comparten las dos versiones se hacen y prueban primero en su versión privada del PC y luego se pasan aquí; a GitHub solo se sube con su visto bueno explícito, nunca sin él.
  - Arreglos de fallos: se publican el mismo día en que el dueño da el visto bueno, como parche (+1 en el tercer número: 1.1 → 1.1.1, título «Chorusly 1.1.1 — Arreglo corto»).
  - Funciones nuevas y mejoras: se publican solo los lunes, con su visto bueno (+1 en el segundo número y el tercero a 0: 1.1.2 → 1.2, título «Chorusly 1.N — Nombre corto»). Si están listas otro día, esperan instaladas en su PC hasta el lunes.
  - Cómo: un commit en `main` con todo lo acumulado y `git push` (eso publica la Release). Su cuerpo es la lista de novedades: GitHub usa el título y el cuerpo como explicación de la versión. «Quiero que subas esta nueva versión» también vale como visto bueno.
- Nota de cambios: cada vez que se instala en el PC un arreglo, una mejora o una función nueva, darle al dueño una nota corta, ordenada y bonita, con emojis, para comprobarlo él mismo en su PC. Formato:
  - 🐞 Arreglado / ✨ Mejorado / 🆕 Nuevo: qué es, en una frase sencilla.
  - 🧪 Cómo comprobarlo: pasos cortos y concretos (dónde entrar, qué pulsar, qué debería verse).
  Si es una publicación, la misma lista sirve como cuerpo del commit (notas de la versión).
- Limpieza en el PC: al instalar algo, quitar de la carpeta de Chorusly los restos de versiones anteriores (archivos que ya no usa, copias, instaladores o compilaciones viejas). Nunca tocar `%APPDATA%\Chorusly` (datos del dueño), `unins000.*` ni nada fuera de la carpeta. Borrar en el PC necesita su permiso: si no lo da, mover los restos a `_para_borrar\` y decírselo.
- Al cambiar el nombre de la app, actualizarlo en todos los archivos y borrar los que queden con el nombre viejo.
