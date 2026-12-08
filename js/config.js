/* ============================================================
   CONFIGURACIÓN  ·  Aquí cambias lo importante sin tocar el resto
   ============================================================ */
window.CONFIG = {
  // Nombre que aparece en el calendario (ej. "Valeria", "mi amor")
  herName: "mi amor",
  // Firma al final de cada carta
  signature: "Siempre tuyo ♥",

  // Año del adviento (el calendario se desbloquea en diciembre de este año)
  year: 2026,

  // Contraseña = 16/08/26  (guardada como hash, no en texto plano).
  // Para cambiarla:  node tools/hash.js 160826
  passwordHash: 3089902522004309,
  // Pista que aparece tras 3 intentos fallidos (opcional)
  hint: "Es una fecha muy nuestra… día/mes/año ♥",

  // ¿Se pueden abrir días anteriores que no alcanzó a abrir?
  allowPast: true,

  // ---------- Música ----------
  // Pon tu canción en assets/music/ y escribe aquí la ruta.
  // Si el archivo no existe, suena una melodía suave de caja musical generada por el navegador.
  musicFile: "assets/music/nosotros.mp3",
  musicVolume: 0.5,

  // ---------- Notificaciones al celular (ntfy.sh) ----------
  // 1) Instala la app "ntfy" (Android / iPhone)  2) Suscríbete a este mismo tema
  // 3) Cambia el nombre por uno largo y único (cualquiera que lo sepa podría escribir ahí)
  ntfyTopic: "adviento-n9rexuwdx6f1-corazon",
  ntfyServer: "https://ntfy.sh",

  // ---------- Modo prueba (solo para ti) ----------
  // Abre:  tu-sitio/?dia=12&clave=prueba   para simular que hoy es el día 12.
  // Cambia la clave:  node tools/hash.js tuClave
  adminHash: 2541155286195596,

  footer: "Hecho a mano, con todo mi corazón, para ti."
};
