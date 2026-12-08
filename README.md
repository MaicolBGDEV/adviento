# 💌 Calendario de Adviento

Sitio estático (HTML/CSS/JS). Funciona en GitHub Pages sin instalar nada.

## Publicar en GitHub
1. Crea un repositorio y sube todo el contenido de esta carpeta.
2. Settings → Pages → Branch `main` / carpeta `/ (root)` → Save.
3. Tu enlace será `https://TU-USUARIO.github.io/NOMBRE-REPO/`.

## Personalizar
- `js/config.js`: nombre, firma, año, música, tema de notificaciones.
- `js/days.js`: los 24 mensajes (tipo, título, texto, foto opcional, enlace opcional).
- Fotos: `assets/fotos/dia-7.jpg` y `image: "assets/fotos/dia-7.jpg"` en el día.
- Música: copia tu canción a `assets/music/cancion.mp3`. Si no existe, suena una caja musical generada.
- Contraseña actual: `16/09/26` (guardada como hash). Cambiarla: `node tools/hash.js 160926` y pega el número en `passwordHash`.

## Notificaciones al celular (ntfy)
1. Instala la app **ntfy** (Android/iPhone) y suscríbete a un tema largo y único.
2. Escribe ese mismo tema en `ntfyTopic` (js/config.js).
3. Cada vez que ella abra una puerta por primera vez, te llega el título y el inicio del mensaje.
   Si no tiene internet en ese momento, se reenvía al reconectarse.

## Probar sin esperar al día
`https://tu-sitio/?dia=12&clave=prueba` simula que hoy es el 12 (no ensucia los datos reales; el aviso lleva `[PRUEBA]`).
Cambia la clave con `node tools/hash.js tuClave` → `adminHash`.

## Notas
- La contraseña es una puerta romántica, no seguridad real: el contenido está en el código. Con GitHub gratis el repo es público.
- Los días se desbloquean según la fecha del dispositivo de ella.
