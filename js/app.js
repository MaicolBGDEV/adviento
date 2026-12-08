(function () {
  'use strict';
  const C = window.CONFIG, DAYS = window.DAYS;
  const $ = (s, r) => (r || document).querySelector(s);
  const MONTH = 'diciembre';
  const TYPES = {
    carta:   { label: 'Carta' },
    razon:   { label: 'Una razón' },
    vale:    { label: 'Vale especial' },
    poema:   { label: 'Poema' },
    cancion: { label: 'Canción' },
    plan:    { label: 'Plan' },
    promesa: { label: 'Promesa' }
  };
  const HEART = '<svg viewBox="0 0 32 32"><path d="M16 28C4 19 2 12 6 8c3-3 8-2 10 2 2-4 7-5 10-2 4 4 2 11-10 20z" fill="currentColor"/></svg>';
  const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  /* ---------- hash simple (solo para no dejar la clave en texto plano) ---------- */
  const hash = (str, seed = 0) => {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  };

  /* ---------- modo prueba y día actual ---------- */
  const params = new URLSearchParams(location.search);
  // Reiniciar este dispositivo:  tu-sitio/?reiniciar=prueba  (borra puertas abiertas y vuelve a pedir la fecha)
  if (params.has('reiniciar') && C.adminHash && hash(params.get('reiniciar') || '') === C.adminHash) {
    try { Object.keys(localStorage).filter(k => k.startsWith('adv_')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* sin almacenamiento */ }
    location.replace(location.pathname);
    return;
  }
  const TEST = params.get('dia') && C.adminHash && hash(params.get('clave') || '') === C.adminHash;
  const PREFIX = TEST ? 'adv_test_' : 'adv_';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  };
  const mem = { unlocked: false };

  function today() {
    if (TEST) return Math.max(0, Math.min(99, parseInt(params.get('dia'), 10) || 0));
    const now = new Date(), y = now.getFullYear();
    if (y < C.year) return 0;
    if (y > C.year) return 99;
    if (now.getMonth() < 11) return 0;
    return now.getDate();
  }
  const TODAY = today();
  let opened = store.get('opened', {});

  /* ---------- toast ---------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3400);
  }

  /* ============ MÚSICA ============ */
  const Music = (function () {
    let audio = null, ctx = null, master = null, timer = null, mode = null, playing = false, step = 0, nextT = 0;
    const btn = $('#music');
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const CH = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]];
    const ROOT = [45, 41, 48, 43];
    const MEL = [[76, 0, 72, 0, 74, 0, 0, 0], [77, 0, 72, 0, 69, 0, 0, 0], [76, 0, 79, 0, 76, 0, 72, 0], [74, 0, 71, 0, 67, 0, 0, 0]];
    const EIGHTH = .44;

    function pluck(m, t, vol, dur) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o2.type = 'sine';
      o.frequency.value = hz(m); o2.frequency.value = hz(m + 12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const g2 = ctx.createGain(); g2.gain.value = .25;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
      o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
    }
    function schedule() {
      while (nextT < ctx.currentTime + .6) {
        const bar = Math.floor(step / 8) % 4, i = step % 8;
        const ch = CH[bar];
        pluck(ch[[0, 1, 2, 1, 2, 1, 2, 1][i]] , nextT, .16, 1.6);
        if (i === 0) pluck(ROOT[bar], nextT, .2, 3.2);
        if (MEL[bar][i]) pluck(MEL[bar][i], nextT, .2, 2.2);
        nextT += EIGHTH; step++;
      }
    }
    function startSynth() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = (C.musicVolume || .5) * .8;
        // reverberación sencilla
        const conv = ctx.createConvolver(), len = ctx.sampleRate * 2.6, buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
        conv.buffer = buf;
        const wet = ctx.createGain(); wet.gain.value = .45;
        master.connect(ctx.destination); master.connect(conv); conv.connect(wet); wet.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      nextT = ctx.currentTime + .1; step = 0;
      clearInterval(timer); timer = setInterval(schedule, 120); schedule();
      mode = 'synth';
      return true;
    }
    function ui() { btn.classList.toggle('on', playing); btn.setAttribute('aria-pressed', String(playing)); }

    let fileBroken = false, starting = null, retryArmed = false;
    function armRetry() { // el navegador bloqueó el audio: reintenta con el siguiente toque, sin cambiar de canción
      if (retryArmed) return; retryArmed = true;
      const go = () => { retryArmed = false; removeEventListener('pointerdown', go); removeEventListener('keydown', go); if (!playing && !store.get('muted', false)) start(); };
      addEventListener('pointerdown', go); addEventListener('keydown', go);
    }
    function start() {
      if (playing) return Promise.resolve();
      if (starting) return starting; // evita dos arranques a la vez
      starting = (async () => {
        if (C.musicFile && !fileBroken) {
          if (!audio) {
            audio = new Audio(C.musicFile); audio.loop = true; audio.volume = C.musicVolume || .5;
            audio.addEventListener('error', () => { // solo si el archivo de verdad no existe o no se puede leer
              fileBroken = true; audio = null;
              if (playing && mode === 'file') { playing = false; ui(); start(); }
            });
          }
          try { await audio.play(); mode = 'file'; playing = true; ui(); }
          catch (e) {
            if (fileBroken) { playing = startSynth(); ui(); }
            else armRetry(); // bloqueo temporal del navegador: seguimos con tu canción
          }
          return;
        }
        playing = startSynth(); ui();
      })().finally(() => { starting = null; });
      return starting;
    }
    function stop() {
      if (mode === 'file' && audio) audio.pause();
      if (mode === 'synth') { clearInterval(timer); if (ctx) ctx.suspend(); }
      playing = false; ui();
    }
    async function toggle() {
      if (playing) { stop(); store.set('muted', true); }
      else { store.set('muted', false); if (mode === 'synth' && ctx) { ctx.resume(); nextT = ctx.currentTime + .1; timer = setInterval(schedule, 120); playing = true; ui(); } else await start(); }
    }
    btn.addEventListener('click', toggle);
    document.addEventListener('visibilitychange', () => {
      if (!playing) return;
      if (document.hidden) { if (mode === 'file') audio.pause(); else ctx.suspend(); }
      else { if (mode === 'file') audio.play().catch(() => {}); else ctx.resume(); }
    });
    return { start, isMuted: () => store.get('muted', false), isPlaying: () => playing };
  })();

  /* ============ NOTIFICACIONES (ntfy) ============ */
  let flushing = false;
  async function flush() {
    if (flushing) return; flushing = true;
    try {
      let q = store.get('queue', []);
      while (q.length) {
        const r = await fetch(C.ntfyServer || 'https://ntfy.sh', { method: 'POST', body: JSON.stringify(q[0]) });
        if (!r.ok) throw new Error('ntfy ' + r.status);
        q.shift(); store.set('queue', q);
      }
    } catch (e) { /* se reintenta al volver la conexión */ }
    flushing = false;
  }
  function notify(n) {
    if (!C.ntfyTopic || /CAMBIA/.test(C.ntfyTopic)) { console.info('[ntfy] Configura ntfyTopic en js/config.js para recibir avisos.'); return; }
    const d = DAYS[n - 1], t = TYPES[d.type] || TYPES.carta;
    const first = d.text.split('\n\n')[0].replace(/\s+/g, ' ').slice(0, 140);
    const hora = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    const q = store.get('queue', []);
    q.push({
      topic: C.ntfyTopic,
      title: (TEST ? '[PRUEBA] ' : '') + '💌 Abrió la puerta ' + n + ' del calendario',
      message: 'Le salió: «' + d.title + '» (' + t.label + ')\n' + first + '…\n🕒 ' + hora,
      tags: ['heart', 'gift'], priority: 4
    });
    store.set('queue', q); flush();
  }
  addEventListener('online', flush);

  /* ============ CALENDARIO ============ */
  const grid = $('#grid');
  const dateOf = n => n + ' de ' + MONTH;
  function stateOf(n) {
    if (n > TODAY) return 'locked';
    if (opened[n]) return 'open';
    if (n === TODAY) return 'today';
    return C.allowPast ? 'past' : 'missed';
  }
  function paintDoor(el, n) {
    const st = stateOf(n);
    el.className = 'door';
    if (st === 'locked') el.classList.add('is-locked');
    if (st === 'missed') el.classList.add('is-missed');
    if (st === 'open') el.classList.add('is-open');
    if (n === TODAY) el.classList.add('is-today');
    if (st === 'today' || st === 'past' || st === 'open') el.classList.add('is-available');
    const label = st === 'locked' ? 'Puerta ' + n + ', se abre el ' + dateOf(n)
      : st === 'open' ? 'Puerta ' + n + ', ya abierta, toca para releer' : 'Puerta ' + n + ', lista para abrir';
    el.setAttribute('aria-label', label);
    const tag = el.querySelector('.tag');
    tag.innerHTML = st === 'locked' ? LOCK + ' ' + n + ' dic' : '';
  }
  function buildGrid() {
    grid.innerHTML = '';
    for (let n = 1; n <= 24; n++) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.day = n; b.setAttribute('role', 'listitem');
      b.style.setProperty('--i', n - 1);
      b.innerHTML = '<span class="door-back">' + HEART + '<span>' + n + '</span></span>' +
        '<span class="door-front"><span class="num">' + n + '</span><span class="orn">❦</span><span class="tag"></span></span>';
      paintDoor(b, n);
      b.addEventListener('click', () => onDoor(b, n));
      grid.appendChild(b);
    }
  }
  function header() {
    $('#her-name').textContent = C.herName;
    $('#foot-text').textContent = C.footer || '';
    const count = Object.keys(opened).length;
    $('#progress-bar').style.width = (count / 24 * 100) + '%';
    $('#progress-txt').textContent = '♥ ' + count + ' de 24 puertas abiertas';
    let line;
    if (TODAY === 0) {
      const start = new Date(C.year, 11, 1), diff = Math.ceil((start - new Date()) / 864e5);
      line = diff > 0 ? 'Faltan ' + diff + ' día' + (diff === 1 ? '' : 's') + ' para abrir la primera puerta ♥' : 'Muy pronto se abre la primera puerta ♥';
    } else if (TODAY <= 24) {
      line = 'Hoy, ' + dateOf(TODAY) + ', te espera la puerta ' + TODAY + (TODAY === 24 ? ' ♥ la más especial' : ' ♥');
    } else line = 'Todas las puertas están abiertas. Feliz Navidad ♥';
    if (TEST) line = '[Modo prueba · día ' + TODAY + '] ' + line;
    $('#today-line').textContent = line;
  }

  function onDoor(el, n) {
    const st = stateOf(n);
    if (st === 'locked') {
      el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      toast('Esta puerta se abre el ' + dateOf(n) + '. Un poquito de paciencia, mi vida ♥');
      return;
    }
    if (st === 'missed') { toast('Esa puerta ya se cerró ♥'); return; }
    const r = el.getBoundingClientRect(), first = !opened[n];
    if (first) {
      el.classList.add('opening');
      window.Hearts.burst(r.left + r.width / 2, r.top + r.height / 2, 34);
    }
    setTimeout(() => {
      showModal(n);
      if (first) {
        opened[n] = Date.now(); store.set('opened', opened);
        notify(n); paintDoor(el, n); header();
      }
    }, first ? 650 : 120);
  }

  /* ============ MODAL ============ */
  const modal = $('#modal'), letter = $('#letter');
  let lastFocus = null;
  function showModal(n) {
    const d = DAYS[n - 1] || { type: 'carta', title: 'Día ' + n, text: '♥' }, t = TYPES[d.type] || TYPES.carta;
    $('#m-day').textContent = n;
    $('#m-chip').textContent = t.label;
    $('#m-title').textContent = d.title;
    const body = $('#m-body'); body.innerHTML = ''; body.className = 'm-body t-' + d.type;
    const paras = d.text.split('\n\n');
    paras.forEach((p, k) => { const el = document.createElement('p'); el.textContent = p; el.style.setProperty('--k', k); body.appendChild(el); });
    const ph = $('#m-photo');
    if (d.image) { ph.hidden = false; const im = $('img', ph); im.src = d.image; im.alt = d.title; im.onerror = () => { ph.hidden = true; }; } else ph.hidden = true;
    const ln = $('#m-link');
    if (d.link) { ln.hidden = false; ln.textContent = d.link.label; ln.href = d.link.url; } else ln.hidden = true;
    const sg = $('#m-sign'); sg.textContent = C.signature || ''; sg.style.setProperty('--n', paras.length);
    letter.scrollTop = 0;
    lastFocus = document.activeElement;
    modal.classList.add('show'); modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => letter.focus({ preventScroll: true }), 50);
    setTimeout(() => window.Hearts.burst(innerWidth / 2, innerHeight * .3, 14), 350);
  }
  function closeModal() {
    modal.classList.remove('show'); modal.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $('#m-close').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('show')) closeModal(); });

  /* ============ ENTRADA CON CLAVE ============ */
  const gate = $('#gate'), form = $('#gate-form'), input = $('#pass'), msg = $('#gate-msg');
  let tries = 0;

  function normalize(v) {
    let d = v.replace(/\D/g, '');
    if (d.length === 8) d = d.slice(0, 4) + d.slice(6); // 16092026 -> 160926
    return d;
  }
  input.addEventListener('input', () => {
    const d = input.value.replace(/\D/g, '').slice(0, 8);
    let o = d.slice(0, 2);
    if (d.length > 2) o += '/' + d.slice(2, 4);
    if (d.length > 4) o += '/' + d.slice(4);
    input.value = o; msg.textContent = '';
  });

  function enter(animate) {
    mem.unlocked = true; store.set('unlocked', true);
    buildGrid(); header();
    $('#calendar').hidden = false; $('#music').hidden = false;
    if (animate) { gate.classList.add('leaving'); setTimeout(() => { gate.hidden = true; }, 1000); }
    else gate.hidden = true;
    if (TODAY >= 1 && TODAY <= 24 && !opened[TODAY]) setTimeout(() => toast('Hoy te espera la puerta ' + TODAY + ' ♥'), 2200);
    flush();
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (hash(normalize(input.value)) === C.passwordHash) {
      msg.style.color = 'var(--gold-soft)'; msg.textContent = 'Bienvenida, mi amor ♥';
      window.Hearts.burst(innerWidth / 2, innerHeight / 2, 60);
      if (!Music.isMuted()) Music.start();
      setTimeout(() => enter(true), 700);
    } else {
      tries++;
      msg.style.color = '';
      msg.textContent = tries >= 3 && C.hint ? C.hint : 'Mmm… esa no es nuestra fecha. Inténtalo otra vez ♥';
      const f = $('.frame'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
      input.select();
    }
  });

  // Si ya había entrado antes, pasa directo; la música se activa con el primer toque
  if (store.get('unlocked', false)) {
    enter(false);
    if (!Music.isMuted()) {
      const go = () => { Music.start(); removeEventListener('pointerdown', go); removeEventListener('keydown', go); };
      addEventListener('pointerdown', go, { once: true }); addEventListener('keydown', go, { once: true });
      setTimeout(() => { if (!Music.isPlaying()) toast('Toca la pantalla para activar la música ♪'); }, 1500);
    }
  } else setTimeout(() => input.focus({ preventScroll: true }), 600);
})();
